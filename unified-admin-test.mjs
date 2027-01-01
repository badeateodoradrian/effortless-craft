import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// UI composition test with simulated admin responses; no production requests.
class Element {
 constructor(){this.isConnected=true;this.html="";this.children=new Map();}
 set innerHTML(v){for(const node of this.children.values())node.isConnected=false;this.children.clear();this.html=v;}
 get innerHTML(){return this.html;}
 querySelector(selector){
  if(selector.startsWith("#")&&!this.html.includes('id="'+selector.slice(1)+'"'))return null;
  if(!selector.startsWith("#")&&!(selector==="form"&&this.html.includes("<form")))return null;
  if(!this.children.has(selector))this.children.set(selector,new Element());
  return this.children.get(selector);
 }
 querySelectorAll(){return [];}
 addEventListener(){}
}
const root=new Element(),id="00000000-0000-4000-8000-000000000001";
const order={id,kind:"order",status:"new",cod_status:"pending",awb:"",notes:"",created_at:"2026-01-01",customer:"Test Customer",email:"test@example.invalid",phone:"+40000000",total_ron:99,details:JSON.stringify({items:[{model:"CORE",quantity:1,construction:"FLEX",finish:"CARBON",hardware:"STEEL"}]})};
const dashboard={orders:[order],products:[{sku:"CORE",price:99,stock:1,mode:"in_stock"}],customers:[],stats:{},live:false,shop:{products:[{sku:"CORE",price:99,specs:{}}],variants:[],photos:[],settings:{},discounts:[],certificates:[]}};
const studio={orders:[order],jobs:[],materials:[],recipes:[],passports:[],profiles:[],history:[],withdrawals:[],settings:{},videos:[],stats:{},sales:{cloudflareEnabled:false,paused:true}};
const sandbox={document:{querySelector:()=>root},location:{origin:"https://test.invalid"},fetch:async(url)=>({ok:true,status:200,json:async()=>url.includes("studio/packeta")?{from:"2027-01-01",to:"2027-01-01",sums:[],ledger:[],reconciliation:[]}:url.includes("studio/overview")?studio:url.includes("rewards")?{requests:[],destination:null}:dashboard}),setInterval:()=>0,console,Intl,URL,JSON,window:null};
sandbox.window=sandbox;const ctx=vm.createContext(sandbox);
vm.runInContext(readFileSync("public/admin/whatsapp.js","utf8"),ctx);
vm.runInContext(readFileSync("public/admin/studio.js","utf8"),ctx);
vm.runInContext(readFileSync("public/admin/admin.js","utf8"),ctx);
const flush=()=>new Promise(r=>setImmediate(r));
await flush();
assert.match(root.innerHTML,/EFFORTLESS CRAFT STUDIO/);
assert.match(root.querySelector("#studio-panel").innerHTML,/Indicatori/);
assert.equal((root.innerHTML.match(/<nav /g)||[]).length,1);
assert.doesNotMatch(root.innerHTML,/Administrare clasică|href="\/admin\/studio"|Pașapoarte & certificate|NFC digital/);
const sections={
 orders:[/data-order=/,/name="status"/,/name="cod_status"/,/name="awb"/,/data-action="job"/,/Documente \/ PDF/,/Copiază datele Packeta/,/Notificări WhatsApp/,/data-wa-type="confirmed"/,/data-wa-type="shipped"/,/data-wa-type="cancelled"/,/data-wa-type="custom"/,/data-wa-type="history"/],
 products:[/data-sku="CORE"/,/data-shop="product"/,/data-shop="variant"/],
 media:[/data-shop="photo"/,/data-action="video"/],
 rewards:[/data-shop="discount"/,/reward-panel/],
 customers:[/Clienți/],shipping:[/Expedieri Packeta/],cash:[/Contabilitate Packeta/,/Export contabilitate CSV/,/Import raport CSV/],
 withdrawals:[/Solicitări de retragere/],materials:[/data-action="material"/,/data-action="recipe"/],
 settings:[/data-shop="settings"/,/data-action="settings"/,/data-action="sales"/,/id="backup"/,/Șabloane notificări WhatsApp/],audit:[/Ultimele 100 de evenimente/]
};
for(const [tab,patterns] of Object.entries(sections)){
 vm.runInContext("tab="+JSON.stringify(tab)+";render()",ctx);await flush();
 const html=root.innerHTML+(root.querySelector("#studio-panel")?.innerHTML||"");
 for(const pattern of patterns)assert.match(html,pattern,tab);
 assert.equal((root.innerHTML.match(/<nav /g)||[]).length,1);
}
vm.runInContext('login()',ctx);assert.match(root.innerHTML,/Autentificare/);assert.doesNotMatch(root.innerHTML,/Test Customer/);
console.log("Unified panel composition: every navigation section, combined order controls, single navigation and login passed.");
