const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});
const models=["AIR","CORE","PRO","SIGNATURE","BESPOKE"];
export async function ensureReviews(db){await db.prepare("CREATE TABLE IF NOT EXISTS studio_reviews (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, sku TEXT NOT NULL, rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(order_id,sku))").run();}
const rows=async(db,s,...a)=>(await db.prepare(s).bind(...a).all()).results;
export async function reviewAdmin(req,db,body){await ensureReviews(db);if(req.method==="GET")return json({reviews:await rows(db,"SELECT * FROM studio_reviews ORDER BY created DESC LIMIT 200")});if(req.method!=="POST")return json({},405);const d=await body(req);if(!d||!["published","hidden","pending"].includes(d.status)||typeof d.id!=="string")return json({},400);const r=await db.prepare("UPDATE studio_reviews SET status=? WHERE id=?").bind(d.status,d.id).run();return json({ok:!!r.meta.changes});}
export async function reviewsPublic(req,db,body){
 if(!db)return json({},503);
 const u=new URL(req.url),a=u.pathname.split("/").pop();
 if(a==="reviews"&&req.method==="GET"){const sku=u.searchParams.get("sku");if(!models.includes(sku))return json({},400);try{return json({reviews:await rows(db,"SELECT rating,message,date(created) AS day FROM studio_reviews WHERE sku=? AND status='published' ORDER BY created DESC LIMIT 25",sku)});}catch{return json({reviews:[]});}}
 const key=u.searchParams.get("key");if(!/^[a-f0-9]{64}$/.test(key||""))return json({},404);
 const o=await db.prepare("SELECT o.id,o.details FROM orders o JOIN studio_jobs j ON o.id=j.id WHERE j.tracking=? AND o.kind='order' AND o.status='delivered'").bind(key).first();if(!o)return json({},404);
 const skus=[...new Set((JSON.parse(o.details).items||[]).map(x=>String(x.model).toUpperCase()).filter(x=>models.includes(x)))];if(!skus.length)return json({},404);
 await ensureReviews(db);
 if(req.method==="GET"){const seen=await rows(db,"SELECT sku FROM studio_reviews WHERE order_id=?",o.id);return json({models:skus.filter(x=>!seen.some(r=>r.sku===x))});}
 if(req.method!=="POST"||req.headers.get("Origin")!==u.origin)return json({},403);
 const d=await body(req,12000);if(!d||!skus.includes(d.sku)||!Number.isInteger(d.rating)||d.rating<1||d.rating>5||d.consent!==true||typeof d.message!=="string"||!d.message.trim()||d.message.length>2000||d.message.includes("\0"))return json({},400);
 const r=await db.prepare("INSERT INTO studio_reviews(id,order_id,sku,rating,message) VALUES(?,?,?,?,?) ON CONFLICT(order_id,sku) DO NOTHING").bind(crypto.randomUUID(),o.id,d.sku,d.rating,d.message.trim()).run();return json({ok:!!r.meta.changes},r.meta.changes?200:409);
}
