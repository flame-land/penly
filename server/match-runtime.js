"use strict";
const physics=require("../physics/pen-physics.js");
const {getArenaSpec}=require("../shared/arena-layout.js");
const {nextActiveTurn}=require("../shared/turn-control.js");

const MAX_PLAYERS=10, TARGET_SCORE=3, TICK=1/60, DISCONNECT_GRACE_MS=30000;
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
class MatchRuntime{
 constructor({matchId,players,mode,onUpdate=()=>{},onComplete=()=>{},onAbort=()=>{},now=()=>Date.now(),initialSnapshot=null}){
  if(!matchId||!Array.isArray(players)||players.length<2||players.length>MAX_PLAYERS)throw new Error("Invalid match configuration");
  if(new Set(players.map(p=>p.id)).size!==players.length||players.some(p=>!p.id))throw new Error("Player IDs must be unique");
  if(mode!=="duel"&&mode!=="ffa")throw new Error("Invalid match mode");
  if(mode==="duel"&&players.length!==2||mode==="ffa"&&players.length<3)throw new Error("Player count does not match mode");
  this.matchId=matchId;this.players=players.map(p=>({id:String(p.id),name:String(p.name||"Player"),penId:p.penId?String(p.penId):null,mass:clamp(Number(p.mass)||1,.7,1.6),power:clamp(Number(p.power)||3.2,2.6,3.9)}));
  this.mode=mode;this.arena=getArenaSpec(players.length);this.onUpdate=onUpdate;this.onComplete=onComplete;this.onAbort=onAbort;this.now=now;
  this.scores=Object.fromEntries(this.players.map(p=>[p.id,0]));this.turnIndex=0;this.round=1;this.phase="aim";this.status="active";this.still=0;this.elapsed=0;this.tickNo=0;this.disconnects=new Map();this.forfeited=new Set();this.interval=null;
  this.pens=this.players.map((player,index)=>this.makePen(player,index));
  this.physics=physics.create({getPens:()=>this.pens,getBounds:()=>({TW:this.arena.width,TD:this.arena.depth,FY:-5.2}),getShake:()=>0,setShake:()=>{},onHit:()=>{},sfx:()=>{}});
  this.resetRound(false);
  if(initialSnapshot)this.restore(initialSnapshot);
 }
 makePen(player,index){
  const mass=player.mass;
  return {playerId:player.id,x:0,z:0,a:0,vx:0,vz:0,w:0,y:0,vy:0,tilt:0,f:0,th:0,im:1/mass,iI:1/(mass*1.8),offs:[-1.03,-.52,0,.52,1.03],r:.17,power:player.power};
 }
 resetRound(advance=true){
  if(advance)this.round++;
  this.pens.forEach((p,i)=>{const spawn=this.arena.positions[i];Object.assign(p,{x:spawn.x,z:spawn.z,a:spawn.rotation,vx:0,vz:0,w:0,y:0,vy:0,tilt:0,f:this.forfeited.has(p.playerId)?1:0,th:0});});
  this.turnIndex=advance?nextActiveTurn(this.turnIndex,this.pens.map(p=>({eliminated:!!p.f}))):0;
  this.phase="aim";this.still=0;this.elapsed=0;
 }
 restore(snapshot){
  if(!snapshot||snapshot.matchId!==this.matchId||snapshot.mode!==this.mode||!Array.isArray(snapshot.pens)||snapshot.pens.length!==this.pens.length)throw new Error("Invalid recovery snapshot");
  const validPhases=new Set(["aim","moving","round-break"]);
  if(!validPhases.has(snapshot.phase)||snapshot.status!=="active")throw new Error("Snapshot is not recoverable");
  const finite=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
  this.scores=Object.fromEntries(this.players.map(p=>[p.id,Math.max(0,Math.floor(finite(snapshot.scores&&snapshot.scores[p.id],0)))]));
  this.turnIndex=Math.max(0,Math.min(this.players.length-1,Math.floor(finite(snapshot.turnIndex,this.players.findIndex(p=>p.id===snapshot.turnPlayerId)))));
  this.round=Math.max(1,Math.floor(finite(snapshot.round,1)));
  this.phase=snapshot.phase;this.status="active";this.still=Math.max(0,finite(snapshot.still));this.elapsed=Math.max(0,finite(snapshot.elapsed));this.tickNo=Math.max(0,Math.floor(finite(snapshot.serverTick)));
  this.forfeited=new Set(Array.isArray(snapshot.forfeited)?snapshot.forfeited.filter(id=>this.players.some(p=>p.id===id)):[]);
  snapshot.pens.forEach((saved,index)=>{
   const pen=this.pens[index];if(saved.playerId!==pen.playerId)throw new Error("Recovery player order mismatch");
   for(const key of ["x","z","a","vx","vz","w","y","vy","tilt","f","th"])pen[key]=finite(saved[key],0);
  });
  this.disconnects.clear();
  for(const player of this.players)if(!this.forfeited.has(player.id))this.disconnects.set(player.id,this.now());
  this.breakAt=this.phase==="round-break"?this.now():0;
  return this.snapshot();
 }
 start(){if(this.interval||this.status!=="active")return;this.interval=setInterval(()=>this.advance(TICK),1000/60);if(this.interval.unref)this.interval.unref();return this.snapshot();}
 stop(){if(this.interval)clearInterval(this.interval);this.interval=null;}
 flick(playerId,input){
  if(this.status!=="active"||this.phase!=="aim")throw new Error("MATCH_NOT_ACCEPTING_INPUT");
  if(this.players[this.turnIndex].id!==playerId)throw new Error("NOT_YOUR_TURN");
  const offset=Number(input&&input.offset),dx=Number(input&&input.dx),dz=Number(input&&input.dz);
  if(![offset,dx,dz].every(Number.isFinite))throw new Error("INVALID_INPUT");
  if(Math.abs(offset)>1.2||Math.hypot(dx,dz)>.001&&Math.hypot(dx,dz)>3.001||Math.hypot(dx,dz)<.35)throw new Error("INPUT_OUT_OF_BOUNDS");
  const p=this.pens[this.turnIndex],Fx=dx*p.power,Fz=dz*p.power,rx=offset*Math.cos(p.a),rz=offset*Math.sin(p.a);
  p.vx+=Fx*p.im;p.vz+=Fz*p.im;p.w+=(rx*Fz-rz*Fx)*p.iI*.8;
  this.phase="moving";this.elapsed=0;this.still=0;
  this.onUpdate(this.snapshot());return this.snapshot();
 }
 setConnected(playerId,connected){
  if(!this.players.some(p=>p.id===playerId)||this.forfeited.has(playerId))return;
  if(connected)this.disconnects.delete(playerId);else if(!this.disconnects.has(playerId))this.disconnects.set(playerId,this.now());
 }
 advance(dt=TICK){
  if(this.status!=="active")return this.snapshot();
  let disconnected=false;
  for(const [id,at] of this.disconnects){if(this.now()-at>=DISCONNECT_GRACE_MS){const p=this.pens.find(x=>x.playerId===id);if(p&&!p.f){p.f=1;disconnected=true;}this.forfeited.add(id);this.disconnects.delete(id);}}
  if(this.phase==="round-break"){this.advanceBreak();if(this.phase==="aim")this.onUpdate(this.snapshot());return this.snapshot();}
  if(this.phase==="aim"){
   const survivors=this.pens.filter(p=>!p.f);
   if(this.forfeited.size===this.players.length){this.abort();return this.snapshot();}
   if(survivors.length<=1){this.finishRound(survivors[0]&&survivors[0].playerId||null);return this.snapshot();}
   if(disconnected&&this.pens[this.turnIndex].f)this.turnIndex=nextActiveTurn(this.turnIndex,this.pens.map(p=>({eliminated:!!p.f})));
   if(disconnected)this.onUpdate(this.snapshot());
   return this.snapshot();
  }
  if(this.phase!=="moving")return this.snapshot();
  for(let i=0;i<6;i++)this.physics.step(dt/6);
  this.elapsed+=dt;this.tickNo++;
  if(this.elapsed>15){for(const p of this.pens)if(!p.f){p.vx=p.vz=p.w=p.vy=0;p.y=Math.max(0,p.y);}}
  const survivors=this.pens.filter(p=>!p.f),moving=this.physics.moving();
  if(!moving){this.still+=dt;}else this.still=0;
  if(this.still>.5||this.elapsed>15){
   if(survivors.length<=1){this.finishRound(survivors[0]&&survivors[0].playerId||null);return this.snapshot();}
   this.turnIndex=nextActiveTurn(this.turnIndex,this.pens.map(p=>({eliminated:!!p.f})));
   this.phase="aim";this.elapsed=0;this.still=0;
  }
  if(this.tickNo%3===0)this.onUpdate(this.snapshot());
  return this.snapshot();
 }
 abort(){
  if(this.status!=="active")return;
  this.status="aborted";this.phase="aborted";this.stop();
  this.onAbort({matchId:this.matchId,reason:"ALL_PLAYERS_DISCONNECTED"});
 }
 finishRound(winnerId){
  if(winnerId)this.scores[winnerId]=(this.scores[winnerId]||0)+1;
  if(winnerId&&this.scores[winnerId]>=TARGET_SCORE){
   this.status="completed";this.phase="completed";this.stop();
   const result={matchId:this.matchId,winnerId,scores:{...this.scores},round:this.round};
   this.onComplete(result);return;
  }
  this.phase="round-break";this.breakAt=this.now();
 }
 advanceBreak(){
  if(this.phase!=="round-break")return;
  if(this.now()-this.breakAt>=1200)this.resetRound(true);
 }
 snapshot(){
  return {matchId:this.matchId,mode:this.mode,status:this.status,phase:this.phase,round:this.round,targetScore:TARGET_SCORE,turnPlayerId:this.players[this.turnIndex]&&this.players[this.turnIndex].id,scores:{...this.scores},arena:this.arena,players:this.players.map(p=>({id:p.id,name:p.name,penId:p.penId,mass:p.mass,power:p.power})),turnIndex:this.turnIndex,still:this.still,elapsed:this.elapsed,forfeited:[...this.forfeited],pens:this.pens.map(p=>({playerId:p.playerId,x:p.x,z:p.z,a:p.a,vx:p.vx,vz:p.vz,w:p.w,y:p.y,vy:p.vy,tilt:p.tilt,eliminated:!!p.f})),serverTick:this.tickNo};
 }
}
module.exports={MatchRuntime,DISCONNECT_GRACE_MS,TARGET_SCORE};
