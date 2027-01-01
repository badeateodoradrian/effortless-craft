// Private operational documents; no tax invoice, payment receipt or carrier label.
const first=(db,q,...a)=>db.prepare(q).bind(...a).first();
const safeParse=s=>{try{return JSON.parse(s||"{}")}catch{return {}}};
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private,no-store","X-Robots-Tag":"noindex","Referrer-Policy":"no-referrer"}});
const id=x=>typeof x==="string"&&/^[a-f0-9-]{36}$/i.test(x);
const titles={request:"Solicitare înregistrată",confirmation:"Confirmare comandă",production:"Fișă de producție",quality:"Fișă control calitate",care:"Instrucțiuni întreținere",withdrawal:"Formular de retragere",shipment:"Fișă de expediere",thanks:"Notă de mulțumire",warranty:"Document informativ de garanție",gift:"Mesaj cadou"};
export async function ensureDocuments(db){await db.prepare("CREATE TABLE IF NOT EXISTS studio_documents (id TEXT PRIMARY KEY, order_id TEXT NOT NULL, kind TEXT NOT NULL, fingerprint TEXT NOT NULL, snapshot TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(order_id,kind,fingerprint))").run();}
const str=x=>String(x??"");
export function buildDocuments(o,s={},j={},deadline={}){
 const d=safeParse(o.details),c=safeParse(j.config),en=o.lang==="en",t=(ro,english)=>en?english:ro;
 const seller=[s.seller,s.registration,s.address,s.email,s.phone].filter(Boolean).join(" · ");
 const items=(Array.isArray(d.items)?d.items:[]).map(x=>[x.model,x.construction,x.finish,x.hardware,x.technology,"× "+x.quantity].filter(Boolean).join(" · ")).join("\n")||str(d.model||"BESPOKE");
 const base={order:o.id,language:o.lang,seller,orderDate:o.created_at,items,customer:o.customer};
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
 const [s,j,d]=await Promise.all([optional(db,"SELECT config FROM studio_settings WHERE id=1"),optional(db,"SELECT * FROM studio_jobs WHERE id=?",order),optional(db,"SELECT due FROM studio_deadlines WHERE order_id=?",order)]);
 const documents=buildDocuments(o,safeParse(s?.config),j||{},d||{}),current=[];
 for(const doc of documents){const snapshot=JSON.stringify(doc),hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(snapshot))),x=>x.toString(16).padStart(2,"0")).join("");
 const key="EC-"+doc.kind.toUpperCase()+"-"+order+"-"+hash.slice(0,12);
 await db.prepare("INSERT INTO studio_documents(id,order_id,kind,fingerprint,snapshot) VALUES(?,?,?,?,?) ON CONFLICT(order_id,kind,fingerprint) DO NOTHING").bind(key,order,doc.kind,hash,snapshot).run();
 current.push(key);}
 const rows=(await db.prepare("SELECT id,kind,snapshot,created FROM studio_documents WHERE order_id=? ORDER BY created DESC,rowid DESC LIMIT 100").bind(order).all()).results;
 const selected=[];for(const k of current){selected.push(rows.find(r=>r.id===k)||await first(db,"SELECT id,kind,snapshot,created FROM studio_documents WHERE id=? AND order_id=?",k,order));}
 return {current:selected.filter(Boolean),history:rows.filter(r=>!current.includes(r.id)),sellerComplete:!!(s&&safeParse(s.config).seller&&safeParse(s.config).address)};
}
export async function docsAdmin(req,db,body){if(req.method!=="POST")return json({},405);const d=await body(req);if(!id(d?.order))return json({},400);const result=await syncDocuments(db,d.order);return json(result||{},result?200:404);}
