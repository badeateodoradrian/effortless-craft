"use strict";
window.ShieldContentEditor=(()=>{
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const size=n=>n>=1024*1024?(n/(1024*1024)).toFixed(2)+" MB":Math.ceil(n/1024)+" KB";
const base="/admin/api/content";
async function request(payload,slot){
 const binary=payload instanceof Blob;
 const r=await fetch(base+(slot?"?slot="+encodeURIComponent(slot):""),{method:payload===undefined?"GET":"POST",headers:payload===undefined?{}:{"Content-Type":binary?payload.type:"application/json"},body:payload===undefined?undefined:binary?payload:JSON.stringify(payload),cache:"no-store"});
 if(!r.ok){const e=Error(r.status===401?"Autentifică-te din nou.":r.status===413?"Fișierul depășește limita.":r.status===415?"Formatul fișierului nu este acceptat.":"Operațiune nereușită ("+r.status+").");e.status=r.status;throw e;}return r.json();
}
async function resize(file,slot){
 if(!file?.size||file.size>20*1024*1024)throw Error("Imaginea originală trebuie să aibă cel mult 20 MB.");
 let img,close=()=>{};
 try{img=await createImageBitmap(file);close=()=>img.close();}catch{const u=URL.createObjectURL(file);img=new Image();close=()=>URL.revokeObjectURL(u);try{img.src=u;await img.decode();}catch{close();throw Error("Imagine incompatibilă. Folosește JPG, PNG sau WebP.");}}
 try{
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,r=Math.min(1,slot.w/w,slot.h/h);
  if(!w||!h)throw Error("Imagine invalidă.");
  const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(w*r));canvas.height=Math.max(1,Math.round(h*r));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
  for(const q of [.86,.72,.56,.42]){const blob=await new Promise(ok=>canvas.toBlob(ok,"image/webp",q));if(blob?.type==="image/webp"&&blob.size<=750*1024)return blob;}
  throw Error("Imaginea nu poate fi comprimată sub 750 KB. Redu dimensiunea inițială.");
 }finally{close();}
}
let sequence=0;
async function mount(root,auth){
 const version=++sequence;root.innerHTML='<p role="status">Se încarcă editorul…</p>';
 try{let state=await request();if(version!==sequence||!root.isConnected)return;
 const changes=new Map();let view="texts",group="",query="";
 const groups=[...new Set(state.catalog.map(x=>x.group))];
 const matchesView=x=>view==="legal"?x.group.startsWith("Legal"):view==="seo"?x.group.startsWith("SEO"):!x.group.startsWith("Legal")&&!x.group.startsWith("SEO");
 const current=(row,l)=>{const entry=changes.get(row.key+":"+l);return entry?entry.value===null?row[l]:entry.value:state.text[row.key]?.[l]??row[l];};
 const set=(key,lang,value)=>{changes.set(key+":"+lang,{key,lang,value});const n=root.querySelector("#ce-count");if(n)n.textContent=changes.size+" câmpuri nepublicate";};
 const status=(msg)=>{const el=root.querySelector("#ce-status");if(el)el.textContent=msg;};
 function render(){
 if(!root.isConnected||version!==sequence)return;
 const media=view==="images"||view==="video",visibleGroups=groups.filter(g=>state.catalog.some(x=>x.group===g&&matchesView(x)));
 if(!visibleGroups.includes(group))group=visibleGroups[0]||"";
 let rows=state.catalog.filter(x=>matchesView(x)&&(query?((x.ro+" "+x.en+" "+current(x,"ro")+" "+current(x,"en")+" "+x.group).toLowerCase().includes(query.toLowerCase())):x.group===group));
 root.innerHTML=`<section class="ce"><h2>Editor site</h2><p>Modifică informațiile afișate în magazin. Publicarea este imediată; textele implicite rămân disponibile pentru restaurare.</p><div class="studio-actions ce-tabs">${[["texts","Texte magazin"],["seo","SEO"],["legal","Pagini legale"],["images","Imagini site"],["video","Video"]].map(([k,l])=>`<button type="button" data-ce-view="${k}" aria-pressed="${view===k}">${l}</button>`).join("")}</div><div class="ce-bar"><span id="ce-count">${changes.size} câmpuri nepublicate</span><button id="ce-save" class="primary">Publică modificările text</button></div><p role="status" id="ce-status"></p>${media?`<p>${view==="images"?"Recomandate: JPG, PNG sau WebP; maximum 20 MB la intrare. Conversie automată în WebP, max. 750 KB, fără întindere sau decupare. Logo transparent: PNG sau WebP.":"MP4 (H.264 / AAC), 720p, 15–30 secunde, maximum 8 MB/fișier. Exportă cu optimizare pentru web (Fast Start); nu sunt acceptate MOV, AVI sau 4K. Încărcarea nu convertește filmul. Redarea pornește numai la apăsare."}</p><div class="ce-media">${state.slots.filter(s=>s.type===(view==="images"?"image":"video")).map(s=>{const m=state.media[s.slot],url=m?"/api/site-media?slot="+encodeURIComponent(s.slot)+"&v="+encodeURIComponent(m.version):s.default;return `<article><h3>${esc(s.label)}</h3><p>${esc(s.dimensions)} · ${m?size(m.bytes):"Implicit / fără fișier încărcat"}</p>${url?s.type==="image"?`<img class="ce-thumb" alt="${esc(s.label)}" src="${esc(url)}" loading="lazy">`:`<video class="ce-thumb" src="${esc(url)}" controls preload="none" playsinline></video>`:""}<form data-ce-media="${esc(s.slot)}" class="studio-form"><label>Alege fișier<input type="file" name="file" accept="${s.type==="image"?"image/jpeg,image/png,image/webp":"video/mp4,.mp4"}" required></label><div class="studio-actions"><button class="primary">Încarcă și publică</button>${m?`<button type="button" data-ce-remove="${esc(s.slot)}">Elimină / revino la implicit</button>`:""}</div><p role="status"></p></form></article>`;}).join("")}</div>`:`<article><div class="ce-filters"><label>Categorie<select id="ce-group">${visibleGroups.map(g=>`<option value="${esc(g)}" ${g===group?"selected":""}>${esc(g)}</option>`).join("")}</select></label><form id="ce-search"><label>Caută text<input name="q" value="${esc(query)}" placeholder="Cuvânt sau expresie"></label><button>Caută</button></form></div>${view==="legal"?'<p class="studio-alert">Verifică legalitatea fiecărui text înainte de publicare. Linkurile oficiale din politica originală rămân disponibile; câmpurile obligatorii de formular și mecanismele contractuale nu se editează aici.</p>':view==="seo"?'<p>Recomandat: titlu aproximativ 50–60 de caractere, descriere 120–160. Nu modifica adresele canonice și nu promite caracteristici neverificate.</p>':""}<p>${rows.length} elemente · Câmpurile RO și EN pot fi editate independent.</p>${rows.map(row=>`<details class="ce-row" ${rows.length<=8?"open":""}><summary>${esc(row.ro||row.en||row.key)}<small> ${esc(row.group)}</small></summary><div class="ce-langs">${["ro","en"].map(l=>`<div><label>${l.toUpperCase()}<textarea data-ce-key="${esc(row.key)}" data-ce-lang="${l}" rows="${row[l].length>160?5:3}" maxlength="8000">${esc(current(row,l))}</textarea></label><button type="button" data-ce-reset="${esc(row.key)}" data-lang="${l}">Restaurează implicit</button><small>Original: ${esc(row[l]||"—")}</small></div>`).join("")}</div></details>`).join("")||"<p>Niciun rezultat.</p>"}</article>`}</section>`;
 root.querySelectorAll("[data-ce-view]").forEach(b=>b.onclick=()=>{view=b.dataset.ceView;query="";group="";render();});
 root.querySelector("#ce-group")?.addEventListener("change",e=>{group=e.target.value;query="";render();});
 root.querySelector("#ce-search")?.addEventListener("submit",e=>{e.preventDefault();query=new FormData(e.target).get("q").trim();render();});
 root.querySelectorAll("[data-ce-key]").forEach(el=>el.oninput=()=>set(el.dataset.ceKey,el.dataset.ceLang,el.value));
 root.querySelectorAll("[data-ce-reset]").forEach(b=>b.onclick=()=>{const row=state.catalog.find(x=>x.key===b.dataset.ceReset),lang=b.dataset.lang;set(row.key,lang,null);b.parentElement.querySelector("textarea").value=row[lang];});
 root.querySelector("#ce-save").onclick=async()=>{if(!changes.size){status("Nu există modificări.");return;}const button=root.querySelector("#ce-save");button.disabled=true;let saved=0;try{const entries=[...changes.values()];for(let i=0;i<entries.length;i+=8){const part=entries.slice(i,i+8);await request({action:"save",entries:part});for(const e of part){const key=e.key+":"+e.lang;if(changes.get(key)===e)changes.delete(key);if(e.value===null){if(state.text[e.key])delete state.text[e.key][e.lang];}else (state.text[e.key]||={})[e.lang]=e.value;saved++;}}status("Publicat: "+saved+" câmpuri. Reîncarcă magazinul.");const n=root.querySelector("#ce-count");if(n)n.textContent=changes.size+" câmpuri nepublicate";}catch(e){if(e.status===401)auth();else status(e.message+" · "+saved+" câmpuri publicate; restul rămân în editor.");}finally{button.disabled=false;}};
 root.querySelectorAll("[data-ce-media]").forEach(f=>f.onsubmit=async e=>{e.preventDefault();const spec=state.slots.find(x=>x.slot===f.dataset.ceMedia),out=f.querySelector("[role=status]"),button=f.querySelector("button");button.disabled=true;try{const file=new FormData(f).get("file");let blob;if(spec.type==="image"){out.textContent="Optimizez imaginea…";blob=await resize(file,spec);}else{if(!file?.size||file.size>8*1024*1024||!file.name.toLowerCase().endsWith(".mp4"))throw Error("Alege un MP4 de maximum 8 MB.");blob=new Blob([file],{type:"video/mp4"});}out.textContent="Încarc "+size(blob.size)+"…";const result=await request(blob,spec.slot);state.media[result.slot]={version:result.version,bytes:result.bytes,mime:blob.type};render();status("Fișier publicat: "+spec.label+" · "+size(blob.size));}catch(e){if(e.status===401)auth();else out.textContent=e.message;}finally{button.disabled=false;}});
 root.querySelectorAll("[data-ce-remove]").forEach(b=>b.onclick=async()=>{if(!confirm("Elimini fișierul publicat și revii la imaginea implicită sau URL-ul anterior?"))return;try{await request({action:"remove-media",slot:b.dataset.ceRemove});delete state.media[b.dataset.ceRemove];render();status("Fișier eliminat.");}catch(e){if(e.status===401)auth();else status(e.message);}});
 }
 render();
 }catch(e){if(e.status===401)auth();else if(root.isConnected)root.textContent=e.message;}
}
return {mount};
})();
