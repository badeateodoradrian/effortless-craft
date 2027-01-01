import {reviewAdmin} from "./reviews.mjs";
import {ensureWorkflow,workflowAdmin,workflowOverview,workflowTables} from "./workflow.mjs";
import {metricsSummary} from "./analytics.mjs";
const models=["AIR","CORE","PRO","SIGNATURE","BESPOKE"];
export const stages=["queued","design","printing","finishing","quality","ready"];
export const costs=["material","energy","equipment","hardware","technology","packaging","documents","shipping","cod","labor","other"];
const uuid=v=>typeof v==="string"&&/^[a-f0-9-]{36}$/.test(v);
const token=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
const str=(v,n)=>typeof v==="string"&&v.length<=n&&!v.includes("\0");
const number=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1000000;
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex, nofollow"}});
const list=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results;
const first=(db,sql,...args)=>db.prepare(sql).bind(...args).first();
const run=(db,sql,...args)=>db.prepare(sql).bind(...args).run();
export async function ensureStudio(db){
 for(const sql of [
 "CREATE TABLE IF NOT EXISTS studio_jobs (id TEXT PRIMARY KEY, stage TEXT NOT NULL, config TEXT NOT NULL, tracking TEXT UNIQUE NOT NULL, approval TEXT UNIQUE NOT NULL, decision TEXT NOT NULL DEFAULT 'pending', updated TEXT DEFAULT CURRENT_TIMESTAMP)",
 "CREATE TABLE IF NOT EXISTS studio_job_images (job_id TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, hash TEXT NOT NULL, PRIMARY KEY(job_id,kind))",
 "CREATE TABLE IF NOT EXISTS studio_materials (id TEXT PRIMARY KEY, name TEXT NOT NULL, unit TEXT NOT NULL, quantity REAL NOT NULL, minimum REAL NOT NULL, price REAL NOT NULL, lot TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS studio_recipes (sku TEXT PRIMARY KEY, config TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS studio_passports (id TEXT PRIMARY KEY, serial TEXT UNIQUE NOT NULL, sku TEXT NOT NULL, config TEXT NOT NULL, public_code TEXT UNIQUE NOT NULL, issued TEXT DEFAULT CURRENT_TIMESTAMP)",
 "CREATE TABLE IF NOT EXISTS studio_profiles (id TEXT PRIMARY KEY, public_code TEXT UNIQUE NOT NULL, edit_code TEXT UNIQUE NOT NULL, config TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 0)",
 "CREATE TABLE IF NOT EXISTS studio_profile_controls (id TEXT PRIMARY KEY, locked INTEGER NOT NULL DEFAULT 0)",
 "CREATE TABLE IF NOT EXISTS studio_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL, target TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP)",
 "CREATE TABLE IF NOT EXISTS studio_withdrawals (id TEXT PRIMARY KEY, order_id TEXT NOT NULL UNIQUE, created TEXT DEFAULT CURRENT_TIMESTAMP, status TEXT NOT NULL DEFAULT 'new')",
 "CREATE TABLE IF NOT EXISTS studio_settings (id INTEGER PRIMARY KEY CHECK(id=1), config TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS studio_sales (id INTEGER PRIMARY KEY CHECK(id=1), paused INTEGER NOT NULL CHECK(paused IN (0,1)))",
 "CREATE TABLE IF NOT EXISTS studio_videos (sku TEXT PRIMARY KEY, url TEXT NOT NULL)",
 "CREATE TRIGGER IF NOT EXISTS studio_order_audit AFTER UPDATE ON orders WHEN OLD.status<>NEW.status OR OLD.cod_status<>NEW.cod_status OR OLD.awb<>NEW.awb OR OLD.notes<>NEW.notes BEGIN INSERT INTO studio_audit(event,target) VALUES('order:'||NEW.status||':'||NEW.cod_status,NEW.id); END"
 ])await db.prepare(sql).run();
}
export async function audit(db,event,target=""){await ensureStudio(db);await run(db,"INSERT INTO studio_audit(event,target) VALUES(?,?)",event,target);}
const fail=()=>json({error:"invalid"},400);
const ok=()=>json({ok:true});
const decode=row=>({...row,config:JSON.parse(row.config)});
function profile(d){
 const result={};
 for(const k of ["name","title","email","phone","website","social"]){if(!str(d[k]??"",k==="website"||k==="social"?500:160))return;result[k]=(d[k]??"").trim();}
 for(const k of ["website","social"])if(result[k])try{const u=new URL(result[k]);if(u.protocol!=="https:"||u.username||u.password)return;}catch{return;}
 if(result.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email))return;
 if(result.phone&&!/^\+?[0-9 ()-]{5,30}$/.test(result.phone))return;
 return result;
}
export async function studioAdmin(req,db,body,env){
 await ensureStudio(db);
 const u=new URL(req.url),a=u.pathname.split("/").pop();
 if(a==="reviews")return reviewAdmin(req,db,body);
 if(a==="workflow")return workflowAdmin(req,db,body);
 if(req.method==="GET"){
  if(a==="analytics"){const days=[7,30,90,365].includes(+u.searchParams.get("days"))?+u.searchParams.get("days"):30;return json(await metricsSummary(db,days));}
  if(a==="image"){
   const id=u.searchParams.get("id"),kind=u.searchParams.get("kind");
   if(!uuid(id)||!["qc","design"].includes(kind))return fail();
   const r=await first(db,"SELECT data FROM studio_job_images WHERE job_id=? AND kind=?",id,kind);
   return r?photoReply(r.data):json({},404);
  }
  if(a==="overview"){
   const days=[7,30,90,365].includes(+u.searchParams.get("days"))?+u.searchParams.get("days"):30;
   const page=Math.max(0,Math.min(100000,parseInt(u.searchParams.get("page")||"0",10)||0));
   const filter=(u.searchParams.get("q")||"").slice(0,160).toLowerCase();
   const search="WHERE instr(lower(customer||' '||email||' '||phone||' '||awb||' '||id||' '||details),?)>0 OR ?=''";
   const [orders,jobs,materials,recipes,passports,profiles,history,withdrawals,settings,videos,stats]=await Promise.all([
    list(db,"SELECT * FROM orders "+search+" ORDER BY created_at DESC,id LIMIT 50 OFFSET ?",filter,filter,page*50),
    list(db,"SELECT j.*, EXISTS(SELECT 1 FROM studio_job_images i WHERE i.job_id=j.id AND i.kind='qc') AS qc_photo, EXISTS(SELECT 1 FROM studio_job_images i WHERE i.job_id=j.id AND i.kind='design') AS design_photo FROM studio_jobs j WHERE j.id IN (SELECT id FROM orders "+search+" ORDER BY created_at DESC,id LIMIT 50 OFFSET ?)",filter,filter,page*50),
    list(db,"SELECT * FROM studio_materials ORDER BY name"),
    list(db,"SELECT * FROM studio_recipes"),
    list(db,"SELECT * FROM studio_passports ORDER BY issued DESC LIMIT 500"),
    list(db,"SELECT p.*,COALESCE(c.locked,0) AS locked FROM studio_profiles p LEFT JOIN studio_profile_controls c ON p.id=c.id LIMIT 500"),
    list(db,"SELECT * FROM studio_audit ORDER BY id DESC LIMIT 100"),
    list(db,"SELECT * FROM studio_withdrawals ORDER BY created DESC LIMIT 500"),
    first(db,"SELECT config FROM studio_settings WHERE id=1"),
    list(db,"SELECT * FROM studio_videos"),
    first(db,`SELECT COUNT(*) count, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) fresh, SUM(CASE WHEN status IN('confirmed','packing') THEN 1 ELSE 0 END) work, SUM(CASE WHEN status='shipped' THEN 1 ELSE 0 END) shipped, SUM(CASE WHEN status='returned' THEN 1 ELSE 0 END) returned, COALESCE(SUM(CASE WHEN kind='order' AND status NOT IN('cancelled','returned') THEN total_ron ELSE 0 END),0) value, COALESCE(SUM(CASE WHEN kind='order' AND cod_status='remitted' THEN total_ron ELSE 0 END),0) remitted, COALESCE(SUM(CASE WHEN kind='order' AND cod_status='collected' THEN total_ron ELSE 0 END),0) collected, COALESCE(SUM(CASE WHEN kind='order' AND status NOT IN('cancelled','returned') AND working_cost IS NOT NULL THEN total_ron-working_cost ELSE 0 END),0) margin, SUM(CASE WHEN kind='order' AND status NOT IN('cancelled','returned') AND working_cost IS NULL THEN 1 ELSE 0 END) missing_cost FROM (SELECT o.*,COALESCE(NULLIF((SELECT SUM(CAST(value AS REAL)) FROM json_each(j.config,'$.costs')),0),json_extract(o.details,'$.cost')) AS working_cost FROM orders o LEFT JOIN studio_jobs j ON o.id=j.id) WHERE created_at>=datetime('now',?)`,"-"+days+" days")
   ]);
   const sales=await first(db,"SELECT paused FROM studio_sales WHERE id=1");
   return json({workflow:await workflowOverview(db),sales:{cloudflareEnabled:env?.ORDERS_ENABLED==="true",paused:!!sales?.paused},orders,jobs:jobs.map(decode),materials,recipes:recipes.map(decode),passports:passports.map(decode),profiles:profiles.map(decode),history,withdrawals,settings:JSON.parse(settings?.config||"{}"),videos,stats,page,days});
  }
  if(a==="export"){
   const table=u.searchParams.get("table");
   const allowed=["studio_reviews",...workflowTables,"orders","products","product_availability","shop_products","shop_variants","shop_variant_modes","shop_photos","shop_settings","shop_discounts","shop_certificates","shop_stock_applied","studio_jobs","studio_job_images","studio_materials","studio_recipes","studio_passports","studio_profiles","studio_profile_controls","studio_audit","studio_withdrawals","studio_settings","studio_sales","studio_videos","reward_requests","reward_feedback","reward_destination","whatsapp_templates","whatsapp_notifications"];
   if(!allowed.includes(table))return fail();
   const offset=Math.max(0,Math.min(1000000,parseInt(u.searchParams.get("offset")||"0",10)||0));
   const limit=["shop_photos","studio_job_images","reward_feedback"].includes(table)?1:20;
   try{const exists=await first(db,"SELECT name FROM sqlite_master WHERE type='table' AND name=?",table);if(!exists)return json({table,offset,limit,rows:[]});return json({table,offset,limit,rows:await list(db,"SELECT * FROM "+table+" ORDER BY rowid LIMIT ? OFFSET ?",limit,offset)});}catch{return json({error:"unavailable"},503);}
  }
  return json({},404);
 }
 if(req.method!=="POST")return json({},405);
 const d=await body(req,a==="image"?720000:40000);if(!d||typeof d!=="object")return fail();
 let target="";
 if(a==="job"){
  if(!uuid(d.id)||!stages.includes(d.stage)||!await first(db,"SELECT id FROM orders WHERE id=?",d.id)||!str(d.lot,160)||!str(d.notes,2000)||!str(d.design,2000)||typeof d.qc!=="boolean"||(d.rotateLinks!==undefined&&typeof d.rotateLinks!=="boolean")||!d.costs||costs.some(k=>!number(d.costs[k])))return fail();
  const cfg={lot:d.lot,notes:d.notes,design:d.design,qc:d.qc,costs:Object.fromEntries(costs.map(k=>[k,d.costs[k]]))};
  await run(db,"INSERT INTO studio_jobs(id,stage,config,tracking,approval) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET stage=excluded.stage,decision=CASE WHEN json_extract(studio_jobs.config,'$.design')<>json_extract(excluded.config,'$.design') THEN 'pending' ELSE studio_jobs.decision END,config=excluded.config,tracking=CASE WHEN ?=1 THEN excluded.tracking ELSE studio_jobs.tracking END,approval=CASE WHEN ?=1 THEN excluded.approval ELSE studio_jobs.approval END,updated=CURRENT_TIMESTAMP",d.id,d.stage,JSON.stringify(cfg),random(),random(),+!!d.rotateLinks,+!!d.rotateLinks);target=d.id;
 }else if(a==="image"){
  if(!uuid(d.id)||!["qc","design"].includes(d.kind)||!await first(db,"SELECT id FROM studio_jobs WHERE id=?",d.id)||!validPhoto(d.data))return fail();
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(d.data))),b=>b.toString(16).padStart(2,"0")).join("");
  const statements=[db.prepare("INSERT INTO studio_job_images VALUES(?,?,?,?) ON CONFLICT(job_id,kind) DO UPDATE SET data=excluded.data,hash=excluded.hash").bind(d.id,d.kind,d.data,hash)];
  if(d.kind==="design")statements.push(db.prepare("UPDATE studio_jobs SET decision='pending',updated=CURRENT_TIMESTAMP WHERE id=?").bind(d.id));
  if(typeof db.batch==="function")await db.batch(statements);else for(const statement of statements)await statement.run();target=d.id;
 }else if(a==="material"){
  if(!uuid(d.id)||!str(d.name,120)||!d.name.trim()||!str(d.unit,20)||!d.unit.trim()||!str(d.lot,120)||![d.quantity,d.minimum,d.price].every(number))return fail();
  await run(db,"INSERT INTO studio_materials VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,unit=excluded.unit,quantity=excluded.quantity,minimum=excluded.minimum,price=excluded.price,lot=excluded.lot",d.id,d.name,d.unit,d.quantity,d.minimum,d.price,d.lot);target=d.id;
 }else if(a==="recipe"){
  if(!models.includes(d.sku)||!Array.isArray(d.items)||d.items.length>50||d.items.some(i=>!uuid(i.id)||!number(i.quantity)||i.quantity<=0)||new Set(d.items.map(i=>i.id)).size!==d.items.length)return fail();
  for(const i of d.items)if(!await first(db,"SELECT id FROM studio_materials WHERE id=?",i.id))return fail();
  await run(db,"INSERT INTO studio_recipes VALUES(?,?) ON CONFLICT(sku) DO UPDATE SET config=excluded.config",d.sku,JSON.stringify({items:d.items.map(i=>({id:i.id,quantity:i.quantity}))}));target=d.sku;
 }else if(a==="passport"){
  if(!uuid(d.id)||!models.includes(d.sku)||!str(d.serial,60)||! /^[A-Za-z0-9-]{2,60}$/.test(d.serial)||!str(d.lot,160)||!str(d.configuration,500)||!str(d.history,2000)||!str(d.order,36)||d.order&&!await first(db,"SELECT id FROM orders WHERE id=?",d.order)||typeof d.qc!=="boolean")return fail();
  await run(db,"INSERT INTO studio_passports(id,serial,sku,config,public_code) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET config=excluded.config",d.id,d.serial,d.sku,JSON.stringify({lot:d.lot,configuration:d.configuration,history:d.history,order:d.order,qc:d.qc}),random());target=d.id;
 }else if(a==="profile"){
  const cfg=profile(d);if(!uuid(d.id)||!cfg||typeof d.active!=="boolean")return fail();
  if((d.locked!==undefined&&typeof d.locked!=="boolean")||(d.rotate!==undefined&&typeof d.rotate!=="boolean"))return fail();
  const statements=[db.prepare("INSERT INTO studio_profiles VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET config=excluded.config,active=excluded.active,edit_code=CASE WHEN ?=1 THEN excluded.edit_code ELSE studio_profiles.edit_code END").bind(d.id,random(),random(),JSON.stringify(cfg),+d.active,+!!d.rotate)];
  if(d.locked!==undefined)statements.push(db.prepare("INSERT INTO studio_profile_controls VALUES(?,?) ON CONFLICT(id) DO UPDATE SET locked=excluded.locked").bind(d.id,+d.locked));
  if(typeof db.batch==="function")await db.batch(statements);else for(const statement of statements)await statement.run();target=d.id;
 }else if(a==="settings"){
  const cfg={};for(const k of ["seller","registration","address","returnAddress","email","phone"]){if(!str(d[k]??"",300))return fail();cfg[k]=(d[k]??"").trim();}
  await run(db,"INSERT INTO studio_settings VALUES(1,?) ON CONFLICT(id) DO UPDATE SET config=excluded.config",JSON.stringify(cfg));target="seller";
 }else if(a==="sales"){
  if(typeof d.paused!=="boolean")return fail();
  if(!d.paused){
   if(env?.ORDERS_ENABLED!=="true")return json({error:"closed"},409);
   const seller=JSON.parse((await first(db,"SELECT config FROM studio_settings WHERE id=1"))?.config||"{}");
   if(!["seller","address","email","phone"].every(k=>typeof seller[k]==="string"&&seller[k].trim()))return json({error:"seller"},409);
  }
  await run(db,"INSERT INTO studio_sales VALUES(1,?) ON CONFLICT(id) DO UPDATE SET paused=excluded.paused",+d.paused);target=d.paused?"paused":"resumed";
 }else if(a==="video"){
  if(!models.includes(d.sku)||!str(d.url,500))return fail();
  if(d.url){try{const u=new URL(d.url);if(u.protocol!=="https:"||u.username||u.password||!u.pathname.toLowerCase().endsWith(".mp4"))return fail();}catch{return fail();}}
  await run(db,"INSERT INTO studio_videos VALUES(?,?) ON CONFLICT(sku) DO UPDATE SET url=excluded.url",d.sku,d.url);target=d.sku;
 }else if(a==="withdrawal"){
  if(!uuid(d.id)||!["new","processing","resolved"].includes(d.status))return fail();
  await run(db,"UPDATE studio_withdrawals SET status=? WHERE id=?",d.status,d.id);target=d.id;
 }else return json({},404);
 await run(db,"INSERT INTO studio_audit(event,target) VALUES(?,?)",a,target);return ok();
}
function validPhoto(s){if(!str(s,700000)||! /^[A-Za-z0-9+/]+={0,2}$/.test(s))return false;try{const b=atob(s);return b.length<=525000&&b.slice(0,4)==="RIFF"&&b.slice(8,12)==="WEBP";}catch{return false;}}
function photoReply(s){return new Response(Uint8Array.from(atob(s),x=>x.charCodeAt(0)),{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex"}});}
export async function studioPublic(req,db,readBody){
 const u=new URL(req.url),type=u.pathname.split("/").pop();
 if(!db)return json({},503);
 if(type==="videos"&&req.method==="GET"){try{return json({videos:await list(db,"SELECT sku,url FROM studio_videos WHERE url<>''")});}catch{return json({videos:[]});}}
 if(type==="seller"&&req.method==="GET"){try{const r=await first(db,"SELECT config FROM studio_settings WHERE id=1");return json(JSON.parse(r?.config||"{}"));}catch{return json({});}}
 const key=u.searchParams.get("key");if(!token(key))return json({},404);
 if(req.method==="GET"){
  if(type==="tracking")return json({},404);
  if(type==="withdrawal"){const r=await first(db,"SELECT 1 AS available FROM studio_jobs j JOIN orders o ON o.id=j.id WHERE j.tracking=? AND o.kind='order'",key);return json(r||{},r?200:404);}
  if(type==="approval"){const r=await first(db,"SELECT j.config,j.decision,i.hash AS revision FROM studio_jobs j LEFT JOIN studio_job_images i ON i.job_id=j.id AND i.kind='design' WHERE j.approval=?",key);return json(r?{design:JSON.parse(r.config).design,decision:r.decision,revision:r.revision||""}:{},r?200:404);}
  if(type==="approval-photo"){const r=await first(db,"SELECT i.data FROM studio_jobs j JOIN studio_job_images i ON i.job_id=j.id AND i.kind='design' WHERE j.approval=?",key);return r?photoReply(r.data):json({},404);}
  if(type==="passport"){const r=await first(db,"SELECT serial,sku,issued FROM studio_passports WHERE public_code=?",key);return json(r||{},r?200:404);}
  if(type==="profile"||type==="edit"){const r=await first(db,type==="edit"?"SELECT config,active FROM studio_profiles WHERE edit_code=? AND NOT EXISTS(SELECT 1 FROM studio_profile_controls c WHERE c.id=studio_profiles.id AND c.locked=1)":"SELECT config FROM studio_profiles WHERE public_code=? AND active=1 AND NOT EXISTS(SELECT 1 FROM studio_profile_controls c WHERE c.id=studio_profiles.id AND c.locked=1)",key);return json(r?{...JSON.parse(r.config),...(type==="edit"?{active:!!r.active}:{})}:{},r?200:404);}
 }
 if(req.method!=="POST"||req.headers.get("Origin")!==u.origin)return json({},403);
 const d=await readBody(req,10000);if(!d)return fail();
 if(type==="approval"){
  if(!["approved","revision"].includes(d.decision)||!str(d.design,2000)||!(d.revision===undefined||d.revision===""||token(d.revision)))return fail();
  const r=await run(db,"UPDATE studio_jobs SET decision=?,updated=CURRENT_TIMESTAMP WHERE approval=? AND decision='pending' AND json_extract(config,'$.design')=? AND (json_extract(config,'$.design')<>'' OR EXISTS(SELECT 1 FROM studio_job_images WHERE job_id=studio_jobs.id AND kind='design')) AND COALESCE((SELECT hash FROM studio_job_images WHERE job_id=studio_jobs.id AND kind='design'),'')=?",d.decision,key,d.design,d.revision||"");return json({ok:r.meta.changes===1},r.meta.changes===1?200:409);
 }
 if(type==="edit"){
  const cfg=profile(d);if(!cfg||typeof d.active!=="boolean")return fail();
  const r=await run(db,"UPDATE studio_profiles SET config=?,active=? WHERE edit_code=? AND NOT EXISTS(SELECT 1 FROM studio_profile_controls c WHERE c.id=studio_profiles.id AND c.locked=1)",JSON.stringify(cfg),+d.active,key);return json({ok:r.meta.changes===1},r.meta.changes===1?200:404);
 }
 if(type==="withdrawal"){
  if(d.confirm!==true)return fail();
  const r=await first(db,"SELECT o.id FROM orders o JOIN studio_jobs j ON o.id=j.id WHERE j.tracking=? AND o.kind='order'",key);if(!r)return json({},404);
  await run(db,"INSERT INTO studio_withdrawals(id,order_id) VALUES(?,?) ON CONFLICT(order_id) DO NOTHING",crypto.randomUUID(),r.id);
  return json(await first(db,"SELECT id,created,status FROM studio_withdrawals WHERE order_id=?",r.id));
 }
 return json({},404);
}

export async function salesLive(env){
 if(!env.DB||env.ORDERS_ENABLED!=="true")return false;
 try{const row=await first(env.DB,"SELECT paused FROM studio_sales WHERE id=1");return !row?.paused;}catch(e){return String(e).includes("no such table");} // legacy database before first Studio access
}
