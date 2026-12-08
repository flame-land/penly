const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const html=fs.readFileSync("index.html","utf8");
test("inline game scripts parse",()=>{
  const scripts=[...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length>0,"expected at least one inline script");
  for(const [i,m] of scripts.entries()){
    const filename="index-inline-"+i+".js";
    try{new vm.Script(m[1],{filename});}catch(error){throw new Error(filename+": "+error.stack);}
  }
});
test("all local browser modules referenced by the page exist",()=>{
  const refs=[...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]).filter(p=>!/^https?:/i.test(p));
  assert.ok(refs.length>0);
  for(const path of refs)assert.ok(fs.existsSync(path),"missing local script: "+path);
});
test("device capability profile is wired into renderer setup",()=>{
  assert.match(html,/platform\/device-compat\.js/);
  assert.match(html,/PEN_DEVICE_COMPAT\.detect\(\)/);
  assert.match(html,/ren\.setPixelRatio\(deviceProfile\.renderer\.pixelRatio\)/);
});

test("server runtime and authentication source parse",()=>{
  for(const path of ["server/index.js","server/session.js","server/match-runtime.js","platform/online-client.js","platform/discord-activity.js"]){
    const source=fs.readFileSync(path,"utf8");
    assert.doesNotThrow(()=>new vm.Script(source,{filename:path}),path+" must parse");
  }
});
