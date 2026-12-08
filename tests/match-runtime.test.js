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
