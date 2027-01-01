"use strict";
const root = document.querySelector("#root");
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const money = (v) =>
  new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency: "RON",
    maximumFractionDigits: 0,
  }).format(v || 0);
const statuses = {
  new: "Nouă",
  confirmed: "Confirmată",
  packing: "În pregătire",
  shipped: "Expediată",
  delivered: "Livrată",
  cancelled: "Anulată",
  returned: "Returnată",
};
const cod = {
  pending: "În așteptare",
  collected: "Încasat de curier",
  remitted: "Virat în cont",
  cancelled: "Anulat",
};
let data,
  tab = "dashboard",
  filter = "", currentPage=0;
const dashboardPath=()=> "dashboard?page="+currentPage+"&q="+encodeURIComponent(filter);
async function api(name, deviceData) {
  const r = await fetch("/admin/api/" + name, {
    method: deviceData === undefined ? "GET" : "POST",
    headers:
      deviceData === undefined ? {} : { "Content-Type": "application/json" },
    body: deviceData === undefined ? undefined : JSON.stringify(deviceData),
    cache: "no-store",
  });
  let d;
  try {
    d = await r.json();
  } catch {
    throw Error("unavailable");
  }
  if (!r.ok) throw Error(d.error || "unavailable");
  return d;
}
function message(e) {
  return (
    {
      setup:
        "Accesul nu este încă configurat. Setează secretul ADMIN_KEY în Cloudflare.",
      auth: "Autentificare necesară sau cheie incorectă.",
      rate: "Prea multe încercări. Încearcă din nou în 10 minute.",
      invalid: "Verifică datele introduse.",
      stock: "Stoc insuficient pentru confirmare.",
      unavailable: "Serviciul este momentan indisponibil.",
    }[e.message] || "Operațiunea nu a reușit."
  );
}
function login(error = "") {
  window.ShieldStudio.reset();
  window.ShieldWhatsApp.reset();
  tab="dashboard";currentPage=0;filter="";
  data = null;
  root.innerHTML = `<article class="login"><img class="admin-logo" src="/brand/logo-gold.webp" width="960" height="657" alt="EFFORTLESS CRAFT — Crafted beyond ordinary."><h1>EFFORTLESS CRAFT STUDIO</h1><p>Acces privat pentru administrarea magazinului.</p><form id="login"><label>Parolă de administrator<input type="password" name="key" autocomplete="current-password" maxlength="512" required></label><label>Cod autentificator (dacă este configurat)<input name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}"></label><div class="error" role="alert">${esc(error)}</div><button class="primary">Autentificare</button></form><a href="/">Înapoi la magazin</a></article>`;
  root.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget,
      b = f.querySelector("button");
    b.disabled = true;
    try {
      await api("login", { key: f.key.value, otp: f.otp.value });
      f.reset();
      await load();
    } catch (e) {
      f.querySelector(".error").textContent = message(e);
      f.reset();
    } finally {
      b.disabled = false;
    }
  };
}
let loadVersion=0;
async function load() {
 const version=++loadVersion;
 try {
  const next=await api(dashboardPath());
  if(version!==loadVersion)return;
  data=next;render();
 }catch(e){if(version===loadVersion)login(message(e));}
}
const options = (map, v) =>
  Object.entries(map)
    .map(
      ([key, label]) =>
        `<option value="${key}" ${key === v ? "selected" : ""}>${label}</option>`,
    )
    .join("");
