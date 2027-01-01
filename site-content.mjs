import {contentCatalog} from "./public/content-catalog.mjs";
const keys=new Set(contentCatalog.map(x=>x.key));
export const mediaSlots=[
 {slot:"hero",label:"Prima pagină – prezentare",type:"image",dimensions:"1774 × 1450 px",w:1774,h:1450,default:"/presentation/overview.webp?v=gold"},
 ...["rfid","overprinting","nfc"].map(slot=>({slot,label:"Tehnologie – "+slot.toUpperCase(),type:"image",dimensions:"1122 × 1402 px",w:1122,h:1402,default:"/presentation/"+slot+".webp"})),
 {slot:"logo",label:"Logo magazin",type:"image",dimensions:"960 × 657 px · transparent",w:960,h:657,default:"/brand/logo-gold.webp"},
 {slot:"pro-promo",label:"Imagine editorială PRO",type:"image",dimensions:"1200 × 1200 px",w:1200,h:1200,default:"/pro.webp"},
 ...["AIR","CORE","PRO","SIGNATURE","BESPOKE","HOME"].map(sku=>({slot:"video-"+sku,label:sku==="HOME"?"Video prima pagină":"Video SHIELD "+sku,type:"video",dimensions:"1280 × 720 px · 16:9 / 720 × 1280 px · 9:16"}))
];
const findSlot=s=>mediaSlots.find(x=>x.slot===s);
const CHUNK=512*1024,MAX_VIDEO=8*1024*1024,MAX_IMAGE=750*1024;
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private,no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex"}});
const list=async(db,q,...a)=>(await db.prepare(q).bind(...a).all()).results;
const first=(db,q,...a)=>db.prepare(q).bind(...a).first();
export async function ensureSiteContent(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS site_text (key TEXT NOT NULL, language TEXT NOT NULL, value TEXT NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(key,language))").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS site_media (slot TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes INTEGER NOT NULL, version TEXT NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP)").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS site_media_chunks (slot TEXT NOT NULL, part INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY(slot,part))").run();
}
export async function getSiteContent(db){
 const out={text:{},media:{}};
 try{
  const [rows,media]=await Promise.all([list(db,"SELECT key,language,value FROM site_text"),list(db,"SELECT slot,mime,bytes,version FROM site_media")]);
  for(const r of rows)if(keys.has(r.key)&&["ro","en"].includes(r.language)){(out.text[r.key]||={})[r.language]=r.value;}
  for(const r of media)if(findSlot(r.slot))out.media[r.slot]={bytes:r.bytes,mime:r.mime,version:r.version};
 }catch(e){if(!String(e).includes("no such table"))throw e;}
 return out;
}
const encode=b=>{if(typeof b.toBase64==="function")return b.toBase64();let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);};
const decode=s=>{if(typeof Uint8Array.fromBase64==="function")return Uint8Array.fromBase64(s);const v=atob(s),b=new Uint8Array(v.length);for(let i=0;i<v.length;i++)b[i]=v.charCodeAt(i);return b;};
async function binary(req,max){
 if(Number(req.headers.get("Content-Length"))>max||!req.body)return null;
 const reader=req.body.getReader(),out=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel();return null;}out.push(value);}}finally{reader.releaseLock();}
 if(!n)return null;const bytes=new Uint8Array(n);let i=0;for(const c of out){bytes.set(c,i);i+=c.length;}return bytes;
}
function mimeOk(bytes,type){const t=(i,n)=>String.fromCharCode(...bytes.slice(i,i+n));return type==="video"?bytes.length>=24&&t(4,4)==="ftyp":bytes.length>=16&&t(0,4)==="RIFF"&&t(8,4)==="WEBP";}
function validText(v){return typeof v==="string"&&v.length<=8000&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);}
export async function siteAdmin(req,db,body){
 await ensureSiteContent(db);
 const u=new URL(req.url);
 if(req.method==="GET")return json({catalog:contentCatalog,slots:mediaSlots,...await getSiteContent(db)});
 if(req.method!=="POST")return json({},405);
 const slot=u.searchParams.get("slot");
 if(slot){
  const spec=findSlot(slot);if(!spec)return json({error:"slot"},400);
  const mime=spec.type==="video"?"video/mp4":"image/webp";
  if(req.headers.get("Content-Type")!==mime)return json({error:"format"},415);
  const bytes=await binary(req,spec.type==="video"?MAX_VIDEO:MAX_IMAGE);if(!bytes)return json({error:"size"},413);
  if(!mimeOk(bytes,spec.type))return json({error:"format"},415);
  const version=crypto.randomUUID();
  const statements=[db.prepare("DELETE FROM site_media_chunks WHERE slot=?").bind(slot)];
  for(let i=0;i<bytes.length;i+=CHUNK)statements.push(db.prepare("INSERT INTO site_media_chunks(slot,part,data) VALUES(?,?,?)").bind(slot,i/CHUNK,encode(bytes.subarray(i,i+CHUNK))));
  statements.push(db.prepare("INSERT INTO site_media(slot,mime,bytes,version) VALUES(?,?,?,?) ON CONFLICT(slot) DO UPDATE SET mime=excluded.mime,bytes=excluded.bytes,version=excluded.version,updated=CURRENT_TIMESTAMP").bind(slot,mime,bytes.length,version));
  // D1 batch is atomic: readers never see an incomplete replacement.
  await db.batch(statements);return json({ok:true,slot,version,bytes:bytes.length});
 }
 const d=await body(req,350000);if(!d||typeof d!=="object")return json({},400);
 if(d.action==="remove-media"){
  if(!findSlot(d.slot))return json({},400);
  await db.batch([db.prepare("DELETE FROM site_media_chunks WHERE slot=?").bind(d.slot),db.prepare("DELETE FROM site_media WHERE slot=?").bind(d.slot)]);return json({ok:true});
 }
 if(d.action!=="save"||!Array.isArray(d.entries)||!d.entries.length||d.entries.length>80)return json({},400);
 const seen=new Set(),statements=[];
 for(const a of d.entries){
  if(!a||!keys.has(a.key)||!["ro","en"].includes(a.lang)||!(a.value===null||validText(a.value))||seen.has(a.key+":"+a.lang))return json({},400);
  if(a.value!==null&&(a.key.startsWith("legal-")||a.key.startsWith("seo-"))&&!a.value.trim())return json({},400);
  seen.add(a.key+":"+a.lang);
  statements.push(a.value===null?db.prepare("DELETE FROM site_text WHERE key=? AND language=?").bind(a.key,a.lang):db.prepare("INSERT INTO site_text(key,language,value) VALUES(?,?,?) ON CONFLICT(key,language) DO UPDATE SET value=excluded.value,updated=CURRENT_TIMESTAMP").bind(a.key,a.lang,a.value));
 }
 await db.batch(statements);return json({ok:true});
}
export async function siteMedia(req,db){
 if(!["GET","HEAD"].includes(req.method))return json({},405);
 const u=new URL(req.url),slot=u.searchParams.get("slot");if(!findSlot(slot))return json({},404);
 try{
  const meta=await first(db,"SELECT mime,bytes,version FROM site_media WHERE slot=?",slot);if(!meta)return json({},404);
  const size=meta.bytes,range=req.headers.get("Range");let start=0,end=size-1,partial=false;
  const h={"Content-Type":meta.mime,"Accept-Ranges":"bytes","Cache-Control":u.searchParams.get("v")===meta.version?"public,max-age=86400":"no-cache","X-Content-Type-Options":"nosniff",ETag:'"'+meta.version+'"'};
  if(range){
   const m=range.match(/^bytes=(\d*)-(\d*)$/);
   if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{...h,"Content-Range":"bytes */"+size}});
   if(!m[1]){start=Math.max(0,size-Number(m[2]));}else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>=size||start>end)return new Response(null,{status:416,headers:{...h,"Content-Range":"bytes */"+size}});
   partial=true;h["Content-Range"]="bytes "+start+"-"+end+"/"+size;
  }
  h["Content-Length"]=String(end-start+1);
  if(req.method==="HEAD")return new Response(null,{status:partial?206:200,headers:h});
  // Joining on the same version protects against a replacement between metadata and chunk reads.
  const chunks=await list(db,"SELECT c.part,c.data FROM site_media_chunks c JOIN site_media m ON m.slot=c.slot WHERE c.slot=? AND m.version=? AND c.part BETWEEN ? AND ? ORDER BY c.part",slot,meta.version,Math.floor(start/CHUNK),Math.floor(end/CHUNK));
  const result=new Uint8Array(end-start+1);let cursor=0;
  for(const r of chunks){const b=decode(r.data),from=Math.max(0,start-r.part*CHUNK),to=Math.min(b.length,end-r.part*CHUNK+1);if(to>from){result.set(b.subarray(from,to),cursor);cursor+=to-from;}}
  if(cursor!==result.length)return json({error:"changed"},503);
  return new Response(result,{status:partial?206:200,headers:h});
 }catch(e){return json({},String(e).includes("no such table")?404:503);}
}
