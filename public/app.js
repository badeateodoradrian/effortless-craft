import {copyKey,contentValue,mediaUrl} from "./content-runtime.mjs";
import {setupMetrics} from "./metrics.mjs";
import {performanceMetrics,performanceFinishes,defaultPerformance,normalizePerformance} from "./performance.mjs";
import {modelIds as ids,modelPrices as defaultPrices,finishes,hardwareFinishes,personalisations,techOptions,constructionOptions,defaults,normalizeLine,normalizeBag,lineKey,photoKey,deliveryModes,normalizeCustom,normalizePhone} from "./configuration.mjs";
import {variantPhotos,finishGallery} from "./variants/photos.mjs";
import {pageCopy,storePath} from "./search-copy.mjs";

// The Worker and browser render the same public content with request-local state.
export function storefront(initial=null){
const server=initial!==null;
const direct=server?null:location.pathname.match(/^\/(ro|en)\/(air|core|pro|signature|bespoke)\/?$/);
let productVideos={}, metric=()=>{}, activeView="artistic";
const $ = (s) => document.querySelector(s);
const modal = server?null:$("dialog");
let en = initial?.lang==="en",
  live = false,
  busy = false;
let bag = [];
let prices=[...defaultPrices], shop={products:[],variants:[],photos:[],settings:{}}, discountCode="",discountPercent=0;
const modelVisible=i=>!shop.products.find(p=>p.sku===ids[i].toUpperCase())?.hidden;
const variantStatus=(i,c)=>shop.variants.find(v=>v.key===[ids[i].toUpperCase(),c.construction,c.finish,c.hardware].join("-"));
const variantAllowed=(i,c)=>modelVisible(i)&&!variantStatus(i,c)?.hidden&&variantStatus(i,c)?.available!==false;
const galleryFor=(i,c)=>{
 const base=finishGallery(ids[i],c)||{};
 const prefix=[ids[i].toUpperCase(),c.finish,c.hardware].join("-");
 const out={...base};
 for(const v of ["artistic","exterior","interior","profile","detail","packaging"]){const key=prefix+"-"+v;if(shop.photos.includes(key))out[v]="/api/photo?key="+key;}
 return Object.keys(out).length?out:null;
};
const configStore="shield-product-config-carbon-v1";

let availability = Object.create(null);
const configurations = ids.map((_,i)=>defaults(i));
if(server){
 shop=initial.shop;
 prices=ids.map((id,i)=>shop.products[i]?.price??defaultPrices[i]);
 availability=initial.availability;
}else{
 const legacy=location.hash.match(/^#\/(ro|en)\/([a-z]*)(?:\?.*)?$/);
 if(legacy){
  const next=storePath(legacy[1],legacy[2]);
  const dest=new URL(next,location.origin);
  dest.search=location.search||location.hash.split("?")[1]||"";
  if(dest.pathname!==location.pathname){location.replace(dest.href);return;}
  history.replaceState(null,"",dest.href);
 }
 const boot=document.querySelector("#store-data");
 if(boot)try{
  const catalog=JSON.parse(boot.textContent);
  shop=catalog.shop;
  prices=ids.map((id,i)=>shop.products[i]?.price??defaultPrices[i]);
  availability=catalog.availability;
 }catch{}
 try {
 const old=JSON.parse(localStorage.getItem(configStore)||"null");
 if(Array.isArray(old))for(let i=0;i<4;i++){const c=normalizeLine({...old[i],model:ids[i],quantity:1});if(c)configurations[i]={...c};}
} catch {}
try {
  const saved = JSON.parse(sessionStorage.getItem("shield-configured"));
  bag = normalizeBag(saved) || [];
} catch {}
try {
 const raw=new URLSearchParams(location.search||location.hash.split("?")[1]||"").get("config");
 if(raw){const obj=JSON.parse(raw),c=normalizeLine(obj);if(c&&c.model===direct?.[2])configurations[ids.indexOf(c.model)]={...c};else if(obj.model==="bespoke"&&direct?.[2]==="bespoke"&&hardwareFinishes.includes(obj.hardware)){const custom=normalizeCustom(obj.custom,personalisations.length);if(custom)configurations[4]={...defaults(4),hardware:obj.hardware,custom};}}
}catch{}
}
const esc = v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lang=()=>en?"en":"ro";
const rawT=(ro,eng)=>contentValue(shop.content?.text,copyKey(ro,eng),lang(),en?eng:ro);
const t=(ro,eng)=>{const v=rawT(ro,eng);return v===(en?eng:ro)?v:esc(v);};
const copy=(key,fallback)=>esc(contentValue(shop.content?.text,key,lang(),fallback));
const media=(slot,fallback="")=>mediaUrl(shop.content?.media,slot,fallback);
const videoSrc=sku=>media("video-"+sku,productVideos[sku]||"");
function deliveryLabel(mode){
  return ({
    in_stock:t("În stoc · 1–3 zile","In stock · 1–3 days"),
    made_to_order:t("Pe comandă · 3–7 zile","Made to order · 3–7 days"),
    preorder:t("Precomandă · 7–14 zile","Preorder · 7–14 days")
  })[mode]||t("Termen la confirmare","Lead time on confirmation");
}
function deliveryInfo(i,c=null){
 const v=c?variantStatus(i,c):null;
 return `<span class="delivery-info" data-delivery-model="${ids[i]}" ${c?`data-delivery-variant="${esc([ids[i].toUpperCase(),c.construction,c.finish,c.hardware].join("-"))}"`:""}>${t("Durată de livrare","Delivery time")}: <strong>${v?.hidden||v?.available===false?t("Indisponibil","Unavailable"):deliveryLabel(v?.mode||availability[ids[i]])}</strong></span>`;
}
function refreshDeliveryText(){
 for(const el of document.querySelectorAll("[data-delivery-model]")){const v=shop.variants.find(v=>v.key===el.dataset.deliveryVariant);el.querySelector("strong").textContent=v?.hidden||v?.available===false?rawT("Indisponibil","Unavailable"):deliveryLabel(v?.mode||availability[el.dataset.deliveryModel]);}
}
async function refreshDelivery(){
  try{
    const response=await fetch("/api/catalog",{cache:"no-store"});
    if(!response.ok)return;
    const {products}=await response.json();
    if(!Array.isArray(products))return;
    availability=Object.create(null);
    for(const p of products){const model=String(p.sku).toLowerCase();if(ids.includes(model)&&deliveryModes.includes(p.mode))availability[model]=p.mode;}
    refreshDeliveryText();
  }catch{}
}
const money = (x) =>
  x === null ? t("Cere ofertă", "Get a quote") : x + t(" lei", " RON");
const nameOf = (i) => "SHIELD " + ids[i].toUpperCase();
const url = (page = "") => storePath(t("ro","en"),page);
const legalUrl=page=>"/legal.html#/"+t("ro","en")+"/"+page;
const subtotal = () => bag.reduce((sum,l) => sum+l.quantity*prices[ids.indexOf(l.model)],0);
const total = () => subtotal()-Math.round(subtotal()*discountPercent/100);
const amount = () => bag.reduce((sum,l)=>sum+l.quantity,0);
const icon = (path) =>
  `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const arrow = icon("M4 12h16m-6-6 6 6-6 6");
const truck = icon(
  "M2 17V5h13v12H8M2 17h2m11-9h4l3 5v4h-1m-6 0h2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
);
const card = icon("M2 5h20v14H2zM2 10h20M6 15h4");
const logo = ()=>`<img class="brand-logo" src="${esc(media("logo","/brand/logo-gold.webp"))}" width="960" height="657" alt="EFFORTLESS CRAFT — Crafted beyond ordinary.">`;
const brand = () => `<a class="brand" href="${url()}" aria-label="EFFORTLESS CRAFT">${logo()}</a>`;
const shipping = () =>
  t("Livrare gratuită la punct Packeta", "Free pickup point delivery");
const payment = () => t("Plată ramburs", "Pay on pickup");
const benefits = () =>
  `<div class="benefits"><span>${truck}${shipping()}</span><span>${card}${payment()}</span></div>`;
const realPhoto=(i,c=defaults(i))=>galleryFor(i,c)?.exterior;
const artPhoto=(i,c=defaults(i))=>galleryFor(i,c)?.artistic;
const listPhoto=i=>(artPhoto(i)||realPhoto(i))?`<img class="photo collection-real ${artPhoto(i)?"collection-art":""}" src="${esc(artPhoto(i)||realPhoto(i))}" alt="${nameOf(i)} · ${defaults(i).finish} · ${defaults(i).hardware}" width="1100" height="1100" loading="lazy">`:photo(i);
const bespokeSilhouette=()=>`<div class="photo bespoke-silhouette" role="img" aria-label="${t("SHIELD BESPOKE · Siluetă de scut cu semnul întrebării","SHIELD BESPOKE · Shield silhouette with a question mark")}" style="display:grid;place-items:center;container-type:inline-size;background:radial-gradient(ellipse at 50% 43%,#3a3a39 0%,#1a1a1a 52%,#090909 100%);overflow:hidden"><div aria-hidden="true" style="position:relative;width:53%;aspect-ratio:0.76;filter:drop-shadow(0 13px 15px #000b);display:grid;place-items:center"><div style="position:absolute;inset:0;clip-path:polygon(15% 0,85% 0,100% 14%,100% 100%,0 100%,0 14%);background:linear-gradient(145deg,#777 0%,#353535 22%,#171717 70%,#555 100%)"></div><div style="position:absolute;inset:2px;clip-path:polygon(15% 0,85% 0,100% 14%,100% 100%,0 100%,0 14%);background:linear-gradient(145deg,#171717,#080808 58%,#121212)"></div><span style="position:relative;color:#e5e2dc;font-size:clamp(28px,24cqw,170px);font-weight:500;line-height:1;text-shadow:0 3px 14px #000">?</span></div></div>`;
const photo = (i) => i===4?bespokeSilhouette():
  `<div class="photo p${i}" role="img" aria-label="${nameOf(i)} · ${t("imagine de concept", "concept rendering")}"></div>`;
const aiDisclosure = () => t("Ilustrație generată cu AI","AI-generated illustration");
const aiCaption = () => `<span class="ai-disclosure">${aiDisclosure()}</span>`;
const concept = () =>
  t(
    "Imagini de concept. Finisajele finale pot varia.",
    "Concept images. Final finishes may vary.",
  );
const nav = () =>
  [
    ["technology", t("Tehnologie", "Technology")],
    ["collection", t("Colecție", "Collection")],
    ["compare",t("Compară","Compare")],
    ["rewards", t("Recompense", "Rewards")],
  ]
    .map(([key, title]) => `<a href="${url(key)}">${title}</a>`)
    .join("");
function header(page) {
  const mark = brand();
  return `<header>${mark}<nav>${nav()}</nav><div class="tools"><a class="mobile-rewards" href="${url("rewards")}">${t("Recompense", "Rewards")}</a><div class="lang">${["ro", "en"].map((l) => `<a lang="${l}" class="${l === t("ro", "en") ? "active" : ""}" href="${storePath(l,page)}">${l.toUpperCase()}</a>`).join("<i>/</i>")}</div>
 <button data-action="bag" aria-label="${t("Coș", "Bag")}">${icon("M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4")}<span id="count">${amount()}</span></button>
 <button class="menu" data-action="menu" aria-label="${t("Meniu", "Menu")}">${icon("M3 8h18M3 16h18")}</button></div></header>`;
}
function hero() {
 return `<div class="copy">
   <div class="maker">${copy("hero-brand","EFFORTLESS CRAFT")}</div>
   <p lang="en">${copy("hero-tagline","Crafted beyond ordinary.")}</p>
   <h1>${copy("hero-title","SHIELD")}</h1>
   <a class="discover" href="${url("collection")}">${t("Descoperă colecția","Explore the collection")}${arrow}</a>
 </div>
 <div class="hero-presentations"><img class="presentation-image" src="${esc(media("hero","/presentation/overview-small.webp?v=gold"))}" ${shop.content?.media?.hero?"":`srcset="/presentation/overview-small.webp?v=gold 960w, /presentation/overview.webp?v=gold 1774w"`} sizes="(max-width: 800px) 90vw, 55vw" width="1774" height="1450" alt="${esc(rawT("SHIELD: design original, personalizare, fără logo și caracteristici de rezistență și întreținere","SHIELD: original design, personalisation, no logo, resistance and care features"))}" decoding="async" fetchpriority="high">
 ${(en||shop.content?.text?.["hero-en-note"]?.ro)?`<p class="presentation-note" lang="${lang()}">${copy("hero-en-note",en?"Original design · Customisation · Discreet branding · Wear, water, solar and oil resistance · Seamless construction · Easy care. See SHIELD PERFORMANCE for ratings.":"")}</p>`:""}
 <p class="presentation-note">${aiDisclosure()} · ${t("Prezentare ilustrativă a designului și caracteristicilor SHIELD.","Illustrative presentation of SHIELD design and features.")}</p></div>`;
}

function technologySection() {
  const visuals = [
    ["rfid", "Protecție RFID", "RFID protection", "Integrated shielding against unwanted contactless card scans. Discreet protection."],
    ["overprinting", "OVERPRINTING", "OVERPRINTING", "Technology embedded in the wallet during manufacture. RFID or NFC, your choice."],
    ["nfc", "NFC TAG", "NFC TAG", "Write your own compatible contact or website link to the NFC tag, using an NFC writer. No hosted profile is included."]
  ];
  return `<section id="technology" aria-labelledby="technology-title"><h2 id="technology-title">${t("Tehnologie","Technology")}</h2>
  <div class="technology-grid">${visuals.map(([file,ro,eng,description])=>`<figure class="technology-card"><img src="${esc(media(file,"/presentation/"+file+".webp"))}" width="1122" height="1402" loading="lazy" decoding="async" alt="${esc(rawT(ro,eng))}"><figcaption>${aiCaption()}${(en||shop.content?.text?.["tech-"+file]?.ro)?`<p class="technology-translation" lang="${lang()}">${copy("tech-"+file,en?description:"")} <span>PRO · SIGNATURE · BESPOKE</span></p>`:""}</figcaption></figure>`).join("")}</div></section>`;
}
function collection() {
  return `<section id="collection"><h2>${t("Colecția de portofele SHIELD", "The SHIELD wallet collection")}</h2>
 <div class="collection-guide"><button class="view-preview" data-action="recommend">${t("Găsește modelul potrivit","Find your model")} →</button></div><div class="grid">${ids.map((id, i) => modelVisible(i)?`<a class="model" href="${url(id)}">${listPhoto(i)}${(artPhoto(i)||(!realPhoto(i)&&i!==4))?aiCaption():""}<strong>${nameOf(i)}${icon("M5 19 19 5M6 5h13v13")}</strong>${money(prices[i])}${deliveryInfo(i)}</a>`:"").join("")}</div><p class="note">${concept()}</p></section>`;
}
function compare(){
 const items=ids.map((_,i)=>i).filter(modelVisible);
 const rows=[[t("Preț","Price"),i=>money(prices[i])],[t("Construcție","Construction"),i=>i===4?t("La cerere","On request"):constructionOptions(i).join(" / ")],[t("Finisaj","Finish"),i=>i===4?t("La cerere","On request"):finishes.join(" / ")],[t("Tehnologie","Technology"),i=>i===4?"NFC / RFID":techOptions(i).join(" / ")||"—"],[t("Personalizare","Personalisation"),i=>i===3?"2":i===4?t("Completă","Full"):"—"]];
 return `<section id="compare"><h2>${t("Compară colecția","Compare the collection")}</h2><div class="table-scroll"><table><thead><tr><th></th>${items.map(i=>`<th><a href="${url(ids[i])}">${ids[i].toUpperCase()}</a></th>`).join("")}</tr></thead><tbody>${rows.map(([label,fn])=>`<tr><th>${label}</th>${items.map(i=>`<td>${fn(i)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
}
const performanceScores=i=>normalizePerformance(shop.products.find(p=>p.sku===ids[i].toUpperCase())?.performance)||defaultPerformance(ids[i]);
const performanceBar=n=>`<span class="performance-scale" aria-hidden="true">${Array.from({length:5},(_,k)=>`<i class="${k<n?"filled":""}"></i>`).join("")}</span>`;
function performanceContent(i,finish){
 const scores=performanceScores(i),modelTabs=ids.map((_,j)=>j).filter(modelVisible);
 return `<div class="performance-tabs" role="group" aria-label="${t("Model","Model")}">${modelTabs.map(j=>`<button type="button" data-performance-model="${j}" aria-pressed="${i===j}">${ids[j].toUpperCase()}</button>`).join("")}</div>
 <div class="performance-layout"><article class="performance-panel"><h3>${finish} FINISH</h3><div class="performance-tabs" role="group" aria-label="${t("Finisaj evaluat","Rated finish")}">${performanceFinishes.map(f=>`<button type="button" data-performance-finish="${f}" aria-pressed="${f===finish}">${f}</button>`).join("")}</div>
 <div class="performance-metrics">${performanceMetrics.map(([key,ro,en])=>`<div class="performance-metric"><div><span>${t(ro,en)}</span><b>${scores[finish][key]}/5</b></div>${performanceBar(scores[finish][key])}</div>`).join("")}</div></article>
 <article class="performance-panel"><h3>${t("Compară finisajele","Compare finishes")}</h3><div class="performance-table-scroll"><table class="performance-table"><thead><tr><th scope="col">${t("Caracteristică","Property")}</th>${performanceFinishes.map(f=>`<th scope="col" class="${f===finish?"chosen":""}">${f}</th>`).join("")}</tr></thead><tbody>${performanceMetrics.map(([key,ro,en])=>`<tr><th scope="row">${t(ro,en)}</th>${performanceFinishes.map(f=>`<td class="${f===finish?"chosen":""}"><b>${scores[f][key]}/5</b>${performanceBar(scores[f][key])}</td>`).join("")}</tr>`).join("")}</tbody></table></div></article></div>
 <p class="note">${t("Evaluări interne orientative, pe o scară de la 1 la 5; nu reprezintă certificări independente. Rezistența la apă nu implică impermeabilitate. Pentru BESPOKE, performanța finală depinde de configurația aleasă.","Indicative internal ratings on a 1–5 scale; not independent certifications. Water resistance does not imply waterproofing. For BESPOKE, final performance depends on the selected configuration.")}</p>`;
}
function performanceSection(i){
 if(!modelVisible(i))i=ids.findIndex((_,j)=>modelVisible(j));if(i<0)return "";
 const finish=configurations[i]?.finish||"CARBON";
 return `<section id="performance" class="shield-performance"><h2>${copy("performance-title","SHIELD PERFORMANCE")}</h2><div id="performance-content" data-model="${i}" data-finish="${finish}">${performanceContent(i,finish)}</div></section>`;
}
function updatePerformance(i,finish,focus){
 const el=$("#performance-content");if(!el||!modelVisible(i)||!performanceFinishes.includes(finish))return;
 el.dataset.model=String(i);el.dataset.finish=finish;el.innerHTML=performanceContent(i,finish);
 if(focus)el.querySelector(focus)?.focus({preventScroll:true});
}
if(!server)document.addEventListener("click",e=>{
 const button=e.target.closest?.("[data-performance-model],[data-performance-finish]");if(!button)return;
 const el=$("#performance-content");if(!el)return;
 if(button.hasAttribute("data-performance-model")){const i=Number(button.dataset.performanceModel);updatePerformance(i,configurations[i]?.finish||"CARBON",`[data-performance-model="${i}"]`);}
 else {const f=button.dataset.performanceFinish;updatePerformance(Number(el.dataset.model),f,`[data-performance-finish="${f}"]`);}
});
function specs(i){
 const p=shop.products.find(p=>p.sku===ids[i].toUpperCase()),s=p?.specs||{};
 const rows=[[t("Dimensiuni","Dimensions"),s.dimensions],[t("Greutate","Weight"),s.weight],[t("Capacitate carduri","Card capacity"),s.cards],[t("Material","Material"),s.material],[t("Origine","Origin"),s.origin],[t("Construcție","Construction"),i<4?constructionOptions(i).join(" / "):t("La cerere","On request")],[t("Tehnologie","Technology"),i===4?"NFC / RFID":techOptions(i).join(" / ")]].filter(x=>x[1]);
 return `<details class="specs"><summary>${t("Specificații tehnice","Technical specifications")}</summary><dl>${rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl><div class="performance-build"><span>✓ ${t("Construcție monobloc, fără cusături","Seamless monobloc construction")}</span><span>✓ ${t("Curățare cu apă rece și săpun","Clean with cold water and soap")}</span></div></details>`;
}
function info(showPromo) {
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
  return `${showPromo?`<section id="design" class="split"><div class="macro" ${shop.content?.media?.["pro-promo"]?`style="background-image:url('${esc(media("pro-promo"))}')"`:""} role="img" aria-label="${t("Ilustrație a modelului SHIELD PRO","SHIELD PRO illustration")}">${aiCaption()}</div><article><h2>SHIELD PRO</h2><p>${t("Rotește ușor portofelul. Pe negrul mat, lumina trece de la o fațetă la alta și desenează de fiecare dată un alt relief.", "Turn the wallet slightly. Light moves from one matte black facet to the next, revealing a different pattern with every turn.")}</p><a class="line" href="${url("pro")}">${t("Vezi modelul", "View model")} ${arrow}</a></article></section>`:""}
 <section ${showPromo?"":'id="design"'} class="craft-editorial"><article><h2>${copy("editorial-design","THE DESIGN")}</h2><p>${t("Geometria scutului definește silueta SHIELD.","The shield geometry defines the SHIELD silhouette.")}</p></article><article><h2>${copy("editorial-material","THE MATERIAL")}</h2><p>${t("CARBON, ORIGINAL și GRANITE. Trei finisaje distincte.","CARBON, ORIGINAL and GRANITE. Three distinct finishes.")}</p></article><article><h2>${copy("editorial-craft","THE CRAFT")}</h2><p>${t("Explorează configurațiile și personalizarea SIGNATURE și BESPOKE.","Explore configurations and SIGNATURE and BESPOKE personalisation.")}</p></article></section>
 <section id="delivery" class="split"><article><small>${t("Livrare în România și Europa", "Delivery in Romania and Europe")}</small><h2>${shipping()}</h2><p>${t("Ridici coletul de la punctul Packeta ales, în țările disponibile în rețea.", "Collect your parcel at your chosen Packeta pickup point in supported countries.")}</p></article>
 <div id="faq">${qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section>`;
}
const thicknessLabel = value=>value==="FLEX"?t("FLEX · 1 mm","FLEX · 1 mm"):t("RIGID · 1,5 mm","RIGID · 1.5 mm");
const technologyLabel = value=>value==="NFC"?"NFC Tag":value==="RFID"?"RFID Protection":"";
function configurationSummary(config){
  return [thicknessLabel(config.construction),config.finish,config.hardware,technologyLabel(config.technology),...(config.custom||[]).map(c=>c.option+(c.detail?" — "+c.detail:""))].filter(Boolean).join(" · ");
}
function optionGroup(key,title,values,selected,label=v=>v,model=null){
 const thumbnail=v=>{if(model===null||!["finish","hardware"].includes(key))return "";const c={...configurations[model],[key]:v},g=galleryFor(model,c);return g?.exterior?`<img class="choice-photo" loading="lazy" decoding="async" src="${esc(g.exterior)}" alt="">`:"";};
  return `<fieldset class="config-group"><legend>${title}</legend><div class="config-options">${values.map(v=>`<label class="config-choice"><input type="radio" name="${key}" value="${v}" ${v===selected?"checked":""}><span>${thumbnail(v)}${key==="finish"||key==="hardware"?`<i class="swatch ${v.toLowerCase()}" aria-hidden="true"></i>`:""}${label(v)}</span></label>`).join("")}</div></fieldset>`;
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
function previewMarkup(i,config,view="artistic"){
  if(i===4&&!galleryFor(i,config))return `<div class="variant-stage">${bespokeSilhouette()}</div>`;
  const key=photoKey(ids[i],config);
  const gallery=galleryFor(i,config);
  const currentView=gallery?.[view]?view:Object.keys(gallery||{})[0]||"exterior";
  const exact=!config.custom.length&&variantPhotos[key];
  const source=gallery?gallery[currentView]:exact;
  const label=t("Simulare orientativă a finisajului și capselor","Illustrative finish and snap preview");
  const photoLabel=currentView==="artistic"?aiDisclosure()+" · "+t("Prezentare artistică","Artistic presentation")+" · "+config.finish+" · "+config.hardware:gallery?t("Fotografie de referință","Reference photograph")+" · "+config.finish+" · "+({exterior:t("Exterior","Exterior"),interior:t("Interior","Interior"),profile:t("Profil","Profile"),detail:t("Detaliu","Detail"),packaging:t("Ambalaj","Packaging")})[currentView]:t("Fotografie configurație","Configuration photo");
  const spec=[i===4?null:thicknessLabel(config.construction),i===4?null:config.finish,config.hardware,technologyLabel(config.technology),...config.custom.map(v=>v.option)].filter(Boolean).join(" · ");
  return `<div class="variant-stage ${source?"has-photo":""} ${gallery?"original-gallery":""} ${currentView==="artistic"?"artistic-gallery":""}">
    ${source?`<img tabindex="0" role="button" class="variant-image" fetchpriority="high" data-view="${currentView}" src="${esc(source)}" alt="${esc(gallery?nameOf(i)+" · "+photoLabel:nameOf(i)+" · "+spec)}" width="1100" height="1100" decoding="async">`:""}
    <div class="variant-illustration ${config.finish.toLowerCase()} ${config.hardware.toLowerCase()} ${config.construction.toLowerCase()}" role="img" aria-label="${esc(nameOf(i)+" · "+spec+" · "+label)}">
      <div class="variant-shadow"></div><div class="wallet-side"></div><div class="wallet-face"><i class="wallet-snap top"></i><i class="wallet-snap bottom"></i></div>
    </div>
    ${gallery?`<div class="gallery-controls" role="group" aria-label="${t("Galerie produs","Product gallery")}">${Object.keys(gallery).map(v=>`<button type="button" data-action="gallery-view" data-i="${i}" data-view="${v}" aria-pressed="${v===currentView}"><img src="${esc(gallery[v])}" alt="" loading="lazy" width="64" height="64"><span>${({artistic:t("Prezentare artistică","Artistic view"),exterior:t("Exterior real","Real exterior"),interior:t("Interior real","Real interior"),profile:t("Profil","Profile"),detail:t("Detaliu","Detail"),packaging:t("Ambalaj","Packaging")})[v]}</span></button>`).join("")}</div>`:""}
    <div class="variant-caption"><span>${source?photoLabel:label}</span><strong>${esc(spec)}</strong></div>
  </div>`;
}
function updatePreview(i,view="artistic",focus=false){
  const el=$("#variant-preview"); if(!el)return;
  el.innerHTML=previewMarkup(i,configurations[i],view);
  activeView=el.querySelector(".gallery-controls button[aria-pressed=true]")?.dataset.view||view;
  const img=el.querySelector(".variant-image");
  if(img) {const fallback=()=>{const stage=img.parentElement;if(!stage)return;stage.classList.remove("has-photo");stage.querySelector(".variant-caption span").textContent=rawT("Simulare orientativă a finisajului și capselor","Illustrative finish and snap preview");};img.addEventListener("error",fallback,{once:true});if(img.complete&&!img.naturalWidth)fallback();}
  if(focus)el.querySelector(".gallery-controls button[aria-pressed=true]")?.focus({preventScroll:true});
}
function bagPhoto(line){
  const gallery=galleryFor(ids.indexOf(line.model),line);
  return gallery?.exterior?`<img class="photo cart-original" src="${esc(gallery.exterior)}" width="1100" height="1100" alt="${esc(nameOf(ids.indexOf(line.model))+" · "+line.finish+" · "+line.hardware)}" loading="lazy">`:photo(ids.indexOf(line.model));
}
function product(i) {
  const config=configurations[i];
  const standard=i<4;
  if(!modelVisible(i))return `<section><h1>${nameOf(i)}</h1><p>${t("Momentan indisponibil","Currently unavailable")}</p><a href="${url("collection")}">${t("Colecție","Collection")}</a></section>`;
  return `<section class="split product configured-product">
   <div class="product-gallery"><div id="variant-preview">${previewMarkup(i,config)}</div>

   ${videoSrc(ids[i].toUpperCase())?`<video class="product-video" controls playsinline preload="none" src="${esc(videoSrc(ids[i].toUpperCase()))}"></video>`:""}
   </div>
   <article><a class="back" href="${url("collection")}">← ${t("Colecție","Collection")}</a><h1>SHIELD<br>${ids[i].toUpperCase()}</h1>
   ${standard?`<h3 class="configured-price">${money(prices[i])}</h3>`:`<p>${t("Personalizare integrală, realizată pe bază de ofertă individuală.","Fully personalised, made to an individual quote.")}</p>`}
   ${deliveryInfo(i,config)}
   <p class="product-intro">${esc(pageCopy(t("ro","en"),ids[i],shop.products.find(p=>p.sku===ids[i].toUpperCase()),shop.content?.text).description)}</p>
   <div class="configurator" data-model="${i}" aria-label="${t("Configurează portofelul","Configure your wallet")}">
   ${standard?optionGroup("construction",t("Construcție","Construction"),constructionOptions(i),config.construction,thicknessLabel)+optionGroup("finish",t("Finisaj","Surface finish"),finishes,config.finish,v=>v,i):""}
   ${optionGroup("hardware",t("Finisaj capse","Hardware finish"),hardwareFinishes,config.hardware,v=>v,i)}
   ${techOptions(i).length?optionGroup("technology",t("Tehnologie · o singură opțiune","Technology · choose one"),techOptions(i),config.technology,technologyLabel):""}
   ${i>=3?customFields(i,config):""}
   <p id="config-summary" class="config-summary" aria-live="polite">${esc(configurationSummary(config))}</p>
   <p class="config-error" id="config-error" role="alert">${variantAllowed(i,config)?"":t("Această combinație este indisponibilă.","This combination is unavailable.")}</p>
   </div>
   ${standard?`<button class="cta" data-action="add" data-i="${i}">${t("Comandă","Order now")}${arrow}</button>${benefits()}`:`<button class="cta" data-action="quote" data-i="4">${money(null)}${arrow}</button>`}
   ${specs(i)}<section id="verified-reviews" hidden></section><div class="mobile-buy"><strong>${money(prices[i])}</strong><button class="cta" data-action="${standard?"add":"quote"}" data-i="${i}">${standard?t("Comandă","Order now"):money(null)}</button></div>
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
if(!server)document.addEventListener("change",e=>{
  const input=e.target,container=input.closest?.(".configurator");if(!container)return;
  const i=Number(container.dataset.model),c=configurations[i];if(!c)return;
  if(input.name==="custom-option"){
    if(input.checked&&c.custom.length<(i===3?2:personalisations.length)&&!c.custom.some(v=>v.option===input.value))c.custom.push({option:input.value});
    else if(!input.checked)c.custom=c.custom.filter(v=>v.option!==input.value);
    syncCustom(i,container);
  }else if(["construction","finish","hardware","technology"].includes(input.name))c[input.name]=input.value;
  else return;
  $("#config-error").textContent="";
  try{localStorage.setItem(configStore,JSON.stringify(configurations));}catch{}
  updatePreview(i,activeView);
  const summary=$("#config-summary");if(summary)summary.textContent=configurationSummary(c);
  if(input.name!=="custom-option"||input.checked)metric(input.name==="custom-option"?"custom":input.name,ids[i],input.value);
  const delivery=document.querySelector(".configured-product [data-delivery-model]");if(delivery){delivery.dataset.deliveryVariant=[ids[i].toUpperCase(),c.construction,c.finish,c.hardware].join("-");refreshDeliveryText();}
  if(input.name==="finish")updatePerformance(i,c.finish);
  if(!variantAllowed(i,c))$("#config-error").textContent=rawT("Această combinație este indisponibilă.","This combination is unavailable.");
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
    <a href="/studio?lang=${t("ro","en")}#service">${t("Formular service","Service form")}</a>
    ${links.map(([key,label])=>`<a href="${legalUrl(key)}">${typeof shop.content?.text?.["legal-"+key+"-title"]?.[lang()]==="string"?copy("legal-"+key+"-title",""):label}</a>`).join("")}
    <a href="https://reclamatiisal.anpc.ro/" rel="noopener noreferrer">SAL</a>
  </div>`;
}
function rewardsSection(){
 return `<section id="rewards" class="rewards"><div class="rewards-intro"><h2>${t("RECOMPENSE SHIELD", "SHIELD REWARDS")}</h2></div><div class="reward-grid"><article><strong>10%</strong><h3>${copy("reward-feedback","FEEDBACK")}</h3><p>${t("Împărtășește-ne experiența ta cu SHIELD, sincer, indiferent dacă este pozitivă sau negativă.","Share your honest SHIELD experience, positive or negative.")}</p></article><article><strong>25%</strong><h3>${copy("reward-recycle","RECYCLE")}</h3><p>${t("Predă un portofel SHIELD vechi pentru recuperare. Te contactăm pentru a stabili predarea.","Return your old SHIELD wallet for recovery. We contact you to arrange the return.")}</p></article></div>
 <form id="reward-form"><h3>${t("Solicită recompensa","Request your reward")}</h3><div class="reward-fields"><label>${t("Nume complet","Full name")}<input name="name" autocomplete="name" minlength="2" maxlength="120" required></label><label>Email<input name="email" type="email" autocomplete="email" maxlength="160" required></label><label>${t("Telefon","Phone")}<input name="phone" type="tel" autocomplete="tel" maxlength="30" placeholder="07xx xxx xxx" required></label></div>
 <fieldset><legend>${t("Alege o recompensă","Choose your reward")}</legend><label class="reward-choice"><input type="radio" name="kind" value="feedback" required> FEEDBACK · 10%</label><label class="reward-choice"><input type="radio" name="kind" value="recycle" required> RECYCLE · 25%</label></fieldset>
 <div id="reward-feedback" hidden><label>${t("Feedbackul tău","Your feedback")}<textarea name="feedback" rows="7" disabled placeholder="${t("Spune-ne ce ți-a plăcut și ce putem îmbunătăți.","Tell us what you liked and what we could improve.")}"></textarea></label></div>
 <div id="reward-destination" hidden aria-live="polite"><h3>${t("easybox de returnare","Return easybox")}</h3><p id="return-locker"></p><p>${t("Nu depune portofelul înainte de a primi instrucțiunile de expediere și codul de acces.","Do not deposit the wallet before receiving the shipping instructions and access code.")}</p></div>
 <p class="reward-terms">${t("Pentru clienții SHIELD. Codul se emite după verificarea achiziției și a feedbackului sau după primirea portofelului. Un cod individual, valabil 180 de zile, pentru o singură comandă, necumulabil; exclude BESPOKE. Costul predării se confirmă înainte de expediere. O solicitare per tip și adresă de email.","For SHIELD customers. A code is issued after purchase and feedback verification or receipt of the wallet. Individual code, valid 180 days for one order, not combinable; excludes BESPOKE. Return shipping cost is confirmed before dispatch. One request per type and email address.")}</p>
 <label class="reward-choice"><input name="privacy" type="checkbox" required><span>${t("Am citit","I have read")} <a href="${legalUrl("privacy")}" target="_blank" rel="noopener">${t("Politica de confidențialitate","the Privacy Policy")}</a>. ${t("Datele sunt folosite exclusiv pentru verificarea și gestionarea solicitării.","Details are used solely to verify and manage this request.")}</span></label>
 <div hidden aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div><button class="cta" type="submit" ${live?"":"disabled"}>${t("Trimite solicitarea","Submit request")}${arrow}</button><p id="reward-result" role="status" aria-live="polite">${live?"":t("Solicitările de recompense sunt momentan indisponibile.","Reward requests are currently unavailable.")}</p></form></section>`;
}
function bindRewards(){
 const f=$("#reward-form");if(!f)return;
 const feedback=f.querySelector("[name=feedback]"),feedbackBox=f.querySelector("#reward-feedback"),destination=f.querySelector("#reward-destination"),locker=f.querySelector("#return-locker");
 const sync=()=>{const kind=f.querySelector("[name=kind]:checked")?.value;feedbackBox.hidden=kind!=="feedback";feedback.disabled=kind!=="feedback";feedback.required=kind==="feedback";destination.hidden=kind!=="recycle";
 if(kind==="recycle"){locker.textContent=rawT("Se verifică punctul de returnare…","Checking return point…");fetch("/api/rewards",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{locker.textContent=d.destination?d.destination.name+" · "+d.destination.address:t("Punctul easybox va fi comunicat după confirmarea solicitării.","The return easybox will be provided after confirmation.");}).catch(()=>{locker.textContent=rawT("Punctul easybox va fi comunicat după confirmarea solicitării.","The return easybox will be provided after confirmation.");});}};
 f.querySelectorAll("[name=kind]").forEach(r=>r.addEventListener("change",sync));sync();
 f.onsubmit=async e=>{e.preventDefault();if(!live)return;const button=f.querySelector("button"),out=f.querySelector("#reward-result"),raw=Object.fromEntries(new FormData(f));button.disabled=true;
 try{const r=await fetch("/api/rewards",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...raw,lang:t("ro","en"),privacy:raw.privacy==="on"}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();f.reset();sync();out.textContent=rawT("Solicitarea a fost înregistrată. Te contactăm pentru verificare.","Request received. We will contact you to verify it.");}catch{out.textContent=rawT("Solicitarea nu a putut fi transmisă. Verifică datele și reîncearcă.","Could not submit. Check your details and retry.");}finally{button.disabled=false;}};
}
function markup(page,i){
 return     header(page) +
    "<main>" +
    (i < 0 ? '<div class="hero">' + hero() + "</div>"+(videoSrc("HOME")?`<section class="home-video"><video class="product-video" controls playsinline preload="none" src="${esc(videoSrc("HOME"))}"></video></section>`:"") : product(i)) +
    (i>=0?performanceSection(i):technologySection()) + collection() + compare() + (i<0?performanceSection(1):"") +
    info(i>=0&&modelVisible(2)) + rewardsSection() +
    "</main>" + legalLinks() + "<footer>" +
    '<div class="footer-brand">' + brand() + '<a class="admin-star" href="/admin/" aria-label="' + t("Administrare", "Administration") + '" title="' + t("Administrare", "Administration") + '">✦</a></div>' +
    (shop.settings.whatsapp?`<a href="https://wa.me/${shop.settings.whatsapp.slice(1)}" target="_blank" rel="noopener">WhatsApp</a>`:"") + '<span>'+copy("footer-copyright","© Effortless Craft")+'</span><button type="button" class="analytics-preferences" data-action="analytics-preferences">' + t("Preferințe statistici","Analytics preferences") + '</button><a href="' +
    url() +
    '">↑ ' +
    t("Acasă", "Home") +
    "</a></footer>";
}
if(server)return markup(initial.id,ids.indexOf(initial.id));
function render({preserveScroll=false}={}) {
  if (modal.open) modal.close();
  if(/^#\/(ro|en)\/[a-z]*(?:\?.*)?$/.test(location.hash)){location.reload();return;}
  const lang=direct?.[1]||(location.pathname.startsWith("/en/")?"en":"ro");
  const section=location.hash.slice(1);
  const page=direct?.[2]||(["technology","collection","compare","design","delivery","faq","rewards"].includes(section)?section:"");
  en=lang==="en";
  const i=ids.indexOf(page);
  document.documentElement.lang=lang;
  document.title=pageCopy(lang,ids[i]).title;
  $("#site").innerHTML=markup(page,i);
  if(i>=0&&modelVisible(i)){updatePreview(i,activeView);const box=$("#verified-reviews");if(box)fetch("/api/studio/reviews?sku="+ids[i].toUpperCase()).then(r=>r.json()).then(d=>{if(!box.isConnected||!d.reviews?.length)return;box.hidden=false;box.innerHTML=`<h3>${t("Recenzii ale cumpărătorilor verificați","Verified buyer reviews")}</h3>${d.reviews.map(r=>`<article class="verified-review"><b aria-label="${esc(r.rating)}/5">${"★".repeat(Math.max(0,Math.min(5,Number(r.rating)||0)))}</b><p>${esc(r.message)}</p><small>${esc(r.day)}</small></article>`).join("")}`;}).catch(()=>{});}
  bindRewards();
  if(preserveScroll)return;
  if(section&&document.getElementById(section))document.getElementById(section).scrollIntoView({block:"start"});
  else window.scrollTo(0,0);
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
  close.textContent = rawT("Înapoi la comandă ×", "Back to checkout ×");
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
  modal.classList.remove("photo-dialog");
  modal.innerHTML = `<div class="dialog-brand">${logo()}</div><div class="top"><h2 id="modalTitle">${title}</h2><button data-action="close" aria-label="${t("Închide", "Close")}">×</button></div>${body}`;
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
          .map((l,i)=>`<div class="row configured-row">${bagPhoto(l)}<div><b>${nameOf(ids.indexOf(l.model))}</b>${!galleryFor(ids.indexOf(l.model),l)?.exterior&&l.model!=="bespoke"?aiCaption():""}<p class="cart-config">${esc(configurationSummary(l))}</p>${deliveryInfo(ids.indexOf(l.model),l)}<div class="qty"><button data-action="minus" data-i="${i}" aria-label="-1">−</button>${l.quantity}<button data-action="plus" data-i="${i}" ${bag.filter(x=>x.model===l.model).reduce((n,x)=>n+x.quantity,0)>=10?"disabled":""} aria-label="+1">+</button></div></div><b>${money(l.quantity*prices[ids.indexOf(l.model)])}</b></div>`)
          .join("") +
          `<p>${shipping()} · ${payment()}</p><div class="discount-row"><label>${t("Cod de reducere","Discount code")}<input id="discount-code" maxlength="24" value="${esc(discountCode)}"></label><button data-action="discount">${t("Aplică","Apply")}</button></div><p id="discount-status" role="status">${discountPercent?discountPercent+"%":""}</p><h3>Total &nbsp; ${money(total())}</h3>
 <button class="cta" data-action="checkout">${t("Finalizează comanda", "Checkout")}${arrow}</button>${more}`,
  );
}
function checkout(quote) {
  const field = (key, label, type = "text", auto = "off", extra = "") =>
    `<label>${label}<input required name="${key}" type="${type}" autocomplete="${auto}" minlength="2" maxlength="160" ${extra}></label>`;
  const submit = quote
    ? t("Trimite cererea", "Send request")
    : t("Comandă cu plată", "Order with payment");
  show(
    quote ? money(null) : t("Comandă", "Checkout"),
    `
 <div class="checkout-config">${quote?`<b>SHIELD BESPOKE</b><p>${t("Finisaj capse","Hardware finish")}: ${configurations[4].hardware}</p><p>${esc(configurations[4].custom.map(c=>c.option).join(" · "))}</p>${deliveryInfo(4)}`:bag.map(l=>`<p><b>${l.quantity} × ${nameOf(ids.indexOf(l.model))}</b><br><span class="cart-config">${esc(configurationSummary(l))}</span>${deliveryInfo(ids.indexOf(l.model),l)}</p>`).join("")}</div>
 <p class="notice">${live ? t("Datele sunt folosite pentru procesarea solicitării.", "Details are used to process your request.") : t("Preluarea comenzilor este momentan indisponibilă.", "Order submission is currently unavailable.")}</p>
 <form method="dialog">
 ${field("customer", t("Nume complet", "Full name"), "text", "name")}
 ${field("email", "Email", "email", "email", 'pattern=".+@.+[.].+"')}
 ${field("phone", t("Telefon mobil", "Mobile phone"), "tel", "tel", 'placeholder="07xx xxx xxx"')}
 ${
   quote
     ? `<p>${t("Te contactăm pentru stabilirea detaliilor și a ofertei.","We contact you to agree the details and quote.")}</p>`
     : `<section class="locker-choice" aria-label="Packeta"><h3>${t("Alege punctul de ridicare Packeta", "Choose a Packeta pickup point")}</h3><button class="locker-map" type="button" id="lockerPicker" disabled>${t("Alege de pe hartă", "Select on map")} ${arrow}</button><p id="lockerStatus" aria-live="polite">${t("Se încarcă selectorul…", "Loading pickup selector…")}</p></section><p>${shipping()} · ${payment()}</p><p class="note">${t("Pentru anumite puncte, plata ramburs se confirmă înainte de expediere.","For some pickup points, payment on collection is confirmed before dispatch.")}</p><h3>Total &nbsp; ${money(total())}</h3>`
 }
 ${!quote&&shop.settings.gift?`<label class="gift-choice"><input type="checkbox" name="gift" value="yes">${t("Solicit ambalaj cadou (confirmat ulterior)","Request gift packaging (confirmed later)")}</label><label>${t("Mesaj cadou (opțional)","Gift message (optional)")}<textarea name="giftMessage" maxlength="250" rows="2"></textarea></label>`:""}
 ${!quote&&bag.some(l=>l.technology==="NFC")?`<label>${t("Conținut NFC TAG (opțional)","NFC TAG content (optional)")}<textarea name="nfcInstructions" maxlength="1500" rows="4" placeholder="${t("Link, date de contact, website, rețele sociale sau instrucțiuni","Link, contact details, website, social media or instructions")}"></textarea></label><p class="note">${t("Dacă nu completezi, stabilim conținutul ulterior. Nu introduce parole.","If blank, we will agree the content later. Do not enter passwords.")}</p>`:""}
 <label>${t("Observații (opțional)","Notes (optional)")}<textarea name="observations" maxlength="500" rows="2"></textarea></label><p class="checkout-legal"><a href="${legalUrl("terms")}" target="_blank" rel="noopener">${t("Termeni și condiții","Terms and conditions")}</a> · <a href="${legalUrl("privacy")}" target="_blank" rel="noopener">${t("Politica de confidențialitate","Privacy policy")}</a> · <a href="${legalUrl("returns")}" target="_blank" rel="noopener">${t("Retur","Returns")}</a> · <a href="${legalUrl("warranty")}" target="_blank" rel="noopener">${t("Garanție","Guarantee")}</a></p><p class="note">${t("Livrarea standard este gratuită. La retragerea voluntară suportați costul direct al returului. Excepția pentru produsele personalizate: vezi politica de retur.","Standard delivery is free. For voluntary withdrawal you bear the direct return shipping cost. For the personalised goods exception, see the returns policy.")}</p>
 <div role="alert"></div><button class="cta" ${live ? "" : "disabled"}>${submit}${arrow}</button>
 ${quote ? "" : `<button type="button" class="line" data-action="bag">← ${t("Editează coșul", "Edit bag")}</button>`}</form>`,
  );
  const form = modal.querySelector("form");
  let selectedLocker = null;
  if (!quote) {
    const picker = form.querySelector("#lockerPicker");
    const status = form.querySelector("#lockerStatus");
    fetch("/api/locker-config", {cache:"no-store"}).then(r => r.json()).then(config => {
      if (!form.isConnected) return;
      if (!config.enabled) throw Error();
      picker.disabled = false;
      status.textContent = rawT("Alege un locker sau un punct de ridicare din țările disponibile.", "Choose a locker or pickup point in an available country.");
      picker.onclick = () => openLockerPicker(config, form, locker => {
        selectedLocker = locker;
        status.textContent = locker.name + " · " + locker.address + " · " + locker.country.toUpperCase() + " · ID " + locker.id;
      }, () => { status.textContent = selectedLocker ? selectedLocker.name + " · " + selectedLocker.address : t("Harta nu a putut fi deschisă. Încearcă din nou.", "The map could not be opened. Try again."); });
    }).catch(() => { if (form.isConnected) status.textContent = rawT("Harta Packeta este momentan indisponibilă.", "The Packeta map is temporarily unavailable."); });
  }
  const id = crypto.randomUUID();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(form));
    const error = form.querySelector("[role=alert]");
    if (
      !normalizePhone(data.phone) ||
      ["customer","email","phone"].some(k => data[k].trim().length < 2)
    ) {
      error.textContent = rawT(
        "Verifică numărul de telefon și câmpurile completate.",
        "Check your phone number and other fields.",
      );
      return;
    }
    if (!quote && !selectedLocker) {
      metric("pickup_error","home");
      error.textContent = rawT("Alege un punct de ridicare de pe hartă.", "Select a pickup point from the map.");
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
          ...data, phone:normalizePhone(data.phone),
          gift:data.gift==="yes", discount:discountCode,expectedTotal:quote?undefined:total(),
          ...(selectedLocker ? { pickup: selectedLocker } : {}),
        }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await res.json();
      if (!res.ok || result.id !== id) {
        const messages = {
          invalid_phone: ["Numărul de telefon nu este valid.","Invalid phone number."],
          invalid_customer: ["Verifică numele complet.","Check your full name."],
          invalid_email: ["Adresa de e-mail nu este validă.","Invalid email address."],
          invalid_configuration: ["Configurația produsului nu mai este disponibilă. Editează coșul.","Product configuration is no longer available. Edit your bag."],
          invalid: ["Datele comenzii nu sunt valide. Verifică formularul și coșul.","Order data is invalid. Check the form and bag."],
          stock: ["Varianta nu mai este disponibilă în cantitatea aleasă.","The selected quantity is no longer available."],
          price_changed: ["Prețul s-a modificat. Reîncarcă pagina și verifică totalul.","The price changed. Reload and verify your total."],
          invalid_discount: ["Codul de reducere nu este valid pentru această comandă.","The discount code is not valid for this order."],
          pickup_invalid: ["Punctul Packeta nu este disponibil pentru livrare. Alege alt punct.","The Packeta point is unavailable for delivery. Select another point."],
          pickup_mismatch: ["Datele punctului Packeta nu coincid. Selectează din nou punctul.","Pickup point details do not match. Select the point again."],
          pickup_unavailable: ["Packeta nu răspunde momentan. Reîncearcă sau selectează alt punct.","Packeta is temporarily unavailable. Retry or select another point."],
          catalog_unavailable: ["Catalogul este momentan indisponibil. Reîncearcă.","The catalog is temporarily unavailable. Retry."],
          storage_unavailable: ["Salvarea nu a putut fi confirmată. Reîncearcă fără să închizi formularul.","Storage could not be confirmed. Retry without closing the form."],
          duplicate_conflict: ["Numărul intern al comenzii este deja folosit. Verifică înregistrarea înainte de a trimite din nou.","The internal order ID is already used. Check the order before submitting again."],
          closed: ["Comenzile sunt momentan suspendate.","Orders are temporarily paused."]
        };
        const message=messages[result.error];
        metric("checkout_error","home");
        error.textContent=message?rawT(...message):rawT("Comanda nu a putut fi confirmată (HTTP "+res.status+"). Reîncearcă.","Order could not be confirmed (HTTP "+res.status+"). Retry.");
        return;
      }
      metric("complete",quote?"bespoke":"home");
      if (!quote) {
        bag=[];
        persist();
      }
      show(
        t("VĂ MULȚUMIM PENTRU COMANDĂ", "THANK YOU FOR YOUR ORDER"),
        "<p>" + t("Comanda", "Order") + " #" + esc(result.orderNumber || id) + "</p>",
      );
    } catch {
      metric("checkout_error","home");
      error.textContent = rawT(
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
    case "recommend": {
      show(t("Alege SHIELD","Choose your SHIELD"),`<div class="links">${[[0,money(prices[0])],[1,t("Model de zi cu zi","Everyday model")],[2,t("NFC sau protecție RFID","NFC or RFID protection")],[3,t("Personalizare de până la două opțiuni","Up to two personalisation choices")],[4,t("Configurație complet personalizată","Fully custom configuration")]].filter(([n])=>modelVisible(n)).map(([n,label])=>`<a href="${url(ids[n])}">${esc(label)} · ${nameOf(n)}</a>`).join("")}</div>`);
      break;
    }
    case "menu":
      show(t("Meniu", "Menu"), '<div class="links">' + nav() + "</div>");
      break;
    case "close":
      modal.close();
      break;
    case "gallery-view": {
      const n=Number(i),config=configurations[n];
      if(config&&galleryFor(n,config)?.[button.dataset.view])updatePreview(n,button.dataset.view,true);
      break;
    }
    case "share-config": {
      const n=Number(i),c=n===4?{model:"bespoke",hardware:configurations[n].hardware,custom:configurations[n].custom}:normalizeLine({...configurations[n],model:ids[n],quantity:1});
      const address=location.origin+"/"+t("ro","en")+"/"+ids[n]+(c?"?config="+encodeURIComponent(JSON.stringify(c)):"");
      if(navigator.share){navigator.share({title:nameOf(n),url:address}).catch(e=>{if(e.name!=="AbortError")prompt(t("Copiază linkul","Copy link"),address);});}else if(navigator.clipboard){navigator.clipboard.writeText(address).then(()=>{button.textContent=rawT("Link copiat","Link copied");}).catch(()=>prompt(t("Copiază linkul","Copy link"),address));}else prompt(t("Copiază linkul","Copy link"),address);
      break;
    }
    case "preview-scroll":
      ($("#variant-preview .has-photo .variant-image")||$("#variant-preview .variant-illustration, #variant-preview .bespoke-silhouette"))?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center",inline:"center"});
      break;
    case "add": {
      const n=Number(i),config=configurations[n];
      if(!config||n>3)break;
      if(!variantAllowed(n,config)){ $("#config-error").textContent=rawT("Această configurație este indisponibilă.","This configuration is unavailable.");return;}
      const line=normalizeLine({...config,model:ids[n],quantity:1});
      if(!line){$("#config-error").textContent=rawT("Verifică opțiunile selectate.","Check the selected options.");break;}
      if(bag.filter(x=>x.model===line.model).reduce((sum,x)=>sum+x.quantity,0)>=10){$("#config-error").textContent=rawT("Maximum 10 bucăți per model.","Maximum 10 items per model.");break;}
      const existing=bag.find(x=>lineKey(x)===lineKey(line));
      if(existing)existing.quantity++;else bag.push(line);
      metric("add",ids[n]);persist();viewBag();break;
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
    case "discount": {
      const field=modal.querySelector("#discount-code"),status=modal.querySelector("#discount-status"),code=field.value.trim().toUpperCase();
      if(!code){discountCode="";discountPercent=0;viewBag();break;}
      fetch("/api/discount?code="+encodeURIComponent(code)).then(async r=>{if(!r.ok)throw Error();const d=await r.json();discountCode=code;discountPercent=d.percent;viewBag();}).catch(()=>status.textContent=rawT("Cod nevalid.","Invalid code."));break;
    }
    case "checkout":
    case "quote":
      if(action==="quote"&&!modelVisible(4))return;
      if(action==="quote"||bag.length){metric(action==="quote"?"quote":"checkout",action==="quote"?"bespoke":"home");checkout(action === "quote");}
      break;
  }
});
modal.oncancel = (e) => {
  if (busy || lockerCleanup) { e.preventDefault(); if (!busy) closeLockerPicker(); }
};
modal.addEventListener("close", closeLockerPicker);
window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#/")){location.reload();return;}if(modal.open)modal.close();const section=document.getElementById(location.hash.slice(1));if(section)section.scrollIntoView({block:"start"});else if(!location.hash)window.scrollTo(0,0);});
async function loadShop(){
 try{const r=await fetch("/api/shop",{cache:"no-store"});if(!r.ok)return;const next=await r.json();if(!Array.isArray(next.products))return;shop=next;prices=ids.map((id,i)=>shop.products.find(p=>p.sku===id.toUpperCase())?.price??defaultPrices[i]);if(!modal.open)render({preserveScroll:true});refreshDelivery();}catch{}
}
document.addEventListener("click",e=>{const img=e.target.closest("#variant-preview .variant-image");if(img){show(img.dataset.view==="artistic"?aiDisclosure():t("Fotografie produs","Product photograph"),`<img class="zoom-photo" src="${esc(img.getAttribute("src"))}" alt="${esc(img.alt)}">`);modal.classList.add("photo-dialog");}});
document.addEventListener("keydown",e=>{if(e.target.matches?.("#variant-preview .variant-image")&&["Enter"," "].includes(e.key)){e.preventDefault();e.target.click();}});
let swipe=null;document.addEventListener("touchstart",e=>{if(e.target.closest("#variant-preview"))swipe={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});
document.addEventListener("touchend",e=>{if(!swipe)return;const dx=e.changedTouches[0].clientX-swipe.x,dy=e.changedTouches[0].clientY-swipe.y;swipe=null;if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy))return;const buttons=[...document.querySelectorAll(".gallery-controls button")],index=buttons.findIndex(b=>b.getAttribute("aria-pressed")==="true");if(buttons.length>1)buttons[(index+(dx<0?1:buttons.length-1))%buttons.length].click();},{passive:true});
render();
metric=setupMetrics({language:t("ro","en"),model:direct?.[2]||"home",privacy:legalUrl("privacy")});
if(!$("#store-data")){refreshDelivery();loadShop();}
fetch("/api/studio/videos",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{if(d?.videos){productVideos=Object.fromEntries(d.videos.map(v=>[v.sku,v.url]));if(Object.keys(productVideos).length&&!modal.open){const gallery=$(".product-gallery"),src=direct&&videoSrc(direct[2].toUpperCase());if(gallery&&src&&!gallery.querySelector("video")){const video=document.createElement("video");video.className="product-video";video.controls=true;video.playsInline=true;video.preload="none";video.src=src;gallery.append(video);}}}}).catch(()=>{});
window.addEventListener("focus",refreshDelivery);
window.addEventListener("pageshow",e=>{if(e.persisted)loadShop();});
if (location.protocol !== "file:")
  fetch("/api/status", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      live = data.live === true;
      const rewardButton=$("#reward-form button[type=submit]"), rewardResult=$("#reward-result");
      if(rewardButton)rewardButton.disabled=!live;
      if(live&&rewardResult)rewardResult.textContent="";
    })
    .catch(() => {});
}
if(typeof document!=="undefined")storefront();

