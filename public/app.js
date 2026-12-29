import {modelIds as ids,modelPrices as prices,finishes,hardwareFinishes,personalisations,techOptions,constructionOptions,defaults,normalizeLine,normalizeBag,lineKey,photoKey,deliveryModes} from "./configuration.mjs";
import {variantPhotos,originalFinishGallery} from "./variants/photos.mjs";
"use strict";
const $ = (s) => document.querySelector(s);
const modal = $("dialog");
const cycle = [2, 0, 1, 3, 4];
let slide = 0,
  en = false,
  live = false,
  busy = false;
let bag = [];
let availability = Object.create(null);
const configurations = ids.map((_,i)=>defaults(i));
try {
  const saved = JSON.parse(sessionStorage.getItem("shield-configured"));
  bag = normalizeBag(saved) || [];
} catch {}
const esc = v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const t = (ro, eng) => (en ? eng : ro);
function deliveryLabel(mode){
  return ({
    in_stock:t("În stoc · 1–3 zile","In stock · 1–3 days"),
    made_to_order:t("Pe comandă · 3–7 zile","Made to order · 3–7 days"),
    preorder:t("Precomandă · 7–14 zile","Preorder · 7–14 days")
  })[mode]||t("Termen la confirmare","Lead time on confirmation");
}
function deliveryInfo(i){
  return `<span class="delivery-info" data-delivery-model="${ids[i]}">${t("Durată de livrare","Delivery time")}: <strong>${deliveryLabel(availability[ids[i]])}</strong></span>`;
}
async function refreshDelivery(){
  try{
    const response=await fetch("/api/catalog",{cache:"no-store"});
    if(!response.ok)return;
    const {products}=await response.json();
    if(!Array.isArray(products))return;
    availability=Object.create(null);
    for(const p of products){const model=String(p.sku).toLowerCase();if(ids.includes(model)&&deliveryModes.includes(p.mode))availability[model]=p.mode;}
    for(const el of document.querySelectorAll("[data-delivery-model]"))el.querySelector("strong").textContent=deliveryLabel(availability[el.dataset.deliveryModel]);
  }catch{}
}
const money = (x) =>
  x === null ? t("Cere ofertă", "Get a quote") : x + t(" lei", " RON");
