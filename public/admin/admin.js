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
  tab = "orders",
  filter = "";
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
      unavailable: "Serviciul este momentan indisponibil.",
    }[e.message] || "Operațiunea nu a reușit."
  );
}
function login(error = "") {
  data = null;
  root.innerHTML = `<article class="login"><img class="admin-logo" src="/brand/logo-white.webp" width="960" height="657" alt="EFFORTLESS CRAFT — Crafted beyond ordinary."><h1>SHIELD Admin</h1><p>Acces privat pentru administrarea magazinului.</p><form id="login"><label>Parolă de administrator<input type="password" name="key" autocomplete="current-password" maxlength="512" required></label><div class="error" role="alert">${esc(error)}</div><button class="primary">Autentificare</button></form><a href="/">Înapoi la magazin</a></article>`;
  root.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.currentTarget,
      b = f.querySelector("button");
    b.disabled = true;
    try {
      await api("login", { key: f.key.value });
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
async function load() {
  try {
    data = await api("dashboard");
    render();
  } catch (e) {
    login(message(e));
  }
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
    ...(d.items || []).map((x) => [
      `SHIELD ${x.model} × ${x.quantity}`,
      (x.construction==="SLIM"?"FLEX":x.construction==="SOLID"?"RIGID":x.construction),x.finish,x.hardware,x.technology,
      ...(Array.isArray(x.custom)?x.custom.map(c=>c.option+(c.detail?": "+c.detail:"")):[])
    ].filter(Boolean).join(" · ")),
  ]
    .filter(Boolean)
    .join("\n");
}
function orders() {
  const rows = data.orders.filter((o) =>
    JSON.stringify(o).toLowerCase().includes(filter.toLowerCase()),
  );
  return `<div class="bar"><h2>Comenzi și oferte</h2><input id="filter" placeholder="Caută client, AWB, model…" value="${esc(filter)}"></div><div class="list" id="orders">${
    rows.length
      ? rows
          .map((o) => {
            const d = details(o);
            return `<article><div class="row"><h3>${esc(o.customer)}</h3><span class="label">${esc(statuses[o.status] || o.status)} · ${o.kind === "quote" ? "Ofertă" : money(o.total_ron)}</span></div><p class="small">${esc(o.created_at)} · ${esc(o.id)}</p><p>${esc(o.email)} · ${esc(o.phone)}</p><p class="orderinfo">${esc(o.kind === "quote" ? [d.message,d.hardware?"Capse: "+d.hardware:"",...(Array.isArray(d.custom)?d.custom.map(c=>c.option+(c.detail?": "+c.detail:"")):[])].filter(Boolean).join("\n") : dispatchText(o))}</p><form data-id="${esc(o.id)}"><div class="fields"><label>Stare<select name="status">${options(statuses, o.status)}</select></label><label>Ramburs<select name="cod_status">${options(cod, o.cod_status)}</select></label><label>AWB<input name="awb" value="${esc(o.awb)}" maxlength="80"></label><label>Notițe interne<input name="notes" value="${esc(o.notes)}" maxlength="2000"></label></div><div class="actions"><button class="primary">Salvează</button>${o.kind === "order" ? '<button type="button" class="copy">Copiază datele Packeta</button>' : ""}</div><p role="status"></p></form></article>`;
          })
          .join("")
      : "<article><h3>Nicio solicitare găsită</h3><p>Nu există solicitări înregistrate.</p></article>"
  }</div>`;
}
const deliveryModes={
  in_stock:"În stoc · 1–3 zile",
  made_to_order:"Pe comandă · 3–7 zile",
  preorder:"Precomandă · 7–14 zile"
};
function products() {
  return `<h2>Produse și stocuri</h2><p>Setează cantitatea și durata de livrare afișată în magazin pentru fiecare model. Stocul este gestionat manual.</p><div class="grid">${data.products.map(p=>`<article><h2>SHIELD ${esc(p.sku)}</h2><p>${p.price==null?"Cere ofertă":money(p.price)}</p><form data-sku="${esc(p.sku)}"><label>Bucăți în stoc<input name="stock" type="number" inputmode="numeric" min="0" max="100000" step="1" value="${esc(p.stock)}" required></label><label>Durata de livrare<select name="mode" required>${options(deliveryModes,p.mode)}</select></label><button class="primary">Salvează</button><p role="status"></p></form></article>`).join("")}</div>`;
}
function customers() {
  return `<h2>Clienți</h2><div class="list">${data.customers.length ? data.customers.map((c) => `<article><h3>${esc(c.customer)}</h3><p>${esc(c.email)} · ${esc(c.phone)}</p><span class="label">${esc(c.requests)} solicitări</span></article>`).join("") : "<article>Nu există clienți înregistrați.</article>"}</div>`;
}
function shipping() {
  return `<h2>Expedieri Packeta</h2><article><span class="label">Expediere manuală</span><h3>Pregătește coletul</h3><p>Copiază datele comenzii, ID-ul punctului, transportatorul și rambursul. Creează expedierea manual în contul Packeta, apoi salvează AWB-ul în comandă.</p><a href="https://client.packeta.com/" target="_blank" rel="noopener noreferrer">Deschide contul Packeta</a><p>Nu se generează AWB automat și nu se transmite nicio cerere de expediere.</p></article>`;
}
function render() {
  const s = data.stats;
  root.innerHTML = `<header><div><img class="admin-logo" src="/brand/logo-white.webp" width="960" height="657" alt="EFFORTLESS CRAFT — Crafted beyond ordinary."><h1>SHIELD Admin</h1></div><div class="actions"><button id="refresh">Actualizează</button><button id="logout">Ieșire</button></div></header><div class="notice">${data.live ? "Comenzi active" : "Preluare comenzi indisponibilă"} · Packeta manual</div><div class="cards">${[
    ["Solicitări", s.count],
    ["Noi", s.fresh || 0],
    ["Valoare comenzi", money(s.total)],
    ["Ramburs virat", money(s.remitted)],
  ]
    .map(
      ([label, v]) =>
        `<div class="card"><span>${label}</span><b>${esc(v)}</b></div>`,
    )
    .join("")}</div><nav aria-label="Administrare">${[
    ["orders", "Comenzi"],
    ["products", "Produse & stocuri"],
    ["customers", "Clienți"],
    ["cash", "Rambursuri"],
    ["shipping", "Expedieri"],
  ]
    .map(
      ([key, label]) =>
        `<button data-tab="${key}" aria-current="${tab === key}">${label}</button>`,
    )
    .join(
      "",
    )}</nav><section id="panel">${tab === "orders" ? orders() : tab === "products" ? products() : tab === "customers" ? customers() : tab === "cash" ? `<h2>Rambursuri</h2><div class="grid"><article><p>Încasat de curier, nevirat</p><h2>${money(s.collected)}</h2></article><article><p>Virat în cont</p><h2>${money(s.remitted)}</h2></article></div><p>Actualizează manual starea rambursului în fiecare comandă pe baza extrasului/raportului curierului.</p>` : shipping()}</section>`;
  root.querySelector("#refresh").onclick = load;
  root.querySelector("#logout").onclick = async () => {
    try {
      await api("logout", {});
      login();
    } catch (e) {
      alert(message(e));
    }
  };
  root.querySelectorAll("[data-tab]").forEach(
    (b) =>
      (b.onclick = () => {
        tab = b.dataset.tab;
        render();
      }),
  );
  const search = root.querySelector("#filter");
  if (search)
    search.oninput = () => {
      filter = search.value;
      const cursor = search.selectionStart;
      render();
      const i = root.querySelector("#filter");
      i.focus();
      i.setSelectionRange(cursor, cursor);
    };
  root.querySelectorAll("form[data-id],form[data-sku]").forEach((f) => {
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = f.querySelector(".primary"),
        status = f.querySelector("[role=status]");
      b.disabled = true;
      try {
        const d = Object.fromEntries(new FormData(f));
        if (f.dataset.id) {
          await api("order", { id: f.dataset.id, ...d });
        } else {
          if(d.mode==="in_stock"&&Number(d.stock)<1){status.textContent="Pentru În stoc, introdu cel puțin o bucată.";return;}
          await api("stock", { sku: f.dataset.sku, stock: Number(d.stock), mode:d.mode });
        }
        status.textContent = "Salvat.";
        data = await api("dashboard");
      } catch (e) {
        status.textContent = message(e);
      } finally {
        b.disabled = false;
      }
    };
    const c = f.querySelector(".copy");
    if (c)
      c.onclick = async () => {
        try {
          await navigator.clipboard.writeText(
            dispatchText(data.orders.find((o) => o.id === f.dataset.id)),
          );
          f.querySelector("[role=status]").textContent = "Date copiate.";
        } catch {
          f.querySelector("[role=status]").textContent =
            "Copiază manual datele afișate.";
        }
      };
  });
}
load();
