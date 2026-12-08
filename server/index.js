"use strict";
const http=require("node:http");
const crypto=require("node:crypto");
const {Pool}=require("pg");
const {WebSocketServer,WebSocket}=require("ws");
const {MatchRuntime}=require("./match-runtime.js");
const {signSession,verifySession}=require("./session.js");
const {getArenaSpec}=require("../shared/arena-layout.js");

const PORT=Number(process.env.PORT||3000);
const SESSION_KEY=process.env.SESSION_SIGNING_KEY||"";
const SESSION_TTL=Number(process.env.SESSION_TTL_SECONDS||7200);
const ROOM_TTL=Number(process.env.ROOM_TTL_SECONDS||21600);
const CLIENT_ID=process.env.DISCORD_CLIENT_ID||"";
const CLIENT_SECRET=process.env.DISCORD_CLIENT_SECRET||"";
const REDIRECT_URI=process.env.DISCORD_REDIRECT_URI||"https://127.0.0.1";
const ALLOWED_ORIGINS=new Set((process.env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean));
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSLMODE==="require"?{rejectUnauthorized:true}:undefined,max:10,idleTimeoutMillis:30000});
const server=http.createServer(handler);
const wss=new WebSocketServer({noServer:true,maxPayload:4096});
const peers=new Set(),runtimes=new Map(),limits=new Map();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const json=(res,status,data)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"});res.end(JSON.stringify(data));};
function hash(value){return crypto.createHash("sha256").update(value).digest("hex");}
function sign(payload){return signSession(payload,SESSION_KEY);}
function verify(token){try{return verifySession(token,SESSION_KEY);}catch(e){throw httpError(e.status||401,e.code||"UNAUTHORIZED");}}
function httpError(status,code,message){const e=new Error(message||code);e.status=status;e.code=code;return e;}
function rateLimit(key,max=30,windowMs=60000){
 const now=Date.now(),entry=limits.get(key);
 if(limits.size>5000){for(const [k,v] of limits)if(now-v.start>windowMs*2)limits.delete(k);}
 if(!entry||now-entry.start>windowMs){limits.set(key,{start:now,count:1});return;}
 entry.count++;if(entry.count>max)throw httpError(429,"RATE_LIMITED");
}
function originAllowed(req){const origin=req.headers.origin;if(!origin)return true;return ALLOWED_ORIGINS.has(origin);}
function cors(req,res){
 const origin=req.headers.origin;
 if(origin&&ALLOWED_ORIGINS.has(origin)){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin");res.setHeader("Access-Control-Allow-Headers","Authorization, Content-Type");res.setHeader("Access-Control-Allow-Methods","GET, POST, OPTIONS");}
}
async function body(req,max=32768){
 let data="";for await(const chunk of req){data+=chunk;if(data.length>max)throw httpError(413,"BODY_TOO_LARGE");}
 if(!data)return {};try{return JSON.parse(data);}catch{throw httpError(400,"INVALID_JSON");}
}
function bearer(req){const h=req.headers.authorization||"";if(!h.startsWith("Bearer "))throw httpError(401,"UNAUTHORIZED");return verify(h.slice(7));}
async function auth(req){const session=bearer(req);const r=await pool.query("SELECT id FROM players WHERE id=$1 AND disabled_at IS NULL",[session.playerId]);if(!r.rowCount)throw httpError(401,"ACCOUNT_UNAVAILABLE");return session;}
async function transaction(fn){const c=await pool.connect();try{await c.query("BEGIN");const v=await fn(c);await c.query("COMMIT");return v;}catch(e){await c.query("ROLLBACK");throw e;}finally{c.release();}}
function inviteCode(){return crypto.randomBytes(9).toString("base64url").toUpperCase();}
function sessionToken(playerId,discordUserId){return sign({playerId,discordUserId,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+SESSION_TTL});}
function send(ws,type,data={}){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type,...data}));}
function broadcastRoom(roomId,type,data){for(const p of peers)if(p.roomId===roomId)send(p.ws,type,data);}
function broadcastMatch(matchId,type,data){for(const p of peers)if(p.matchId===matchId)send(p.ws,type,data);}
function broadcastRoomMatch(roomId,matchId,runtime){for(const p of peers)if(p.roomId===roomId){p.matchId=matchId;send(p.ws,"room.match_started",{matchId,arena:runtime.arena,snapshot:runtime.snapshot()});}}
function notifyMatchFound(players,matchId,runtime){for(const player of players){for(const p of peers)if(p.playerId===player.id){p.matchId=matchId;send(p.ws,"match.found",{matchId,snapshot:runtime.snapshot()});}}}
async function roomSnapshot(db,roomId){
 const r=await db.query("SELECT r.id,r.host_player_id,r.mode,r.max_players,r.status,r.expires_at,m.player_id,m.seat,m.ready,m.connected,p.display_name FROM rooms r JOIN room_members m ON m.room_id=r.id JOIN player_profiles p ON p.player_id=m.player_id WHERE r.id=$1 ORDER BY m.seat",[roomId]);
 if(!r.rowCount)return null;const h=r.rows[0];
 return {id:h.id,hostPlayerId:h.host_player_id,mode:h.mode,maxPlayers:h.max_players,status:h.status,expiresAt:h.expires_at,members:r.rows.map(x=>({playerId:x.player_id,seat:x.seat,name:x.display_name,ready:x.ready,connected:x.connected}))};
}
async function ensureMember(db,roomId,playerId){const r=await db.query("SELECT 1 FROM room_members WHERE room_id=$1 AND player_id=$2",[roomId,playerId]);if(!r.rowCount)throw httpError(403,"NOT_ROOM_MEMBER");}
async function lockPlayers(db,playerIds){
 const ids=[...new Set(playerIds.map(String))].sort();
 for(const id of ids)await db.query("SELECT pg_advisory_xact_lock(hashtext($1))",["penfight_player_"+id]);
 const active=await db.query("SELECT DISTINCT player_id FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.player_id=ANY($1::uuid[]) AND m.status IN ('starting','active')",[ids]);
 if(active.rowCount)throw httpError(409,"PLAYER_ALREADY_IN_MATCH");
}
async function createMatchRecord(db,players,mode){
 const matchId=crypto.randomUUID();await db.query("INSERT INTO matches(id,mode,status,ruleset_version,physics_version) VALUES($1,$2,'active',1,1)",[matchId,mode]);
 for(let i=0;i<players.length;i++)await db.query("INSERT INTO match_players(match_id,player_id,seat,pen_id,pen_mass,pen_power) VALUES($1,$2,$3,$4,$5,$6)",[matchId,players[i].id,i+1,players[i].penId||null,players[i].mass||1,players[i].power||3.2]);
 return matchId;
}
function startRuntime(matchId,players,mode,initialSnapshot=null){
 const runtime=new MatchRuntime({matchId,players,mode,initialSnapshot,onUpdate:snapshot=>{
   broadcastMatch(matchId,"match.snapshot",{snapshot});
   if(snapshot.serverTick%60===0)pool.query("INSERT INTO match_runtime_snapshots(match_id,snapshot,updated_at) VALUES($1,$2,NOW()) ON CONFLICT(match_id) DO UPDATE SET snapshot=EXCLUDED.snapshot,updated_at=NOW()",[matchId,JSON.stringify(snapshot)]).catch(()=>{});
 },onComplete:result=>finalizeMatch(result).catch(err=>process.stderr.write("match finalize failed: "+err.code+"\\n")),onAbort:result=>abortMatch(result).catch(err=>process.stderr.write("match abort failed: "+err.code+"\\n"))});
 runtimes.set(matchId,runtime);runtime.start();broadcastMatch(matchId,"match.started",{snapshot:runtime.snapshot()});return runtime;
}
async function abortMatch(result){
 await transaction(async db=>{
  await db.query("UPDATE matches SET status='aborted' WHERE id=$1 AND status='active'",[result.matchId]);
  await db.query("UPDATE room_members SET ready=FALSE WHERE room_id IN (SELECT id FROM rooms WHERE active_match_id=$1)",[result.matchId]);
  await db.query("UPDATE rooms SET status='open',active_match_id=NULL,updated_at=NOW() WHERE active_match_id=$1",[result.matchId]);
 });
 broadcastMatch(result.matchId,"match.aborted",{reason:result.reason});
 runtimes.delete(result.matchId);
}
async function finalizeMatch(result){
 await transaction(async db=>{
  const updated=await db.query("UPDATE matches SET status='completed',winner_player_id=$2,completed_at=NOW() WHERE id=$1 AND status='active' RETURNING id",[result.matchId,result.winnerId]);
  if(!updated.rowCount)return;
  for(const [playerId,score] of Object.entries(result.scores)){
   const draw=!result.winnerId,won=playerId===result.winnerId,loss=!won&&!draw;
   await db.query("UPDATE match_players SET result=$3,score_for=$4 WHERE match_id=$1 AND player_id=$2",[result.matchId,playerId,draw?"draw":won?"win":"loss",score]);
   await db.query("UPDATE player_profiles SET matches_played=matches_played+1,wins=wins+$2,losses=losses+$3,round_wins=round_wins+$4,updated_at=NOW() WHERE player_id=$1",[playerId,won?1:0,loss?1:0,score]);
   if(won)await db.query("INSERT INTO wallet_ledger(transaction_id,player_id,amount,reason,idempotency_key,match_id) VALUES($1,$2,10,'match_win',$3,$4) ON CONFLICT(idempotency_key) DO NOTHING",[crypto.randomUUID(),playerId,"match:"+result.matchId+":win:"+playerId,result.matchId]);
  }
  await db.query("UPDATE room_members SET ready=FALSE WHERE room_id IN (SELECT id FROM rooms WHERE active_match_id=$1)",[result.matchId]);
  await db.query("UPDATE rooms SET status='open',active_match_id=NULL,updated_at=NOW() WHERE active_match_id=$1",[result.matchId]);
 });
 const runtime=runtimes.get(result.matchId);if(runtime)runtime.stop();
 broadcastMatch(result.matchId,"match.completed",{result});
 runtimes.delete(result.matchId);
}
async function launchMatch(players,mode,roomId=null){
 const matchId=await transaction(async db=>{
  await lockPlayers(db,players.map(p=>p.id));
  const id=await createMatchRecord(db,players,mode);
  if(roomId){const changed=await db.query("UPDATE rooms SET status='in_match',active_match_id=$2,updated_at=NOW() WHERE id=$1 AND status='open'",[roomId,id]);if(!changed.rowCount)throw httpError(409,"ROOM_NOT_OPEN");}
  return id;
 });
 const runtime=startRuntime(matchId,players,mode);
 if(roomId)broadcastRoomMatch(roomId,matchId,runtime);
 return {matchId,snapshot:runtime.snapshot()};
}
async function handleApi(req,res,url){
 if(req.method==="OPTIONS"){res.writeHead(204);res.end();return;}
 if(!originAllowed(req))return json(res,403,{error:"ORIGIN_NOT_ALLOWED"});
 if(req.method==="GET"&&url.pathname==="/healthz")return json(res,200,{ok:true});
 if(req.method==="GET"&&url.pathname==="/readyz"){await pool.query("SELECT 1");return json(res,200,{ok:true,database:true});}
 if(req.method==="POST"&&url.pathname==="/api/discord/token"){
  rateLimit("auth:"+req.socket.remoteAddress,12);
  if(!CLIENT_ID||!CLIENT_SECRET||!SESSION_KEY)throw httpError(503,"AUTH_NOT_CONFIGURED");
  const b=await body(req);if(typeof b.code!=="string"||b.code.length>2048)throw httpError(400,"INVALID_AUTH_CODE");
  const form=new URLSearchParams({client_id:CLIENT_ID,client_secret:CLIENT_SECRET,grant_type:"authorization_code",code:b.code,redirect_uri:REDIRECT_URI});
  const tokenRes=await fetch("https://discord.com/api/v10/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form});
  if(!tokenRes.ok)throw httpError(401,"DISCORD_CODE_REJECTED");
  const token=await tokenRes.json();if(!token.access_token)throw httpError(401,"DISCORD_TOKEN_MISSING");
  const userRes=await fetch("https://discord.com/api/v10/users/@me",{headers:{Authorization:"Bearer "+token.access_token}});
  if(!userRes.ok)throw httpError(401,"DISCORD_IDENTITY_FAILED");
  const user=await userRes.json();if(!/^\d{17,20}$/.test(String(user.id||"")))throw httpError(401,"INVALID_DISCORD_ID");
  const playerId=await transaction(async db=>{
   const id=crypto.randomUUID();
   const p=await db.query("INSERT INTO players(id,discord_user_id) VALUES($1,$2) ON CONFLICT(discord_user_id) DO UPDATE SET last_seen_at=NOW() RETURNING id",( [id,String(user.id)] ));
   const pid=p.rows[0].id;
   const display=String(user.global_name||user.username||"Player").slice(0,64);
   await db.query("INSERT INTO player_profiles(player_id,display_name,avatar_hash) VALUES($1,$2,$3) ON CONFLICT(player_id) DO UPDATE SET display_name=EXCLUDED.display_name,avatar_hash=EXCLUDED.avatar_hash,updated_at=NOW()",[pid,display,user.avatar||null]);
   const owned=await db.query("SELECT 1 FROM player_pens WHERE player_id=$1 LIMIT 1",[pid]);
   if(!owned.rowCount){
    const starter=await db.query("SELECT pen_id FROM pens WHERE enabled=TRUE ORDER BY random() LIMIT 1");
    if(starter.rowCount){await db.query("INSERT INTO player_pens(player_id,pen_id,unlock_source) VALUES($1,$2,'starter') ON CONFLICT DO NOTHING",[pid,starter.rows[0].pen_id]);await db.query("UPDATE player_profiles SET selected_pen_id=COALESCE(selected_pen_id,$2) WHERE player_id=$1",[pid,starter.rows[0].pen_id]);}
   }else{
    await db.query("UPDATE player_profiles SET selected_pen_id=COALESCE(selected_pen_id,(SELECT pen_id FROM player_pens WHERE player_id=$1 ORDER BY unlocked_at LIMIT 1)) WHERE player_id=$1",[pid]);
   }
   return pid;
  });
  return json(res,200,{access_token:token.access_token,session_token:sessionToken(playerId,String(user.id)),player:{id:playerId,displayName:String(user.global_name||user.username||"Player"),avatar:user.avatar||null},discordUserId:String(user.id),expiresIn:SESSION_TTL});
 }
 if(req.method==="GET"&&url.pathname==="/v1/pens"){
  const r=await pool.query("SELECT pen_id,display_name,game_data_key,mass,power FROM pens WHERE enabled=TRUE ORDER BY display_name");
  return json(res,200,{pens:r.rows});
 }
 const session=await auth(req),playerId=session.playerId;rateLimit("player:"+playerId,180,60000);
 if(req.method==="POST"&&url.pathname==="/v1/me/delete"){
  const active=await pool.query("SELECT 1 FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.player_id=$1 AND m.status IN ('starting','active') LIMIT 1",[playerId]);
  if(active.rowCount)throw httpError(409,"ACCOUNT_DELETE_MATCH_ACTIVE");
  await transaction(async db=>{
   await lockPlayers(db,[playerId]);
   await db.query("DELETE FROM rooms WHERE host_player_id=$1",[playerId]);
   await db.query("DELETE FROM matchmaking_queue WHERE player_id=$1",[playerId]);
   await db.query("DELETE FROM room_members WHERE player_id=$1",[playerId]);
   await db.query("DELETE FROM players WHERE id=$1",[playerId]);
  });
  for(const peer of peers)if(peer.playerId===playerId)peer.ws.close(4003,"ACCOUNT_DELETED");
  return json(res,200,{deleted:true});
 }
 if(req.method==="POST"&&url.pathname==="/v1/me/pen"){
  const b=await body(req),penId=String(b.penId||"");
  if(!/^[a-z0-9-]{1,64}$/.test(penId))throw httpError(400,"INVALID_PEN_ID");
  const changed=await pool.query("UPDATE player_profiles SET selected_pen_id=$2,updated_at=NOW() WHERE player_id=$1 AND EXISTS(SELECT 1 FROM player_pens WHERE player_id=$1 AND pen_id=$2)",[playerId,penId]);
  if(!changed.rowCount)throw httpError(403,"PEN_NOT_OWNED");
  return json(res,200,{selectedPenId:penId});
 }
 if(req.method==="GET"&&url.pathname==="/v1/me"){
  const [p,coins,pens]=await Promise.all([
   pool.query("SELECT display_name,avatar_hash,matches_played,wins,losses,round_wins,round_losses,current_win_streak,best_win_streak,ink_level,pen_elo,selected_pen_id FROM player_profiles WHERE player_id=$1",[playerId]),
   pool.query("SELECT COALESCE(SUM(amount),0)::bigint AS balance FROM wallet_ledger WHERE player_id=$1",[playerId]),
   pool.query("SELECT pen_id FROM player_pens WHERE player_id=$1 ORDER BY unlocked_at",[playerId])
  ]);
  return json(res,200,{profile:p.rows[0],inkCoins:Number(coins.rows[0].balance),ownedPens:pens.rows.map(x=>x.pen_id),selectedPenId:p.rows[0]&&p.rows[0].selected_pen_id||null});
 }
 if(req.method==="GET"&&url.pathname==="/v1/me/matches"){
  const limit=Math.max(1,Math.min(50,Number(url.searchParams.get("limit")||20)));
  const r=await pool.query("SELECT m.id,m.mode,m.status,m.winner_player_id,m.started_at,m.completed_at,mp.result,mp.score_for,mp.pen_id,mp.pen_mass,mp.pen_power FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.player_id=$1 ORDER BY m.started_at DESC LIMIT $2",[playerId,limit]);
  return json(res,200,{matches:r.rows});
 }
 if(req.method==="POST"&&url.pathname==="/v1/rooms"){
  rateLimit("room-create:"+playerId,5,3600000);
  const active=await pool.query("SELECT 1 FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.player_id=$1 AND m.status IN ('starting','active') LIMIT 1",[playerId]);if(active.rowCount)throw httpError(409,"MATCH_ALREADY_ACTIVE");
  const b=await body(req),mode=b.mode==="ffa"?"ffa":"duel",max=Number(b.maxPlayers||(mode==="duel"?2:10));
  if(!Number.isInteger(max)||max<2||max>10||mode==="duel"&&max!==2||mode==="ffa"&&max<3)throw httpError(400,"INVALID_ROOM_SETTINGS");
  const id=crypto.randomUUID(),code=inviteCode(),expires=new Date(Date.now()+ROOM_TTL*1000);
  await transaction(async db=>{await db.query("INSERT INTO rooms(id,host_player_id,mode,max_players,status,invite_code_hash,expires_at) VALUES($1,$2,$3,$4,'open',$5,$6)",[id,playerId,mode,max,hash(code),expires]);await db.query("INSERT INTO room_members(room_id,player_id,seat) VALUES($1,$2,1)",[id,playerId]);});
  const snapshot=await roomSnapshot(pool,id);return json(res,201,{room:snapshot,inviteCode:code});
 }
 if(req.method==="POST"&&url.pathname==="/v1/rooms/join"){
  rateLimit("invite-join:"+req.socket.remoteAddress,8,60000);
  const b=await body(req),code=String(b.inviteCode||"").trim().toUpperCase();if(code.length<8||code.length>32)throw httpError(400,"INVALID_INVITE");
  const roomId=await transaction(async db=>{
   const q=await db.query("SELECT * FROM rooms WHERE invite_code_hash=$1 AND status='open' AND expires_at>NOW() FOR UPDATE",[hash(code)]);
   if(!q.rowCount)throw httpError(404,"ROOM_NOT_FOUND");
   const room=q.rows[0],existing=await db.query("SELECT 1 FROM room_members WHERE room_id=$1 AND player_id=$2",[room.id,playerId]);if(existing.rowCount)return room.id;
   const count=await db.query("SELECT COUNT(*)::int AS n FROM room_members WHERE room_id=$1",[room.id]);if(count.rows[0].n>=room.max_players)throw httpError(409,"ROOM_FULL");
   const seat=await db.query("SELECT COALESCE(MAX(seat),0)+1 AS seat FROM room_members WHERE room_id=$1",[room.id]);
   await db.query("INSERT INTO room_members(room_id,player_id,seat) VALUES($1,$2,$3)",[room.id,playerId,seat.rows[0].seat]);return room.id;
  });
  const snapshot=await roomSnapshot(pool,roomId);broadcastRoom(roomId,"room.state",{room:snapshot});return json(res,200,{room:snapshot});
 }
 const roomMatch=url.pathname.match(/^\/v1\/rooms\/([0-9a-f-]+)(?:\/(ready|settings|start|leave|reconnect|invite\/rotate))?$/i);
 if(roomMatch){
  const roomId=roomMatch[1],action=roomMatch[2]||"get";if(!UUID.test(roomId))throw httpError(400,"INVALID_ROOM_ID");await ensureMember(pool,roomId,playerId);
  if(req.method==="GET"&&action==="get")return json(res,200,{room:await roomSnapshot(pool,roomId)});
  if(req.method==="POST"&&action==="ready"){
   const b=await body(req);const changed=await pool.query("UPDATE room_members SET ready=$3 WHERE room_id=$1 AND player_id=$2 AND EXISTS(SELECT 1 FROM rooms WHERE id=$1 AND status='open')",[roomId,playerId,!!b.ready]);if(!changed.rowCount)throw httpError(409,"ROOM_NOT_OPEN");const room=await roomSnapshot(pool,roomId);broadcastRoom(roomId,"room.state",{room});return json(res,200,{room});
  }
  if(req.method==="POST"&&action==="settings"){
   const b=await body(req);const room=await pool.query("SELECT host_player_id FROM rooms WHERE id=$1 AND status='open'",[roomId]);if(!room.rowCount||room.rows[0].host_player_id!==playerId)throw httpError(403,"HOST_ONLY");
   const mode=b.mode==="ffa"?"ffa":"duel",max=Number(b.maxPlayers||(mode==="duel"?2:10));if(!Number.isInteger(max)||max<2||max>10||mode==="duel"&&max!==2||mode==="ffa"&&max<3)throw httpError(400,"INVALID_ROOM_SETTINGS");
   const count=await pool.query("SELECT COUNT(*)::int AS n FROM room_members WHERE room_id=$1",[roomId]);if(count.rows[0].n>max)throw httpError(409,"CAPACITY_BELOW_ROSTER");
   await transaction(async db=>{await db.query("UPDATE rooms SET mode=$2,max_players=$3,updated_at=NOW() WHERE id=$1",[roomId,mode,max]);await db.query("UPDATE room_members SET ready=FALSE WHERE room_id=$1",[roomId]);});
   const snapshot=await roomSnapshot(pool,roomId);broadcastRoom(roomId,"room.state",{room:snapshot});return json(res,200,{room:snapshot});
  }
  if(req.method==="POST"&&action==="invite/rotate"){
   rateLimit("invite-rotate:"+playerId,5,3600000);
   const b=await pool.query("SELECT host_player_id FROM rooms WHERE id=$1 AND status='open'",[roomId]);if(!b.rowCount||b.rows[0].host_player_id!==playerId)throw httpError(403,"HOST_ONLY");
   const code=inviteCode();await pool.query("UPDATE rooms SET invite_code_hash=$2,updated_at=NOW() WHERE id=$1",[roomId,hash(code)]);return json(res,200,{inviteCode:code});
  }
  if(req.method==="POST"&&action==="reconnect"){
   await pool.query("UPDATE room_members SET connected=TRUE,disconnected_at=NULL WHERE room_id=$1 AND player_id=$2",[roomId,playerId]);
   for(const rt of runtimes.values())rt.setConnected(playerId,true);
   const snapshot=await roomSnapshot(pool,roomId);broadcastRoom(roomId,"room.state",{room:snapshot});return json(res,200,{room:snapshot});
  }
  if(req.method==="POST"&&action==="start"){
   const prepared=await transaction(async db=>{
    const roomQ=await db.query("SELECT * FROM rooms WHERE id=$1 FOR UPDATE",[roomId]);if(!roomQ.rowCount||roomQ.rows[0].host_player_id!==playerId)throw httpError(403,"HOST_ONLY");
    const room=roomQ.rows[0];if(room.status!=="open")throw httpError(409,"ROOM_NOT_OPEN");
    const members=await db.query("SELECT m.player_id,p.display_name,m.ready,p.selected_pen_id,pen.mass,pen.power FROM room_members m JOIN player_profiles p ON p.player_id=m.player_id LEFT JOIN pens pen ON pen.pen_id=p.selected_pen_id WHERE m.room_id=$1 ORDER BY m.seat",[roomId]);
    const min=room.mode==="duel"?2:3;if(members.rowCount<min||members.rowCount>room.max_players||members.rows.some(x=>!x.ready))throw httpError(409,"ROOM_NOT_READY");
    const players=members.rows.map(x=>({id:x.player_id,name:x.display_name,penId:x.selected_pen_id,mass:Number(x.mass)||1,power:Number(x.power)||3.2}));
    await lockPlayers(db,players.map(x=>x.id));
    await db.query("DELETE FROM matchmaking_queue WHERE player_id=ANY($1::uuid[])",[players.map(x=>x.id)]);
    const matchId=await createMatchRecord(db,players,room.mode);
    await db.query("UPDATE rooms SET status='in_match',active_match_id=$2,updated_at=NOW() WHERE id=$1",[roomId,matchId]);
    return {matchId,players,mode:room.mode};
   });
   const runtime=startRuntime(prepared.matchId,prepared.players,prepared.mode);
   broadcastRoomMatch(roomId,prepared.matchId,runtime);
   return json(res,201,{matchId:prepared.matchId,snapshot:runtime.snapshot(),arena:getArenaSpec(prepared.players.length)});
  }
  if(req.method==="POST"&&action==="leave"){
   await transaction(async db=>{
    const r=await db.query("SELECT host_player_id,status FROM rooms WHERE id=$1 FOR UPDATE",[roomId]);if(!r.rowCount)throw httpError(404,"ROOM_NOT_FOUND");if(r.rows[0].status==="in_match")throw httpError(409,"MATCH_IN_PROGRESS");
    await db.query("DELETE FROM room_members WHERE room_id=$1 AND player_id=$2",[roomId,playerId]);
    const next=await db.query("SELECT player_id FROM room_members WHERE room_id=$1 ORDER BY joined_at,seat LIMIT 1",[roomId]);
    if(!next.rowCount)await db.query("UPDATE rooms SET status='closed',updated_at=NOW() WHERE id=$1",[roomId]);
    else if(r.rows[0].host_player_id===playerId)await db.query("UPDATE rooms SET host_player_id=$2,updated_at=NOW() WHERE id=$1",[roomId,next.rows[0].player_id]);
   });
   for(const peer of peers)if(peer.playerId===playerId&&peer.roomId===roomId)peer.roomId=null;\n   const snapshot=await roomSnapshot(pool,roomId);broadcastRoom(roomId,"room.state",{room:snapshot});return json(res,200,{left:true,room:snapshot});
  }
 }
 if(req.method==="POST"&&url.pathname==="/v1/matchmaking/join"){
  const b=await body(req),mode=b.mode==="ffa"?"ffa":"duel";
  rateLimit("matchmaking:"+playerId,6,60000);
  const match=await transaction(async db=>{
   const active=await db.query("SELECT 1 FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.player_id=$1 AND m.status IN ('starting','active') LIMIT 1",[playerId]);if(active.rowCount)throw httpError(409,"MATCH_ALREADY_ACTIVE");
   await db.query("SELECT pg_advisory_xact_lock(hashtext($1))",["penfight_queue_"+mode]);
   await db.query("INSERT INTO matchmaking_queue(player_id,mode) VALUES($1,$2) ON CONFLICT(player_id) DO UPDATE SET mode=EXCLUDED.mode,queued_at=NOW()",[playerId,mode]);
   const q=await db.query("SELECT q.player_id,p.display_name,p.selected_pen_id,pen.mass,pen.power FROM matchmaking_queue q JOIN player_profiles p ON p.player_id=q.player_id LEFT JOIN pens pen ON pen.pen_id=p.selected_pen_id WHERE q.mode=$1 AND NOT EXISTS(SELECT 1 FROM match_players mp JOIN matches m ON m.id=mp.match_id WHERE mp.player_id=q.player_id AND m.status IN ('starting','active')) ORDER BY q.queued_at LIMIT $2",[mode,mode==="duel"?2:10]);
   const min=mode==="duel"?2:3;if(q.rowCount<min)return null;
   const players=q.rows.map(x=>({id:x.player_id,name:x.display_name,penId:x.selected_pen_id,mass:Number(x.mass)||1,power:Number(x.power)||3.2}));await lockPlayers(db,players.map(x=>x.id));const id=await createMatchRecord(db,players,mode);
   await db.query("DELETE FROM matchmaking_queue WHERE player_id=ANY($1::uuid[])",[players.map(x=>x.id)]);return {id,players};
  });
  if(!match)return json(res,202,{status:"queued",mode});
  const runtime=startRuntime(match.id,match.players,mode);notifyMatchFound(match.players,match.id,runtime);return json(res,201,{status:"matched",matchId:match.id,snapshot:runtime.snapshot()});
 }
 if(req.method==="POST"&&url.pathname==="/v1/matchmaking/leave"){await pool.query("DELETE FROM matchmaking_queue WHERE player_id=$1",[playerId]);return json(res,200,{left:true});}
 throw httpError(404,"NOT_FOUND");
}
async function handler(req,res){
 cors(req,res);try{
  const url=new URL(req.url,"http://localhost");
  if(req.method==="OPTIONS"){res.writeHead(204);res.end();return;}
  if(!originAllowed(req))return json(res,403,{error:"ORIGIN_NOT_ALLOWED"});
  const result=await handleApi(req,res,url);return result;
 }catch(e){if(res.headersSent)return;const status=e.status||500;if(status>=500)process.stderr.write("api error: "+(e.code||"INTERNAL")+"\\n");json(res,status,{error:e.code||"INTERNAL_ERROR"});}
}
server.on("upgrade",(req,socket,head)=>{
 const origin=req.headers.origin;if(origin&&!ALLOWED_ORIGINS.has(origin)){socket.destroy();return;}
 if(new URL(req.url,"http://localhost").pathname!=="/ws"){socket.destroy();return;}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit("connection",ws,req));
});
wss.on("connection",ws=>{
 const peer={ws,playerId:null,roomId:null,matchId:null,lastSequence:0,messageTimes:[]};peers.add(peer);
 const timeout=setTimeout(()=>{if(!peer.playerId)ws.close(4001,"AUTH_REQUIRED");},5000);
 ws.on("message",async raw=>{
  try{
   if(raw.length>4096)throw httpError(413,"MESSAGE_TOO_LARGE");
   const now=Date.now();peer.messageTimes=peer.messageTimes.filter(t=>now-t<10000);if(peer.messageTimes.length>=60)throw httpError(429,"RATE_LIMITED");peer.messageTimes.push(now);
   const msg=JSON.parse(raw.toString());if(!msg||typeof msg.type!=="string")throw httpError(400,"INVALID_MESSAGE");
   if(!peer.playerId){
    if(msg.type!=="auth")throw httpError(401,"AUTH_REQUIRED");
    const s=verify(msg.token);const q=await pool.query("SELECT id FROM players WHERE id=$1 AND disabled_at IS NULL",[s.playerId]);if(!q.rowCount)throw httpError(401,"ACCOUNT_UNAVAILABLE");
    peer.playerId=s.playerId;clearTimeout(timeout);send(ws,"session.ready",{playerId:peer.playerId});return;
   }
   if(msg.type==="room.subscribe"){
    if(!UUID.test(String(msg.roomId||"")))throw httpError(400,"INVALID_ROOM_ID");
    await ensureMember(pool,msg.roomId,peer.playerId);peer.roomId=msg.roomId;
    await pool.query("UPDATE room_members SET connected=TRUE,disconnected_at=NULL WHERE room_id=$1 AND player_id=$2",[peer.roomId,peer.playerId]);
    for(const rt of runtimes.values())rt.setConnected(peer.playerId,true);
    send(ws,"room.state",{room:await roomSnapshot(pool,peer.roomId)});return;
   }
   if(msg.type==="match.subscribe"){
    if(!UUID.test(String(msg.matchId||"")))throw httpError(400,"INVALID_MATCH_ID");
    const m=await pool.query("SELECT 1 FROM match_players WHERE match_id=$1 AND player_id=$2",[msg.matchId,peer.playerId]);if(!m.rowCount)throw httpError(403,"NOT_MATCH_MEMBER");
    const runtime=runtimes.get(msg.matchId);if(!runtime)throw httpError(410,"MATCH_NOT_ACTIVE");
    peer.matchId=msg.matchId;runtime.setConnected(peer.playerId,true);send(ws,"match.snapshot",{snapshot:runtime.snapshot()});return;
   }
   if(msg.type==="match.input"){
    if(!peer.matchId||msg.matchId!==peer.matchId)throw httpError(403,"MATCH_NOT_SUBSCRIBED");
    if(!Number.isInteger(msg.sequence)||msg.sequence<=peer.lastSequence)throw httpError(409,"STALE_SEQUENCE");
    peer.lastSequence=msg.sequence;const runtime=runtimes.get(peer.matchId);if(!runtime)throw httpError(410,"MATCH_NOT_ACTIVE");
    runtime.flick(peer.playerId,{offset:msg.offset,dx:msg.dx,dz:msg.dz});send(ws,"match.input.accepted",{sequence:msg.sequence});return;
   }
   if(msg.type==="room.ready"){
    if(!peer.roomId)throw httpError(403,"ROOM_NOT_SUBSCRIBED");
    const changed=await pool.query("UPDATE room_members SET ready=$3 WHERE room_id=$1 AND player_id=$2 AND EXISTS(SELECT 1 FROM rooms WHERE id=$1 AND status='open')",[peer.roomId,peer.playerId,!!msg.ready]);if(!changed.rowCount)throw httpError(409,"ROOM_NOT_OPEN");
    const room=await roomSnapshot(pool,peer.roomId);broadcastRoom(peer.roomId,"room.state",{room});return;
   }
   throw httpError(400,"UNKNOWN_MESSAGE");
  }catch(e){send(ws,"error",{code:e.code||"INVALID_MESSAGE"});}
 });
 ws.on("close",()=>{
  clearTimeout(timeout);peers.delete(peer);
  if(peer.playerId){
   const stillInRoom=peer.roomId&&[...peers].some(other=>other!==peer&&other.playerId===peer.playerId&&other.roomId===peer.roomId);
   if(peer.roomId&&!stillInRoom)pool.query("UPDATE room_members SET connected=FALSE,disconnected_at=NOW() WHERE player_id=$1 AND room_id=$2",[peer.playerId,peer.roomId]).catch(()=>{});
   for(const rt of runtimes.values()){
    const stillInMatch=[...peers].some(other=>other!==peer&&other.playerId===peer.playerId&&other.matchId===rt.matchId);
    if(!stillInMatch)rt.setConnected(peer.playerId,false);
   }
   if(peer.roomId)roomSnapshot(pool,peer.roomId).then(room=>broadcastRoom(peer.roomId,"room.state",{room})).catch(()=>{});
  }
 });
 ws.on("error",()=>{});
});
async function boot(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required");
 if(SESSION_KEY.length<32)throw new Error("SESSION_SIGNING_KEY must be at least 32 characters");
 await pool.query("SELECT 1");
 // Restore the latest validated authoritative snapshot; matches without a usable snapshot are safely aborted.
 const active=await pool.query("SELECT m.id,m.mode,s.snapshot FROM matches m LEFT JOIN match_runtime_snapshots s ON s.match_id=m.id WHERE m.status='active'");
 for(const row of active.rows){
  try{
   if(!row.snapshot)throw new Error("NO_RECOVERY_SNAPSHOT");
   const roster=await pool.query("SELECT mp.player_id,p.display_name,mp.pen_id,mp.pen_mass,mp.pen_power FROM match_players mp JOIN player_profiles p ON p.player_id=mp.player_id WHERE mp.match_id=$1 ORDER BY mp.seat",[row.id]);
   if(roster.rowCount<2)throw new Error("INVALID_RECOVERY_ROSTER");
   const savedPlayers=new Map((row.snapshot.players||[]).map(p=>[p.id,p]));
   const players=roster.rows.map(p=>{const saved=savedPlayers.get(p.player_id)||{};return{id:p.player_id,name:p.display_name,penId:p.pen_id||saved.penId||null,mass:Number(p.pen_mass??saved.mass??1)||1,power:Number(p.pen_power??saved.power??3.2)||3.2};});
   startRuntime(row.id,players,row.mode,row.snapshot);
   process.stdout.write("Recovered match "+row.id+"\\n");
  }catch(error){
   await transaction(async db=>{
    await db.query("UPDATE matches SET status='aborted' WHERE id=$1 AND status='active'",[row.id]);
    await db.query("UPDATE rooms SET status='open',active_match_id=NULL,updated_at=NOW() WHERE active_match_id=$1",[row.id]);
    await db.query("UPDATE room_members SET ready=FALSE,connected=FALSE,disconnected_at=NOW() WHERE room_id IN (SELECT id FROM rooms WHERE status='open')");
   });
   process.stderr.write("Aborted unrecoverable match "+row.id+": "+error.message+"\\n");
  }
 }
 await pool.query("UPDATE room_members SET ready=FALSE,connected=FALSE,disconnected_at=NOW() WHERE room_id IN (SELECT id FROM rooms WHERE status='open' OR status='in_match')");
 server.listen(PORT,()=>process.stdout.write("Pen Fight API listening on "+PORT+"\\n"));
}
if(require.main===module)boot().catch(err=>{process.stderr.write("startup failed: "+err.message+"\\n");process.exit(1);});
module.exports={server,pool,verify,sign};
