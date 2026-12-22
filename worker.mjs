import { admin } from "./admin.mjs";
const prices = [69, 99, 149, 249];
const names = ["AIR", "CORE", "PRO", "SIGNATURE"];
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const invalid = () => reply({ error: "invalid" }, 400);
function valid(s, min = 2, max = 160) {
  return (
    typeof s === "string" &&
    s.trim().length >= min &&
    s.length <= max &&
    !s.includes("\0")
  );
}
function parse(body) {
  if (
    !body ||
    !valid(body.id, 36, 36) ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
      body.id,
    ) ||
    !["ro", "en"].includes(body.lang) ||
    !valid(body.customer) ||
    !valid(body.email) ||
    !valid(body.phone) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)
  )
    return;
  const phone = body.phone.replaceAll(" ", "").replace(/^0/, "+40");
  if (!/^\+40[67]\d{8}$/.test(phone)) return;
  const quote = body.items === null;
  let details,
    total = null;
  if (quote) {
    if (!valid(body.details, 5, 1000)) return;
    details = { model: "BESPOKE", message: body.details.trim() };
  } else {
    const { county, city, locker, items, lockerId, lockerAddress } = body;
    if (lockerId !== undefined && (!Number.isSafeInteger(lockerId) || lockerId <= 0 || !valid(lockerAddress, 2, 240))) return;
    if (lockerId === undefined && lockerAddress !== undefined) return;
    if (
      ![county, city, locker].every((v) => valid(v)) ||
      !Array.isArray(items) ||
      items.length !== 4 ||
      !items.every((n) => Number.isInteger(n) && n >= 0 && n <= 10) ||
      !items.some(Boolean)
    )
      return;
    total = items.reduce((sum, n, i) => sum + n * prices[i], 0);
    details = {
      county,
      city,
      locker,
      ...(lockerId !== undefined ? { lockerId, lockerAddress: lockerAddress.trim(), lockerSource: "sameday-plugin", lockerVerified: false } : { lockerSource: "manual", lockerVerified: false }),
      shipping: "easybox",
      payment: "COD",
      items: items.flatMap((n, i) =>
        n ? [{ model: names[i], quantity: n, price: prices[i] }] : [],
      ),
    };
  }
  return [
    body.id,
    quote ? "quote" : "order",
    body.lang,
    body.customer.trim(),
    body.email,
    phone,
    JSON.stringify(details),
    total,
  ];
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/admin" || url.pathname.startsWith("/admin/"))
      return admin(request, env);
    const live = !!env.DB && env.ORDERS_ENABLED === "true";
    if (url.pathname === "/api/status") return reply({ live });
    if (url.pathname === "/api/locker-config") {
      const clientId = env.SAMEDAY_LOCKER_CLIENT_ID;
      const apiUsername = env.SAMEDAY_LOCKER_API_USERNAME;
      return reply(valid(clientId, 2, 160) && valid(apiUsername, 2, 160) ? { enabled: true, clientId, apiUsername } : { enabled: false });
    }
    if (url.pathname === "/locker-picker.html") {
      const asset = await env.ASSETS.fetch(request);
      const h = new Headers(asset.headers);
      h.set("Content-Security-Policy", "default-src 'none'; script-src 'self' https://cdn.sameday.ro; style-src 'unsafe-inline'; frame-src https://cdn.sameday.ro; connect-src https://cdn.sameday.ro; img-src https://cdn.sameday.ro data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; object-src 'none'");
      h.set("Cache-Control", "no-store");
      return new Response(asset.body,{status:asset.status,headers:h});
    }
    if (url.pathname !== "/api/orders") return env.ASSETS.fetch(request);
    if (!live) return reply({ error: "closed" }, 503);
    if (request.method !== "POST") return reply({}, 405);
    if (request.headers.get("Origin") !== url.origin) return reply({}, 403);
    if (
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json"
    )
      return reply({}, 415);
    if (!request.body || Number(request.headers.get("Content-Length")) > 10000)
      return invalid();
    let values;
    try {
      const reader = request.body.getReader(),
        decoder = new TextDecoder();
      let data = "",
        bytes = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 10000) {
          await reader.cancel();
          return invalid();
        }
        data += decoder.decode(value, { stream: true });
      }
      values = parse(JSON.parse(data + decoder.decode()));
    } catch {
      return invalid();
    }
    if (!values) return invalid();
    try {
      const result = await env.DB.prepare(
        "INSERT INTO orders (id,kind,lang,customer,email,phone,details,total_ron) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      )
        .bind(...values)
        .run();
      if (!result.success) return reply({}, 503);
      if (result.meta.changes === 0) {
        const match = await env.DB.prepare(
          "SELECT id FROM orders WHERE id=? AND kind=? AND lang=? AND customer=? AND email=? AND phone=? AND details=? AND total_ron IS ?",
        )
          .bind(...values)
          .first();
        if (!match) return reply({}, 409);
      }
      return reply({ id: values[0], total: values[7] }, 201);
    } catch {
      return reply({ error: "unavailable" }, 503);
    }
  },
};
