"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {MatchRuntime,DISCONNECT_GRACE_MS}=require("../server/match-runtime.js");
function roster(n){return Array.from({length:n},(_,i)=>({id:"p"+i,name:"P"+i,mass:1,power:3.2}));}
test("server runtime creates duel and FFA states for 2–10 players",()=>{for(let n=2;n<=10;n++){const mode=n===2?"duel":"ffa",m=new MatchRuntime({matchId:"m"+n,players:roster(n),mode});assert.equal(m.snapshot().pens.length,n);assert.equal(m.snapshot().arena.positions.length,n);}});
test("server accepts only active player's bounded flick intent",()=>{const m=new MatchRuntime({matchId:"m",players:roster(3),mode:"ffa"});assert.throws(()=>m.flick("p1",{offset:0,dx:1,dz:0}),/NOT_YOUR_TURN/);assert.throws(()=>m.flick("p0",{offset:2,dx:1,dz:0}),/INPUT_OUT_OF_BOUNDS/);assert.equal(m.flick("p0",{offset:.2,dx:1,dz:0}).phase,"moving");});
test("server advances physics without accepting client-authored positions",()=>{const m=new MatchRuntime({matchId:"m",players:roster(2),mode:"duel"});m.flick("p0",{offset:0,dx:1,dz:0});for(let i=0;i<30;i++)m.advance(1/60);assert.ok(m.snapshot().pens.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));assert.equal(m.snapshot().pens.some(p=>"clientX" in p),false);});
test("disconnect grace period is fixed and reconnect clears it",()=>{let now=1000;const m=new MatchRuntime({matchId:"m",players:roster(2),mode:"duel",now:()=>now});m.setConnected("p1",false);assert.equal(m.disconnects.get("p1"),1000);m.setConnected("p1",true);assert.equal(m.disconnects.has("p1"),false);assert.equal(DISCONNECT_GRACE_MS,30000);});
test("match completion requires server-side score target",()=>{const m=new MatchRuntime({matchId:"m",players:roster(2),mode:"duel"});let result;m.onComplete=x=>result=x;m.finishRound("p0");m.finishRound("p0");assert.equal(m.status,"active");m.finishRound("p0");assert.equal(m.status,"completed");assert.equal(result.winnerId,"p0");});

test("10-player server simulation remains finite under repeated physics ticks",()=>{const m=new MatchRuntime({matchId:"stress-10",players:roster(10),mode:"ffa"});m.flick("p0",{offset:.35,dx:1.2,dz:.8});for(let i=0;i<180;i++)m.advance(1/60);const state=m.snapshot();assert.equal(state.pens.length,10);assert.ok(state.pens.every(p=>[p.x,p.z,p.a,p.vx,p.vz,p.w].every(Number.isFinite)));});
test("expired disconnect remains eliminated after the next round reset",()=>{let now=1000;const m=new MatchRuntime({matchId:"reconnect",players:roster(3),mode:"ffa",now:()=>now});m.setConnected("p2",false);now+=DISCONNECT_GRACE_MS+1;m.advance();assert.equal(m.pens[2].f,1);m.finishRound("p0");now+=1201;m.advance();assert.equal(m.pens[2].f,1);assert.notEqual(m.snapshot().turnPlayerId,"p2");});
test("all disconnected participants abort instead of looping empty rounds",()=>{let now=1000;const m=new MatchRuntime({matchId:"all-offline",players:roster(2),mode:"duel",now:()=>now});m.setConnected("p0",false);m.setConnected("p1",false);now+=DISCONNECT_GRACE_MS+1;m.advance();assert.equal(m.status,"aborted");});

test("authoritative match snapshots restore physics state and reconnect grace",()=>{
 let now=5000;
 const original=new MatchRuntime({matchId:"recover-me",players:roster(3),mode:"ffa",now:()=>now});
 original.flick("p0",{offset:.3,dx:1.1,dz:.4});
 for(let i=0;i<18;i++)original.advance(1/60);
 original.forfeited.add("p2");
 const saved=original.snapshot();
 const restored=new MatchRuntime({matchId:"recover-me",players:roster(3),mode:"ffa",now:()=>now,initialSnapshot:saved});
 assert.equal(restored.phase,saved.phase);
 assert.deepEqual(restored.snapshot().pens.map(p=>[p.x,p.z,p.vx,p.vz]),saved.pens.map(p=>[p.x,p.z,p.vx,p.vz]));
 assert.ok(restored.disconnects.has("p0"));
 assert.ok(restored.disconnects.has("p1"));
 assert.equal(restored.forfeited.has("p2"),true);
 restored.setConnected("p0",true);
 assert.equal(restored.disconnects.has("p0"),false);
});

test("selected pen identity and server balance stats are included in match snapshots",()=>{
 const m=new MatchRuntime({matchId:"pen-stats",players:[{id:"p0",name:"A",penId:"crystal-ballpoint",mass:1,power:3.2},{id:"p1",name:"B",penId:"mechanical-pencil",mass:.7,power:3.9}],mode:"duel"});
 const snapshot=m.snapshot();
 assert.equal(snapshot.players[0].penId,"crystal-ballpoint");
 assert.equal(snapshot.players[1].penId,"mechanical-pencil");
 assert.equal(snapshot.players[1].mass,.7);
 assert.equal(snapshot.players[1].power,3.9);
});