const nameOf = (i) => "SHIELD " + ids[i].toUpperCase();
const url = (page = "") => "#/" + t("ro", "en") + "/" + page;
const total = () => bag.reduce((sum,l) => sum+l.quantity*prices[ids.indexOf(l.model)],0);
const amount = () => bag.reduce((sum,l)=>sum+l.quantity,0);
const icon = (path) =>
  `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const arrow = icon("M4 12h16m-6-6 6 6-6 6");
const truck = icon(
  "M2 17V5h13v12H8M2 17h2m11-9h4l3 5v4h-1m-6 0h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
);
const card = icon("M2 5h20v14H2zM2 10h20M6 15h4");
const logo = '<img class="brand-logo" src="/brand/logo-white.webp" width="960" height="657" alt="EFFORTLESS CRAFT — Crafted beyond ordinary.">';
const brand = () => `<a class="brand" href="${url()}" aria-label="EFFORTLESS CRAFT">${logo}</a>`;
const shipping = () =>
  t("Livrare gratuită la punct Packeta", "Free pickup point delivery");
const payment = () => t("Plată ramburs", "Pay on pickup");
const benefits = () =>
  `<div class="benefits"><span>${truck}${shipping()}</span><span>${card}${payment()}</span></div>`;
const photo = (i) =>
  `<div class="photo p${i}" role="img" aria-label="${nameOf(i)} · ${t("imagine de concept", "concept rendering")}"></div>`;
const concept = () =>
  t(
    "Imagini de concept. Finisajele finale pot varia.",
    "Concept images. Final finishes may vary.",
  );
const nav = () =>
  [
    ["collection", t("Colecție", "Collection")],
    ["design", "Design"],
    ["delivery", t("Livrare", "Delivery")],
    ["faq", t("Întrebări", "FAQ")],
  ]
    .map(([key, title]) => `<a href="${url(key)}">${title}</a>`)
    .join("");
function header(page) {
  const mark = brand();
  return `<header>${mark}<nav>${nav()}</nav><div class="tools"><div class="lang">${["ro", "en"].map((l) => `<a lang="${l}" class="${l === t("ro", "en") ? "active" : ""}" href="#/${l}/${page}">${l.toUpperCase()}</a>`).join("<i>/</i>")}</div>
 <button data-action="bag" aria-label="${t("Coș", "Bag")}">${icon("M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4")}<span id="count">${amount()}</span></button>
 <button class="menu" data-action="menu" aria-label="${t("Meniu", "Menu")}">${icon("M3 8h18M3 16h18")}</button></div></header>`;
}
function hero() {
  const i = cycle[slide];
  return `<div class="visual">${photo(i)}</div>
 <div class="copy">
   <div class="maker">EFFORTLESS CRAFT</div>
   <p lang="en">Crafted beyond ordinary.</p>
   <h1>SHIELD</h1>
   <a class="discover" href="${url("collection")}">${t("Descoperă colecția", "Explore the collection")}${arrow}</a>
 </div>
 <div class="controls"><div class="progress"><b>0${slide + 1}</b><div>${cycle.map((_, k) => `<button data-action="slide" data-i="${k}" aria-label="${nameOf(cycle[k])}" class="${slide === k ? "current" : ""}"></button>`).join("")}</div>05</div>
 <a aria-live="polite" href="${url(ids[i])}">${nameOf(i)} ${icon("M5 19 19 5M6 5h13v13")}</a>
 <button class="circle prev" data-action="prev" aria-label="${t("Anterior", "Previous")}">${arrow}</button><button class="circle" data-action="next" aria-label="${t("Următor", "Next")}">${arrow}</button></div>`;
}
function collection() {
  return `<section id="collection"><h2>${t("Colecția", "The collection")} <sup>05</sup></h2>
 <div class="grid">${ids.map((id, i) => `<a class="model" href="${url(id)}">${photo(i)}<strong>${nameOf(i)}${icon("M5 19 19 5M6 5h13v13")}</strong>${money(prices[i])}${deliveryInfo(i)}</a>`).join("")}</div><p class="note">${concept()}</p></section>`;
}
function info() {
  const qa = [
    [
      t("Cum aleg punctul de ridicare?", "How do I choose a pickup point?"),
      t(
        "Alege un locker sau un punct de ridicare direct pe harta Packeta. Verificăm disponibilitatea înainte de expediere.",
        "Choose a locker or pickup point on the Packeta map. We confirm availability before dispatch.",
      ),
    ],
    [
      t("Cum plătesc?", "How do I pay?"),
      t(
        "Plătești ramburs la ridicare, conform opțiunilor punctului ales. Magazinul nu îți cere datele cardului.",
        "Pay on collection using the options available at your selected point. We do not request your card details.",
      ),
    ],
    [
      t("Pot personaliza portofelul?", "Can I personalise my wallet?"),
      t(
        "Selectează opțiunile dorite la SHIELD SIGNATURE sau BESPOKE. Te contactăm pentru stabilirea detaliilor. Cererea de ofertă nu implică o comandă.",
        "Select the desired options for SHIELD SIGNATURE or BESPOKE. We contact you to agree the details. A quote request does not place an order.",
      ),
    ],
  ];
  return `<section id="design" class="split"><div class="macro"></div><article><h2>SHIELD PRO</h2><p>${t("Rotește ușor portofelul. Pe negrul mat, lumina trece de la o fațetă la alta și desenează de fiecare dată un alt relief.", "Turn the wallet slightly. Light moves from one matte black facet to the next, revealing a different pattern with every turn.")}</p><a class="line" href="${url("pro")}">${t("Vezi modelul", "View model")} ${arrow}</a></article></section>
 <section id="delivery" class="split"><article><small>${t("Livrare în România și Europa", "Delivery in Romania and Europe")}</small><h2>${shipping()}</h2><p>${t("Ridici coletul de la punctul Packeta ales, în țările disponibile în rețea.", "Collect your parcel at your chosen Packeta pickup point in supported countries.")}</p></article>
 <div id="faq">${qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section>`;
}
const thicknessLabel = value=>value==="FLEX"?t("FLEX · 1 mm","FLEX · 1 mm"):t("RIGID · 1,5 mm","RIGID · 1.5 mm");
const technologyLabel = value=>value==="NFC"?"NFC Tag":value==="RFID"?"RFID Protection":"";
function configurationSummary(config){
  return [thicknessLabel(config.construction),config.finish,config.hardware,technologyLabel(config.technology),...(config.custom||[]).map(c=>c.option+(c.detail?" — "+c.detail:""))].filter(Boolean).join(" · ");
}
function optionGroup(key,title,values,selected,label=v=>v){
  return `<fieldset class="config-group"><legend>${title}</legend><div class="config-options">${values.map(v=>`<label class="config-choice"><input type="radio" name="${key}" value="${v}" ${v===selected?"checked":""}><span>${key==="finish"||key==="hardware"?`<i class="swatch ${v.toLowerCase()}" aria-hidden="true"></i>`:""}${label(v)}</span></label>`).join("")}</div></fieldset>`;
}
const personalLabel = option=>({
  COLOUR:t("Culoare","Colour"),PATTERN:t("Model decorativ","Pattern"),SIGNATURE:t("Semnătură","Signature"),
  CONTRAST:t("Contrast interior/exterior","Inside/outside contrast"),EDGE:t("Culoarea marginilor","Edge colour"),CUTOUT:t("Decupare / adâncitură","Cutout / recess"),LOGO:t("Logo","Logo")
}[option]);
function customFields(i,config){
  const max=i===3?2:personalisations.length;
  return `<fieldset class="config-group custom-group"><legend>${t("Personalizare","Personalisation")} <span id="custom-count">${config.custom.length}/${max}</span></legend>
  <div class="config-options custom-options">${personalisations.map(option=>`<label class="config-choice"><input type="checkbox" name="custom-option" value="${option}" ${config.custom.some(c=>c.option===option)?"checked":config.custom.length>=max?"disabled":""}><span title="${personalLabel(option)}">${option==="CUTOUT"?t("CUTOUT / RECESS · decupare / adâncitură","CUTOUT / RECESS"):option}</span></label>`).join("")}</div>
  <p class="config-hint">${i===3?t("Alege maximum două opțiuni incluse în preț. Te contactăm pentru detalii.","Choose up to two options included in the price. We contact you for details."):t("Selectează opțiunile dorite. Te contactăm pentru ofertă și detalii.","Select the options you want. We contact you to agree the quote and details.")}</p></fieldset>`;
}
function previewMarkup(i,config,view="exterior"){
  const key=photoKey(ids[i],config);
  const gallery=originalFinishGallery(ids[i],config);
  const currentView=view==="interior"?"interior":"exterior";
  const exact=!config.custom.length&&variantPhotos[key];
  const source=gallery?gallery[currentView]:exact;
  const label=t("Simulare orientativă a finisajului și capselor","Illustrative finish and snap preview");
  const photoLabel=gallery?(currentView==="interior"?t("Interior comun · finisaj ORIGINAL","Shared interior · ORIGINAL finish"):t("Fotografie reală · ORIGINAL · ", "Real photograph · ORIGINAL · ")+config.hardware):t("Fotografie configurație","Configuration photo");
  const spec=[i===4?null:thicknessLabel(config.construction),i===4?null:config.finish,config.hardware,technologyLabel(config.technology),...config.custom.map(v=>v.option)].filter(Boolean).join(" · ");
  return `<div class="variant-stage ${source?"has-photo":""} ${gallery?"original-gallery":""}">
    ${source?`<img class="variant-image" src="${esc(source)}" alt="${esc(gallery?nameOf(i)+" · "+photoLabel:nameOf(i)+" · "+spec)}" width="1100" height="1100" decoding="async">`:""}
    <div class="variant-illustration ${config.finish.toLowerCase()} ${config.hardware.toLowerCase()} ${config.construction.toLowerCase()}" role="img" aria-label="${esc(nameOf(i)+" · "+spec+" · "+label)}">
      <div class="variant-shadow"></div><div class="wallet-side"></div><div class="wallet-face"><i class="wallet-snap top"></i><i class="wallet-snap bottom"></i></div>
    </div>
    ${gallery?`<div class="gallery-controls" role="group" aria-label="${t("Fotografii produs","Product photographs")}">${["exterior","interior"].map(v=>`<button type="button" data-action="gallery-view" data-i="${i}" data-view="${v}" aria-pressed="${v===currentView}">${v==="exterior"?t("Exterior","Exterior"):t("Interior","Interior")}</button>`).join("")}</div>`:""}
    <div class="variant-caption"><span>${source?photoLabel:label}</span><strong>${esc(spec)}</strong></div>
  </div>`;
}
function updatePreview(i,view="exterior",focus=false){
  const el=$("#variant-preview"); if(!el)return;
  el.innerHTML=previewMarkup(i,configurations[i],view);
  const img=el.querySelector(".variant-image");
  if(img) {const fallback=()=>{const stage=img.parentElement;if(!stage)return;stage.classList.remove("has-photo");stage.querySelector(".variant-caption span").textContent=t("Simulare orientativă a finisajului și capselor","Illustrative finish and snap preview");};img.addEventListener("error",fallback,{once:true});if(img.complete&&!img.naturalWidth)fallback();}
  if(focus)el.querySelector(".gallery-controls button[aria-pressed=true]")?.focus({preventScroll:true});
}
function bagPhoto(line){
  const gallery=originalFinishGallery(line.model,line);
  return gallery?`<img class="photo cart-original" src="${esc(gallery.exterior)}" width="1100" height="1100" alt="${esc(nameOf(ids.indexOf(line.model))+" · ORIGINAL · "+line.hardware)}" loading="lazy">`:photo(ids.indexOf(line.model));
}
function product(i) {
  const config=configurations[i];
  const standard=i<4;
  return `<section class="split product configured-product">
   <div class="product-gallery"><div id="variant-preview">${previewMarkup(i,config)}</div>
     <details class="reference-photo"><summary>${t("Imagine de concept a modelului","Model concept image")}</summary>${photo(i)}<p class="note">${concept()}</p></details>
   </div>
   <article><a class="back" href="${url("collection")}">← ${t("Colecție","Collection")}</a><h1>SHIELD<br>${ids[i].toUpperCase()}</h1>
   ${standard?`<h3 class="configured-price">${money(prices[i])}</h3>`:`<p>${t("Personalizare integrală, realizată pe bază de ofertă individuală.","Fully personalised, made to an individual quote.")}</p>`}
   ${deliveryInfo(i)}
   <div class="configurator" data-model="${i}" aria-label="${t("Configurează portofelul","Configure your wallet")}">
   ${standard?optionGroup("construction",t("Construcție","Construction"),constructionOptions(i),config.construction,thicknessLabel)+optionGroup("finish",t("Finisaj","Surface finish"),finishes,config.finish):""}
   ${optionGroup("hardware",t("Finisaj capse","Hardware finish"),hardwareFinishes,config.hardware)}
   ${techOptions(i).length?optionGroup("technology",t("Tehnologie · o singură opțiune","Technology · choose one"),techOptions(i),config.technology,technologyLabel):""}
   ${i>=3?customFields(i,config):""}
   <p class="config-hint"><button type="button" class="view-preview" data-action="preview-scroll">${t("Vezi previzualizarea","View preview")} ↑</button></p>
   <p class="config-error" id="config-error" role="alert"></p>
   </div>
   ${standard?`<button class="cta" data-action="add" data-i="${i}">${t("Comandă","Order now")}${arrow}</button>${benefits()}`:`<button class="cta" data-action="quote" data-i="4">${money(null)}${arrow}</button>`}
   <p class="product-legal"><a href="/legal.html${url("notice")}">${t("Garanție legală de conformitate","Statutory guarantee of conformity")}</a></p>
   </article></section>`;
}
function syncCustom(i,container){
  const c=configurations[i];
  const count=container.querySelector("#custom-count");
  const max=i===3?2:personalisations.length;
  if(count)count.textContent=c.custom.length+"/"+max;
  for(const input of container.querySelectorAll('input[name="custom-option"]')){
    input.checked=c.custom.some(v=>v.option===input.value);
    input.disabled=!input.checked&&c.custom.length>=max;
  }

}
document.addEventListener("change",e=>{
  const input=e.target,container=input.closest?.(".configurator");if(!container)return;
  const i=Number(container.dataset.model),c=configurations[i];if(!c)return;
  if(input.name==="custom-option"){
    if(input.checked&&c.custom.length<(i===3?2:personalisations.length)&&!c.custom.some(v=>v.option===input.value))c.custom.push({option:input.value});
    else if(!input.checked)c.custom=c.custom.filter(v=>v.option!==input.value);
    syncCustom(i,container);
  }else if(["construction","finish","hardware","technology"].includes(input.name))c[input.name]=input.value;
  else return;
  $("#config-error").textContent="";
  updatePreview(i);
});
function legalLinks() {
  const links = [
    ["terms", t("Termeni și condiții", "Terms and conditions")],
    ["privacy", t("Politica de confidențialitate", "Privacy policy")],
    ["delivery", t("Plată și livrare", "Payment and delivery")],
    ["returns", t("Retur", "Returns")],
    ["warranty", t("Garanția produselor", "Product guarantee")],
    ["form", t("Formular de retur", "Return form")],
    ["anpc", "ANPC"]
  ];
  return `<div class="store-legal" role="navigation" aria-label="${t("Informații legale","Legal information")}">
    ${links.map(([key,label])=>`<a href="/legal.html${url(key)}">${label}</a>`).join("")}
    <a href="https://reclamatiisal.anpc.ro/" rel="noopener noreferrer">SAL</a>
  </div>`;
}
function render() {
  if (modal.open) modal.close();
  const [, lang, page = ""] = location.hash.split("/");
  en = lang === "en";
  const i = ids.indexOf(page);
  document.documentElement.lang = t("ro", "en");
  document.title = (i < 0 ? "SHIELD" : nameOf(i)) + " — Effortless Craft";
  $("#site").innerHTML =
    header(page) +
    "<main>" +
    (i < 0 ? '<div class="hero">' + hero() + "</div>" : product(i)) +
    collection() +
    info() +
    "</main>" + legalLinks() + "<footer>" +
    '<div class="footer-brand">' + brand() + '<a class="admin-star" href="/admin/" aria-label="' + t("Administrare", "Administration") + '" title="' + t("Administrare", "Administration") + '">✦</a></div>' +
    '<span>© Effortless Craft</span><a href="' +
    url() +
    '">↑ ' +
    t("Acasă", "Home") +
    "</a></footer>";
  if(i>=0)updatePreview(i);
  if (["collection", "design", "delivery", "faq"].includes(page))
    $("#" + page).scrollIntoView();
  else window.scrollTo(0, 0);
}
// The official Packeta SDK mounts its own cross-origin iframe on demand.
let lockerCleanup = null, packetaSdk = null;
function closeLockerPicker() { if (lockerCleanup) lockerCleanup(); }
function normalizeLocker(p) {
  const clean = (v, max) => typeof v === "string" && v.trim() && v.length <= max && !v.includes("\0") ? v.trim() : "";
  if (!p || p.error) return null;
  const external = p.pickupPointType === "external" || !!p.carrierId;
  const id = clean(external ? p.carrierPickupPointId : p.id, 100);
  const carrierId = external ? clean(p.carrierId, 100) : "";
  const name = clean(p.name, 160), city = clean(p.city, 160), country = clean(p.country, 2).toLowerCase();
  const address = [clean(p.street,160), city, clean(p.zip,32)].filter(Boolean).join(", ");
  if (!id || (external && !carrierId) || !name || !city || !/^[a-z]{2}$/.test(country) || address.length > 240) return null;
  return {id,carrierId,name,city,country,address};
}
function loadPacketa() {
  if (!packetaSdk) packetaSdk = new Promise((resolve,reject) => {
    const script = document.createElement("script");
    script.src = "https://widget.packeta.com/v6/www/js/library.js";
    script.onload = () => window.Packeta?.Widget ? resolve(window.Packeta.Widget) : reject(Error("SDK"));
    script.onerror = () => { script.remove(); reject(Error("SDK")); };
    document.head.append(script);
  }).catch(err => { packetaSdk = null; throw err; });
  return packetaSdk;
}
function openLockerPicker(config, form, selected, failed) {
  closeLockerPicker();
  const panel = document.createElement("div");
  panel.className = "locker-overlay";
  const close = document.createElement("button");
  close.type = "button"; close.className = "locker-close";
  close.textContent = t("Înapoi la comandă ×", "Back to checkout ×");
  const host = document.createElement("div");
  host.className = "packeta-host";
  panel.append(close,host); modal.append(panel); close.focus();
  let active = true;
  const timer = setTimeout(() => { if (active) { closeLockerPicker(); failed(); } },18000);
  lockerCleanup = () => {
    active = false; clearTimeout(timer); lockerCleanup = null;
    panel.remove();
    try { window.Packeta?.Widget?.close(); } catch {}
    if (form.isConnected) form.querySelector("#lockerPicker").focus();
  };
  close.onclick = closeLockerPicker;
  loadPacketa().then(widget => {
    if (!active) return;
    widget.pick(config.apiKey, point => {
      if (!active) return;
      closeLockerPicker();
      if (point) { const result = normalizeLocker(point); if (result) selected(result); else failed(); }
    }, {language:t("ro","en"), country:config.countries, webUrl:location.origin}, host);
    clearTimeout(timer);
  }).catch(() => { if (active) { closeLockerPicker(); failed(); } });
}
function show(title, body) {
  closeLockerPicker();
  modal.innerHTML = `<div class="dialog-brand">${logo}</div><div class="top"><h2 id="modalTitle">${title}</h2><button data-action="close" aria-label="${t("Închide", "Close")}">×</button></div>${body}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function persist() {
  $("#count").textContent = amount();
  try {
    sessionStorage.setItem("shield-configured", JSON.stringify(bag));
  } catch {}
}
function viewBag() {
  const more = `<a class="line" href="${url("collection")}">${t("Continuă cumpărăturile", "Continue shopping")}${arrow}</a>`;
  show(
    t("Coșul tău", "Your bag"),
    !amount()
      ? `<p>${t("Coșul este gol.", "Your bag is empty.")}</p>${more}`
      : bag
          .map((l,i)=>`<div class="row configured-row">${bagPhoto(l)}<div><b>${nameOf(ids.indexOf(l.model))}</b><p class="cart-config">${esc(configurationSummary(l))}</p>${deliveryInfo(ids.indexOf(l.model))}<div class="qty"><button data-action="minus" data-i="${i}" aria-label="-1">−</button>${l.quantity}<button data-action="plus" data-i="${i}" ${bag.filter(x=>x.model===l.model).reduce((n,x)=>n+x.quantity,0)>=10?"disabled":""} aria-label="+1">+</button></div></div><b>${money(l.quantity*prices[ids.indexOf(l.model)])}</b></div>`)
          .join("") +
          `<p>${shipping()} · ${payment()}</p><h3>Total &nbsp; ${money(total())}</h3>
 <button class="cta" data-action="checkout">${t("Finalizează comanda", "Checkout")}${arrow}</button>${more}`,
  );
}
function checkout(quote) {
  const field = (key, label, type = "text", auto = "off", extra = "") =>
    `<label>${label}<input required name="${key}" type="${type}" autocomplete="${auto}" minlength="2" maxlength="160" ${extra}></label>`;
  const submit = quote
    ? t("Trimite cererea", "Send request")
    : t("Comandă cu obligație de plată", "Order with obligation to pay");
  show(
    quote ? money(null) : t("Comandă", "Checkout"),
    `
 <div class="checkout-config">${quote?`<b>SHIELD BESPOKE</b><p>${t("Finisaj capse","Hardware finish")}: ${configurations[4].hardware}</p><p>${esc(configurations[4].custom.map(c=>c.option).join(" · "))}</p>${deliveryInfo(4)}`:bag.map(l=>`<p><b>${l.quantity} × ${nameOf(ids.indexOf(l.model))}</b><br><span class="cart-config">${esc(configurationSummary(l))}</span>${deliveryInfo(ids.indexOf(l.model))}</p>`).join("")}</div>
 <p class="notice">${live ? t("Datele sunt folosite pentru procesarea solicitării.", "Details are used to process your request.") : t("Preluarea comenzilor este momentan indisponibilă.", "Order submission is currently unavailable.")}</p>
 <form method="dialog">
 ${field("customer", t("Nume complet", "Full name"), "text", "name")}
 ${field("email", "Email", "email", "email", 'pattern=".+@.+[.].+"')}
 ${field("phone", t("Telefon mobil (cu prefix internațional)", "Mobile phone (with country code)"), "tel", "tel", 'placeholder="+40 7xx xxx xxx"')}
 ${
   quote
     ? `<p>${t("Te contactăm pentru stabilirea detaliilor și a ofertei.","We contact you to agree the details and quote.")}</p>`
     : `<section class="locker-choice" aria-label="Packeta"><h3>${t("Alege punctul de ridicare Packeta", "Choose a Packeta pickup point")}</h3><button class="locker-map" type="button" id="lockerPicker" disabled>${t("Alege de pe hartă", "Select on map")} ${arrow}</button><p id="lockerStatus" aria-live="polite">${t("Se încarcă selectorul…", "Loading pickup selector…")}</p></section><p>${shipping()} · ${payment()}</p><h3>Total &nbsp; ${money(total())}</h3>`
 }
 <p class="checkout-legal"><a href="/legal.html${url("terms")}" target="_blank" rel="noopener">${t("Termeni și condiții","Terms and conditions")}</a> · <a href="/legal.html${url("privacy")}" target="_blank" rel="noopener">${t("Politica de confidențialitate","Privacy policy")}</a> · <a href="/legal.html${url("notice")}" target="_blank" rel="noopener">${t("Garanția legală","Legal guarantee")}</a></p>
 <div role="alert"></div><button class="cta" ${live ? "" : "disabled"}>${submit}${arrow}</button>
 ${quote ? "" : `<button type="button" class="line" data-action="bag">← ${t("Editează coșul", "Edit bag")}</button>`}</form>`,
  );
  const form = $("form");
  let selectedLocker = null;
  if (!quote) {
    const picker = form.querySelector("#lockerPicker");
    const status = form.querySelector("#lockerStatus");
    fetch("/api/locker-config", {cache:"no-store"}).then(r => r.json()).then(config => {
      if (!form.isConnected) return;
      if (!config.enabled) throw Error();
      picker.disabled = false;
      status.textContent = t("Alege un locker sau un punct de ridicare din țările disponibile.", "Choose a locker or pickup point in an available country.");
      picker.onclick = () => openLockerPicker(config, form, locker => {
        selectedLocker = locker;
        status.textContent = locker.name + " · " + locker.address + " · " + locker.country.toUpperCase() + " · ID " + locker.id;
      }, () => { status.textContent = selectedLocker ? selectedLocker.name + " · " + selectedLocker.address : t("Harta nu a putut fi deschisă. Încearcă din nou.", "The map could not be opened. Try again."); });
    }).catch(() => { if (form.isConnected) status.textContent = t("Harta Packeta este momentan indisponibilă.", "The Packeta map is temporarily unavailable."); });
  }
  const id = crypto.randomUUID();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(form));
    const error = $("[role=alert]");
    if (
      !/^\+[1-9]\d{6,14}$/.test(data.phone.replace(/[ ()-]/g, "").replace(/^0(?=[67]\d{8}$)/, "+40")) ||
      Object.values(data).some((v) => v.trim().length < 2)
    ) {
      error.textContent = t(
        "Verifică numărul de telefon și câmpurile completate.",
        "Check your phone number and other fields.",
      );
      return;
    }
    if (!quote && !selectedLocker) {
      error.textContent = t("Alege un punct de ridicare de pe hartă.", "Select a pickup point from the map.");
      return;
    }
    if (!live) {
      show(
        t("Comenzi indisponibile", "Orders unavailable"),
        "<p>" +
          t(
            "Solicitarea nu a fost transmisă.",
            "Your request was not submitted.",
          ) +
          "</p>",
      );
      return;
    }
    busy = true;
    const btn = form.querySelector(".cta");
    btn.disabled = true;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          lang: t("ro", "en"),
          items: quote ? null : bag,
          ...(quote ? {quoteHardware:configurations[4].hardware,quoteCustom:configurations[4].custom} : {}),
          ...data,
          ...(selectedLocker ? { pickup: selectedLocker } : {}),
        }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await res.json();
      if (!res.ok || result.id !== id) throw Error();
      if (!quote) {
        bag=[];
        persist();
      }
      show(
        t("Solicitare înregistrată", "Request received"),
        "<p>" + t("Referință", "Reference") + " · " + id + "</p>",
      );
    } catch {
      error.textContent = t(
        "Nu am putut confirma înregistrarea. Verifică datele și reîncearcă.",
        "Unable to confirm receipt. Check the fields and retry.",
      );
    } finally {
      busy = false;
      btn.disabled = false;
    }
  };
}
document.addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (e.target.closest("dialog a:not([target=\"_blank\"])")) modal.close();
  if (!button || busy) return;
  const { action, i } = button.dataset;
  switch (action) {
    case "menu":
      show(t("Meniu", "Menu"), '<div class="links">' + nav() + "</div>");
      break;
    case "close":
      modal.close();
      break;
    case "next":
    case "prev":
    case "slide":
      slide =
        action === "slide"
          ? Number(i)
          : (slide + (action === "next" ? 1 : 4)) % 5;
      $(".hero").innerHTML = hero();
      break;
    case "gallery-view": {
      const n=Number(i),config=configurations[n];
      if(config&&originalFinishGallery(ids[n],config)&&["exterior","interior"].includes(button.dataset.view))updatePreview(n,button.dataset.view,true);
      break;
    }
    case "preview-scroll":
      $("#variant-preview")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
      break;
    case "add": {
      const n=Number(i),config=configurations[n];
      if(!config||n>3)break;
      const line=normalizeLine({...config,model:ids[n],quantity:1});
      if(!line){$("#config-error").textContent=t("Verifică opțiunile selectate.","Check the selected options.");break;}
      if(bag.filter(x=>x.model===line.model).reduce((sum,x)=>sum+x.quantity,0)>=10){$("#config-error").textContent=t("Maximum 10 bucăți per model.","Maximum 10 items per model.");break;}
      const existing=bag.find(x=>lineKey(x)===lineKey(line));
      if(existing)existing.quantity++;else bag.push(line);
      persist();viewBag();break;
    }
    case "plus":
    case "minus": {
      const n=Number(i),line=bag[n];if(!line)break;
      if(action==="minus"){line.quantity--;if(!line.quantity)bag.splice(n,1);}
      else if(bag.filter(x=>x.model===line.model).reduce((sum,x)=>sum+x.quantity,0)<10)line.quantity++;
      persist();viewBag();break;
    }
    case "bag":
      viewBag();
      break;
    case "checkout":
    case "quote":
      if(action==="quote"||bag.length)checkout(action === "quote");
      break;
  }
});
modal.oncancel = (e) => {
  if (busy || lockerCleanup) { e.preventDefault(); if (!busy) closeLockerPicker(); }
};
modal.addEventListener("close", closeLockerPicker);
window.addEventListener("hashchange", render);
render();
refreshDelivery();
window.addEventListener("focus",refreshDelivery);
if (location.protocol !== "file:")
  fetch("/api/status", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      live = data.live === true;
    })
    .catch(() => {});


