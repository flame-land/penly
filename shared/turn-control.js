// Platform-neutral turn and elimination helpers shared by local and online clients.
(function(root){
"use strict";
function nextTurnIndex(current,count){
 if(!Number.isInteger(count)||count<1)throw new Error("count must be a positive integer");
 if(!Number.isInteger(current)||current<0||current>=count)throw new Error("current turn is out of range");
 return (current+1)%count;
}
function nextActiveTurn(current,players){
 if(!Array.isArray(players)||!players.length)throw new Error("players are required");
 for(let offset=1;offset<=players.length;offset++){
  const index=(current+offset)%players.length;
  if(!players[index].eliminated)return index;
 }
 return -1;
}
function firstTurnIndex(count,random=Math.random){
 if(!Number.isInteger(count)||count<1)throw new Error("count must be a positive integer");
 const value=Number(random());
 if(!Number.isFinite(value)||value<0||value>=1)throw new Error("random source must return a value in [0, 1)");
 return Math.floor(value*count);
}
function resolveKnockout(players){
 if(!Array.isArray(players)||players.length<2)throw new Error("at least two players are required");
 const survivors=players.filter(p=>!p.eliminated);
 if(survivors.length===1)return Object.freeze({status:"winner",winnerId:survivors[0].id});
 if(survivors.length===0)return Object.freeze({status:"draw",winnerId:null});
 return Object.freeze({status:"continue",winnerId:null});
}
root.PEN_TURN_CONTROL=Object.freeze({nextTurnIndex,nextActiveTurn,firstTurnIndex,resolveKnockout});
if(typeof module!=="undefined"&&module.exports)module.exports=root.PEN_TURN_CONTROL;
})(typeof window!=="undefined"?window:globalThis);
