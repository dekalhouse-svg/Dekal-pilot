"use strict";
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {Pool}=require("pg");
const PORT=Number(process.env.PORT||3000);
const ROOT=path.join(__dirname,"dist");
const pool=process.env.DATABASE_URL?new Pool({connectionString:process.env.DATABASE_URL,max:5,idleTimeoutMillis:10000,connectionTimeoutMillis:5000,ssl:{rejectUnauthorized:false}}):null;
pool?.on("error",error=>console.error("Database pool error:",error.message));
const MIME={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".json":"application/json; charset=utf-8",".png":"image/png",".ico":"image/x-icon"};
function sendJson(res,status,body){res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(JSON.stringify(body));}
async function getStatus(){
 if(!pool)return {database:"not_configured",schema:"unknown"};
 try{const q=await pool.query("SELECT current_database() AS database_name,(SELECT version FROM schema_migrations ORDER BY applied_at DESC LIMIT 1) AS schema_version");return {database:"connected",database_name:q.rows[0].database_name,schema:q.rows[0].schema_version||"not_migrated"};}
 catch(error){console.error("Database health check failed:",error.message);return {database:"error",schema:"unknown"};}
}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,`http://${req.headers.host||"localhost"}`);
 if(url.pathname==="/healthz")return sendJson(res,200,{ok:true,service:"dekal-pilot",timestamp:new Date().toISOString()});
 if(url.pathname==="/api/status"){const db=await getStatus();return sendJson(res,db.database==="error"?503:200,{name:"DEKAL PILOT",mode:"foundation",autonomous_execution:false,revenue_tracking:"database_ready",...db});}
 if(url.pathname==="/api/opportunities"){
  if(!pool)return sendJson(res,503,{error:"database_not_configured"});
  try{
   const q=await pool.query("SELECT id,title,source,category,description,url,country_code,eligibility_status,risk_level,status,score,details,last_verified_at FROM opportunities WHERE status NOT IN ('rejected','expired') ORDER BY score DESC NULLS LAST,discovered_at DESC LIMIT 50");
   return sendJson(res,200,{items:q.rows});
  }catch(error){console.error("Opportunity query failed:",error.message);return sendJson(res,503,{error:"opportunities_unavailable"});}
 }
 if(url.pathname==="/api/sources"){
  if(!pool)return sendJson(res,503,{error:"database_not_configured"});
  try{
   const q=await pool.query("SELECT s.id,s.name,s.base_url,s.enabled,s.trust_level,s.last_scanned_at,s.last_scan_status,r.status AS latest_run_status,r.finished_at AS latest_run_at,r.notes AS latest_run_notes FROM opportunity_sources s LEFT JOIN LATERAL (SELECT status,finished_at,notes FROM scan_runs WHERE source_id=s.id ORDER BY started_at DESC LIMIT 1) r ON true ORDER BY s.name");
   return sendJson(res,200,{items:q.rows});
  }catch(error){console.error("Source query failed:",error.message);return sendJson(res,503,{error:"sources_unavailable"});}
 }
 if(url.pathname==="/api/overview"){
  if(!pool)return sendJson(res,503,{error:"database_not_configured"});
  try{const q=await pool.query("SELECT (SELECT count(*)::int FROM opportunities) AS opportunities,(SELECT count(*)::int FROM tasks WHERE status IN ('queued','running','waiting_approval')) AS active_tasks,(SELECT count(*)::int FROM approvals WHERE status='pending') AS pending_approvals");return sendJson(res,200,{...q.rows[0],autonomous_execution:false});}
  catch(error){console.error("Overview query failed:",error.message);return sendJson(res,503,{error:"overview_unavailable"});}
 }
 const requested=url.pathname==="/"?"index.html":url.pathname.replace(/^\/+/, "");
 const filePath=path.resolve(ROOT,requested);
 if(!filePath.startsWith(ROOT+path.sep)){res.writeHead(403);return res.end("Forbidden");}
 fs.readFile(filePath,(error,data)=>{if(error){res.writeHead(404,{"content-type":"text/plain; charset=utf-8"});return res.end("Not found");}res.writeHead(200,{"content-type":MIME[path.extname(filePath)]||"application/octet-stream","x-content-type-options":"nosniff","referrer-policy":"strict-origin-when-cross-origin"});res.end(data);});
});
server.listen(PORT,"0.0.0.0",()=>console.log(`DEKAL PILOT listening on port ${PORT}`));
async function shutdown(){server.close();if(pool)await pool.end();process.exit(0);}
process.on("SIGTERM",shutdown);process.on("SIGINT",shutdown);
