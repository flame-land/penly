// Local profile/statistics store. Server persistence will replace this adapter for online accounts.
(function(){
  const STORAGE_KEY="pf_profiles";
  const HISTORY_LIMIT=25;
  const makeProfile=(id,name)=>({
    id, displayName:name, matchesPlayed:0, wins:0, losses:0,
    roundWins:0, roundLosses:0, currentWinStreak:0, bestWinStreak:0,
    history:[], createdAt:Date.now(), updatedAt:Date.now()
  });
  function readAll(){
    try{
      const raw=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}");
      return raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};
    }catch(e){return {};}
  }
  function get(id,name){
    const all=readAll();
    const p=all[id];
    if(!p||typeof p!=="object")return makeProfile(id,name||id);
    return {
      ...makeProfile(id,name||p.displayName||id),...p,id,
      displayName:name||p.displayName||id,
      history:Array.isArray(p.history)?p.history.slice(0,HISTORY_LIMIT):[]
    };
  }
  function recordMatch({playerId,displayName,result,opponent,mode,scoreFor,scoreAgainst,at}){
    if(typeof playerId!=="string"||!playerId)return null;
    if(result!=="win"&&result!=="loss")return null;
    const all=readAll(),p=get(playerId,displayName);
    p.matchesPlayed++;
    if(result==="win"){p.wins++;p.currentWinStreak++;p.bestWinStreak=Math.max(p.bestWinStreak,p.currentWinStreak);}
    else{p.losses++;p.currentWinStreak=0;}
    p.roundWins+=Math.max(0,Number(scoreFor)||0);
    p.roundLosses+=Math.max(0,Number(scoreAgainst)||0);
    p.updatedAt=Number(at)||Date.now();
    p.history.unshift({
      at:p.updatedAt,mode:String(mode||"unknown"),result,
      opponent:String(opponent||"Unknown"),
      scoreFor:Math.max(0,Number(scoreFor)||0),
      scoreAgainst:Math.max(0,Number(scoreAgainst)||0)
    });
    p.history=p.history.slice(0,HISTORY_LIMIT);
    all[playerId]=p;
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(all));}catch(e){return null;}
    return p;
  }
  window.PEN_PROFILES=Object.freeze({get,recordMatch,historyLimit:HISTORY_LIMIT});
})();
