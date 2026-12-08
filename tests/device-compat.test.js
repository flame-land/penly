const test=require("node:test");
const assert=require("node:assert/strict");
const {getDeviceProfile}=require("../platform/device-compat.js");
test("unsupported WebGL is reported without crashing",()=>{const p=getDeviceProfile({width:400,height:800,webgl:false});assert.equal(p.supported,false);assert.equal(p.qualityTier,"unsupported");});
test("small/touch devices get conservative render settings",()=>{const p=getDeviceProfile({width:360,height:780,devicePixelRatio:3,maxTouchPoints:5,webgl:true});assert.equal(p.input.touch,true);assert.equal(p.renderer.pixelRatio,1);assert.equal(p.renderer.antialias,false);});
test("high resolution devices are capped at 1.5 pixel ratio",()=>{const p=getDeviceProfile({width:2560,height:1600,devicePixelRatio:3,webgl:true});assert.equal(p.qualityTier,"high");assert.equal(p.renderer.pixelRatio,1.5);});
test("profile does not expose device identifiers",()=>{const p=getDeviceProfile({width:1,height:1,webgl:true});assert.equal("userAgent" in p,false);assert.equal("deviceId" in p,false);});
