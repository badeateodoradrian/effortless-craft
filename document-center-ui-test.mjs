import vm from "node:vm";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const tpl={title:"",body:"{standard}",signature:""};
const sample={title:"Garanție <script>",kind:"warranty",language:"ro",seller:"EC",lines:["Șablon demonstrativ"],demo:true};
class Node {
 constructor(){this.isConnected=true;this.value="";this.elements={};this.textContent="";this.children=new Map();}
 querySelector(k){if(!this.children.has(k))this.children.set(k,new Node());return this.children.get(k);}
 querySelectorAll(){return [];}
 append(){} remove(){} click(){}
}
const root=new Node(),get=id=>root.querySelector("#"+id);
for(const [id,keys] of [["dc-template",["title","body","signature"]],["dc-search",["q","source"]],["dc-manual",["customer","reference","date","items","details"]]])for(const k of keys)get(id).elements[k]=new Node();
let blob;
const context={window:null,console,URL:{createObjectURL(b){blob=b;return "blob:test";},revokeObjectURL(){}},Blob,Uint8Array,TextEncoder,atob,crypto,setTimeout:()=>0,clearTimeout:()=>{},FormData:class{constructor(f){this.data=Object.entries(f.elements).map(([k,v])=>[k,v.value]);}[Symbol.iterator](){return this.data[Symbol.iterator]();}},Image:class{async decode(){}},document:{body:new Node(),createElement:tag=>{const el=new Node();if(tag==="canvas"){el.getContext=()=>({fillRect(){},fillText(){},drawImage(){},measureText(s){return {width:s.length*14}}});el.toDataURL=()=>"data:image/jpeg;base64,/9j/2Q==";}return el;}}};
context.window=context;vm.createContext(context);vm.runInContext(readFileSync("public/admin/document-center.js","utf8"),context);
const docState={catalog:[{kind:"warranty",label:"Garanție",languages:{ro:{defaultTitle:"Garanție",template:tpl,sample}}}],archive:[],page:0,hasMore:false,sellerComplete:false};
const calls=[];context.ShieldDocumentCenter.render(root,docState,{api:async(path,d)=>{calls.push(d);return d.action==="preview"?{doc:sample,id:"DEMO"}:{ok:true};},selection:{kind:"warranty",lang:"ro",q:"",source:"all"},select(){},refresh(){},auth(){}});
assert.match(root.innerHTML,/Arhiva este goală/);assert.match(root.innerHTML,/Generare manuală/);
assert.match(get("dc-paper").innerHTML,/DEMONSTRATIV/);assert.doesNotMatch(get("dc-paper").innerHTML,/<script>/);
assert.equal(get("dc-template").elements.body.value,"{standard}");
get("dc-template").elements.title.value="Titlu nou";
await get("dc-template").onsubmit({preventDefault(){}});
assert.equal(calls[0].action,"save-template");assert.equal(calls[0].template.title,"Titlu nou");
await get("dc-pdf").onclick();
const bytes=new Uint8Array(await blob.arrayBuffer());const pdf=Buffer.from(bytes).toString("latin1");
assert(pdf.startsWith("%PDF-1.4"));assert(pdf.endsWith("%%EOF\n"));const xref=Number(pdf.match(/startxref\n(\d+)/)[1]);assert.equal(pdf.slice(xref,xref+4),"xref");
const offsets=pdf.slice(xref).split("\n").slice(3,8).map(l=>Number(l.slice(0,10)));for(let i=0;i<offsets.length;i++)assert.equal(pdf.slice(offsets[i],offsets[i]+7),(i+1)+" 0 obj");
assert.match(pdf,/\/MediaBox \[0 0 595.28 841.89\]/);
console.log("Document centre UI: zero orders, safe HTML, edit wiring and A4 PDF object offsets passed (simulated DOM/canvas).");
