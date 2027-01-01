import {syncDocuments} from "./documents.mjs";
// Private production planning and service records.
const run=(db,s,...a)=>db.prepare(s).bind(...a).run();
const first=(db,s,...a)=>db.prepare(s).bind(...a).first();
const rows=async(db,s,...a)=>(await db.prepare(s).bind(...a).all()).results;
const json=(d,status=200)=>Response.json(d,{status,headers:{"Cache-Control":"private, no-store","X-Robots-Tag":"noindex"}});
const id=x=>typeof x==="string"&&/^[a-f0-9-]{36}$/i.test(x);
const text=(x,n)=>typeof x==="string"&&x.length<=n&&!x.includes("\0");
const today=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Bucharest",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export const workflowTables=["studio_deadlines","studio_wa_days","studio_service","studio_reservations","studio_capacity"];
export async function ensureWorkflow(db){
 for(const s of [
 "CREATE TABLE IF NOT EXISTS studio_deadlines(order_id TEXT PRIMARY KEY, due TEXT NOT NULL, contact TEXT NOT NULL DEFAULT '', updated TEXT DEFAULT CURRENT_TIMESTAMP)",
 "CREATE TABLE IF NOT EXISTS studio_wa_days(notification_id TEXT PRIMARY KEY, days INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS studio_service(id TEXT PRIMARY KEY, order_id TEXT NOT NULL, issue TEXT NOT NULL, diagnosis TEXT NOT NULL, resolution TEXT NOT NULL, status TEXT NOT NULL, cost REAL NOT NULL, transport REAL NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP)",
 "CREATE TABLE IF NOT EXISTS studio_reservations(order_id TEXT NOT NULL, material_id TEXT NOT NULL, quantity REAL NOT NULL CHECK(quantity>0), status TEXT NOT NULL CHECK(status IN ('reserved','consumed','released')), PRIMARY KEY(order_id,material_id))",
 "CREATE TABLE IF NOT EXISTS studio_capacity(id INTEGER PRIMARY KEY CHECK(id=1), capacity INTEGER NOT NULL, unavailable TEXT NOT NULL)",
 "CREATE TRIGGER IF NOT EXISTS studio_reservation_guard BEFORE INSERT ON studio_reservations WHEN NEW.status='reserved' AND (SELECT quantity FROM studio_materials WHERE id=NEW.material_id)<NEW.quantity+COALESCE((SELECT SUM(quantity) FROM studio_reservations WHERE material_id=NEW.material_id AND status='reserved'),0) BEGIN SELECT RAISE(ABORT,'insufficient_material'); END",
 "CREATE TRIGGER IF NOT EXISTS studio_consume_material BEFORE UPDATE OF status ON studio_reservations WHEN OLD.status='reserved' AND NEW.status='consumed' BEGIN SELECT CASE WHEN (SELECT quantity FROM studio_materials WHERE id=OLD.material_id)<OLD.quantity THEN RAISE(ABORT,'insufficient_material') END; UPDATE studio_materials SET quantity=quantity-OLD.quantity WHERE id=OLD.material_id; END",
 "CREATE TRIGGER IF NOT EXISTS studio_release_material AFTER UPDATE OF status ON orders WHEN NEW.status='cancelled' BEGIN UPDATE studio_reservations SET status='released' WHERE order_id=NEW.id AND status='reserved'; END"
 ])await db.prepare(s).run();
}
export async function workflowOverview(db){
 await ensureWorkflow(db);
 const now=today();
 const schedule=await rows(db,"SELECT o.id,o.customer,o.status,o.kind,d.due,d.contact,COALESCE(j.stage,'queued') stage FROM orders o LEFT JOIN studio_deadlines d ON d.order_id=o.id LEFT JOIN studio_jobs j ON j.id=o.id WHERE o.status NOT IN ('cancelled','returned','delivered') ORDER BY COALESCE(d.due,'9999'),o.created_at LIMIT 500");
 return {today:now,schedule,capacity:await first(db,"SELECT * FROM studio_capacity WHERE id=1")||{capacity:5,unavailable:""},reservations:await rows(db,"SELECT * FROM studio_reservations WHERE status='reserved'"),services:await rows(db,"SELECT * FROM studio_service ORDER BY updated DESC LIMIT 200")};
}
export async function workflowAdmin(req,db,body){
 await ensureWorkflow(db);
 if(req.method==="GET")return json(await workflowOverview(db));
 if(req.method!=="POST")return json({},405);
 const d=await body(req,40000),bad=()=>json({error:"invalid"},400);
 if(!d)return bad();
 const a=d.action;
 if(a==="capacity"){
  if(!Number.isInteger(d.capacity)||d.capacity<1||d.capacity>1000||!text(d.unavailable,2000)||d.unavailable.split(/\s+/).filter(Boolean).some(x=>!date(x)))return bad();
  await run(db,"INSERT INTO studio_capacity VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET capacity=excluded.capacity,unavailable=excluded.unavailable",d.capacity,d.unavailable);return json({ok:true});
 }
 if(!id(d.order)||!await first(db,"SELECT id FROM orders WHERE id=?",d.order))return bad();
 if(a==="deadline"){
  if(!(d.due===""||date(d.due))||!(d.contact===""||date(d.contact)))return bad();
  await run(db,"INSERT INTO studio_deadlines(order_id,due,contact) VALUES(?,?,?) ON CONFLICT(order_id) DO UPDATE SET due=excluded.due,contact=excluded.contact,updated=CURRENT_TIMESTAMP",d.order,d.due,d.contact);
 }else if(a==="service"){
  if(!id(d.id)||!["new","diagnosis","repair","resolved","rejected"].includes(d.status)||!["issue","diagnosis","resolution"].every(k=>text(d[k],2000))||![d.cost,d.transport].every(x=>Number.isFinite(x)&&x>=0&&x<=1000000))return bad();
  await run(db,"INSERT INTO studio_service(id,order_id,issue,diagnosis,resolution,status,cost,transport) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET issue=excluded.issue,diagnosis=excluded.diagnosis,resolution=excluded.resolution,status=excluded.status,cost=excluded.cost,transport=excluded.transport,updated=CURRENT_TIMESTAMP WHERE order_id=excluded.order_id",d.id,d.order,d.issue,d.diagnosis,d.resolution,d.status,d.cost,d.transport);
 }else if(a==="reserve"){
  const o=await first(db,"SELECT details,status,kind FROM orders WHERE id=?",d.order);
  if(o.kind!=="order"||!["confirmed","packing"].includes(o.status)||await first(db,"SELECT 1 FROM studio_reservations WHERE order_id=? AND status IN ('reserved','consumed','released')",d.order))return json({error:"state"},409);
  const items=JSON.parse(o.details).items||[],qty=new Map();
  for(const item of items){const recipe=await first(db,"SELECT config FROM studio_recipes WHERE sku=?",String(item.model).toUpperCase());if(!recipe)return json({error:"missing_recipe"},409);for(const r of JSON.parse(recipe.config).items){const n=r.quantity*item.quantity;if(!Number.isFinite(n)||n<=0)return bad();qty.set(r.id,(qty.get(r.id)||0)+n);}}
  if(!qty.size)return json({error:"missing_recipe"},409);
  try{await db.batch([...qty].map(([m,q])=>db.prepare("INSERT INTO studio_reservations VALUES(?,?,?,'reserved') ON CONFLICT(order_id,material_id) DO NOTHING").bind(d.order,m,q)));}catch{return json({error:"stock"},409);}
 }else if(a==="consume"||a==="release"){
  try{await run(db,"UPDATE studio_reservations SET status=? WHERE order_id=? AND status='reserved'",a==="consume"?"consumed":"released",d.order);}catch{return json({error:"stock"},409);}
 }else return bad();
 if(a==="deadline")try{await syncDocuments(db,d.order);}catch{}
 return json({ok:true});
}
