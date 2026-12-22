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
const mark = `<svg width="36" height="40" viewBox="0 0 36 40" fill="currentColor" aria-hidden="true"><path d="M1 1h34v6H7v6h21v6H7v4l11 9 11-9V12l6-3v17L18 40 1 26Z"/></svg>`;
const brand = () =>
  `<a class="brand" href="${url()}">${mark}<span>EFFORTLESS<br>CRAFT</span></a>`;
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
        "Scrie județul, localitatea și denumirea sau adresa exactă a easybox-ului în formular. Verificăm manual punctul înainte de expediere.",
        "Enter the county, town and exact locker name or address at checkout. We check the location manually before dispatch.",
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
function show(title, body) {
  modal.innerHTML = `<div class="top"><h2 id="modalTitle">${title}</h2><button data-action="close" aria-label="${t("Închide", "Close")}">×</button></div>${body}`;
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
     : field(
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
  if (e.target.closest("dialog a")) modal.close();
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
  if (busy) e.preventDefault();
};
window.addEventListener("hashchange", render);
render();
if (location.protocol !== "file:")
  fetch("/api/status", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      live = data.live === true;
    })
    .catch(() => {});
