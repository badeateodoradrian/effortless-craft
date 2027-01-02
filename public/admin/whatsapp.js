"use strict";
window.ShieldWhatsApp=(()=>{
 const labels={confirmed:"Comandă confirmată",shipped:"Comandă expediată",cancelled:"Comandă anulată",custom:"Mesaj personalizat"};
 const icon='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.6a8.6 8.6 0 0 1-12.8 7.5L3 20.5l1.5-4.6a8.6 8.6 0 1 1 16-4.3Z"/><path d="M8.2 7.5c-1.6 1.4.3 4.7 2 6.3 1.6 1.5 4.5 2.8 5.9 1.2l.6-1.1-2.8-1.5-.9 1c-1.5-.5-2.7-1.6-3.3-3.1l.8-.9-1.3-2.5Z"/></svg>';
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const err=e=>({auth:"Sesiune expirată. Autentifică-te din nou.",phone:"Număr de telefon invalid în comandă.",template:"Verifică șabloanele și variabilele permise.",length:"Mesajul rezultat este prea lung.",invalid:"Verifică datele. Linkul de urmărire trebuie să fie HTTPS.",not_opened:"Deschide mai întâi conversația.",not_found:"Înregistrarea nu a fost găsită."}[e.message]||"Operațiunea nu a reușit. Reîncearcă.");
 const stamp=v=>v?new Date(v.replace(" ","T")+"Z").toLocaleString("ro-RO",{dateStyle:"short",timeStyle:"medium"}):"—";
 let dialog=null;
 async function api(path,payload,keepalive=false){
  const r=await fetch("/admin/api/whatsapp/"+path,{method:payload===undefined?"GET":"POST",headers:payload===undefined?{}:{"Content-Type":"application/json"},body:payload===undefined?undefined:JSON.stringify(payload),cache:"no-store",keepalive});
  const d=await r.json();if(!r.ok)throw Error(d.error||"unavailable");return d;
 }
 function section(o){
  return `<section class="wa-order" aria-label="Notificări WhatsApp"><h3>${icon} Notificări WhatsApp</h3><div class="wa-buttons">${Object.entries(labels).map(([k,l])=>`<button type="button" data-wa-order="${esc(o.id)}" data-wa-type="${k}">${l}</button>`).join("")}<button type="button" data-wa-order="${esc(o.id)}" data-wa-type="history">Istoric notificări</button></div></section>`;
 }
 function settings(){return '<section class="wa-settings"><h2>Șabloane notificări WhatsApp</h2><p>Modifică mesajele folosite în comenzile clienților. Variabilele se înlocuiesc automat cu datele comenzii.</p><div id="wa-template-panel" role="region" aria-label="Șabloane WhatsApp"><button type="button" id="wa-load-templates">Încarcă șabloanele</button></div></section>';}
 function bindSettings(container){
  const panel=container.querySelector("#wa-template-panel");if(!panel)return;
  async function load(){
   panel.innerHTML="<p>Se încarcă…</p>";
   try{
    const d=await api("templates");if(!panel.isConnected)return;
    panel.innerHTML=`<article><p><strong>Variabile</strong> · ${d.variables.map(v=>'<code>'+esc("{"+v+"}")+'</code>').join(" · ")}</p><p><code>{urmarire}</code>, <code>{detalii_curier}</code> și <code>{motiv_anulare}</code> includ textul aferent numai dacă sunt completate. Pentru mesajul personalizat păstrează <code>{mesaj}</code>.</p><form id="wa-templates-form">${Object.entries(labels).map(([k,l])=>`<label>${l}<textarea name="${k}" rows="5" maxlength="4000" required>${esc(d.templates[k])}</textarea></label>`).join("")}<button class="primary">Salvează șabloanele</button><p role="status"></p></form></article>`;
    const f=panel.querySelector("form");f.onsubmit=async e=>{e.preventDefault();const button=f.querySelector("button"),out=f.querySelector("[role=status]");button.disabled=true;try{await api("templates",{templates:Object.fromEntries(new FormData(f))});out.textContent="Șabloane salvate.";}catch(e){out.textContent=err(e);}finally{button.disabled=false;}};
   }catch(e){panel.innerHTML='<p role="alert">'+esc(err(e))+'</p><button type="button">Reîncearcă</button>';panel.querySelector("button").onclick=load;}
  }
  panel.querySelector("#wa-load-templates")?.addEventListener("click",load);
 }
 function modal(title,html){
  if(!dialog){dialog=document.createElement("dialog");dialog.className="wa-dialog";dialog.setAttribute("aria-labelledby","wa-title");document.body.append(dialog);}
  dialog.innerHTML=`<header><h2 id="wa-title">${esc(title)}</h2><button type="button" data-wa-close aria-label="Închide">×</button></header><div class="wa-content">${html}</div>`;
  dialog.querySelector("[data-wa-close]").onclick=()=>dialog.close();if(!dialog.open)dialog.showModal();
  return dialog.querySelector(".wa-content");
 }
 function reset(){if(dialog?.open)dialog.close();dialog?.remove();dialog=null;}
 function bindOrders(container,orders){
  container.querySelectorAll("[data-wa-order]").forEach(b=>b.onclick=()=>{
   const o=orders.find(o=>o.id===b.dataset.waOrder);
   if(o)b.dataset.waType==="history"?history(o.id):compose(o,b.dataset.waType);
  });
 }
 function input(k,label,v="",extra=""){return `<label>${label}<input name="${k}" value="${esc(v)}" ${extra}></label>`;}
 async function compose(o,type){
  if(!Object.hasOwn(labels,type))return;
  const content=modal(labels[type],"<p>Se încarcă datele comenzii…</p>");
  try{
   const info=await api("history?order="+encodeURIComponent(o.id));if(!content.isConnected||!dialog?.open)return;
   const order=info.order;
   if(!info.phoneValid){content.innerHTML='<p role="alert">Numărul din comandă nu are un format internațional valid. Verifică numărul înainte de a contacta clientul.</p>';return;}
   const fields=type==="confirmed"?input("days","Termen estimat (zile)",3,'type="number" min="1" max="365" step="1" inputmode="numeric" required'):type==="shipped"?input("awb","Număr AWB",order.awb,'maxlength="80" required')+input("courier","Curier (opțional)",info.shipment?.courier,'maxlength="120"')+input("tracking","Link de urmărire HTTPS (opțional)",info.shipment?.tracking,'type="url" maxlength="1000"'):type==="cancelled"?'<label>Motiv anulare (opțional)<textarea name="reason" rows="3" maxlength="1000"></textarea></label>':'<label>Mesaj personalizat<textarea name="message" rows="6" maxlength="4000" required></textarea></label>';
   content.innerHTML=`<p><strong>${esc(order.customer)}</strong> · ${esc(order.phone)}<br><small>Comanda #${esc(order.id)}</small></p><form id="wa-compose">${fields}<p>Mesajul va fi pregătit pentru verificare înainte de deschiderea WhatsApp.${type==="shipped"?" AWB-ul, curierul și linkul vor fi salvate în D1.":""} Starea comenzii și rambursul se gestionează separat.</p><button class="primary">Pregătește mesajul</button><p role="status"></p></form>`;
   const f=content.querySelector("form"),draftId=crypto.randomUUID();
   f.onsubmit=async e=>{
    e.preventDefault();const b=f.querySelector("button"),out=f.querySelector("[role=status]"),d=Object.fromEntries(new FormData(f));b.disabled=true;if(type==="confirmed")d.days=Number(d.days);
    try{const r=await api("prepare",{...d,id:draftId,order:order.id,type});
     // Keep the existing order form from overwriting the AWB saved by this action.
     if(type==="shipped"){for(const form of document.querySelectorAll("form[data-order]"))if(form.dataset.order===order.id)form.elements.awb.value=r.notification.awb;}
     if(content.isConnected&&dialog?.open)preview(r.notification);
    }catch(e){out.textContent=err(e);}finally{b.disabled=false;}
   };
  }catch(e){if(content.isConnected)content.innerHTML='<p role="alert">'+esc(err(e))+'</p>';}
 }
 function urls(n){const p=n.phone.replace(/^\+/,""),t=encodeURIComponent(n.message);return {app:"whatsapp://send?phone="+p+"&text="+t,web:"https://wa.me/"+p+"?text="+t};}
 function status(n){return n.confirmed_at?"Trimitere confirmată manual":n.opened_at?"Deschidere solicitată · trimitere neconfirmată":"Pregătit · nedeschis";}
 function preview(n){
  const links=urls(n);
  const c=modal(labels[n.type]||"Notificare WhatsApp",`<p>Destinatar: <strong>${esc(n.phone)}</strong></p><pre class="wa-message">${esc(n.message)}</pre><div class="wa-buttons"><a class="wa-primary" data-wa-open="app" href="${esc(links.app)}">${icon} Deschide WhatsApp</a><a data-wa-open="web" href="${esc(links.web)}" target="_blank" rel="noopener noreferrer">Alternativă WhatsApp Web / wa.me</a></div><p>Dacă aplicația nu se deschide, folosește alternativa. Mesajul se trimite numai după ce apeși Trimitere în WhatsApp.</p><p id="wa-state">${esc(status(n))}</p><p id="wa-log" role="status"></p>${n.type!=="custom"?'<label><input id="wa-update-status" type="checkbox"> Actualizează și statusul intern (opțional)</label>':""}<button type="button" class="primary" id="wa-confirm" ${!n.opened_at||n.confirmed_at?"disabled":""}>Confirm manual că am trimis mesajul</button><button type="button" id="wa-back">Istoric notificări</button>`);
  const confirm=c.querySelector("#wa-confirm"),out=c.querySelector("#wa-log"),state=c.querySelector("#wa-state");
  function update(r){n=r.notification;state.textContent=status(n);confirm.disabled=!n.opened_at||!!n.confirmed_at;}
  // Native URL navigation must remain in the click gesture; keepalive records the attempt concurrently.
  c.querySelectorAll("[data-wa-open]").forEach(a=>a.addEventListener("click",()=>{
   confirm.disabled=true;out.textContent="Se înregistrează încercarea de deschidere…";
   api("open",{id:n.id,order:n.order_id,method:a.dataset.waOpen},true).then(r=>{if(c.isConnected){update(r);out.textContent="Încercarea a fost înregistrată. Verifică aplicația WhatsApp și apasă Trimite.";}}).catch(e=>{if(c.isConnected){out.textContent=err(e)+" Verifică istoricul înainte de confirmare.";confirm.disabled=!n.opened_at||!!n.confirmed_at;}});
  }));
  confirm.onclick=async()=>{if(!window.confirm("Confirmi că ai apăsat Trimitere în WhatsApp?"))return;confirm.disabled=true;try{const change=!!c.querySelector("#wa-update-status")?.checked;const r=await api("confirm",{id:n.id,order:n.order_id,confirm:true,updateStatus:change});update(r);out.textContent="Confirmarea manuală a fost salvată."+(change?(r.statusUpdated?" Status actualizat.":" Statusul nu a fost actualizat; verifică fișa comenzii."):"");}catch(e){out.textContent=err(e);confirm.disabled=false;}};
  c.querySelector("#wa-back").onclick=()=>history(n.order_id);
 }
 async function history(order,page=0){
  const c=modal("Istoric notificări WhatsApp","<p>Se încarcă…</p>");
  try{
   const d=await api("history?order="+encodeURIComponent(order)+"&page="+page);if(!c.isConnected||!dialog?.open)return;
   c.innerHTML=`<p>${esc(d.order.customer)} · #${esc(order)}</p><p>Orele afișate sunt locale. Deschiderea reprezintă o încercare înregistrată, iar confirmarea trimiterii este manuală.</p><div class="wa-history">${d.rows.map(n=>`<article><h3>${esc(labels[n.type])}</h3><p class="wa-state">${esc(status(n))}</p><small>Pregătit: ${esc(stamp(n.created_at))}<br>Prima deschidere: ${esc(stamp(n.opened_at))}<br>Ultima deschidere: ${esc(stamp(n.last_opened_at))} · ${n.open_count} încercări<br>Confirmat manual: ${esc(stamp(n.confirmed_at))}</small><pre class="wa-message">${esc(n.message)}</pre><button type="button" data-wa-record="${esc(n.id)}">${n.confirmed_at?"Vezi mesajul":"Deschide / confirmă"}</button></article>`).join("")||"<p>Nu există notificări.</p>"}</div><div class="wa-buttons"><button type="button" data-wa-page="-1" ${page===0?"disabled":""}>Anterior</button><span>Pagina ${page+1}</span><button type="button" data-wa-page="1" ${d.more?"":"disabled"}>Următor</button></div>`;
   c.querySelectorAll("[data-wa-record]").forEach(b=>b.onclick=()=>{const n=d.rows.find(n=>n.id===b.dataset.waRecord);if(n)preview(n);});
   c.querySelectorAll("[data-wa-page]").forEach(b=>b.onclick=()=>history(order,page+Number(b.dataset.waPage)));
  }catch(e){if(c.isConnected)c.innerHTML='<p role="alert">'+esc(err(e))+'</p>';}
 }
 return {section,settings,bindSettings,bindOrders,reset,urls};
})();
