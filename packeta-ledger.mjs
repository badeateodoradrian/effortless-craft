// Reconciliation with reports supplied by the administrator. No carrier API sends.
const first=(db,q,...a)=>db.prepare(q).bind(...a).first();
const rows=async(db,q,...a)=>(await db.prepare(q).bind(...a).all()).results;
const json=(d,status=200)=>Response.json(d,{status,headers:{"Cache-Control":"private,no-store","X-Robots-Tag":"noindex"}});
const kinds=["cod_report","bank","shipping","return","fee","credit"];
const validDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const str=(v,n)=>typeof v==="string"&&v.length<=n&&!/[\x00-\x1f]/.test(v);
export const awbKey=v=>String(v||"").replace(/\s/g,"").toUpperCase();
export function cents(v){if(typeof v!=="string"||!/^\d{1,9}([.,]\d{1,2})?$/.test(v.trim()))return null;const [a,b=""]=v.trim().replace(",",".").split(".");return Number(a)*100+Number(b.padEnd(2,"0"));}
export async function ensurePacketa(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS packeta_ledger (id TEXT PRIMARY KEY, order_id TEXT, awb TEXT NOT NULL, kind TEXT NOT NULL, reference TEXT NOT NULL, day TEXT NOT NULL, currency TEXT NOT NULL, amount_minor INTEGER NOT NULL CHECK(amount_minor>=0), note TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(awb,kind,reference,currency))").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS packeta_ledger_day ON packeta_ledger(day)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS packeta_voids (id TEXT PRIMARY KEY, reason TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP)").run();
}
function parse(d){
 if(!d||!kinds.includes(d.kind)||!str(d.awb??"",80)||!str(d.reference,120)||!d.reference.trim()||!validDate(d.day)||!["RON","EUR","CZK","HUF","PLN","GBP","CHF","BGN","USD","DKK","SEK","NOK","RSD","UAH"].includes(d.currency)||!str(d.note??"",500))return null;
 const amount=cents(d.amount),awb=awbKey(d.awb);if(amount===null||amount<=0||(!awb&&["cod_report","bank"].includes(d.kind)))return null;
 return {awb,kind:d.kind,reference:d.reference.trim(),day:d.day,currency:d.currency,amount_minor:amount,note:d.note||""};
}
export function csv(rows0){const quote=x=>{let s=String(x??"");if(/^\s*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};return "\ufeff"+rows0.map(r=>r.map(quote).join(";")).join("\r\n");}
export async function packetaAdmin(req,db,body){
 await ensurePacketa(db);const u=new URL(req.url);
 if(req.method==="GET"){
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Bucharest",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()),from=u.searchParams.get("from")||today.slice(0,7)+"-01",to=u.searchParams.get("to")||today;
  if(!validDate(from)||!validDate(to)||from>to)return json({},400);
  const page=Math.max(0,Math.min(100000,Number.parseInt(u.searchParams.get("page")||"0",10)||0));
  const ledger=await rows(db,"SELECT l.*,v.reason AS void_reason FROM packeta_ledger l LEFT JOIN packeta_voids v ON v.id=l.id WHERE day BETWEEN ? AND ? ORDER BY day DESC,l.id LIMIT 101 OFFSET ?",from,to,page*100);
  const sums=await rows(db,"SELECT currency,kind,SUM(amount_minor) AS amount_minor,COUNT(*) AS count FROM packeta_ledger WHERE day BETWEEN ? AND ? AND id NOT IN(SELECT id FROM packeta_voids) GROUP BY currency,kind ORDER BY currency,kind",from,to);
  const reconciliation=await rows(db,`SELECT o.id,o.awb,o.status,o.cod_status,o.total_ron,COALESCE(SUM(CASE WHEN l.kind='cod_report' AND l.currency='RON' THEN l.amount_minor ELSE 0 END),0) AS report_minor,COALESCE(SUM(CASE WHEN l.kind='bank' AND l.currency='RON' THEN l.amount_minor ELSE 0 END),0) AS bank_minor,COALESCE(SUM(CASE WHEN l.kind IN('shipping','return','fee') AND l.currency='RON' THEN l.amount_minor ELSE 0 END),0) AS fee_minor,COALESCE(SUM(CASE WHEN l.currency<>'RON' THEN 1 ELSE 0 END),0) AS foreign_count FROM orders o LEFT JOIN packeta_ledger l ON l.order_id=o.id AND l.id NOT IN(SELECT id FROM packeta_voids) WHERE o.kind='order' AND o.awb<>'' GROUP BY o.id ORDER BY o.created_at DESC,o.id LIMIT 101 OFFSET ?`,page*100);
  if(u.searchParams.get("export")==="ledger"){
   const full=await rows(db,"SELECT l.*,v.reason AS void_reason FROM packeta_ledger l LEFT JOIN packeta_voids v ON v.id=l.id WHERE day BETWEEN ? AND ? ORDER BY day,l.id LIMIT 5001",from,to);if(full.length>5000)return json({error:"interval_too_large"},409);
   return new Response(csv([["Data","AWB","ID comandă","Tip","Referință","Monedă","Sumă","Notă","Stare","Motiv anulare"],...full.map(r=>[r.day,r.awb,r.order_id,r.kind,r.reference,r.currency,(r.amount_minor/100).toFixed(2),r.note,r.void_reason?"Anulată":"Activă",r.void_reason])]),{headers:{"Content-Type":"text/csv;charset=utf-8","Cache-Control":"private,no-store","Content-Disposition":"attachment; filename=shield-packeta-ledger.csv"}});
  }
  if(u.searchParams.get("export")==="shipments"){
   const full=await rows(db,"SELECT id,customer,email,phone,details,total_ron,status,awb FROM orders WHERE kind='order' AND status IN('confirmed','packing') AND awb='' AND date(created_at) BETWEEN ? AND ? ORDER BY created_at,id LIMIT 501",from,to);if(full.length>500)return json({error:"interval_too_large"},409);
   return new Response(csv([["OrderNumber","Recipient","Email","Phone","Country","PickupPointId","CarrierId","PickupPoint","PickupAddress","OrderTotalRON","COD_for_RO_only","COD_currency_for_RO_only"],...full.map(o=>{const d=JSON.parse(o.details);return [o.id,o.customer,o.email,o.phone,d.country,d.lockerId,d.carrierId,d.locker,d.lockerAddress,o.total_ron,d.country==="ro"?o.total_ron:"",d.country==="ro"?"RON":""];})]),{headers:{"Content-Type":"text/csv;charset=utf-8","Cache-Control":"private,no-store","Content-Disposition":"attachment; filename=shield-packeta-custom.csv"}});
  }
  return json({from,to,page,ledger:ledger.slice(0,100),more:ledger.length>100,sums,reconciliation:reconciliation.slice(0,100),moreOrders:reconciliation.length>100});
 }
 if(req.method!=="POST")return json({},405);
 const d=await body(req,180000);
 if(d?.action==="void"){
  if(typeof d.id!=="string"||!str(d.reason,500)||!d.reason.trim()||d.confirm!==true||!await first(db,"SELECT id FROM packeta_ledger WHERE id=?",d.id))return json({},400);
  const r=await db.prepare("INSERT INTO packeta_voids(id,reason) VALUES(?,?) ON CONFLICT(id) DO NOTHING").bind(d.id,d.reason.trim()).run();return json({ok:!!r.meta.changes},r.meta.changes?200:409);
 }
 if(d?.action==="remitted"){
  if(typeof d.order!=="string"||d.confirm!==true)return json({},400);
  const r=await db.prepare("UPDATE orders SET cod_status='remitted' WHERE id=? AND kind='order' AND status='delivered' AND awb<>'' AND total_ron>0 AND total_ron*100=(SELECT COALESCE(SUM(amount_minor),0) FROM packeta_ledger WHERE order_id=orders.id AND kind='bank' AND currency='RON' AND id NOT IN(SELECT id FROM packeta_voids)) AND total_ron*100=(SELECT COALESCE(SUM(amount_minor),0) FROM packeta_ledger WHERE order_id=orders.id AND kind='cod_report' AND currency='RON' AND id NOT IN(SELECT id FROM packeta_voids)) AND NOT EXISTS(SELECT 1 FROM packeta_ledger WHERE order_id=orders.id AND currency<>'RON' AND kind IN('bank','cod_report') AND id NOT IN(SELECT id FROM packeta_voids))").bind(d.order).run();
  return json({ok:!!r.meta.changes},r.meta.changes?200:409);
 }
 if(!["preview","import"].includes(d?.action)||!Array.isArray(d.entries)||d.entries.length<1||d.entries.length>50)return json({},400);
 const outcomes=[],statements=[],seen=new Set();
 for(const [index,input] of d.entries.entries()){
  const x=parse(input);if(!x){outcomes.push({index,status:"invalid"});continue;}
  let order=null;if(x.awb){const match=await rows(db,"SELECT id FROM orders WHERE kind='order' AND upper(replace(trim(awb),' ',''))=? LIMIT 2",x.awb);if(match.length!==1){outcomes.push({index,status:match.length?"ambiguous":"unmatched"});continue;}order=match[0].id;}
  const key=JSON.stringify([x.awb,x.kind,x.reference,x.currency]);const existing=await first(db,"SELECT l.amount_minor,l.day,v.id AS voided FROM packeta_ledger l LEFT JOIN packeta_voids v ON v.id=l.id WHERE awb=? AND kind=? AND reference=? AND currency=?",x.awb,x.kind,x.reference,x.currency);
  if(existing||seen.has(key)){outcomes.push({index,status:existing&&!existing.voided&&existing.amount_minor===x.amount_minor&&existing.day===x.day?"duplicate":"conflict"});continue;}seen.add(key);
  outcomes.push({index,status:"ready",order,currency:x.currency,amount_minor:x.amount_minor});
  statements.push(db.prepare("INSERT INTO packeta_ledger(id,order_id,awb,kind,reference,day,currency,amount_minor,note) VALUES(?,?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),order,x.awb,x.kind,x.reference,x.day,x.currency,x.amount_minor,x.note));
 }
 if(d.action==="preview")return json({outcomes});
 if(outcomes.some(x=>!["ready","duplicate"].includes(x.status)))return json({outcomes,error:"check_rows"},409);
 if(statements.length){try{await db.batch(statements);}catch{return json({error:"conflict"},409);}}
 return json({outcomes,imported:statements.length});
}
