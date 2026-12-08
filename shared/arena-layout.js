// Adaptive table dimensions and spawn positions. Pen dimensions/physics are not scaled.
(function(root){
  "use strict";
  const TIERS=[
    {min:2,max:2,name:"duel",width:7,depth:11},
    {min:3,max:4,name:"compact-square",width:10,depth:10},
    {min:5,max:6,name:"medium",width:13,depth:14},
    {min:7,max:8,name:"large",width:16,depth:17},
    {min:9,max:10,name:"extra-large",width:19,depth:20}
  ];
  function getArenaSpec(playerCount){
    if(!Number.isInteger(playerCount)||playerCount<2||playerCount>10)throw new Error("playerCount must be an integer from 2 to 10");
    const tier=TIERS.find(t=>playerCount>=t.min&&playerCount<=t.max);
    const positions=[];
    if(playerCount===2){
      positions.push({x:0,z:-tier.depth*.32,rotation:Math.PI/2});
      positions.push({x:0,z:tier.depth*.32,rotation:-Math.PI/2});
    }else{
      const rx=tier.width*.34,rz=tier.depth*.34;
      for(let i=0;i<playerCount;i++){
        const a=-Math.PI/2+(Math.PI*2*i/playerCount);
        const x=Math.cos(a)*rx,z=Math.sin(a)*rz;
        positions.push({x,z,rotation:Math.atan2(-z,-x)});
      }
    }
    return Object.freeze({playerCount,tier:tier.name,width:tier.width,depth:tier.depth,
      positions:Object.freeze(positions.map(p=>Object.freeze(p)))});
  }
  const api=Object.freeze({getArenaSpec});
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.PEN_ARENA_LAYOUT=api;
})(typeof window!=="undefined"?window:globalThis);
