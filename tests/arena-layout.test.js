const test=require("node:test");
const assert=require("node:assert/strict");
const {getArenaSpec}=require("../shared/arena-layout.js");
test("arena tiers preserve original duel dimensions",()=>{assert.deepEqual([getArenaSpec(2).width,getArenaSpec(2).depth],[7,11]);});
test("all supported player counts get one valid spawn per player",()=>{for(let n=2;n<=10;n++){const a=getArenaSpec(n);assert.equal(a.positions.length,n);assert.ok(a.width>=7&&a.depth>=10);for(const p of a.positions){assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.rotation));assert.ok(Math.abs(p.x)<a.width/2&&Math.abs(p.z)<a.depth/2);}}});
test("invalid player counts are rejected",()=>{for(const n of [0,1,11,2.5])assert.throws(()=>getArenaSpec(n));});
test("arena grows by player tiers without scaling pens",()=>{assert.ok(getArenaSpec(4).width>getArenaSpec(2).width);assert.ok(getArenaSpec(10).depth>getArenaSpec(6).depth);});
