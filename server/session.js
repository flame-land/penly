"use strict";
const crypto=require("node:crypto");
function fail(code){const e=new Error(code);e.status=401;e.code=code;throw e;}
function signSession(payload,secret){
 if(typeof secret!=="string"||secret.length<32)throw new Error("SESSION_SIGNING_KEY must be at least 32 characters");
 const body=Buffer.from(JSON.stringify(payload)).toString("base64url");
 const signature=crypto.createHmac("sha256",secret).update(body).digest("base64url");
 return body+"."+signature;
}
function verifySession(token,secret,now=Math.floor(Date.now()/1000)){
 if(typeof secret!=="string"||secret.length<32||typeof token!=="string")fail("UNAUTHORIZED");
 const parts=token.split(".");if(parts.length!==2)fail("UNAUTHORIZED");
 const [body,signature]=parts;if(!body||!signature)fail("UNAUTHORIZED");
 const expected=crypto.createHmac("sha256",secret).update(body).digest();
 let actual;try{actual=Buffer.from(signature,"base64url");}catch{fail("UNAUTHORIZED");}
 if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected))fail("UNAUTHORIZED");
 let payload;try{payload=JSON.parse(Buffer.from(body,"base64url").toString("utf8"));}catch{fail("UNAUTHORIZED");}
 if(!payload||typeof payload.playerId!=="string"||!payload.playerId||!Number.isInteger(payload.exp)||payload.exp<=now)fail("SESSION_EXPIRED");
 return payload;
}
module.exports={signSession,verifySession};
