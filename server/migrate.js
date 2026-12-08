"use strict";
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {Pool}=require("pg");

async function migrate(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL is required");
 const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSLMODE==="require"?{rejectUnauthorized:true}:undefined,max:1});
 const client=await pool.connect();
 try{
  await client.query("SELECT pg_advisory_lock($1::bigint)",[73492106]);
  await client.query("CREATE TABLE IF NOT EXISTS schema_migrations(version VARCHAR(32) PRIMARY KEY, name VARCHAR(255) NOT NULL, checksum CHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
  const dir=path.join(__dirname,"migrations");
  const files=fs.readdirSync(dir).filter(name=>/^\d{3}_[a-z0-9_-]+\.sql$/i.test(name)).sort();
  if(!files.length)throw new Error("No SQL migrations found");
  for(const name of files){
   const version=name.slice(0,3),sql=fs.readFileSync(path.join(dir,name),"utf8"),checksum=crypto.createHash("sha256").update(sql).digest("hex");
   const prior=await client.query("SELECT name,checksum FROM schema_migrations WHERE version=$1",[version]);
   if(prior.rowCount){
    if(prior.rows[0].name!==name||prior.rows[0].checksum!==checksum)throw new Error("Applied migration changed: "+name);
    continue;
   }
   await client.query("BEGIN");
   try{
    await client.query(sql);
    await client.query("INSERT INTO schema_migrations(version,name,checksum) VALUES($1,$2,$3)",[version,name,checksum]);
    await client.query("COMMIT");
    process.stdout.write("Applied "+name+"\n");
   }catch(error){await client.query("ROLLBACK");throw error;}
  }
  process.stdout.write("Database schema is current.\n");
 }finally{
  try{await client.query("SELECT pg_advisory_unlock($1::bigint)",[73492106]);}catch{}
  client.release();await pool.end();
 }
}
if(require.main===module)migrate().catch(error=>{process.stderr.write("Migration failed: "+error.message+"\n");process.exitCode=1;});
module.exports={migrate};
