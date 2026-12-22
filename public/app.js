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
  t("Livrare gratuită la easybox", "Free easybox delivery");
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
  return `<header>${brand()}<nav>${nav()}</nav><div class="tools"><div class="lang">${["ro", "en"].map((l) => `<a lang="${l}" class="${l === t("ro", "en") ? "active" : ""}" href="#/${l}/${page}">${l.toUpperCase()}</a>`).join("<i>/</i>")}</div>
 <button data-action="bag" aria-label="${t("Coș", "Bag")}">${icon("M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4")}<span id="count">${amount()}</span></button>
 <button class="menu" data-action="menu" aria-label="${t("Meniu", "Menu")}">${icon("M3 8h18M3 16h18")}</button></div></header>`;
}
function hero() {
  const i = cycle[slide];
  return `<div class="visual">${photo(i)}</div>
 <div class="copy"><small>${t("Portofele minimaliste", "Minimalist wallets")}</small>
 <h1>SHIELD</h1><p>${t("Forma unui scut. Doar esențialul.", "The shape of a shield. Just the essentials.")}</p>
 <div class="actions"><a class="cta" href="${url("collection")}">${t("Descoperă colecția", "Explore collection")}${arrow}</a><span>${t("de la", "from")} <b>${money(69)}</b></span></div>
 ${benefits()}</div>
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
      t("Cum aleg punctul easybox?", "How do I choose an easybox?"),
      t(
        "Alege easybox-ul de pe hartă când selectorul integrat este disponibil. Alternativ, consultă harta oficială și completează denumirea sau adresa. Verificăm punctul înainte de expediere.",
        "Choose a locker on the map when the integrated picker is available, or use the official map and enter its name or address. We check the location before dispatch.",
      ),
    ],
    [
      t("Cum plătesc?", "How do I pay?"),
      t(
        "Plătești ramburs, cu cardul la easybox, la ridicarea coletului. Magazinul nu îți cere datele cardului.",
        "Pay by card at the easybox when you collect your parcel. We do not request your card details.",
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
  return `<section id="design" class="split"><div class="macro"></div><article><small>Design</small><h2>${t("Un contur de scut.", "A shield silhouette.")}</h2><p>${t("Două colțuri tăiate definesc profilul SHIELD. Pe suprafața fațetată, fiecare plan prinde lumina dintr-un alt unghi.", "Two clipped corners define the SHIELD profile. Each facet catches the light at a different angle.")}</p><a class="line" href="${url("bespoke")}">SHIELD BESPOKE ${arrow}</a></article></section>
 <section id="delivery" class="split"><article><small>${t("Livrare în România", "Delivery in Romania")}</small><h2>${shipping()}</h2><p>${t("Ridici coletul de la easybox-ul ales și plătești cu cardul la ridicare.", "Collect your order at your chosen easybox and pay by card on pickup.")}</p></article>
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
  return `<section class="split product">${photo(i)}<article><a class="back" href="${url("collection")}">← ${t("Colecție", "Collection")}</a><h1>SHIELD<br>${ids[i].toUpperCase()}</h1><p>${desc[i]}</p><p class="note">${concept()}</p>
 ${i < 4 ? `<h3>${money(prices[i])}</h3><button class="cta" data-action="add" data-i="${i}">${t("Comandă", "Order now")}${arrow}</button>${benefits()}` : `<button class="cta" data-action="quote">${money(null)}${arrow}</button>`}</article></section>`;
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
    "</main><footer>" +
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
// A fresh sandbox for every selection; no contact or payment details are sent to the SDK.
let lockerCleanup = null;
function closeLockerPicker() { if (lockerCleanup) lockerCleanup(); }
function normalizeLocker(msg) {
  if (!msg || msg.oohType !== 0 || !Number.isSafeInteger(msg.lockerId) || msg.lockerId <= 0) return null;
  for (const [k, max] of [["name",160],["county",160],["city",160],["address",240]]) {
    if (typeof msg[k] !== "string" || msg[k].trim().length < 2 || msg[k].length > max || msg[k].includes("\0")) return null;
  }
  return {id:msg.lockerId,name:msg.name.trim(),county:msg.county.trim(),city:msg.city.trim(),address:msg.address.trim()};
}
function openLockerPicker(config, form, selected, failed) {
  closeLockerPicker();
  const channel = crypto.randomUUID();
  const panel = document.createElement("div");
  panel.className = "locker-overlay";
  const close = document.createElement("button");
  close.type = "button"; close.className = "locker-close";
  close.textContent = t("Înapoi la comandă ×", "Back to checkout ×");
  const frame = document.createElement("iframe");
  frame.title = t("Harta easybox SAMEDAY", "SAMEDAY easybox map");
  frame.setAttribute("sandbox", "allow-scripts allow-forms");
  frame.referrerPolicy = "no-referrer";
  frame.src = "/locker-picker.html#" + channel;
  panel.append(close,frame);
  const timer = setTimeout(() => { closeLockerPicker(); failed(); }, 18000);
  let ready = false;
  function receive(event) {
    if (event.source !== frame.contentWindow || event.origin !== "null" || event.data?.channel !== channel) return;
    switch(event.data.type) {
      case "ready":
        if (ready) return;
        ready = true;
        frame.contentWindow.postMessage({channel,type:"init",config,lang:t("ro","en"),city:form.elements.city.value.trim(),county:form.elements.county.value.trim()},"*");
        break;
      case "opened": clearTimeout(timer); break;
      case "error": closeLockerPicker(); failed(); break;
      case "closed": closeLockerPicker(); break;
      case "selected": { const locker = normalizeLocker(event.data.result); closeLockerPicker(); if (locker) selected(locker); else failed(); break; }
    }
  }
  lockerCleanup = () => { clearTimeout(timer); window.removeEventListener("message",receive); panel.remove(); lockerCleanup=null; if (form.isConnected) form.querySelector("#lockerPicker").focus(); };
  window.addEventListener("message",receive);
  close.onclick=closeLockerPicker;
  modal.append(panel); close.focus();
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
 <p class="notice">${live ? t("Datele sunt folosite pentru procesarea solicitării.", "Details are used to process your request.") : t("Mod demonstrativ. Folosește date fictive. Formularul nu transmite date.", "Demo mode. Use fictitious details. No data will be sent.")}</p>
 <form method="dialog">
 ${field("customer", t("Nume complet", "Full name"), "text", "name")}
 ${field("email", "Email", "email", "email", 'pattern=".+@.+[.].+"')}
 ${field("phone", t("Telefon mobil din România", "Romanian mobile"), "tel", "tel", 'placeholder="07xx xxx xxx" pattern="(0|[+]40)[67][0-9 ]{8,14}"')}
 ${
   quote
     ? `<label>${t("Detalii despre personalizare", "Customisation details")}<textarea name="details" required minlength="5" maxlength="1000"></textarea></label>`
     : `<section class="locker-choice" aria-label="${t("Livrare la easybox", "Easybox delivery")}"><h3>${t("Alege easybox", "Choose an easybox")}</h3><button class="locker-map" type="button" id="lockerPicker" hidden>${t("Alege de pe hartă", "Select on map")} ${arrow}</button><p id="lockerStatus" aria-live="polite">${t("Poți consulta harta oficială SAMEDAY.", "You can browse the official SAMEDAY map.")}</p><a class="locker-link" href="https://sameday.ro/easybox-/" target="_blank" rel="noopener noreferrer">${t("Harta oficială easybox ↗", "Official easybox map ↗")}</a></section>` + field(
         "county",
         t("Județ / București", "County / Bucharest"),
         "text",
         "address-level1",
       ) +
       field(
         "city",
         t("Localitate", "Town or city"),
         "text",
         "address-level2",
       ) +
       field(
         "locker",
         t(
           "Denumirea sau adresa exactă a easybox-ului",
           "Exact easybox name or address",
         ),
       ) +
       `<p>${shipping()} · ${payment()}<br>${t("Plătești cu cardul la ridicare.", "Pay by card on collection.")}</p><h3>Total &nbsp; ${money(total())}</h3>`
 }
 <div role="alert"></div><button class="cta">${live ? submit : t("Testează formularul", "Test form")}${arrow}</button>
 ${quote ? "" : `<button type="button" class="line" data-action="bag">← ${t("Editează coșul", "Edit bag")}</button>`}</form>`,
  );
  const form = $("form");
  let selectedLocker = null;
  if (!quote) {
    const picker = form.querySelector("#lockerPicker");
    const status = form.querySelector("#lockerStatus");
    for (const name of ["county", "city", "locker"]) form.elements[name].addEventListener("input", () => {
      if (selectedLocker) { selectedLocker = null; status.textContent = t("Locație modificată manual; verificăm înainte de expediere.", "Location edited manually; we will verify before dispatch."); }
    });
    fetch("/api/locker-config", {cache:"no-store"}).then(r => r.json()).then(config => {
      if (!form.isConnected) return;
      if (!config.enabled) { status.textContent = t("Selectorul integrat așteaptă activarea SAMEDAY. Folosește harta oficială și completează câmpurile.", "The integrated picker is awaiting SAMEDAY activation. Use the official map and fill in the fields."); return; }
      picker.hidden = false;
      status.textContent = t("Selectează un locker sau completează manual.", "Select a locker or enter it manually.");
      picker.onclick = () => openLockerPicker(config, form, (locker) => {
        selectedLocker = locker;
        form.elements.county.value = locker.county;
        form.elements.city.value = locker.city;
        form.elements.locker.value = locker.name;
        status.textContent = locker.name + " · " + locker.address + " · ID " + locker.id;
      }, () => { status.textContent = t("Harta nu a putut fi deschisă. Folosește harta oficială sau încearcă din nou.", "The map could not be opened. Use the official map or try again."); });
    }).catch(() => { if (form.isConnected) status.textContent = t("Harta integrată este indisponibilă. Folosește harta oficială.", "Integrated map unavailable. Use the official map."); });
  }
  const id = crypto.randomUUID();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(form));
    const error = $("[role=alert]");
    if (
      !/^(0|[+]40)[67]\d{8}$/.test(data.phone.replaceAll(" ", "")) ||
      Object.values(data).some((v) => v.trim().length < 2) ||
      (quote && data.details.trim().length < 5)
    ) {
      error.textContent = t(
        "Verifică numărul de telefon și câmpurile completate.",
        "Check your phone number and other fields.",
      );
      return;
    }
    if (!live) {
      show(
        t("Test finalizat", "Test complete"),
        "<p>" +
          t(
            "Datele au trecut verificarea locală. Nu s-a transmis nimic.",
            "Local validation passed. Nothing was sent.",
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
          ...(selectedLocker ? { lockerId: selectedLocker.id, lockerAddress: selectedLocker.address } : {}),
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

