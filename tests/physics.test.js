const test=require("node:test");
const assert=require("node:assert/strict");
const physics=require("../physics/pen-physics.js");
function pen(x,vx=0){return {x,z:0,a:0,vx,vz:0,w:0,y:0,vy:0,tilt:0,f:0,th:0,im:1,iI:1,offs:[-.5,0,.5],r:.2};}
function engine(pens){let shake=0;const hits=[];const api=physics.create({getPens:()=>pens,getBounds:()=>({TW:7,TD:11,FY:-5.2}),getShake:()=>shake,setShake:v=>{shake=v;},onHit:(...v)=>hits.push(v),sfx:()=>{}});return {api,hits};}
test("extracted step preserves free-motion damping for a two-pen baseline",()=>{const a=pen(0,2),b=pen(3);const {api}=engine([a,b]);api.step(.01);assert.ok(Math.abs(a.vx-(2*Math.exp(-1.3*.01)-.6*.01))<1e-10);assert.equal(b.vx,0);});
test("collision solver resolves a two-pen overlap",()=>{const a=pen(-.1,1),b=pen(.1,-1);const {api,hits}=engine([a,b]);api.collide(a,b);assert.ok(a.x<b.x);assert.ok(hits.length>0);});
test("simulation checks all unique active pairs for three or more pens",()=>{const a=pen(-.15,1),b=pen(0),c=pen(.15,-1);const {api,hits}=engine([a,b,c]);api.step(.001);assert.ok(a.x<b.x&&b.x<c.x);assert.ok(hits.length>0);});
test("fallen pens are excluded from further collisions",()=>{const a=pen(0,1),b=pen(.1,-1);a.f=1;const {api,hits}=engine([a,b]);api.step(.001);assert.equal(hits.length,0);});
test("non-finite states are safely reset",()=>{const a=pen(0);a.x=NaN;const {api}=engine([a]);api.step(.001);assert.ok(Number.isFinite(a.x));});