const details = (o) => {
  try {
    return JSON.parse(o.details);
  } catch {
    return {};
  }
};
function dispatchText(o) {
  const d = details(o);
  return [
    o.customer,
    o.phone,
    o.email,
    d.country?.toUpperCase(),
    d.county,
    d.city,
    d.locker,
    d.lockerAddress,
    d.lockerId ? "ID punct: " + d.lockerId : "Punct introdus manual",
    d.carrierId ? "ID transportator: " + d.carrierId : "",
    d.lockerSource === "packeta" ? "Packeta · " + (d.lockerVerified ? "validat la comandă" : "verifică înainte de expediere") : "Locație istorică · verifică înainte de expediere",
    "Ramburs: " + money(o.total_ron),
    d.gift?"Ambalaj cadou solicitat":"",d.giftMessage?"Mesaj cadou: "+d.giftMessage:"",d.observations?"Observații client: "+d.observations:"",d.discount?"Reducere: "+money(d.discount):"",d.cost!=null?"Marjă brută estimată: "+money(o.total_ron-d.cost):"",
    ...(d.items || []).map((x) => [
      `SHIELD ${x.model} × ${x.quantity}`,
      (x.construction==="SLIM"?"FLEX":x.construction==="SOLID"?"RIGID":x.construction),x.finish,x.hardware,x.technology,
      ...(Array.isArray(x.custom)?x.custom.map(c=>c.option+(c.detail?": "+c.detail:"")):[])
    ].filter(Boolean).join(" · ")),
  ]
    .filter(Boolean)
    .join("\n");
}
function orderControls(o) {
 const d=details(o);
 return `<div class="row"><h3>${esc(o.customer)}</h3><span class="label">${esc(statuses[o.status] || o.status)} · ${o.kind === "quote" ? "Ofertă" : money(o.total_ron)}</span></div><p class="small">${esc(o.created_at)} · ${esc(o.id)}</p><p>${esc(o.email)} · ${esc(o.phone)}</p><p class="orderinfo">${esc(o.kind === "quote" ? [d.message,d.hardware?"Capse: "+d.hardware:"",...(Array.isArray(d.custom)?d.custom.map(c=>c.option+(c.detail?": "+c.detail:"")):[])].filter(Boolean).join("\n") : dispatchText(o))}</p><form data-order="${esc(o.id)}"><div class="fields"><label>Stare<select name="status">${options(statuses, o.status)}</select></label><label>Ramburs<select name="cod_status">${options(cod, o.cod_status)}</select></label><label>AWB<input name="awb" value="${esc(o.awb)}" maxlength="80"></label><label>Notițe interne<input name="notes" value="${esc(o.notes)}" maxlength="2000"></label></div><div class="actions"><button class="primary">Salvează</button>${o.kind === "order" ? '<button type="button" class="copy">Copiază datele Packeta</button>' : ""}</div><p role="status"></p></form>${window.ShieldWhatsApp.section(o)}`;
}
function bindOrders(container,orders,reload){
 window.ShieldWhatsApp.bindOrders(container,orders);
 container.querySelectorAll("form[data-order]").forEach(f=>{
  f.onsubmit=async e=>{e.preventDefault();const button=f.querySelector(".primary"),out=f.querySelector("[role=status]");button.disabled=true;try{await api("order",{id:f.dataset.order,...Object.fromEntries(new FormData(f))});out.textContent="Salvat.";if(f.isConnected)await reload();}catch(e){out.textContent=message(e);}finally{button.disabled=false;}};
  const copy=f.querySelector(".copy");if(copy)copy.onclick=async()=>{try{await navigator.clipboard.writeText(dispatchText(orders.find(o=>o.id===f.dataset.order)));f.querySelector("[role=status]").textContent="Date copiate.";}catch{f.querySelector("[role=status]").textContent="Copiază manual datele afișate.";}};
 });
}
const deliveryModes={
  in_stock:"În stoc · 1–3 zile",
  made_to_order:"Pe comandă · 3–7 zile",
  preorder:"Precomandă · 7–14 zile"
};
function products() {
  return `<h2>Produse și stocuri</h2><p>Setează cantitatea și durata de livrare afișată în magazin pentru fiecare model. Stocul este gestionat manual.</p><div class="grid">${data.products.map(p=>`<article><h2>SHIELD ${esc(p.sku)}</h2><p>${p.price==null?"Cere ofertă":money(p.price)}</p><form data-sku="${esc(p.sku)}"><label>Bucăți în stoc<input name="stock" type="number" inputmode="numeric" min="0" max="100000" step="1" value="${esc(p.stock)}" required></label><label>Durata de livrare<select name="mode" required>${options(deliveryModes,p.mode)}</select></label><button class="primary">Salvează</button><p role="status"></p></form></article>`).join("")}</div>`;
}
const skuList=["AIR","CORE","PRO","SIGNATURE","BESPOKE"];
const finishList=["CARBON","ORIGINAL","GRANITE"],hardwareList=["STEEL","NICKEL","BRONZE"];
const selectValues=(values,name)=>`<select name="${name}">${values.map(v=>`<option value="${v}">${v}</option>`).join("")}</select>`;
const ratingLabels={wear:"Rezistență la uzură",scratch:"Rezistență la zgâriere",water:"Rezistență la apă",oil:"Rezistență la uleiuri",solar:"Rezistență la expunerea solară",dimensional:"Stabilitate dimensională după solicitări termice și mecanice",mechanical:"Rezistență la rupere și solicitări mecanice",care:"Ușurință în întreținere"};
function performanceEditor(p){
 if(!p.performance)return "";
 return `<details class="admin-performance"><summary>SHIELD PERFORMANCE · modifică punctajele (1–5)</summary>${finishList.map(f=>`<fieldset><legend>${f}</legend>${Object.entries(ratingLabels).map(([k,label])=>`<label>${label}<input type="number" min="1" max="5" step="1" required name="rating-${f}-${k}" value="${p.performance[f][k]}"></label>`).join("")}</fieldset>`).join("")}</details>`;
}
function shopEditor(section){
 const shop=data.shop||{products:[],variants:[],photos:[],settings:{},discounts:[],certificates:[]};
 const specNames={dimensions:"Dimensiuni",weight:"Greutate",cards:"Capacitate carduri",material:"Material",origin:"Origine",descriptionRo:"Descriere RO",descriptionEn:"Descriere EN"};
 const markup=`<h2>Catalog și conținut</h2><p>Prețuri, costuri, vizibilitate și specificații publice. Completează numai valori confirmate.</p><div class="grid">${shop.products.map(p=>`<article><h3>SHIELD ${p.sku}</h3><form data-shop="product" data-sku-edit="${p.sku}">${p.sku==="BESPOKE"?"":`<label>Preț (lei)<input type="number" name="price" min="1" max="100000" required value="${p.price}"></label>`}<label>Cost producție (lei, opțional)<input type="number" min="0" max="100000" name="cost" value="${p.cost??""}"></label><label>Ascunde modelul <input type="checkbox" name="hidden" ${p.hidden?"checked":""}></label>${Object.entries(specNames).map(([k,v])=>`<label>${v}<input name="${k}" maxlength="500" value="${esc(p.specs[k])}"></label>`).join("")}${performanceEditor(p)}<button class="primary">Salvează</button><p role="status"></p></form></article>`).join("")}</div>
 <!--admin-section--><h2>Stoc pe configurație</h2><article><form data-shop="variant"><label>Model${selectValues(skuList.slice(0,4),"sku")}</label><label>Construcție${selectValues(["FLEX","RIGID"],"construction")}</label><label>Finisaj${selectValues(finishList,"finish")}</label><label>Capse${selectValues(hardwareList,"hardware")}</label><label>Cantitate<input name="stock" type="number" min="0" max="100000" required value="0"></label><label>Durată de livrare<select name="mode">${options(deliveryModes,"in_stock")}</select></label><label>Ascunde combinația <input type="checkbox" name="hidden"></label><button class="primary">Salvează configurația</button><p role="status"></p></form><div class="variant-admin-list">${shop.variants.map(v=>`<p>${esc(v.key)} · ${v.stock} buc. · ${esc(deliveryModes[v.mode]||"")} ${v.hidden?"· ascuns":""}</p>`).join("")}</div></article>
 <!--admin-section--><h2>Fotografii</h2><article><form data-shop="photo"><label>Model${selectValues(skuList,"sku")}</label><label>Finisaj${selectValues(finishList,"finish")}</label><label>Capse${selectValues(hardwareList,"hardware")}</label><label>Imagine${selectValues(["artistic","exterior","interior","profile","detail","packaging"],"view")}</label><label>Fotografie<input type="file" name="file" accept="image/jpeg,image/png,image/webp" required></label><button class="primary">Încarcă</button><p role="status"></p></form><div class="grid">${shop.photos.map(k=>`<div><img class="admin-photo" src="/api/photo?key=${esc(k)}" alt="${esc(k)}" loading="lazy"><p>${esc(k)}</p><button data-remove-photo="${esc(k)}">Elimină</button></div>`).join("")}</div></article>
 <!--admin-section--><h2>Contact și cadouri</h2><article><form data-shop="settings"><label>WhatsApp (format +40…)<input name="whatsapp" value="${esc(shop.settings.whatsapp)}" maxlength="16"></label><label>Permite solicitarea de ambalaj cadou<input type="checkbox" name="gift" ${shop.settings.gift?"checked":""}></label><button class="primary">Salvează</button><p role="status"></p></form></article>
 <!--admin-section--><h2>Coduri de reducere</h2><article><form data-shop="discount"><label>Cod<input name="code" maxlength="24" required></label><label>Reducere (%)<input type="number" name="percent" min="1" max="90" required></label><label>Activ<input type="checkbox" name="active" checked></label><button class="primary">Salvează</button><p role="status"></p></form>${shop.discounts.map(d=>`<p>${esc(d.code)} · ${d.percent}% · ${d.active?"Activ":"Inactiv"}</p>`).join("")}</article>
 <!--admin-section--><h2>Certificate de autenticitate</h2><article><form data-shop="certificate"><label>Model${selectValues(["SIGNATURE","BESPOKE"],"sku")}</label><label>Număr de serie unic<input name="serial" maxlength="60" required></label><button class="primary">Emite certificat</button><p role="status"></p></form>${shop.certificates.map(c=>`<div class="certificate-row"><b>SHIELD ${esc(c.sku)} · ${esc(c.serial)}</b><p>Cod de verificare: ${esc(c.code)}</p><button data-print-cert="${esc(c.code)}">Tipărește / PDF</button></div>`).join("")}</article>`;
 const [catalog,variants,photos,settings,discounts,certificates]=markup.split("<!--admin-section-->");
 return ({products:catalog+variants,media:photos,settings,rewards:discounts,passports:certificates})[section]||"";
}
async function resizePhoto(file){
 if(!file?.size||file.size>20*1024*1024)throw Error("invalid");
 const bitmap=await createImageBitmap(file);
 try{const canvas=document.createElement("canvas"),ratio=Math.min(1,1100/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);let result=canvas.toDataURL("image/webp",.82);if(result.length>700000)result=canvas.toDataURL("image/webp",.62);if(!result.startsWith("data:image/webp;base64,")||result.length>700000)throw Error("invalid");return result.split(",")[1];}finally{bitmap.close();}
}
async function exportCsv(){
 const orders=[];try{for(let offset=0;;offset+=20){const chunk=await api("studio/export?table=orders&offset="+offset);orders.push(...chunk.rows);if(chunk.rows.length<20)break;}}catch(e){alert(message(e));return;}
 const cell=v=>{let s=String(v??"");if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const rows=[["ID","Dată","Client","Email","Telefon","Stare","Total RON","Cost","Marjă brută estimată","AWB","Configurație"],...orders.map(o=>{const d=details(o);return [o.id,o.created_at,o.customer,o.email,o.phone,statuses[o.status],o.total_ron,d.cost,d.cost==null?"":o.total_ron-d.cost,o.awb,dispatchText(o)];})];
 const href=URL.createObjectURL(new Blob(["\ufeff"+rows.map(r=>r.map(cell).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=href;a.download="shield-comenzi.csv";a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function customers() {
  return `<h2>Clienți</h2><div class="list">${data.customers.length ? data.customers.map((c) => `<article><h3>${esc(c.customer)}</h3><p>${esc(c.email)} · ${esc(c.phone)}</p><span class="label">${esc(c.requests)} solicitări</span><button data-client-orders="${esc(c.email)}">Vezi comenzile</button></article>`).join("") : "<article>Nu există clienți înregistrați.</article>"}</div>`;
}
function shipping() {
  return `<h2>Expedieri Packeta</h2><article><span class="label">Expediere manuală</span><h3>Pregătește coletul</h3><p>Copiază datele comenzii, ID-ul punctului, transportatorul și rambursul. Creează expedierea manual în contul Packeta, apoi salvează AWB-ul în comandă.</p><a href="https://client.packeta.com/" target="_blank" rel="noopener noreferrer">Deschide contul Packeta</a><p>Nu se generează AWB automat și nu se transmite nicio cerere de expediere.</p></article>`;
}
async function loadRewards(){
 const panel=root.querySelector("#reward-panel");if(!panel)return;
 try{const {requests,destination}=await api("rewards");if(!panel.isConnected)return;
 panel.innerHTML=`<article><h3>easybox pentru reciclare</h3><form id="reward-locker-form"><label>Denumire easybox<input name="name" maxlength="120" value="${esc(destination?.name)}"></label><label>Adresă exactă<input name="address" maxlength="300" value="${esc(destination?.address)}"></label><button class="primary">Salvează punctul</button><p role="status"></p></form></article><p>Verifică achiziția și feedbackul (indiferent de opinie) sau primirea portofelului. Aprobarea generează un cod individual, valabil 180 de zile, pe care îl comunici manual clientului.</p>`+requests.map(r=>`<article><h3>${r.kind==="feedback"?"FEEDBACK · 10%":"RECYCLE · 25%"}</h3><p>${esc(r.name)} · ${esc(r.email)} · ${esc(r.phone)}<br>${esc(r.created_at)} · ${esc(r.lang.toUpperCase())}</p>${r.kind==="feedback"?`<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(r.feedback_preview||"Feedback nescris")}</p>${r.feedback_preview?`<button data-feedback-id="${esc(r.id)}">Vezi feedback complet</button><pre hidden style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>`:""}`:""}<p>${({pending:"În așteptare",approved:"Aprobat",rejected:"Respins"})[r.status]||""}</p>${r.code?`<p>Cod: <strong>${esc(r.code)}</strong> · ${r.used_order?"Utilizat":"Valabil până la "+esc(r.expires_at)}</p>`:""}${r.status==="pending"?`<div class="actions"><button data-reward-id="${esc(r.id)}" data-reward-status="approved">Aprobă și generează cod</button><button data-reward-id="${esc(r.id)}" data-reward-status="rejected">Respinge</button></div>`:""}</article>`).join("")+(requests.length?"":"<p>Nu există solicitări.</p>");
 const locker=panel.querySelector("#reward-locker-form");locker.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(locker)),out=locker.querySelector("[role=status]");try{await api("rewards",{action:"destination",...d});out.textContent="Punct salvat.";}catch(e){out.textContent=message(e);}};
 panel.querySelectorAll("[data-feedback-id]").forEach(b=>b.onclick=async()=>{const out=b.nextElementSibling;try{const d=await api("rewards/feedback?id="+encodeURIComponent(b.dataset.feedbackId));out.textContent=d.message;out.hidden=false;b.hidden=true;}catch(e){alert(message(e));}});
 panel.querySelectorAll("[data-reward-id]").forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api("rewards",{id:b.dataset.rewardId,status:b.dataset.rewardStatus});await loadRewards();}catch(e){alert(message(e));b.disabled=false;}});
 }catch(e){panel.textContent=message(e);}
}
const navGroups=[
 ["Activitate", [["dashboard","Panou general"],["analytics","Analytics"],["orders","Comenzi & atelier"],["customers","Clienți"],["shipping","Expedieri"],["cash","Rambursuri"],["withdrawals","Retururi"],["service","Garanții & reparații"]]],
 ["Magazin", [["products","Produse & stocuri"],["media","Fotografii & video"],["rewards","Recompense & reduceri"],["reviews","Recenzii verificate"]]],
 ["Atelier", [["materials","Materiale & rețete"],["passports","Pașapoarte & certificate"],["profiles","NFC digital"]]],
 ["Sistem", [["settings","Setări & backup"],["audit","Istoric"]]]
];
const studioTabs={service:"service",reviews:"reviews",dashboard:"dashboard",analytics:"analytics",orders:"atelier",materials:"materials",passports:"passports",profiles:"profiles",media:"video",withdrawals:"withdrawals",settings:"settings",audit:"audit"};
function render() {
  const s=data.stats,studio=studioTabs[tab];
  const classic=tab==="products"?products()+shopEditor("products"):tab==="media"?shopEditor("media"):tab==="passports"?shopEditor("passports"):tab==="settings"?shopEditor("settings")+window.ShieldWhatsApp.settings()+'<article><h2>Securitate</h2><button id="revoke-all">Deconectează toate dispozitivele</button></article>':tab==="rewards"?shopEditor("rewards")+`<h2>Recompense SHIELD</h2><div id="reward-panel">Se încarcă…</div>`:tab==="customers"?customers():tab==="cash"?`<h2>Rambursuri</h2><div class="grid"><article><p>Încasat de curier, nevirat</p><h2>${money(s.collected)}</h2></article><article><p>Virat în cont</p><h2>${money(s.remitted)}</h2></article></div><p>Actualizează starea rambursului în fișa comenzii.</p>`:tab==="shipping"?shipping():"";
  root.innerHTML=`<header class="unified-header"><div class="unified-brand"><img class="admin-logo" src="/brand/logo-gold.webp" width="960" height="657" alt="EFFORTLESS CRAFT — Crafted beyond ordinary."><h1>EFFORTLESS CRAFT STUDIO</h1></div><div class="actions"><a href="/">Magazin</a><button id="refresh">Actualizează</button><button id="export">Export CSV</button><button id="notify">Notificări</button><button id="logout">Ieșire</button></div></header><div class="notice">${data.live?"Comenzi active":"Preluare comenzi indisponibilă"} · Packeta manual</div><div class="unified-layout"><nav class="unified-nav" aria-label="Administrare"><label class="mobile-section">Secțiune<select id="mobile-section">${navGroups.map(([group,items])=>`<optgroup label="${group}">${items.map(([key,label])=>`<option value="${key}" ${tab===key?"selected":""}>${label}</option>`).join("")}</optgroup>`).join("")}</select></label>${navGroups.map(([group,items])=>`<div class="nav-group"><h2>${group}</h2>${items.map(([key,label])=>`<button data-tab="${key}" aria-current="${tab===key}">${label}</button>`).join("")}</div>`).join("")}</nav><section id="panel" class="unified-panel">${tab==="customers"?`<div class="actions"><button id="prev-page" ${currentPage===0?"disabled":""}>Anterior</button><span>Pagina ${currentPage+1}</span><button id="next-page" ${data.customers.length<200?"disabled":""}>Următor</button></div>`:""}${classic}${studio?'<div id="studio-panel"></div>':""}</section></div>`;
  root.querySelectorAll("[data-client-orders]").forEach(b=>b.onclick=()=>{tab="orders";render();setTimeout(()=>{const f=root.querySelector("#studio-search");if(f){f.elements.q.value=b.dataset.clientOrders;f.requestSubmit();}else window.ShieldStudio.search(b.dataset.clientOrders);},0);});
  if(studio)window.ShieldStudio.mount(root.querySelector("#studio-panel"),studio,{orderControls,bindOrders,onAuth:()=>login("Autentifică-te din nou.")});
  if(tab==="rewards")loadRewards();
  if(tab==="settings")window.ShieldWhatsApp.bindSettings(root);
  root.querySelector("#revoke-all")?.addEventListener("click",async()=>{if(!confirm("Toate sesiunile, inclusiv aceasta, vor fi închise. Continui?"))return;try{await api("revoke-sessions",{});login("Toate sesiunile au fost deconectate.");}catch(e){alert(message(e));}});
  root.querySelector("#refresh").onclick = load;
  root.querySelector("#prev-page")?.addEventListener("click",()=>{currentPage=Math.max(0,currentPage-1);load();});
  root.querySelector("#next-page")?.addEventListener("click",()=>{currentPage++;load();});
  root.querySelector("#export").onclick=exportCsv;
  root.querySelector("#notify").onclick=async()=>{if(!("Notification" in window)){alert("Notificările browserului nu sunt disponibile.");return;}const r=await Notification.requestPermission();alert(r==="granted"?"Notificări activate cât timp adminul este deschis.":"Notificările nu au fost autorizate.");};
  root.querySelectorAll("form[data-shop]").forEach(f=>f.onsubmit=async e=>{
   e.preventDefault();const button=f.querySelector("button"),status=f.querySelector("[role=status]"),d=Object.fromEntries(new FormData(f)),action=f.dataset.shop;button.disabled=true;
   try{let payload;
    if(action==="product"){payload={sku:f.dataset.skuEdit,price:f.dataset.skuEdit==="BESPOKE"?null:Number(d.price),cost:d.cost===""?null:Number(d.cost),hidden:!!d.hidden,specs:Object.fromEntries(["dimensions","weight","cards","material","origin","descriptionRo","descriptionEn"].map(k=>[k,d[k]||""]))};if(d["rating-CARBON-wear"]!==undefined)payload.performance=Object.fromEntries(finishList.map(f=>[f,Object.fromEntries(Object.keys(ratingLabels).map(k=>[k,Number(d["rating-"+f+"-"+k])]))]));}
    if(action==="variant")payload={key:[d.sku,d.construction,d.finish,d.hardware].join("-"),stock:Number(d.stock),hidden:!!d.hidden,mode:d.mode};
    if(action==="settings")payload={whatsapp:d.whatsapp.trim(),gift:!!d.gift};
    if(action==="discount")payload={code:d.code.trim().toUpperCase(),percent:Number(d.percent),active:!!d.active};
    if(action==="photo")payload={key:[d.sku,d.finish,d.hardware,d.view].join("-"),data:await resizePhoto(d.file)};
    if(action==="certificate")payload={sku:d.sku,serial:d.serial.trim()};
    const result=await api("shop/"+action,payload);if(!result.ok)throw Error("invalid");status.textContent="Salvat.";if(f.isConnected)await load();
   }catch(e){status.textContent=message(e);}finally{button.disabled=false;}
  });
  const vf=root.querySelector('form[data-shop="variant"]');
  if(vf){const sync=()=>{const d=Object.fromEntries(new FormData(vf));const fixed=["PRO","SIGNATURE"].includes(d.sku);const select=vf.querySelector('[name=construction]');select.options[0].disabled=fixed;if(fixed)select.value="RIGID";const key=[d.sku,select.value,d.finish,d.hardware].join("-");const existing=data.shop.variants.find(v=>v.key===key);vf.querySelector('[name=stock]').value=existing?.stock??0;vf.querySelector('[name=hidden]').checked=!!existing?.hidden;vf.querySelector('[name=mode]').value=existing?.mode||"in_stock";};vf.querySelectorAll("select:not([name=mode])").forEach(s=>s.onchange=sync);sync();}
  root.querySelectorAll("[data-remove-photo]").forEach(b=>b.onclick=async()=>{if(!confirm("Elimini fotografia încărcată?"))return;await api("shop/photo",{key:b.dataset.removePhoto,data:null});await load();});
  root.querySelectorAll("[data-print-cert]").forEach(b=>b.onclick=()=>{const c=data.shop.certificates.find(c=>c.code===b.dataset.printCert);const area=document.createElement("section");area.className="print-certificate";area.innerHTML=`<h1>EFFORTLESS CRAFT</h1><p>Crafted beyond ordinary.</p><h2>Certificat de autenticitate</h2><p>SHIELD ${esc(c.sku)}</p><p>Serie: ${esc(c.serial)}</p><p>Cod: ${esc(c.code)}</p><p>${esc(location.origin)}/#/ro/authenticity</p><p>${esc(c.issued)}</p>`;document.body.append(area);window.print();area.remove();});

  root.querySelector("#logout").onclick = async () => {
    try {
      await api("logout", {});
      loadVersion++;login();
    } catch (e) {
      alert(message(e));
    }
  };
  const mobile=root.querySelector("#mobile-section");if(mobile)mobile.onchange=()=>{tab=mobile.value;currentPage=0;filter="";load();};
  root.querySelectorAll("[data-tab]").forEach(
    (b) =>
      (b.onclick = () => {
        tab = b.dataset.tab; currentPage=0;filter="";
        load();
      }),
  );
  root.querySelectorAll("form[data-sku]").forEach((f) => {
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = f.querySelector(".primary"),
        status = f.querySelector("[role=status]");
      b.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(f));
        if(d.mode==="in_stock"&&Number(d.stock)<1){status.textContent="Pentru În stoc, introdu cel puțin o bucată.";return;}
        await api("stock", { sku: f.dataset.sku, stock: Number(d.stock), mode:d.mode });
        status.textContent = "Salvat.";
        if(f.isConnected)await load();
      } catch (e) {
        status.textContent = message(e);
      } finally {
        b.disabled = false;
      }
    };

  });
}
load();


let lastFresh=null;setInterval(async()=>{if(!data)return;try{const next=await api("dashboard");const fresh=next.stats.fresh||0;if(lastFresh!==null&&fresh>lastFresh&&"Notification" in window&&Notification.permission==="granted")new Notification("EFFORTLESS CRAFT SHIELD",{body:"Ai solicitări noi."});lastFresh=fresh;}catch{}},30000);

