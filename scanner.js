"use strict";
// Source availability monitor. It checks registered sources only; it does not
// fabricate tasks or submit applications. Parsing requires a source-specific adapter.
const {Pool}=require("pg");
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},max:2});
async function main(){
 const {rows}=await pool.query("SELECT * FROM opportunity_sources WHERE enabled=true ORDER BY id");
 let ok=0,failed=0;
 for(const source of rows){
  const started=await pool.query("INSERT INTO scan_runs(source_id,status) VALUES($1,'running') RETURNING id",[source.id]);
  const runId=started.rows[0].id;
  try{
   const response=await fetch(source.base_url,{redirect:"follow",signal:AbortSignal.timeout(15000),headers:{"user-agent":"DEKAL-PILOT-source-monitor/1.0 (+source verification)"}});
   const contentType=response.headers.get("content-type")||"";
   const status=response.status>=200&&response.status<400?"success":"failed";
   await pool.query("UPDATE opportunity_sources SET last_scanned_at=now(),last_scan_status=$2,updated_at=now() WHERE id=$1",[source.id,status]);
   await pool.query("UPDATE scan_runs SET finished_at=now(),status=$2,notes=$3 WHERE id=$1",[runId,status,JSON.stringify({http_status:response.status,content_type:contentType,final_url:response.url,discovery_mode:"availability_only",note:"A source-specific parser is required before importing new opportunities."})]);
   if(status==="success")ok++;else failed++;
  }catch(error){
   failed++;
   await pool.query("UPDATE opportunity_sources SET last_scanned_at=now(),last_scan_status='failed',updated_at=now() WHERE id=$1",[source.id]);
   await pool.query("UPDATE scan_runs SET finished_at=now(),status='failed',notes=$2 WHERE id=$1",[runId,String(error.message).slice(0,500)]);
  }
 }
 process.stdout.write(JSON.stringify({sources:rows.length,reachable:ok,failed}));
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>pool.end());
