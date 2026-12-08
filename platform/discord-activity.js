// Discord Activity bootstrap boundary.
// The production bundle must provide PEN_DISCORD_SDK_FACTORY from the official
// @discord/embedded-app-sdk package. No OAuth token or client secret is stored here.
(function(root){
"use strict";
async function initialize(config){
 const cfg=config||root.PEN_DISCORD_CONFIG||{};
 if(!cfg.applicationId)return Object.freeze({status:"not-configured",reason:"Set PEN_DISCORD_CONFIG.applicationId."});
 if(typeof root.PEN_DISCORD_SDK_FACTORY!=="function")return Object.freeze({status:"sdk-not-bundled",reason:"Bundle the official @discord/embedded-app-sdk and provide PEN_DISCORD_SDK_FACTORY."});
 const sdk=root.PEN_DISCORD_SDK_FACTORY(cfg.applicationId);
 await sdk.ready();
 const {code}=await sdk.commands.authorize({
  client_id:cfg.applicationId,response_type:"code",state:makeState(),prompt:"none",scope:["identify"]
 });
 if(!code)throw new Error("Discord authorization did not return a code.");
 const apiOrigin=String(cfg.apiOrigin||root.PEN_FIGHT_API_ORIGIN||(root.location&&root.location.origin)||"").replace(/\/$/,"");
 if(!apiOrigin)throw new Error("API_ORIGIN_NOT_CONFIGURED");
 const tokenUrl=cfg.tokenEndpoint||new URL("/api/discord/token",apiOrigin).toString();
 const response=await fetch(tokenUrl,{
  method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",
  body:JSON.stringify({code})
 });
 if(!response.ok)throw new Error("Discord token exchange failed ("+response.status+").");
 const payload=await response.json();
 if(!payload||typeof payload.access_token!=="string"||!payload.access_token||typeof payload.session_token!=="string"||!payload.session_token||!payload.player||typeof payload.player.id!=="string"||!payload.player.id)throw new Error("Token endpoint returned incomplete authentication material.");
 const auth=await sdk.commands.authenticate({access_token:payload.access_token});
 if(!auth||!auth.user||!auth.user.id||String(auth.user.id)!==String(payload.discordUserId))throw new Error("Discord authentication identity did not match the backend-verified user.");
 // Do not persist the Discord access token in localStorage or expose it to game saves.
 const session=Object.freeze({playerId:String(payload.player&&payload.player.id||""),user:Object.freeze({id:String(auth.user.id),username:String(auth.user.username||"Player"),avatar:auth.user.avatar||null}),scopes:Array.isArray(auth.scopes)?auth.scopes.slice():[],sessionToken:payload.session_token,expiresIn:Number(payload.expiresIn)||7200});
 root.PEN_DISCORD_SESSION=session;
 return Object.freeze({status:"authenticated",session,sdk});
}
function makeState(){
 const bytes=new Uint8Array(24);
 if(!root.crypto||typeof root.crypto.getRandomValues!=="function")throw new Error("Secure random generation is unavailable.");
 root.crypto.getRandomValues(bytes);
 return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
}
root.PEN_DISCORD_ACTIVITY=Object.freeze({initialize});
})(typeof window!=="undefined"?window:globalThis);
