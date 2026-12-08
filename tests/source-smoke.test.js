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
  for(const path of ["server/index.js","server/session.js","server/match-runtime.js","server/migrate.js","platform/online-client.js","platform/discord-activity.js","platform/pen-platform.js"]){
    const source=fs.readFileSync(path,"utf8");
    assert.doesNotThrow(()=>new vm.Script(source,{filename:path}),path+" must parse");
  }
});

test("platform bridge is loaded by web and Android builds without replacing the UI",()=>{
  assert.match(html,/<script src="platform\/pen-platform\.js"><\/script>/);
  const workflow=fs.readFileSync(".github/workflows/android.yml","utf8");
  assert.match(workflow,/cp platform\/pen-platform\.js www\/platform\/pen-platform\.js/);
});
test("ordered database migrations include account deletion support",()=>{
  const dir="server/migrations";
  const files=fs.readdirSync(dir).filter(name=>/^\d{3}_[a-z0-9_-]+\.sql$/i.test(name)).sort();
  assert.deepEqual(files,[
    "001_initial_schema.sql",
    "002_seed_pen_catalog.sql",
    "003_rooms_and_matchmaking.sql",
    "004_account_deletion.sql",
    "005_selected_pen_stats.sql",
    "006_match_pen_snapshots.sql"
  ]);
});

test("online renderer consumes server snapshots and routes flicks to the server",()=>{
  assert.match(html,/window\.PEN_GAME_ONLINE=Object\.freeze/);
  assert.match(html,/async initialize\(options=\{\}\)/);
  assert.match(html,/onlineClient\.flick\(onlineMatchId/);
  assert.match(html,/snapshot\.turnPlayerId/);
});
