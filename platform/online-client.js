// Online API/WebSocket adapter. Session credentials remain in memory only.
(function(root){
"use strict";
function create({apiOrigin,session=()=>root.PEN_DISCORD_SESSION,onEvent=()=>{},onClose=()=>{}}={}){
 let socket=null,sequence=0,connectPromise=null;
 const origin=String(apiOrigin||root.PEN_FIGHT_API_ORIGIN||(root.location&&root.location.origin)||"").replace(/\/$/,"");
 function token(){const s=session();if(!s||!s.sessionToken)throw new Error("AUTH_REQUIRED");return s.sessionToken;}
 async function request(path,{method="GET",body}={}){
  if(!origin)throw new Error("API_ORIGIN_NOT_CONFIGURED");
  const response=await root.fetch(origin+path,{method,headers:{"Authorization":"Bearer "+token(),"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),credentials:"omit"});
  const data=await response.json().catch(()=>({error:"INVALID_RESPONSE"}));
  if(!response.ok)throw new Error(data.error||"API_REQUEST_FAILED");
  return data;
 }
 function connect(){
  if(!origin)throw new Error("API_ORIGIN_NOT_CONFIGURED");
  if(socket&&socket.readyState===root.WebSocket.OPEN)return Promise.resolve();
  if(connectPromise)return connectPromise;
  const u=new root.URL(origin);u.protocol=u.protocol==="https:"?"wss:":"ws:";u.pathname="/ws";u.search="";
  const current=new root.WebSocket(u.toString());socket=current;
  connectPromise=new Promise((resolve,reject)=>{
   let settled=false;
   const fail=error=>{
    if(settled)return;settled=true;connectPromise=null;
    try{current.close();}catch{}
    reject(error);
   };
   const timeout=setTimeout(()=>fail(new Error("WS_AUTH_TIMEOUT")),8000);
   current.addEventListener("open",()=>{
    try{current.send(JSON.stringify({type:"auth",token:token()}));}
    catch(error){fail(error);}
   },{once:true});
   current.addEventListener("message",event=>{
    let msg;try{msg=JSON.parse(event.data);}catch{return;}
    if(msg.type==="session.ready"&&!settled){settled=true;clearTimeout(timeout);connectPromise=null;resolve();}
    else if(msg.type==="error"&&!settled){fail(new Error(msg.code||"WS_AUTH_FAILED"));}
    try{onEvent(msg);}catch{}
   });
   current.addEventListener("error",()=>fail(new Error("WS_CONNECTION_FAILED")),{once:true});
   current.addEventListener("close",event=>{
    clearTimeout(timeout);
    if(!settled)fail(new Error("WS_CLOSED_BEFORE_AUTH"));
    if(socket===current)socket=null;
    try{onClose(event);}catch{}
   });
  });
  return connectPromise;
 }
 function send(type,data={}){
  if(!socket||socket.readyState!==root.WebSocket.OPEN)throw new Error("WS_NOT_CONNECTED");
  socket.send(JSON.stringify({type,...data}));
 }
 const roomPath=id=>"/v1/rooms/"+encodeURIComponent(id);
 return Object.freeze({
  request,connect,
  createRoom:settings=>request("/v1/rooms",{method:"POST",body:settings}),
  joinRoom:inviteCode=>request("/v1/rooms/join",{method:"POST",body:{inviteCode}}),
  roomState:id=>request(roomPath(id)),
  setReady:(id,ready)=>request(roomPath(id)+"/ready",{method:"POST",body:{ready:!!ready}}),
  updateRoomSettings:(id,settings)=>request(roomPath(id)+"/settings",{method:"POST",body:settings}),
  startRoom:id=>request(roomPath(id)+"/start",{method:"POST",body:{}}),
  leaveRoom:id=>request(roomPath(id)+"/leave",{method:"POST",body:{}}),
  rotateInvite:id=>request(roomPath(id)+"/invite/rotate",{method:"POST",body:{}}),
  reconnectRoom:id=>request(roomPath(id)+"/reconnect",{method:"POST",body:{}}),
  queue:mode=>request("/v1/matchmaking/join",{method:"POST",body:{mode}}),
  leaveQueue:()=>request("/v1/matchmaking/leave",{method:"POST",body:{}}),
  profile:()=>request("/v1/me"),
  selectPen:penId=>request("/v1/me/pen",{method:"POST",body:{penId}}),
  matchHistory:limit=>request("/v1/me/matches?limit="+encodeURIComponent(limit||20)),
  getPens:()=>request("/v1/pens"),
  deleteAccount:()=>request("/v1/me/delete",{method:"POST",body:{}}),
  subscribeRoom:id=>send("room.subscribe",{roomId:id}),
  subscribeMatch:id=>send("match.subscribe",{matchId:id}),
  setReadyLive:ready=>send("room.ready",{ready:!!ready}),
  flick:(matchId,offset,dx,dz)=>send("match.input",{matchId,sequence:++sequence,offset,dx,dz}),
  close:()=>{if(socket)socket.close();socket=null;connectPromise=null;}
 });
}
root.PEN_ONLINE_CLIENT=Object.freeze({create});
})(typeof window!=="undefined"?window:globalThis);
