"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {signSession,verifySession}=require("../server/session.js");
const secret="test-secret-which-is-longer-than-thirty-two-characters";
test("signed session round-trips a player identity and expiry",()=>{const token=signSession({playerId:"player-1",discordUserId:"12345678901234567",exp:2000},secret);assert.equal(verifySession(token,secret,1000).playerId,"player-1");});
test("session signature tampering is rejected",()=>{const token=signSession({playerId:"p",exp:2000},secret);const changed=token.slice(0,-1)+(token.endsWith("a")?"b":"a");assert.throws(()=>verifySession(changed,secret,1000),/UNAUTHORIZED/);});
test("expired and malformed sessions are rejected",()=>{const token=signSession({playerId:"p",exp:1000},secret);assert.throws(()=>verifySession(token,secret,1000),/SESSION_EXPIRED/);assert.throws(()=>verifySession("garbage",secret),/UNAUTHORIZED/);});
test("weak signing keys are rejected",()=>{assert.throws(()=>signSession({playerId:"p",exp:2000},"short"),/32 characters/);});
