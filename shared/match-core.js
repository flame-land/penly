// Platform-neutral match state and FFA rules. No DOM, renderer, storage, or network dependencies.
(function(root){
  "use strict";
  const MIN_PLAYERS=2, MAX_PLAYERS=10;
  function assert(condition,message){if(!condition)throw new Error(message);}
  function normalizePlayers(players){
    assert(Array.isArray(players),"players must be an array");
    assert(players.length>=MIN_PLAYERS&&players.length<=MAX_PLAYERS,"matches require 2–10 players");
    const seen=new Set();
    return players.map((p,index)=>{
      const id=typeof p==="string"?p:p&&p.id;
      assert(typeof id==="string"&&id.trim(),"each player needs a non-empty id");
      assert(!seen.has(id),"player ids must be unique");
      seen.add(id);
      return Object.freeze({id,name:typeof p==="object"&&p.name?String(p.name):"Player "+(index+1)});
    });
  }
  function createMatch({players,mode,targetScore=3,firstTurnIndex=0,rulesetVersion=1}){
    const roster=normalizePlayers(players);
    const selectedMode=mode|| (roster.length===2?"duel":"ffa");
    assert(selectedMode==="duel"||selectedMode==="ffa","mode must be duel or ffa");
    assert(selectedMode!=="duel"||roster.length===2,"duel requires exactly 2 players");
    assert(selectedMode!=="ffa"||roster.length>=3,"ffa requires 3–10 players");
    assert(Number.isInteger(targetScore)&&targetScore>0,"targetScore must be a positive integer");
    assert(Number.isInteger(firstTurnIndex)&&firstTurnIndex>=0&&firstTurnIndex<roster.length,"firstTurnIndex is out of range");
    assert(Number.isInteger(rulesetVersion)&&rulesetVersion>0,"rulesetVersion must be positive");
    return Object.freeze({
      mode:selectedMode,players:roster,targetScore,rulesetVersion,round:1,
      turnIndex:firstTurnIndex,scores:Object.freeze(Object.fromEntries(roster.map(p=>[p.id,0]))),
      status:"active",winnerId:null,version:1
    });
  }
  function nextTurn(state){
    assert(state&&state.status==="active","match is not active");
    return Object.freeze({...state,turnIndex:(state.turnIndex+1)%state.players.length});
  }
  function recordRound(state,{winnerId=null,simultaneousKnockout=false}={}){
    assert(state&&state.status==="active","match is not active");
    if(simultaneousKnockout||winnerId===null){
      return Object.freeze({...state,round:state.round+1,turnIndex:(state.turnIndex+1)%state.players.length});
    }
    assert(Object.prototype.hasOwnProperty.call(state.scores,winnerId),"round winner is not in this match");
    const scores={...state.scores};scores[winnerId]++;
    const completed=scores[winnerId]>=state.targetScore;
    return Object.freeze({...state,scores:Object.freeze(scores),round:state.round+1,
      turnIndex:(state.turnIndex+1)%state.players.length,status:completed?"completed":"active",
      winnerId:completed?winnerId:null});
  }
  function getStanding(state){
    return state.players.map(p=>({id:p.id,name:p.name,score:state.scores[p.id]}))
      .sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
  }
  const api=Object.freeze({MIN_PLAYERS,MAX_PLAYERS,createMatch,nextTurn,recordRound,getStanding});
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.PEN_MATCH_CORE=api;
})(typeof window!=="undefined"?window:globalThis);
