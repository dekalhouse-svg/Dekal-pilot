"use strict";
// Evidence monitor only: it checks registered public source pages and records
// page metadata. It never logs in, invents tasks, applies, or submits work.
const {Pool}=require("pg");
if(!process.env.DATABASE_URL){console.error("DATABASE_URL is required");process.exit(1);}
const pool=new Pool({connectionString:process.env.DATABASE_URL,ssl:{rejectUnauthorized:false},max:2});
function extract(html,pattern){const match=html.match(pattern);return match?match[1].replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim().slice(0,240):"";}
async function main(){
 const {rows}=await pool.query("SELECT * FROM opportunity_sources WHERE enabled=true ORDER BY id");
 let ok=0,failed=0;
 for(const source of rows){
  const started=await pool.query("INSERT INTO scan_runs(source_id,status) VALUES($1,'running') RETURNING id",[source.id]);
  const runId=started.rows[0].id;
  try{
   const response=await fetch(source.base_url,{redirect:"follow",signal:AbortSignal.timeout(18000),headers:{"user-agent":"DEKAL-PILOT-source-monitor/1.1 (+public source verification)"}});
   const html=(await response.text()).slice(0,1500000);
   const contentType=response.headers.get("content-type")||"";
   const title=extract(html,/<title[^>]*>([\s\S]*?)<\/title>/i);
   const description=extract(html,/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)||extract(html,/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
   const status=response.status>=200&&response.status<400?"success":"failed";
   const evidence={http_status:response.status,content_type:contentType,final_url:response.url,page_title:title,page_description:description,body_bytes:Buffer.byteLength(html),checked_at:new Date().toISOString(),discovery_mode:"public_source_evidence_only",candidate_count:0,note:"A source-specific task feed/API and country/payment verification are still required before creating actionable opportunities."};
   await pool.query("UPDATE opportunity_sources SET last_scanned_at=now(),last_scan_status=$2,updated_at=now() WHERE id=$1",[source.id,status]);
   await pool.query("UPDATE scan_runs SET finished_at=now(),status=$2,notes=$3 WHERE id=$1",[runId,status,JSON.stringify(evidence)]);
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
