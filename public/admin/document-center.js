"use strict";
window.ShieldDocumentCenter=(()=>{
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const logo="/brand/logo-gold.webp";
let pendingRecord="";
const label=(doc,ro,en)=>doc.language==="en"?en:ro;
function parts(record){
 const d=record.doc;
 return {heading:d.title,mark:d.demo?label(d,"DEMONSTRATIV · FĂRĂ VALOARE FISCALĂ","SAMPLE · NO FISCAL VALUE"):d.manual?label(d,"DOCUMENT MANUAL · FĂRĂ VALOARE FISCALĂ","MANUAL DOCUMENT · NO FISCAL VALUE"):label(d,"DOCUMENT INFORMATIV · FĂRĂ VALOARE FISCALĂ","INFORMATIONAL DOCUMENT · NO FISCAL VALUE"),meta:[d.seller||"EFFORTLESS CRAFT",record.id,record.created].filter(Boolean).join(" · "),lines:[d.order&&label(d,"Referință: ","Reference: ")+d.order,d.orderDate,d.customer,d.items,...d.lines,d.notes,d.signature].filter(Boolean)};
}
function paper(record){
 const p=parts(record);
 return '<img src="'+logo+'" alt="EFFORTLESS CRAFT" width="120"><p class="dc-motto">Crafted beyond ordinary.</p>'+(p.mark?'<p class="dc-mark">'+esc(p.mark)+'</p>':"")+'<h2>'+esc(p.heading)+'</h2><p class="dc-meta">'+esc(p.meta)+'</p><hr>'+p.lines.map(l=>'<p>'+esc(l)+'</p>').join("");
}
function print(record){
 const old=document.querySelector(".dc-print");old?.remove();
 const area=document.createElement("div");area.className="studio-print-bundle dc-print";area.innerHTML='<section class="studio-doc dc-paper">'+paper(record)+'</section>';document.body.append(area);
 const cleanup=()=>area.remove();window.addEventListener("afterprint",cleanup,{once:true});window.print();setTimeout(cleanup,60000);
}
// Self-contained A4 PDF, canvas rasterization preserves diacritics on every platform.
async function pdf(record){
 const p=parts(record),W=1240,H=1754,M=100,limit=H-105,images=[];
 let canvas,ctx,y,page=0;
 const img=new Image();img.src=logo;try{await img.decode()}catch{}
 function start(){canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);ctx.fillStyle="#99751d";if(img.naturalWidth)ctx.drawImage(img,M,55,190,190*img.naturalHeight/img.naturalWidth);else{ctx.font="bold 24px Arial";ctx.fillText("EFFORTLESS CRAFT",M,105);}ctx.font="italic 23px Georgia";ctx.fillText("Crafted beyond ordinary.",M+225,110);ctx.fillStyle="#967524";ctx.fillRect(M,215,W-2*M,3);y=250;page++;}
 function finish(){ctx.fillStyle="#666";ctx.font="18px Arial";ctx.fillText("EFFORTLESS CRAFT  ·  "+page,M,H-55);const base=canvas.toDataURL("image/jpeg",.9).split(",")[1];images.push(Uint8Array.from(atob(base),c=>c.charCodeAt(0)));}
 function line(value,size,color,bold=false){const font=(bold?"bold ":"")+size+"px Arial";ctx.font=font;let current="";const draw=()=>{if(y+size*1.5>limit){finish();start();}ctx.font=font;ctx.fillStyle=color;ctx.fillText(current,M,y+size);y+=size*1.5;current="";};for(const ch of String(value)){if(ch==="\n"){draw();continue;}if(current&&ctx.measureText(current+ch).width>W-2*M){const i=current.lastIndexOf(" ");if(i>0){const tail=current.slice(i+1);current=current.slice(0,i);draw();current=tail+ch;}else{draw();current=ch;}}else current+=ch;}if(current)draw();y+=16;}
 start();if(p.mark)line(p.mark,23,"#866415",true);line(p.heading,43,"#715511",true);line(p.meta,22,"#555555");for(const v of p.lines)line(v,27,"#111111");finish();
 const encoder=new TextEncoder(),chunks=[],offsets=[0];let cursor=0;
 const write=x=>{const b=typeof x==="string"?encoder.encode(x):x;chunks.push(b);cursor+=b.length;};
 const obj=(n,body)=>{offsets[n]=cursor;write(n+" 0 obj\n");body();write("\nendobj\n");};
 write("%PDF-1.4\n");obj(1,()=>write("<< /Type /Catalog /Pages 2 0 R >>"));obj(2,()=>write("<< /Type /Pages /Count "+images.length+" /Kids ["+images.map((_,i)=>(3+3*i)+" 0 R").join(" ")+"] >>"));
 images.forEach((b,i)=>{const a=3+i*3;obj(a,()=>write("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im "+(a+1)+" 0 R >> >> /Contents "+(a+2)+" 0 R >>"));obj(a+1,()=>{write("<< /Type /XObject /Subtype /Image /Width "+W+" /Height "+H+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+b.length+" >>\nstream\n");write(b);write("\nendstream");});const stream="q 595.28 0 0 841.89 0 0 cm /Im Do Q";obj(a+2,()=>write("<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream"));});
 const xref=cursor;write("xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(n=>String(n).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
 const url=URL.createObjectURL(new Blob(chunks,{type:"application/pdf"})),a=document.createElement("a");a.href=url;a.download="EC-"+record.doc.kind+(record.doc.demo?"-demonstrativ":"")+".pdf";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function render(root,state,actions){
 const {api,selection,select,refresh,auth}=actions;
 let kind=selection.kind,lang=selection.lang,active=null,token=null;
 root.innerHTML=`<section class="dc-center"><h2>Documente &amp; certificate</h2><p>Șabloane RO / EN, documente manuale și arhiva comenzilor. Nu sunt facturi fiscale sau certificate digitale.</p>${state.sellerComplete?"":'<p class="studio-alert">Completează datele reale ale vânzătorului în Setări &amp; backup înainte de a remite documente clienților.</p>'}<div class="dc-layout"><article><h3>Șabloane</h3><div class="studio-form"><label>Tip document<select id="dc-kind">${state.catalog.map(x=>`<option value="${esc(x.kind)}">${esc(x.label)}</option>`).join("")}</select></label><label>Limba<select id="dc-lang"><option value="ro">Română</option><option value="en">English</option></select></label></div><form id="dc-template" class="studio-form"><label>Titlu<input name="title" maxlength="120" placeholder="Titlu implicit"></label><label>Conținut<textarea name="body" maxlength="4000" rows="6" required></textarea></label><p class="dc-help">Păstrează <code>{standard}</code> o singură dată. Variabile: <code>{customer}</code>, <code>{order}</code>, <code>{items}</code>, <code>{seller}</code>, <code>{date}</code>, <code>{details}</code>. Conținutul standard este calculat din datele reale și nu se elimină.</p><label>Semnătură / încheiere (opțional)<input name="signature" maxlength="160"></label><div class="studio-actions"><button type="submit" class="primary">Salvează șablonul</button><button type="button" id="dc-reset">Restaurează implicit</button></div><p id="dc-template-status" role="status"></p></form><details><summary>Generare manuală</summary><p>Fără comandă asociată. Nu modifică stocurile, starea comenzilor sau rambursurile.</p><form id="dc-manual" class="studio-form"><label>Nume client<input name="customer" maxlength="200"></label><label>Referință (opțional)<input name="reference" maxlength="160"></label><label>Data<input name="date" type="date"></label><label>Produs / configurație<textarea name="items" maxlength="2000"></textarea></label><label>Detalii / mesaj<textarea name="details" maxlength="3000"></textarea></label><div class="studio-actions"><button type="button" id="dc-manual-preview">Previzualizare manuală</button><button type="submit" class="primary">Generează și arhivează</button></div></form></details></article><article class="dc-preview"><h3>Previzualizare</h3><div class="studio-actions"><button id="dc-sample">Model demonstrativ</button><button id="dc-print">Imprimă / PDF</button><button id="dc-pdf">Descarcă PDF</button></div><p id="dc-status" role="status"></p><div id="dc-paper" class="dc-paper" aria-label="Previzualizare document"></div></article></div><article><h3>Arhivă documente</h3><form id="dc-search" class="studio-form"><label>Caută după referință, tip sau conținut<input name="q" maxlength="160" value="${esc(selection.q)}"></label><label>Sursă<select name="source"><option value="all">Toate</option><option value="manual">Manuale</option><option value="order">Comenzi</option></select></label><button>Caută</button></form><div class="dc-archive">${state.archive.map((r,i)=>{const d=JSON.parse(r.snapshot);return `<button type="button" class="dc-entry" data-record="${i}"><strong>${esc(d.title)}</strong><span>${r.source==="manual"?"Manual":"Comandă"} · ${esc(r.created)}</span><small>${esc(d.customer||d.order||r.id)}</small></button>`;}).join("")||"<p>Arhiva este goală. Poți previzualiza orice șablon fără a crea o comandă.</p>"}</div><div class="studio-actions"><button id="dc-prev" ${state.page===0?"disabled":""}>Anterior</button><span>Pagina ${state.page+1}</span><button id="dc-next" ${state.hasMore?"":"disabled"}>Următor</button></div></article></section>`;
 const get=id=>root.querySelector("#"+id),form=get("dc-template"),manual=get("dc-manual");
 const show=r=>{active=r;get("dc-paper").innerHTML=paper(r);get("dc-pdf").textContent=r.doc.demo?"Descarcă PDF demonstrativ":"Descarcă PDF";};
 const catalog=()=>state.catalog.find(x=>x.kind===kind)?.languages[lang];
 const template=()=>Object.fromEntries(new FormData(form));
 const fields=()=>Object.fromEntries(new FormData(manual));
 const status=(msg,where="dc-status")=>{get(where).textContent=msg;};
 const handle=e=>{if(e.status===401)auth();else status(e.message);};
 let revision=0;
 const preview=async(includeFields=false)=>{const v=++revision;try{const result=await api("documents",{action:"preview",kind,language:lang,template:template(),...(includeFields?{fields:fields()}:{})});if(v===revision&&root.isConnected){show(result);status("");}}catch(e){if(v===revision&&root.isConnected)handle(e);}};
 const choose=()=>{revision++;kind=get("dc-kind").value;lang=get("dc-lang").value;select(kind,lang);token=null;const c=catalog();if(!c)return;for(const [k,v] of Object.entries(c.template))form.elements[k].value=v;form.elements.title.placeholder=c.defaultTitle;show({doc:c.sample,id:"DEMO",created:""});status("");};
 if(!state.catalog.length)return;
 get("dc-kind").value=state.catalog.some(c=>c.kind===kind)?kind:state.catalog[0].kind;get("dc-lang").value=lang;get("dc-search").elements.source.value=selection.source;choose();
 get("dc-kind").onchange=choose;get("dc-lang").onchange=choose;
 let timer;
 form.oninput=()=>{token=null;clearTimeout(timer);timer=setTimeout(()=>{if(root.isConnected){preview();}},350);};
 manual.oninput=()=>{token=null;};
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button[type="submit"]');button.disabled=true;const k=kind,l=lang,t=template();try{await api("documents",{action:"save-template",kind:k,language:l,template:t});const c=state.catalog.find(x=>x.kind===k).languages[l];c.template=t;status("Șablon salvat în D1. Se aplică documentelor viitoare.","dc-template-status");if(kind===k&&lang===l){await preview();if(active?.doc.demo)c.sample=active.doc;}}catch(e){if(e.status===401)auth();else status("Verifică variabilele și păstrează {standard} exact o dată. "+e.message,"dc-template-status");}finally{button.disabled=false;}};
 get("dc-reset").onclick=async()=>{if(!confirm("Restaurezi șablonul implicit pentru limba selectată?"))return;try{await api("documents",{action:"reset-template",kind,language:lang});await refresh(state.page,selection.q,selection.source);}catch(e){handle(e);}};
 get("dc-sample").onclick=()=>{preview();};get("dc-manual-preview").onclick=()=>{preview(true);};
 manual.onsubmit=async e=>{e.preventDefault();const b=manual.querySelector('button[type="submit"]');b.disabled=true;try{revision++;token ||= crypto.randomUUID();const r=await api("documents",{action:"manual",kind,language:lang,template:template(),fields:fields(),token});pendingRecord=r.id;await refresh(0,"","all");}catch(e){handle(e);}finally{b.disabled=false;}};
 get("dc-print").onclick=()=>{if(active)print(active);};
 get("dc-pdf").onclick=async()=>{if(!active)return;const b=get("dc-pdf");b.disabled=true;try{await pdf(active);status("PDF pregătit.");}catch(e){status("PDF indisponibil. Folosește Imprimă / PDF.");}finally{b.disabled=false;}};
 root.querySelectorAll("[data-record]").forEach(b=>b.onclick=()=>{revision++;const r=state.archive[Number(b.dataset.record)];show({...r,doc:JSON.parse(r.snapshot)});status("Versiune arhivată · neschimbată");get("dc-paper").scrollIntoView({block:"nearest",behavior:"smooth"});});
 if(pendingRecord){const r=state.archive.find(x=>x.id===pendingRecord);pendingRecord="";if(r){show({...r,doc:JSON.parse(r.snapshot)});status("Document generat și arhivat.");}}
 get("dc-search").onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));refresh(0,d.q,d.source);};
 get("dc-prev").onclick=()=>refresh(Math.max(0,state.page-1),selection.q,selection.source);get("dc-next").onclick=()=>refresh(state.page+1,selection.q,selection.source);
}
return {render,parts};
})();
