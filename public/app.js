"use strict";
const $ = (s) => document.querySelector(s);
const modal = $("dialog");
const ids = ["air", "core", "pro", "signature", "bespoke"];
const prices = [69, 99, 149, 249, null];
const cycle = [2, 0, 1, 3, 4];
let slide = 0,
  en = false,
  live = false,
  busy = false;
let bag = [0, 0, 0, 0];
try {
  const saved = JSON.parse(sessionStorage.getItem("shield"));
  if (
    Array.isArray(saved) &&
    saved.length === 4 &&
    saved.every((q) => Number.isInteger(q) && q >= 0 && q <= 10)
  )
    bag = saved;
} catch {}
const t = (ro, eng) => (en ? eng : ro);
const money = (x) =>
  x === null ? t("Cere ofertă", "Get a quote") : x + t(" lei", " RON");
const nameOf = (i) => "SHIELD " + ids[i].toUpperCase();
const url = (page = "") => "#/" + t("ro", "en") + "/" + page;
const total = () => bag.reduce((sum, n, i) => sum + n * prices[i], 0);
const amount = () => bag.reduce((a, b) => a + b, 0);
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
 <div class="grid">${ids.map((id, i) => `<a class="model" href="${url(id)}">${photo(i)}<strong>${nameOf(i)}${icon("M5 19 19 5M6 5h13v13")}</strong>${money(prices[i])}</a>`).join("")}</div><p class="note">${concept()}</p></section>`;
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
        "Alege SHIELD BESPOKE și descrie culoarea, textura și detaliile dorite. Cererea de ofertă nu implică o comandă.",
        "Choose SHIELD BESPOKE and describe your preferred colour, texture and details. A quote request does not place an order.",
      ),
    ],
  ];
  return `<section id="design" class="split"><div class="macro"></div><article><h2>SHIELD PRO</h2><p>${t("Rotește ușor portofelul. Pe negrul mat, lumina trece de la o fațetă la alta și desenează de fiecare dată un alt relief.", "Turn the wallet slightly. Light moves from one matte black facet to the next, revealing a different pattern with every turn.")}</p><a class="line" href="${url("pro")}">${t("Vezi modelul", "View model")} ${arrow}</a></article></section>
 <section id="delivery" class="split"><article><small>${t("Livrare în România și Europa", "Delivery in Romania and Europe")}</small><h2>${shipping()}</h2><p>${t("Ridici coletul de la punctul Packeta ales, în țările disponibile în rețea.", "Collect your parcel at your chosen Packeta pickup point in supported countries.")}</p></article>
 <div id="faq">${qa.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section>`;
}
function product(i) {
  const desc = [
    t("Fațete în tonuri de argintiu deschis.", "Facets in light silver tones."),
    t(
      "Un desen fin, în nuanțe de grafit.",
      "A fine pattern in graphite tones.",
    ),
    t(
      "Negru mat, cu fațete geometrice în relief.",
      "Matte black with raised geometric facets.",
    ),
    t(
      "Linii de nivel care urmăresc fațetele portofelului.",
      "Contour lines follow the facets of the wallet.",
    ),
    t(
      "Spune-ne ce culoare, textură și detalii îți dorești. Îți pregătim o ofertă personalizată.",
      "Tell us your preferred colour, texture and details for a custom quote.",
    ),
  ];
  return `<section class="split product">${photo(i)}<article><a class="back" href="${url("collection")}">← ${t("Colecție", "Collection")}</a><h1>SHIELD<br>${ids[i].toUpperCase()}</h1><p>${desc[i]}</p><p class="note">${concept()}</p><p class="product-legal"><a href="/legal.html${url("warranty")}">${t("Garanție legală de conformitate","Statutory guarantee of conformity")}</a></p>
 ${i < 4 ? `<h3>${money(prices[i])}</h3><button class="cta" data-action="add" data-i="${i}">${t("Comandă", "Order now")}${arrow}</button>${benefits()}` : `<button class="cta" data-action="quote">${money(null)}${arrow}</button>`}</article></section>`;
}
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
    sessionStorage.setItem("shield", JSON.stringify(bag));
  } catch {}
}
function viewBag() {
  const more = `<a class="line" href="${url("collection")}">${t("Continuă cumpărăturile", "Continue shopping")}${arrow}</a>`;
  show(
    t("Coșul tău", "Your bag"),
    !amount()
      ? `<p>${t("Coșul este gol.", "Your bag is empty.")}</p>${more}`
      : bag
          .map((n, i) =>
            n
              ? `<div class="row">${photo(i)}<div><b>${nameOf(i)}</b><div class="qty"><button data-action="minus" data-i="${i}" aria-label="-1">−</button>${n}<button data-action="plus" data-i="${i}" ${n >= 10 ? "disabled" : ""} aria-label="+1">+</button></div></div><b>${money(n * prices[i])}</b></div>`
              : "",
          )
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
 <b>${
   quote
     ? "SHIELD BESPOKE"
     : bag
         .map((n, i) => (n ? n + " × " + nameOf(i) : ""))
         .filter(Boolean)
         .join(" · ")
 }</b>
 <p class="notice">${live ? t("Datele sunt folosite pentru procesarea solicitării.", "Details are used to process your request.") : t("Preluarea comenzilor este momentan indisponibilă.", "Order submission is currently unavailable.")}</p>
 <form method="dialog">
 ${field("customer", t("Nume complet", "Full name"), "text", "name")}
 ${field("email", "Email", "email", "email", 'pattern=".+@.+[.].+"')}
 ${field("phone", t("Telefon mobil (cu prefix internațional)", "Mobile phone (with country code)"), "tel", "tel", 'placeholder="+40 7xx xxx xxx"')}
 ${
   quote
     ? `<label>${t("Detalii despre personalizare", "Customisation details")}<textarea name="details" required minlength="5" maxlength="1000"></textarea></label>`
     : `<section class="locker-choice" aria-label="Packeta"><h3>${t("Alege punctul de ridicare Packeta", "Choose a Packeta pickup point")}</h3><button class="locker-map" type="button" id="lockerPicker" disabled>${t("Alege de pe hartă", "Select on map")} ${arrow}</button><p id="lockerStatus" aria-live="polite">${t("Se încarcă selectorul…", "Loading pickup selector…")}</p></section><p>${shipping()} · ${payment()}</p><h3>Total &nbsp; ${money(total())}</h3>`
 }
 <p class="checkout-legal"><a href="/legal.html${url("terms")}" target="_blank" rel="noopener">${t("Termeni și condiții","Terms and conditions")}</a> · <a href="/legal.html${url("privacy")}" target="_blank" rel="noopener">${t("Politica de confidențialitate","Privacy policy")}</a> · <a href="/legal.html${url("warranty")}" target="_blank" rel="noopener">${t("Garanția legală","Legal guarantee")}</a></p>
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
      Object.values(data).some((v) => v.trim().length < 2) ||
      (quote && data.details.trim().length < 5)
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
          ...data,
          ...(selectedLocker ? { pickup: selectedLocker } : {}),
        }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await res.json();
      if (!res.ok || result.id !== id) throw Error();
      if (!quote) {
        bag.fill(0);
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
    case "add":
    case "plus":
    case "minus":
      bag[i] = Math.min(
        10,
        Math.max(0, bag[i] + (action === "minus" ? -1 : 1)),
      );
      persist();
      viewBag();
      break;
    case "bag":
      viewBag();
      break;
    case "checkout":
    case "quote":
      checkout(action === "quote");
      break;
  }
});
modal.oncancel = (e) => {
  if (busy || lockerCleanup) { e.preventDefault(); if (!busy) closeLockerPicker(); }
};
modal.addEventListener("close", closeLockerPicker);
window.addEventListener("hashchange", render);
render();
if (location.protocol !== "file:")
  fetch("/api/status", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      live = data.live === true;
    })
    .catch(() => {});

