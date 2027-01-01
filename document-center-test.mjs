import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const sql=new DatabaseSync(":memory:");sql.exec(readFileSync("schema.sql","utf8"));
const db={prepare(q){const s=sql.prepare(q);const b=(...a)=>({first:()=>s.get(...a),all:()=>({results:s.all(...a)}),run:()=>({success:true,meta:s.run(...a)})});return {...b(),bind:b};},async batch(stmts){sql.exec("BEGIN");try{const r=stmts.map(s=>s.run());sql.exec("COMMIT");return r;}catch(e){sql.exec("ROLLBACK");throw e;}}};
const env={DB:db,ADMIN_KEY:"local-only",ORDERS_ENABLED:"false"};let cookie="";
async function call(path,status,payload,auth=true,origin="https://shield.example"){const site="https://shield.example";const r=await worker.fetch(new Request(site+path,{method:payload===undefined?"GET":"POST",headers:{Cookie:auth?cookie:"","Content-Type":"application/json",Origin:origin},body:payload===undefined?undefined:JSON.stringify(payload)}),env);assert.equal(r.status,status,path+" "+(r.status!==status?await r.clone().text():""));if(path.endsWith("/login"))cookie=r.headers.get("set-cookie").split(";")[0];return r;}
const a="/admin/api/",p=a+"studio/packeta",docs=a+"studio/documents",oid=crypto.randomUUID();
const data={items:[{model:"CORE",quantity:1,construction:"FLEX",finish:"CARBON",hardware:"STEEL"}],country:"ro",locker:"Test point",lockerId:"123",gift:true,giftMessage:"Test gift"};
await call(docs,401,undefined,false);
await call(a+"login",200,{key:env.ADMIN_KEY});
let center=await (await call(docs,200)).json();
assert.equal(center.catalog.length,10);assert.equal(center.archive.length,0);
for(const c of center.catalog)for(const lang of ["ro","en"]){
 const r=await (await call(docs,200,{action:"preview",kind:c.kind,language:lang})).json();
 assert.equal(r.doc.kind,c.kind);assert.equal(r.doc.demo,true);assert.equal(r.doc.language,lang);
}
assert.equal(sql.prepare("SELECT COUNT(*) n FROM orders").get().n,0);
assert.equal(sql.prepare("SELECT COUNT(*) n FROM studio_manual_documents").get().n,0);
const k={kind:"thanks",language:"ro"},template={title:"Mulțumire personalizată",body:"{standard}\nBună, {customer}! {details}",signature:"Atelier EC"};
await call(docs,403,{action:"save-template",...k,template},true,"https://evil.example");
await call(docs,400,{action:"save-template",...k,template:{...template,body:"{customer}"}});
await call(docs,400,{action:"save-template",...k,template:{...template,body:"{standard}{invalid}"}});
await call(docs,200,{action:"save-template",...k,template});
center=await (await call(docs,200)).json();assert.deepEqual(center.catalog.find(x=>x.kind==="thanks").languages.ro.template,template);
const f={customer:"<script>alert(1)</script> Ștefan",reference:"MANUAL-REF",items:"SHIELD",date:"2027-01-01",details:"Mesaj"};
const manual={...k,action:"manual",fields:f,token:crypto.randomUUID()};
let r=await (await call(docs,200,manual)).json();assert.equal(r.doc.title,template.title);assert.equal(r.doc.signature,template.signature);assert.equal(r.doc.manual,true);assert(r.doc.lines.some(x=>x.includes(f.customer)));assert.equal(r.doc.demo,undefined);
await call(docs,200,manual);await call(docs,409,{...manual,fields:{...f,details:"Alt mesaj"}});
assert.equal(sql.prepare("SELECT COUNT(*) n FROM studio_manual_documents").get().n,1);
assert.equal(sql.prepare("SELECT COUNT(*) n FROM orders").get().n,0);
center=await (await call(docs+"?q=MANUAL-REF&source=manual",200)).json();assert.equal(center.archive.length,1);
center=await (await call(docs+"?q=%25",200)).json();assert.equal(center.archive.length,0);
await call(docs,200,{action:"reset-template",...k});
center=await (await call(docs,200)).json();assert.equal(center.catalog.find(x=>x.kind==="thanks").languages.ro.template.title,"");assert.equal(JSON.parse(center.archive[0].snapshot).title,template.title);
// Automatic document generation adopts saved template without altering existing archive.
await call(docs,200,{action:"save-template",...k,template});
sql.prepare("INSERT INTO orders(id,kind,lang,customer,email,phone,details,total_ron,status,awb) VALUES(?,?,?,?,?,?,?,?,?,?)").run(oid,"order","ro","Local test","test@example.invalid","+40722222222",JSON.stringify(data),99,"new","");
await call(a+"order",200,{id:oid,status:"confirmed",cod_status:"pending",awb:"",notes:""});
const docsResult=await (await call(docs,200,{order:oid})).json();
assert.equal(JSON.parse(docsResult.current.find(x=>x.kind==="thanks").snapshot).title,template.title);
assert.equal((await (await call(docs+"?source=order",200)).json()).archive.length,docsResult.current.length+docsResult.history.length);
await call(a+"studio/export?table=studio_document_templates",200);
await call(a+"studio/export?table=studio_manual_documents",200);
assert.equal((await (await call("/api/status",200,undefined,false)).json()).live,false);
console.log("Document centre: zero-order catalog, all RO/EN previews, persisted templates, manual archive, idempotency, search, immutable versions, auth, CSRF, automatic documents and disabled orders passed.");
