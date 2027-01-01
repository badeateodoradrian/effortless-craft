import {readFileSync,writeFileSync} from "node:fs";
import {copyKey} from "./public/content-runtime.mjs";
import vm from "node:vm";
import {performanceMetrics} from "./public/performance.mjs";
import {pageCopy} from "./public/search-copy.mjs";
const rows=[],seen=new Set(),add=(group,ro,en,key)=>{key ||= copyKey(ro,en);if(seen.has(key))return;seen.add(key);rows.push({key,group,ro,en});};
const src=readFileSync("public/app.js","utf8");
const spans=[["Magazin – livrare și antet",0],["Prima pagină",src.indexOf("function hero")],["Tehnologie",src.indexOf("function technologySection")],["Colecție și comparație",src.indexOf("function collection")],["Performanță",src.indexOf("function performanceContent")],["Specificații",src.indexOf("function specs")],["Design, livrare și întrebări",src.indexOf("function info")],["Configurator și produs",src.indexOf("const thicknessLabel")],["Subsol și pagini legale",src.indexOf("function legalLinks")],["Recompense",src.indexOf("function rewardsSection")],["Subsol și navigație",src.indexOf("function markup")],["Coș și finalizare",src.indexOf("function closeLockerPicker")]];
for(const m of src.matchAll(/\b(?:t|rawT)\(\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*")\s*,?\s*\)/g)){
 let ro,en;try{ro=JSON.parse(m[1]);en=JSON.parse(m[2]);}catch{continue;}
 // Technical identifiers, fiscal labels and mandatory safety/consent messages remain fixed.
 if(["ro"," lei","Ilustrație generată cu AI","Comandă cu obligație de plată","Preluarea comenzilor este momentan indisponibilă.","Solicitările de recompense sunt momentan indisponibile.","Comenzi indisponibile","Solicitarea nu a fost transmisă.","Am citit","FLEX · 1 mm","RIGID · 1,5 mm"].includes(ro)||/[<>]/.test(ro+en))continue;
 add(spans.filter(([,p])=>p<=m.index).at(-1)[0],ro,en);
}
for(const [,ro,en] of performanceMetrics)add("Performanță",ro,en);
for(const [ro,en] of [["Protecție RFID","RFID protection"],["OVERPRINTING","OVERPRINTING"],["NFC TAG","NFC TAG"]])add("Tehnologie",ro,en);
for(const [key,group,ro,en] of [
 ["hero-brand","Prima pagină","EFFORTLESS CRAFT","EFFORTLESS CRAFT"],["hero-tagline","Prima pagină","Crafted beyond ordinary.","Crafted beyond ordinary."],["hero-title","Prima pagină","SHIELD","SHIELD"],
 ["hero-en-note","Prima pagină","","Original design · Customisation · Discreet branding · Wear, water, solar and oil resistance · Seamless construction · Easy care. See SHIELD PERFORMANCE for ratings."],
 ["tech-rfid","Tehnologie","","Integrated shielding against unwanted contactless card scans. Discreet protection."],["tech-overprinting","Tehnologie","","Technology embedded in the wallet during manufacture. RFID or NFC, your choice."],["tech-nfc","Tehnologie","","Write your own compatible contact or website link to the NFC tag, using an NFC writer. No hosted profile is included."],
 ["editorial-design","Design, livrare și întrebări","THE DESIGN","THE DESIGN"],["editorial-material","Design, livrare și întrebări","THE MATERIAL","THE MATERIAL"],["editorial-craft","Design, livrare și întrebări","THE CRAFT","THE CRAFT"],["performance-title","Performanță","SHIELD PERFORMANCE","SHIELD PERFORMANCE"],
 ["footer-copyright","Subsol și navigație","© Effortless Craft","© Effortless Craft"],
 ["reward-feedback","Recompense","FEEDBACK","FEEDBACK"],["reward-recycle","Recompense","RECYCLE","RECYCLE"]
]) add(group,ro,en,key);
for(const id of ["home","air","core","pro","signature","bespoke"]){const ro=pageCopy("ro",id==="home"?"":id),en=pageCopy("en",id==="home"?"":id);add("SEO – "+id.toUpperCase(),ro.title,en.title,"seo-"+id+"-title");add("SEO – "+id.toUpperCase(),ro.description,en.description,"seo-"+id+"-description");}
const legal=readFileSync("public/legal.js","utf8");
const d=vm.runInNewContext(legal.slice(0,legal.indexOf("function returnForm"))+";({labels,content,english})");
const strip=s=>s.replace(/<[^>]*>/g,"").replace(/&amp;/g,"&");
for(const [k,[ro,en]] of Object.entries(d.labels)){add("Legal – "+ro,ro,en,"legal-"+k+"-title");const a=d.content[k]||[],b=d.english[k]||[];for(let i=0;i<Math.max(a.length,b.length);i++){add("Legal – "+ro,strip(a[i]?.[0]||""),strip(b[i]?.[0]||""),"legal-"+k+"-"+i+"-heading");add("Legal – "+ro,strip(a[i]?.[1]||""),strip(b[i]?.[1]||""),"legal-"+k+"-"+i+"-body");}}
const formSource=legal.slice(legal.indexOf("function returnForm"),legal.indexOf("let legalOverrides"));
for(const [i,m] of [...formSource.matchAll(/\bft\(\s*\d+\s*,\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*")\s*\)/g)].entries()){const [ro,en]=m.slice(1).map(JSON.parse);add("Legal – Formular de retur",ro,en,"legal-form-field-"+i);}
writeFileSync("public/content-catalog.mjs","// Public content schema. No credentials or customer information.\nexport const contentCatalog="+JSON.stringify(rows,null,1)+";\n");
console.log(rows.length);
