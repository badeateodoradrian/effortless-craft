import {ensureOrderNumbers,orderNumber} from "./order-number.mjs";
import {syncDocuments} from "./documents.mjs";
import {ensureCommerce} from "./commerce.mjs";
import {ensureWorkflow} from "./workflow.mjs";
// Private admin-only notification preparation and audit log. No WhatsApp API calls.
export const defaults=Object.freeze({
 confirmed:"Bună ziua, {nume}! Vă confirmăm primirea comenzii dumneavoastră #{comanda}. Comanda va fi gata în aproximativ {zile} zile. Vă mulțumim pentru încredere!",
 shipped:"Bună ziua, {nume}! Comanda dumneavoastră #{comanda} a fost expediată. {detalii_curier}{urmarire} Vă mulțumim!",
 cancelled:"Bună ziua, {nume}! Vă informăm că a fost anulată comanda dumneavoastră #{comanda}.{motiv_anulare} Vă mulțumim pentru înțelegere!",
 custom:"{mesaj}"
});
export const variables=["nume","comanda","zile","awb","curier","link_urmarire","motiv","mesaj","urmarire","detalii_curier","motiv_anulare"];
const kinds=Object.keys(defaults);
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"}});
const invalid=(error="invalid")=>json({error},400);
const missing=()=>json({error:"not_found"},404);
const text=(v,max)=>typeof v==="string"&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v)&&v===v.toWellFormed();
const id=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
export function normalizePhone(raw){
 if(typeof raw!=="string"||raw.length>40||!/^[+\d\s().-]+$/.test(raw))return null;
 let v=raw.replace(/[\s().-]/g,"");
 if(/^0[237]\d{8}$/.test(v))v="+40"+v.slice(1);
 else if(v.startsWith("00"))v="+"+v.slice(2);
 else if(/^40[2-9]\d{8}$/.test(v))v="+"+v;
 else if(!v.startsWith("+"))return null;
 if(!/^\+[1-9]\d{6,14}$/.test(v))return null;
 if(v.startsWith("+40")&&!/^\+40[2-9]\d{8}$/.test(v))return null;
 return v;
}
export function templateValid(s){
 return text(s,4000)&&!!s.trim()&&[...s.matchAll(/\{([^{}]*)\}/g)].every(m=>variables.includes(m[1]))&&!/[{}]/.test(s.replace(/\{[^{}]*\}/g,""));
}
export function applyTemplate(template,values){return template.replace(/\{([^{}]*)\}/g,(_,key)=>String(values[key]??"")).trim();}
const sentence=s=>!s?"":/[.!?…]$/.test(s)?s:s+".";
function safeLink(value){
 if(!value)return "";
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}
}
export function valuesFor(order,d){
 const type=d.type;
 if(!kinds.includes(type))return null;
 const vals={nume:order.customer,comanda:order.orderNumber||order.id,zile:"",awb:order.awb||"",curier:"",link_urmarire:"",motiv:"",mesaj:"",urmarire:"",detalii_curier:"",motiv_anulare:""};
 if(type==="confirmed"){
  if(!Number.isInteger(d.days)||d.days<1||d.days>365)return null;vals.zile=d.days;
 }
 if(type==="shipped"){
  if(!text(d.awb??"",80)||/[\r\n]/.test(d.awb??"")||!text(d.courier??"",120)||/[\r\n]/.test(d.courier??"")||!text(d.tracking??"",1000)||/[\r\n]/.test(d.tracking??""))return null;
  const link=safeLink((d.tracking||"").trim());if(link===null)return null;
  vals.awb=(d.awb||order.awb||"").trim();vals.curier=(d.courier||"").trim();vals.link_urmarire=link;
  vals.detalii_curier=vals.curier?" Curier: "+sentence(vals.curier):"";
  vals.urmarire=link?" Puteți urmări coletul aici: "+link+".":"";
 }
 if(type==="cancelled"){
  if(!text(d.reason??"",1000))return null;vals.motiv=(d.reason||"").trim();vals.motiv_anulare=vals.motiv?" "+sentence(vals.motiv):"";
 }
 if(type==="custom"){
  if(!text(d.message,4000)||!d.message.trim())return null;vals.mesaj=d.message.trim();
 }
 return vals;
}
export async function ensureWhatsApp(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS whatsapp_templates (type TEXT PRIMARY KEY, template TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS whatsapp_notifications (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), type TEXT NOT NULL, phone TEXT NOT NULL, message TEXT NOT NULL, awb TEXT NOT NULL DEFAULT '', courier TEXT NOT NULL DEFAULT '', tracking TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, opened_at TEXT, last_opened_at TEXT, open_count INTEGER NOT NULL DEFAULT 0, last_method TEXT, confirmed_at TEXT)").run();
 await db.prepare("CREATE INDEX IF NOT EXISTS whatsapp_order_history ON whatsapp_notifications(order_id,created_at DESC,id DESC)").run();
}
async function templates(db){
 const rows=(await db.prepare("SELECT type,template FROM whatsapp_templates").all()).results;
 return {...defaults,...Object.fromEntries(rows.filter(r=>kinds.includes(r.type)&&templateValid(r.template)).map(r=>[r.type,r.template]))};
}
const notification=(db,id,order)=>db.prepare("SELECT * FROM whatsapp_notifications WHERE id=? AND order_id=?").bind(id,order).first();
export async function whatsappAdmin(req,db,body){
 const u=new URL(req.url),action=u.pathname.split("/").pop();
 if(!["GET","POST"].includes(req.method))return json({},405);
 await ensureWhatsApp(db);
 if(action==="templates"){
  if(req.method==="GET")return json({templates:await templates(db),variables});
  const d=await body(req,100000);
  if(!d?.templates||!kinds.every(k=>templateValid(d.templates[k]))||!d.templates.custom.includes("{mesaj}"))return invalid("template");
  await db.batch(kinds.map(k=>db.prepare("INSERT INTO whatsapp_templates(type,template) VALUES(?,?) ON CONFLICT(type) DO UPDATE SET template=excluded.template,updated_at=CURRENT_TIMESTAMP").bind(k,d.templates[k])));
  return json({templates:await templates(db),variables});
 }
 if(action==="history"&&req.method==="GET"){
  const order=u.searchParams.get("order"),page=Math.max(0,Math.min(100000,parseInt(u.searchParams.get("page")||"0",10)||0));
  if(!id(order))return invalid();
  const o=await db.prepare("SELECT id,customer,phone,awb FROM orders WHERE id=?").bind(order).first();
  if(!o)return missing();
  await ensureOrderNumbers(db);o.orderNumber=await orderNumber(db,o.id);
  const rows=(await db.prepare("SELECT * FROM whatsapp_notifications WHERE order_id=? ORDER BY created_at DESC,rowid DESC LIMIT 26 OFFSET ?").bind(order,page*25).all()).results;
  const shipment=await db.prepare("SELECT awb,courier,tracking FROM whatsapp_notifications WHERE order_id=? AND type='shipped' AND awb=? ORDER BY created_at DESC,rowid DESC LIMIT 1").bind(order,o.awb).first();
  return json({order:o,phoneValid:!!normalizePhone(o.phone),rows:rows.slice(0,25),more:rows.length>25,page,shipment:shipment||null});
 }
 if(req.method!=="POST")return json({},405);
 const d=await body(req,30000);
 if(!d||!id(d.order)||!id(d.id))return invalid();
 if(action==="prepare"){
  const o=await db.prepare("SELECT id,customer,phone,awb FROM orders WHERE id=?").bind(d.order).first();if(!o)return missing();
  const phone=normalizePhone(o.phone);if(!phone)return invalid("phone");
  const existing=await notification(db,d.id,d.order);if(existing)return json({notification:existing});
  await ensureOrderNumbers(db);o.orderNumber=await orderNumber(db,o.id);const vals=valuesFor(o,d);if(!vals)return invalid();
  const t=await templates(db);let message=applyTemplate(t[d.type],vals);if(d.type==="shipped"&&!vals.awb)message=message.replace(/Număr AWB:\s*\./gi,"").replace(/  +/g," ");if(d.type==="confirmed"&&!message.includes("24 de ore"))message+=" Dacă doriți să renunțați la comandă, vă rugăm să ne scrieți în maximum 24 de ore. Aceasta nu limitează drepturile legale.";
  if(!text(message,4000)||!message.trim())return invalid("length");
  const insert=db.prepare("INSERT INTO whatsapp_notifications(id,order_id,type,phone,message,awb,courier,tracking) VALUES(?,?,?,?,?,?,?,?)").bind(d.id,d.order,d.type,phone,message,d.type==="shipped"?vals.awb:"",vals.curier,vals.link_urmarire);
  if(d.type==="shipped"){
   // Existing order AWB remains the canonical AWB. Metadata is retained with the notification.
   await db.batch([insert,db.prepare("UPDATE orders SET awb=? WHERE id=?").bind(vals.awb,d.order)]);
  }else if(d.type==="confirmed"){await ensureWorkflow(db);await db.batch([insert,db.prepare("INSERT INTO studio_wa_days VALUES(?,?)").bind(d.id,d.days)]);}else await insert.run();
  if(d.type==="shipped")try{await syncDocuments(db,d.order);}catch{}
  return json({notification:await notification(db,d.id,d.order)});
 }
 if(action==="open"){
  if(!["app","web"].includes(d.method))return invalid();
  const r=await db.prepare("UPDATE whatsapp_notifications SET opened_at=COALESCE(opened_at,CURRENT_TIMESTAMP),last_opened_at=CURRENT_TIMESTAMP,open_count=open_count+1,last_method=? WHERE id=? AND order_id=?").bind(d.method,d.id,d.order).run();
  return r.meta.changes?json({notification:await notification(db,d.id,d.order)}):missing();
 }
 if(action==="confirm"){
  if(d.confirm!==true)return invalid();
  await ensureWorkflow(db);
  const [r]=await db.batch([db.prepare("UPDATE whatsapp_notifications SET confirmed_at=COALESCE(confirmed_at,CURRENT_TIMESTAMP) WHERE id=? AND order_id=? AND opened_at IS NOT NULL").bind(d.id,d.order),db.prepare("INSERT INTO studio_deadlines(order_id,due) SELECT n.order_id,date(n.confirmed_at,'+'||w.days||' days') FROM whatsapp_notifications n JOIN studio_wa_days w ON w.notification_id=n.id WHERE n.id=? AND n.order_id=? AND n.confirmed_at IS NOT NULL AND n.type='confirmed' ON CONFLICT(order_id) DO NOTHING").bind(d.id,d.order)]);
  if(!r.meta.changes)return json({error:"not_opened"},409);
  let statusUpdated=false;
  if(d.updateStatus===true){const n=await notification(db,d.id,d.order);const previous={confirmed:["new"],shipped:["confirmed","packing"],cancelled:["new","confirmed","packing"]}[n.type];if(previous){try{await ensureCommerce(db);const statement=await db.prepare("UPDATE orders SET status=? WHERE id=? AND status IN ("+previous.map(()=>"?").join(",")+")").bind(n.type,d.order,...previous).run();statusUpdated=statement.meta.changes===1;}catch{}}}
  try{await syncDocuments(db,d.order);}catch{}
  return json({notification:await notification(db,d.id,d.order),statusUpdated});
 }
 return missing();
}

