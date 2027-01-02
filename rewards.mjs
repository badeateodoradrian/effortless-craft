const text=(v,min,max)=>typeof v==="string"&&v.trim().length>=min&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
const codePattern=/^SR-[A-F0-9]{20}$/;
export async function ensureRewards(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS reward_requests (id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, lang TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('feedback','recycle')), status TEXT NOT NULL DEFAULT 'pending', code TEXT UNIQUE, expires_at TEXT, used_order TEXT, UNIQUE(email,kind))").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS reward_feedback (request_id TEXT PRIMARY KEY, message TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS reward_destination (id INTEGER PRIMARY KEY CHECK(id=1), name TEXT NOT NULL, address TEXT NOT NULL)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS reward_rate (slot INTEGER PRIMARY KEY, attempts INTEGER NOT NULL)").run();
 await db.prepare(`CREATE TRIGGER IF NOT EXISTS reward_claim AFTER INSERT ON orders WHEN NEW.kind='order' AND substr(json_extract(NEW.details,'$.discountCode'),1,3)='SR-' BEGIN
 UPDATE reward_requests SET used_order=NEW.id WHERE code=json_extract(NEW.details,'$.discountCode') AND email=lower(trim(NEW.email)) AND status='approved' AND used_order IS NULL AND expires_at>CURRENT_TIMESTAMP;
 SELECT CASE WHEN changes()!=1 THEN RAISE(ABORT,'reward_invalid') END;
 END`).run();
}
export async function submitReward(request,db,notify=async()=>{}){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
 if(request.method==="GET"){try{return reply({destination:await rewardDestination(db)});}catch{return reply({error:"unavailable"},503);}}
 if(request.method!=="POST")return reply({},405);
 if(request.headers.get("Origin")!==new URL(request.url).origin)return reply({},403);
 if(request.headers.get("Content-Type")?.split(";")[0]!=="application/json")return reply({},415);
 try{
  const reader=request.body?.getReader();if(!reader)return reply({},400);
  const decoder=new TextDecoder();let raw="",size=0;
  for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>1024*1024){await reader.cancel();return reply({},400);}raw+=decoder.decode(value,{stream:true});}
  const d=JSON.parse(raw+decoder.decode());
  if(!d||!text(d.name,2,120)||!text(d.email,5,160)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)||!text(d.phone,7,30)||!["ro","en"].includes(d.lang)||!["feedback","recycle"].includes(d.kind)||d.privacy!==true||d.website)return reply({},400);
  if(d.kind==="feedback"&&(typeof d.feedback!=="string"||!d.feedback.trim()||d.feedback.includes("\0")))return reply({},400);
  const phone=d.phone.replace(/[ ()-]/g,"").replace(/^0(?=[67]\d{8}$)/,"+40");
  if(!/^\+[1-9]\d{6,14}$/.test(phone))return reply({},400);
  await ensureRewards(db);
  const slot=Math.floor(Date.now()/60000);
  const rate=await db.prepare("INSERT INTO reward_rate(slot,attempts) VALUES(?,1) ON CONFLICT(slot) DO UPDATE SET attempts=attempts+1 RETURNING attempts").bind(slot).first();
  if(!rate||rate.attempts>30)return reply({},429);
  await db.prepare("DELETE FROM reward_rate WHERE slot<?").bind(slot-2).run();
  const inserted=await db.prepare("INSERT INTO reward_requests(id,name,email,phone,lang,kind) VALUES(?,?,?,?,?,?) ON CONFLICT(email,kind) DO NOTHING").bind(crypto.randomUUID(),d.name.trim(),d.email.trim().toLowerCase(),phone,d.lang,d.kind).run();
  if(d.kind==="feedback")await db.prepare("INSERT INTO reward_feedback(request_id,message) SELECT id,? FROM reward_requests WHERE email=? AND kind='feedback' AND status='pending' ON CONFLICT(request_id) DO NOTHING").bind(d.feedback.trim(),d.email.trim().toLowerCase()).run();
  if(inserted?.meta?.changes>0)await notify(d.kind);
  return reply({ok:true},202);
 }catch(e){return reply({error:"unavailable"},503);}
}
export async function rewardsList(db){await ensureRewards(db);return (await db.prepare("SELECT r.*,substr(f.message,1,300) AS feedback_preview FROM reward_requests r LEFT JOIN reward_feedback f ON f.request_id=r.id ORDER BY r.created_at DESC LIMIT 200").all()).results;}
export async function reviewReward(db,d){
 if(!d||!text(d.id,36,36)||!["approved","rejected"].includes(d.status))return false;
 await ensureRewards(db);
 const code="SR-"+crypto.randomUUID().replace(/-/g,"").slice(0,20).toUpperCase();
 const r=await db.prepare("UPDATE reward_requests SET status=?,code=?,expires_at=CASE WHEN ?='approved' THEN datetime('now','+180 days') ELSE NULL END WHERE id=? AND status='pending'").bind(d.status,d.status==="approved"?code:null,d.status,d.id).run();
 return r.meta.changes===1;
}
export async function rewardDiscount(db,code,email){
 if(!codePattern.test(code||""))return null;
 await ensureRewards(db);
 const r=await db.prepare("SELECT kind,email FROM reward_requests WHERE code=? AND status='approved' AND used_order IS NULL AND expires_at>CURRENT_TIMESTAMP").bind(code).first();
 if(!r||(email!==undefined&&r.email!==email.trim().toLowerCase()))return null;
 return {percent:r.kind==="feedback"?10:25};
}

export async function rewardDestination(db){
 await ensureRewards(db);return await db.prepare("SELECT name,address FROM reward_destination WHERE id=1 AND name<>'' AND address<>''").first()||null;
}
export async function saveRewardDestination(db,d){
 if(!d||!text(d.name,0,120)||!text(d.address,0,300)||Boolean(d.name.trim())!==Boolean(d.address.trim()))return false;
 await ensureRewards(db);
 await db.prepare("INSERT INTO reward_destination(id,name,address) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,address=excluded.address").bind(d.name.trim(),d.address.trim()).run();return true;
}
export async function rewardMessage(db,id){
 if(!text(id,36,36))return null;
 await ensureRewards(db);return await db.prepare("SELECT message FROM reward_feedback WHERE request_id=?").bind(id).first()||null;
}
