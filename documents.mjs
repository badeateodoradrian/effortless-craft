import {ensureOrderNumbers,orderNumber} from "./order-number.mjs";
// Private operational documents; no tax invoice, payment receipt or carrier label.
const first=(db,q,...a)=>db.prepare(q).bind(...a).first();
const safeParse=s=>{try{return JSON.parse(s||"{}")}catch{return {}}};
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private,no-store","X-Robots-Tag":"noindex","Referrer-Policy":"no-referrer"}});
const id=x=>typeof x==="string"&&/^[a-f0-9-]{36}$/i.test(x);
const titles={request:"Solicitare înregistrată",confirmation:"Confirmare comandă",production:"Fișă de producție",quality:"Fișă control calitate",care:"Instrucțiuni întreținere",withdrawal:"Formular de retragere",shipment:"Fișă de expediere",thanks:"Notă de mulțumire",warranty:"Document informativ de garanție",gift:"Mesaj cadou"};
export async function ensureDocuments(db){await db.prepare("CREATE TABLE IF NOT EXISTS studio_documents (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, kind TEXT NOT NULL, fingerprint TEXT NOT NULL, snapshot TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(order_id,kind,fingerprint))").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS studio_document_templates (kind TEXT NOT NULL, language TEXT NOT NULL, config TEXT NOT NULL, updated TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(kind,language))").run();
 await db.prepare("CREATE TABLE IF NOT EXISTS studio_manual_documents (id TEXT PRIMARY KEY, kind TEXT NOT NULL, snapshot TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP)").run();
}
const str=x=>String(x??"");
export function buildDocuments(o,s={},j={},deadline={}){
 const d=safeParse(o.details),c=safeParse(j.config),en=o.lang==="en",t=(ro,english)=>en?english:ro;
 const seller=[s.seller,s.registration,s.address,s.email,s.phone].filter(Boolean).join(" · ");
 const items=(Array.isArray(d.items)?d.items:[]).map(x=>[x.model,x.construction,x.finish,x.hardware,x.technology,"× "+x.quantity].filter(Boolean).join(" · ")).join("\n")||str(d.model||"BESPOKE");
 const base={order:o.orderNumber||o.id,language:o.lang,seller,orderDate:o.created_at,items,customer:o.customer};
 const result=[];
 const add=(kind,title,lines,extra={})=>result.push({kind,...base,...extra,title,lines:lines.filter(x=>x!==""&&x!=null)});
 if(o.kind!=="order"||o.status==="new"){add("request",t(titles.request,"Request received"),[t("Solicitare primită, fără confirmare de expediere sau plată.","Request received; shipping and payment are not confirmed.")]);return result;}
 if(["cancelled","returned"].includes(o.status))return result;
 add("confirmation",t(titles.confirmation,"Order confirmation"),[t("Valoare comandă: ","Order value: ")+str(o.total_ron)+" RON",t("Plată ramburs · livrare standard gratuită","Cash on delivery · free standard delivery"),deadline.due?t("Termen estimat: ","Estimated completion: ")+deadline.due:""]);
 add("production",t(titles.production,"Production sheet"),[t("Lot: ","Batch: ")+str(c.lot),t("Etapă: ","Stage: ")+str(j.stage),str(c.notes),str(c.design)],{internal:true});
 if(c.qc===true)add("quality",t(titles.quality,"Quality control sheet"),[t("Control efectuat și bifat în atelier.","Quality check recorded by the workshop."),t("Lot: ","Batch: ")+str(c.lot)],{internal:true});
 add("care",t(titles.care,"Care instructions"),[t("Curățare cu apă rece și săpun. Evită temperaturile excesive și solicitările mecanice neobișnuite.","Clean with cold water and soap. Avoid excessive heat and unusual mechanical stress.")]);
 add("withdrawal",t(titles.withdrawal,"Withdrawal form"),[t("Adresă retur: ","Return address: ")+str(s.returnAddress),t("Data primirii: __________","Date received: __________"),t("Notific retragerea din contract pentru comanda indicată.","I notify the withdrawal from the contract for the referenced order."),t("Data / semnătura (pe hârtie): __________","Date / signature (on paper): __________")]);
 add("warranty",t(titles.warranty,"Warranty information"),[t("Garanție și drepturi de conformitate: consultă condițiile publicate la /legal.html#/ro/warranty. Păstrează documentele de achiziție.","Warranty and conformity rights: see /legal.html#/en/warranty. Keep proof of purchase.")]);
 add("thanks",t(titles.thanks,"Thank you"),[t("Îți mulțumim pentru alegerea SHIELD.","Thank you for choosing SHIELD.")]);
 if(d.gift&&d.giftMessage)add("gift",t(titles.gift,"Gift message"),[str(d.giftMessage)],{customer:"",items:"",order:"",orderDate:""});
 if(o.awb)add("shipment",t(titles.shipment,"Dispatch sheet"),[str(d.locker),str(d.lockerAddress),str(d.country),t("ID punct: ","Pickup ID: ")+str(d.lockerId),t("AWB: ","Tracking number: ")+o.awb,t("Ramburs: ","COD: ")+str(o.total_ron)+" RON",t("Fișă internă, nu este eticheta oficială Packeta.","Internal sheet; not the official Packeta label.")],{internal:true});
 return result;
}
async function optional(db,q,...a){try{return await first(db,q,...a)}catch(e){if(String(e).includes("no such table"))return null;throw e;}}
export async function syncDocuments(db,order){
 await ensureDocuments(db);const o=await first(db,"SELECT * FROM orders WHERE id=?",order);if(!o)return null;
 await ensureOrderNumbers(db);o.orderNumber=await orderNumber(db,o.id);
 const [s,j,d]=await Promise.all([optional(db,"SELECT config FROM studio_settings WHERE id=1"),optional(db,"SELECT * FROM studio_jobs WHERE id=?",order),optional(db,"SELECT due FROM studio_deadlines WHERE order_id=?",order)]);
 const templates=await templateMap(db);
 const documents=buildDocuments(o,safeParse(s?.config),j||{},d||{}).map(doc=>applyTemplate(doc,templates[doc.kind+":"+language(doc.language)])),current=[];
 for(const doc of documents){const snapshot=JSON.stringify(doc),hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(snapshot))),x=>x.toString(16).padStart(2,"0")).join("");
 const key="EC-"+doc.kind.toUpperCase()+"-"+order+"-"+hash.slice(0,12);
 await db.prepare("INSERT INTO studio_documents(id,order_id,kind,fingerprint,snapshot) VALUES(?,?,?,?,?) ON CONFLICT(order_id,kind,fingerprint) DO NOTHING").bind(key,order,doc.kind,hash,snapshot).run();
 current.push(key);}
 const rows=(await db.prepare("SELECT id,kind,snapshot,created FROM studio_documents WHERE order_id=? ORDER BY created DESC,rowid DESC LIMIT 100").bind(order).all()).results;
 const selected=[];for(const k of current){selected.push(rows.find(r=>r.id===k)||await first(db,"SELECT id,kind,snapshot,created FROM studio_documents WHERE id=? AND order_id=?",k,order));}
 return {current:selected.filter(Boolean),history:rows.filter(r=>!current.includes(r.id)),sellerComplete:!!(s&&safeParse(s.config).seller&&safeParse(s.config).address)};
}
const language=v=>v==="en"?"en":"ro";
const kinds=Object.keys(titles);
const variables=["standard","customer","order","items","seller","date","details"];
const defaultTemplate={title:"",body:"{standard}",signature:""};
const validString=(v,max)=>typeof v==="string"&&v.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v);
function validTemplate(t){return t&&validString(t.title,120)&&validString(t.body,4000)&&validString(t.signature,160)&&(t.body.match(/\{standard\}/g)||[]).length===1&&[...t.body.matchAll(/\{([^{}]+)\}/g)].every(m=>variables.includes(m[1]))&& !/[{}]/.test(t.body.replace(/\{[^{}]+\}/g,""));}
async function templateMap(db){const rows=(await db.prepare("SELECT kind,language,config FROM studio_document_templates").all()).results;return Object.fromEntries(rows.map(r=>[r.kind+":"+r.language,safeParse(r.config)]));}
function applyTemplate(doc,t,details=""){
 if(!validTemplate(t))return {...doc,...(details?{notes:details}:{})};
 const values={standard:doc.lines.join("\n"),customer:str(doc.customer),order:str(doc.order),items:str(doc.items),seller:str(doc.seller),date:str(doc.orderDate),details};
 // One pass only: customer text can never be interpreted as a template.
 const out={...doc,title:t.title.trim()||doc.title,lines:t.body.replace(/\{([^{}]+)\}/g,(_,v)=>values[v]).split("\n").filter(l=>l.trim()),signature:t.signature};
 if(details&&!t.body.includes("{details}"))out.notes=details;
 return out;
}
function sampleDoc(kind,lang,seller){
 const en=lang==="en",t=(ro,english)=>en?english:ro;
 const o={id:t("[Referință comandă]","[Order reference]"),kind:"order",status:kind==="request"?"new":"confirmed",lang,customer:t("[Nume client]","[Customer name]"),created_at:t("[Data]","[Date]"),total_ron:t("[Valoare]","[Amount]"),awb:t("[AWB]","[Tracking number]"),details:JSON.stringify({model:t("[Model și configurație]","[Model and configuration]"),locker:t("[Punct ridicare]","[Pickup point]"),lockerAddress:t("[Adresă punct]","[Pickup address]"),country:t("[Țară]","[Country]"),lockerId:"[ID]",gift:true,giftMessage:t("[Mesaj cadou]","[Gift message]")})};
 return buildDocuments(o,seller,{stage:t("[Etapă]","[Stage]"),config:JSON.stringify({lot:"[Lot]",qc:true})},{due:t("[Termen]","[Due date]")}).find(d=>d.kind===kind);
}
function manualDoc(kind,lang,seller,fields){
 const en=lang==="en",t=(ro,english)=>en?english:ro,base=sampleDoc(kind,lang,seller);
 const statusKinds=["request","confirmation","production","quality","shipment"];
 const neutral=t("Document completat manual. Nu confirmă primirea, plata, controlul calității sau expedierea unei comenzi.","Manually prepared document. It does not confirm order receipt, payment, quality control or dispatch.");
 return {...base,order:fields.reference,customer:fields.customer,orderDate:fields.date,items:fields.items,
 lines:statusKinds.includes(kind)?[neutral]:kind==="gift"?[]:base.lines,manual:true};
}
export async function docsAdmin(req,db,body){
 if(req.method!=="GET"&&req.method!=="POST")return json({},405);
 await ensureDocuments(db);
 const u=new URL(req.url);
 if(req.method==="GET"){
  const templates=await templateMap(db),s=safeParse((await optional(db,"SELECT config FROM studio_settings WHERE id=1"))?.config);
  const page=Math.min(100000,Math.max(0,parseInt(u.searchParams.get("page")||"0",10)||0));
  const q=(u.searchParams.get("q")||"").slice(0,160).trim(),filter=u.searchParams.get("source")||"all";
  if(!["all","manual","order"].includes(filter))return json({},400);
  const pattern="%"+q.replace(/[\\%_]/g,x=>"\\"+x)+"%";
  const rows=(await db.prepare("SELECT * FROM (SELECT id,kind,snapshot,created,'order' AS source FROM studio_documents UNION ALL SELECT id,kind,snapshot,created,'manual' AS source FROM studio_manual_documents) WHERE (?='all' OR source=?) AND (id LIKE ? ESCAPE '\\' OR kind LIKE ? ESCAPE '\\' OR snapshot LIKE ? ESCAPE '\\') ORDER BY created DESC,id DESC LIMIT 21 OFFSET ?").bind(filter,filter,pattern,pattern,pattern,page*20).all()).results;
  const catalog=kinds.map(kind=>({kind,label:titles[kind],languages:Object.fromEntries(["ro","en"].map(lang=>{const sample=sampleDoc(kind,lang,s);return [lang,{defaultTitle:sample.title,template:templates[kind+":"+lang]||defaultTemplate,sample:applyTemplate({...sample,demo:true},templates[kind+":"+lang])}];}))}));
  return json({catalog,archive:rows.slice(0,20),page,hasMore:rows.length>20,sellerComplete:!!(s.seller&&s.address)});
 }
 const d=await body(req,35000);
 if(!d||typeof d!=="object")return json({},400);
 if(!d.action){if(!id(d.order))return json({},400);const result=await syncDocuments(db,d.order);return json(result||{},result?200:404);}
 if(!kinds.includes(d.kind)||!["ro","en"].includes(d.language))return json({},400);
 if(d.action==="save-template"){
  if(!validTemplate(d.template))return json({error:"invalid-template"},400);
  const config=JSON.stringify({title:d.template.title,body:d.template.body,signature:d.template.signature});
  await db.prepare("INSERT INTO studio_document_templates(kind,language,config) VALUES(?,?,?) ON CONFLICT(kind,language) DO UPDATE SET config=excluded.config,updated=CURRENT_TIMESTAMP").bind(d.kind,d.language,config).run();
  return json({ok:true});
 }
 if(d.action==="reset-template"){
  await db.prepare("DELETE FROM studio_document_templates WHERE kind=? AND language=?").bind(d.kind,d.language).run();return json({ok:true});
 }
 if(!["preview","manual"].includes(d.action))return json({},400);
 const saved=(await templateMap(db))[d.kind+":"+d.language],template=d.template??saved??defaultTemplate;
 if(!validTemplate(template))return json({error:"invalid-template"},400);
 const s=safeParse((await optional(db,"SELECT config FROM studio_settings WHERE id=1"))?.config);
 if(d.action==="preview"&&!d.fields){return json({doc:applyTemplate({...sampleDoc(d.kind,d.language,s),demo:true},template),id:"DEMO",created:""});}
 const f=d.fields;
 if(!f||!validString(f.customer,200)||!validString(f.reference,160)||!validString(f.items,2000)||!validString(f.date,32)||!validString(f.details,3000))return json({},400);
 const doc=applyTemplate(manualDoc(d.kind,d.language,s,f),template,f.details);
 if(d.action==="preview")return json({doc:{...doc,demo:true},id:"DEMO",created:""});
 // Idempotent retry uses a client-generated token, never an order id.
 if(!id(d.token)||!Object.values(f).some(v=>typeof v==="string"&&v.trim()))return json({},400);
 const key="EC-MANUAL-"+d.token;
 const snapshot=JSON.stringify(doc);
 await db.prepare("INSERT INTO studio_manual_documents(id,kind,snapshot) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING").bind(key,d.kind,snapshot).run();
 const row=await first(db,"SELECT id,kind,snapshot,created FROM studio_manual_documents WHERE id=?",key);
 if(row.snapshot!==snapshot)return json({error:"conflict"},409);
 return json({id:row.id,created:row.created,doc:JSON.parse(row.snapshot)});
}

