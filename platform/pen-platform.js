// Platform bridge: exposes Discord authentication and online services without owning screen/UI design.
(function(root){
"use strict";
function createOnlineClient(options){
 if(!root.PEN_ONLINE_CLIENT||typeof root.PEN_ONLINE_CLIENT.create!=="function")throw new Error("ONLINE_CLIENT_NOT_LOADED");
 const cfg=options||{},apiOrigin=cfg.apiOrigin||root.PEN_FIGHT_API_ORIGIN||(root.location&&root.location.origin)||"";
 return root.PEN_ONLINE_CLIENT.create({apiOrigin,session:()=>root.PEN_DISCORD_SESSION,onEvent:cfg.onEvent||(()=>{}),onClose:cfg.onClose||(()=>{})});
}
async function initialize(options){
 const cfg=Object.assign({},root.PEN_DISCORD_CONFIG||{},options||{});
 if(!root.PEN_DISCORD_ACTIVITY)return Object.freeze({status:"activity-adapter-missing"});
 const auth=await root.PEN_DISCORD_ACTIVITY.initialize(cfg);
 if(auth.status!=="authenticated")return auth;
 const online=createOnlineClient({apiOrigin:cfg.apiOrigin,onEvent:cfg.onEvent,onClose:cfg.onClose});
 const platform=Object.freeze({status:"authenticated",session:auth.session,sdk:auth.sdk,online});
 root.PEN_PLATFORM_SESSION=platform;
 return platform;
}
root.PEN_PLATFORM=Object.freeze({initialize,createOnlineClient,getSession:()=>root.PEN_DISCORD_SESSION||null});
})(typeof window!=="undefined"?window:globalThis);
