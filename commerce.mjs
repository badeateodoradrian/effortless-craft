import {defaultPerformance,normalizePerformance} from "./public/performance.mjs";
import {modelIds,modelPrices,constructionOptions,finishes,hardwareFinishes,normalizeLine,deliveryModes} from "./public/configuration.mjs";
const skus=modelIds.map(x=>x.toUpperCase());
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const str=(v,max)=>typeof v==="string"&&v.length<=max&&!v.includes("\0");
export const variantKey=l=>[l.model.toUpperCase(),l.construction,l.finish,l.hardware].join("-");
export const validVariant=k=>typeof k==="string"&&skus.slice(0,4).some((s,i)=>constructionOptions(i).some(c=>finishes.some(f=>hardwareFinishes.some(h=>k===[s,c,f,h].join("-")))));
const photoKey=k=>typeof k==="string"&&/^(AIR|CORE|PRO|SIGNATURE|BESPOKE)-(CARBON|ORIGINAL|GRANITE)-(BRONZE|NICKEL|STEEL)-(artistic|exterior|interior|profile|detail|packaging)$/.test(k);
export async function ensureCommerce(db){
 for(const sql of [
 "CREATE TABLE IF NOT EXISTS shop_products (sku TEXT PRIMARY KEY, config TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS shop_variants (key TEXT PRIMARY KEY, stock INTEGER NOT NULL CHECK(stock>=0), hidden INTEGER NOT NULL DEFAULT 0)",
 "CREATE TABLE IF NOT EXISTS shop_variant_modes (key TEXT PRIMARY KEY, mode TEXT NOT NULL CHECK(mode IN ('in_stock','made_to_order','preorder')))",
 "CREATE TABLE IF NOT EXISTS shop_photos (key TEXT PRIMARY KEY, data TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS shop_settings (id INTEGER PRIMARY KEY CHECK(id=1), cfg TEXT NOT NULL)",
 "CREATE TABLE IF NOT EXISTS shop_discounts (code TEXT PRIMARY KEY, percent INTEGER NOT NULL CHECK(percent BETWEEN 1 AND 90), active INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS shop_certificates (code TEXT PRIMARY KEY, sku TEXT NOT NULL, serial TEXT UNIQUE NOT NULL, issued TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)",
 "CREATE TABLE IF NOT EXISTS shop_stock_applied (id TEXT PRIMARY KEY)"
 ])await db.prepare(sql).run();
 // First confirmation consumes tracked stock once. Entire status update and stock debit are atomic in SQLite.
 const trigger=`CREATE TRIGGER IF NOT EXISTS shop_confirm_stock AFTER UPDATE OF status ON orders
 WHEN NEW.kind='order' AND OLD.status NOT IN ('confirmed','packing','shipped','delivered') AND NEW.status IN ('confirmed','packing','shipped','delivered')
 AND NOT EXISTS(SELECT 1 FROM shop_stock_applied WHERE id=NEW.id)
 BEGIN
 SELECT CASE WHEN EXISTS(SELECT 1 FROM shop_variants v JOIN (
 SELECT upper(json_extract(value,'$.model'))||'-'||json_extract(value,'$.construction')||'-'||json_extract(value,'$.finish')||'-'||json_extract(value,'$.hardware') AS k,SUM(json_extract(value,'$.quantity')) AS qty FROM json_each(NEW.details,'$.items') GROUP BY k
 ) q ON q.k=v.key WHERE (q.qty>v.stock AND COALESCE((SELECT mode FROM shop_variant_modes WHERE key=v.key),'in_stock')='in_stock') OR v.hidden=1) THEN RAISE(ABORT,'variant_stock') END;
 UPDATE shop_variants SET stock=MAX(0,stock-(SELECT SUM(json_extract(value,'$.quantity')) FROM json_each(NEW.details,'$.items') WHERE upper(json_extract(value,'$.model'))||'-'||json_extract(value,'$.construction')||'-'||json_extract(value,'$.finish')||'-'||json_extract(value,'$.hardware')=shop_variants.key)) WHERE key IN (SELECT upper(json_extract(value,'$.model'))||'-'||json_extract(value,'$.construction')||'-'||json_extract(value,'$.finish')||'-'||json_extract(value,'$.hardware') FROM json_each(NEW.details,'$.items'));
 UPDATE product_availability SET stock=MAX(0,stock-COALESCE((SELECT SUM(json_extract(value,'$.quantity')) FROM json_each(NEW.details,'$.items') WHERE upper(json_extract(value,'$.model'))=sku AND NOT EXISTS(SELECT 1 FROM shop_variants WHERE key=upper(json_extract(value,'$.model'))||'-'||json_extract(value,'$.construction')||'-'||json_extract(value,'$.finish')||'-'||json_extract(value,'$.hardware'))),0));
 INSERT INTO shop_stock_applied(id) VALUES(NEW.id);
 END`;
 const current=await db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name='shop_confirm_stock'").first();
 if(!current||!current.sql.includes("shop_variant_modes")){
  const statements=[db.prepare("DROP TRIGGER IF EXISTS shop_confirm_stock"),db.prepare(trigger)];
  if(typeof db.batch==="function")await db.batch(statements);else for(const statement of statements)await statement.run();
 }
}
export async function commerce(db,privateView=false,readOnly=false){
 if(!readOnly)await ensureCommerce(db);
 const [p,v,ph,s]=await Promise.all([
 db.prepare("SELECT sku,config FROM shop_products").all(),db.prepare("SELECT v.key,v.stock,v.hidden,COALESCE(m.mode,'in_stock') AS mode FROM shop_variants v LEFT JOIN shop_variant_modes m ON v.key=m.key").all(),db.prepare("SELECT key FROM shop_photos").all(),db.prepare("SELECT cfg FROM shop_settings WHERE id=1").first()]);
 const products=skus.map((sku,i)=>{const a=JSON.parse(p.results.find(x=>x.sku===sku)?.config||"{}");return {sku,price:a.price??modelPrices[i],hidden:!!a.hidden,specs:a.specs||{},performance:normalizePerformance(a.performance)||defaultPerformance(sku),...(privateView?{cost:a.cost??null}:{} )}});
 const settings=JSON.parse(s?.cfg||"{}");
 const result={products,variants:v.results.map(x=>({...x,hidden:!!x.hidden})),photos:ph.results.map(x=>x.key),settings};
 if(privateView){result.discounts=(await db.prepare("SELECT code,percent,active FROM shop_discounts ORDER BY code").all()).results;result.certificates=(await db.prepare("SELECT * FROM shop_certificates ORDER BY issued DESC LIMIT 200").all()).results;}
 return result;
}
export async function saveCommerce(db,action,d){
 if(!d||typeof d!=="object")return false;
 await ensureCommerce(db);
 let sql,args;
 if(action==="product"){
 if(!skus.includes(d.sku)||typeof d.hidden!=="boolean"||!(d.sku==="BESPOKE"?d.price===null:int(d.price,1,100000))||!(d.cost===null||int(d.cost,0,100000))||!d.specs||typeof d.specs!=="object")return false;
 const specs={};for(const k of ["dimensions","weight","cards","material","origin","descriptionRo","descriptionEn"]){if(!str(d.specs[k]??"",500))return false;specs[k]=(d.specs[k]??"").trim();}
 const old=await db.prepare("SELECT config FROM shop_products WHERE sku=?").bind(d.sku).first();
 const performance=d.performance===undefined?(normalizePerformance(JSON.parse(old?.config||"{}").performance)||defaultPerformance(d.sku)):normalizePerformance(d.performance);if(!performance)return false;
 sql="INSERT INTO shop_products VALUES(?,?) ON CONFLICT(sku) DO UPDATE SET config=excluded.config";args=[d.sku,JSON.stringify({price:d.price,cost:d.cost,hidden:d.hidden,specs,performance})];
 }else if(action==="variant"){
 if(!validVariant(d.key)||!int(d.stock,0,100000)||typeof d.hidden!=="boolean"||(d.mode!==undefined&&!deliveryModes.includes(d.mode)))return false;
 const statements=[db.prepare("INSERT INTO shop_variants VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET stock=excluded.stock,hidden=excluded.hidden").bind(d.key,d.stock,+d.hidden)];
 if(d.mode!==undefined)statements.push(db.prepare("INSERT INTO shop_variant_modes VALUES(?,?) ON CONFLICT(key) DO UPDATE SET mode=excluded.mode").bind(d.key,d.mode));
 if(typeof db.batch==="function")await db.batch(statements);else for(const statement of statements)await statement.run();return true;
 }else if(action==="settings"){
 if(!str(d.whatsapp,16)||!(d.whatsapp===""||/^\+[1-9]\d{6,14}$/.test(d.whatsapp))||typeof d.gift!=="boolean")return false;
 sql="INSERT INTO shop_settings VALUES(1,?) ON CONFLICT(id) DO UPDATE SET cfg=excluded.cfg";args=[JSON.stringify({whatsapp:d.whatsapp,gift:d.gift})];
 }else if(action==="discount"){
 if(!str(d.code,24)||! /^[A-Z0-9_-]{3,24}$/.test(d.code)||d.code.startsWith("SR-")||!int(d.percent,1,90)||typeof d.active!=="boolean")return false;
 sql="INSERT INTO shop_discounts VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET percent=excluded.percent,active=excluded.active";args=[d.code,d.percent,+d.active];
 }else if(action==="photo"){
 if(!photoKey(d.key))return false;
 if(d.data===null){sql="DELETE FROM shop_photos WHERE key=?";args=[d.key];}
 else{
 if(!str(d.data,700000)||! /^[A-Za-z0-9+/]+={0,2}$/.test(d.data))return false;
 try{const b=atob(d.data);if(b.slice(0,4)!=="RIFF"||b.slice(8,12)!=="WEBP"||b.length>525000)return false;}catch{return false;}
 sql="INSERT INTO shop_photos VALUES(?,?) ON CONFLICT(key) DO UPDATE SET data=excluded.data";args=[d.key,d.data];
 }
 }else if(action==="certificate"){
 if(!["SIGNATURE","BESPOKE"].includes(d.sku)||!str(d.serial,60)||! /^[A-Za-z0-9-]{2,60}$/.test(d.serial))return false;
 sql="INSERT INTO shop_certificates(code,sku,serial) VALUES(?,?,?)";args=[crypto.randomUUID(),d.sku,d.serial];
 }else return false;
 await db.prepare(sql).bind(...args).run();return true;
}
export async function publicPhoto(db,key){
 if(!photoKey(key))return new Response(null,{status:404});
 await ensureCommerce(db);const r=await db.prepare("SELECT data FROM shop_photos WHERE key=?").bind(key).first();
 if(!r)return new Response(null,{status:404});
 return new Response(Uint8Array.from(atob(r.data),x=>x.charCodeAt(0)),{headers:{"Content-Type":"image/webp","X-Content-Type-Options":"nosniff","Cache-Control":"no-cache"}});
}
export async function certificate(db,code){
 if(!/^[a-f0-9-]{36}$/.test(code||""))return null;
 await ensureCommerce(db);return await db.prepare("SELECT sku,serial,issued FROM shop_certificates WHERE code=?").bind(code).first()||null;
}
export async function discount(db,code){
 if(typeof code!=="string"||! /^[A-Z0-9_-]{3,24}$/.test(code))return null;
 await ensureCommerce(db);return await db.prepare("SELECT percent FROM shop_discounts WHERE code=? AND active=1").bind(code).first()||null;
}

