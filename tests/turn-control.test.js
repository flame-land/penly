const test=require("node:test");
const assert=require("node:assert/strict");
const turns=require("../shared/turn-control.js");
test("turn order wraps across any supported player count",()=>{for(let n=2;n<=10;n++){let i=0;const order=[];for(let k=0;k<n;k++){order.push(i);i=turns.nextTurnIndex(i,n);}assert.deepEqual(order,Array.from({length:n},(_,k)=>k));assert.equal(i,0);}});
test("next active turn skips eliminated seats",()=>{assert.equal(turns.nextActiveTurn(0,[{eliminated:false},{eliminated:true},{eliminated:false}]),2);assert.equal(turns.nextActiveTurn(2,[{eliminated:false},{eliminated:true},{eliminated:true}]),0);assert.equal(turns.nextActiveTurn(0,[{eliminated:true},{eliminated:true}]),-1);});
test("first turn selection validates and covers player range",()=>{assert.equal(turns.firstTurnIndex(10,()=>.91),9);assert.throws(()=>turns.firstTurnIndex(2,()=>1));});
test("knockout outcome waits until one survivor remains",()=>{assert.deepEqual(turns.resolveKnockout([{id:"a",eliminated:true},{id:"b",eliminated:false},{id:"c",eliminated:false}]),{status:"continue",winnerId:null});assert.deepEqual(turns.resolveKnockout([{id:"a",eliminated:true},{id:"b",eliminated:false}]),{status:"winner",winnerId:"b"});assert.deepEqual(turns.resolveKnockout([{id:"a",eliminated:true},{id:"b",eliminated:true}]),{status:"draw",winnerId:null});});
