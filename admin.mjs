const statuses = [
  "new",
  "confirmed",
  "packing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];
const codStatuses = ["pending", "collected", "remitted", "cancelled"];
const catalog = { AIR: 69, CORE: 99, PRO: 149, SIGNATURE: 249, BESPOKE: null };
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
};
function json(data, status = 200, extra = {}) {
  return Response.json(data, { status, headers: { ...headers, ...extra } });
}
const enc = new TextEncoder();
const toHex = (bytes) =>
  Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
async function sign(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}
function equal(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length)
    return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return toHex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
async function authorised(req, secret) {
  const token = req.headers
    .get("Cookie")
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith("__Host-shield-admin="))
    ?.split("=")[1];
  if (!token || !/^\d{10}\.[0-9a-f]{32}\.[0-9a-f]{64}$/.test(token))
    return false;
  const [expiry, nonce, sig] = token.split(".");
  if (
    Number(expiry) <= Date.now() / 1000 ||
    Number(expiry) > Date.now() / 1000 + 3600
  )
    return false;
  return equal(sig, await sign(secret, "session:" + expiry + "." + nonce));
}
async function body(req) {
  if (
    req.headers.get("Content-Type")?.split(";")[0] !== "application/json" ||
    !req.body
  )
    return null;
  const reader = req.body.getReader(),
    decoder = new TextDecoder();
  let bytes = 0,
    data = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 10000) {
        await reader.cancel();
        return null;
      }
      data += decoder.decode(value, { stream: true });
    }
    return JSON.parse(data + decoder.decode());
  } catch {
    return null;
  }
}
const cookie = (v, age) =>
  `__Host-shield-admin=${v}; Max-Age=${age}; Path=/; Secure; HttpOnly; SameSite=Strict`;
const validText = (v, n) =>
  typeof v === "string" && v.length <= n && !v.includes("\0");
export async function admin(req, env) {
  const path = new URL(req.url).pathname;
  if (
    path === "/admin" ||
    path === "/admin/" ||
    path === "/admin/index.html" ||
    path === "/admin/admin.js" ||
    path === "/admin/admin.css"
  ) {
    if (req.method !== "GET" && req.method !== "HEAD") return json({}, 405);
    const target = new URL(req.url);
    if (path === "/admin" || path === "/admin/")
      target.pathname = "/admin/";
    const r = await env.ASSETS.fetch(new Request(target, req));
    const h = new Headers(r.headers);
    for (const [k, v] of Object.entries(headers)) h.set(k, v);
    return new Response(r.body, { status: r.status, headers: h });
  }
  if (!path.startsWith("/admin/api/")) return json({}, 404);
  if (!env.DB) return json({ error: "setup_db" }, 503);
  const configured = typeof env.ADMIN_KEY === "string" && env.ADMIN_KEY.length > 0;
  let fallback = null;
  if (!configured) {
    try {
      fallback = await env.DB.prepare("SELECT salt, verifier, session_key FROM admin_credentials WHERE id=1").first();
    } catch { return json({ error: "setup" }, 503); }
    if (!fallback || !/^[0-9a-f]{32}$/.test(fallback.salt) || !/^[0-9a-f]{64}$/.test(fallback.verifier) || !/^[0-9a-f]{64}$/.test(fallback.session_key)) return json({ error: "setup" }, 503);
  }
  const secret = configured ? env.ADMIN_KEY : fallback.session_key,
    method = req.method;
  if (method !== "GET" && req.headers.get("Origin") !== new URL(req.url).origin)
    return json({ error: "origin" }, 403);
  try {
    if (path === "/admin/api/login" && method === "POST") {
      const data = await body(req);
      if (!data || !validText(data.key, 512))
        return json({ error: "invalid" }, 400);
      const slot = Math.floor(Date.now() / 600000);
      const attempt = await env.DB.prepare(
        "INSERT INTO admin_attempts(slot,attempts) VALUES (?,1) ON CONFLICT(slot) DO UPDATE SET attempts=attempts+1 RETURNING attempts",
      )
        .bind(slot)
        .first();
      if (!attempt || attempt.attempts > 12)
        return json({ error: "rate" }, 429);
      const validPassword = configured
        ? equal(await sign(secret, "verify:" + data.key), await sign(secret, "verify:" + secret))
        : equal(await passwordHash(data.key, fallback.salt), fallback.verifier);
      if (!validPassword)
        return json({ error: "auth" }, 401);
      const expiry = Math.floor(Date.now() / 1000) + 3600,
        nonce = toHex(crypto.getRandomValues(new Uint8Array(16)));
      const token = expiry + "." + nonce;
      await env.DB.prepare("DELETE FROM admin_attempts WHERE slot<?")
        .bind(slot - 1)
        .run();
      return json({ ok: true }, 200, {
        "Set-Cookie": cookie(
          token + "." + (await sign(secret, "session:" + token)),
          3600,
        ),
      });
    }
    if (!(await authorised(req, secret))) return json({ error: "auth" }, 401);
    if (path === "/admin/api/logout" && method === "POST")
      return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
    if (path === "/admin/api/dashboard" && method === "GET") {
      const [orders, products, stats, customers] = await Promise.all([
        env.DB.prepare(
          "SELECT * FROM orders ORDER BY created_at DESC LIMIT 200",
        ).all(),
        env.DB.prepare("SELECT sku,stock FROM products ORDER BY sku").all(),
        env.DB.prepare(
          "SELECT COUNT(*) AS count, COALESCE(SUM(CASE WHEN kind='order' AND status NOT IN ('cancelled','returned') THEN total_ron ELSE 0 END),0) AS total, COALESCE(SUM(CASE WHEN kind='order' AND cod_status='remitted' THEN total_ron ELSE 0 END),0) AS remitted, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) AS fresh, COALESCE(SUM(CASE WHEN kind='order' AND cod_status='collected' THEN total_ron ELSE 0 END),0) AS collected FROM orders",
        ).first(),
        env.DB.prepare(
          "SELECT email, MAX(customer) AS customer, MAX(phone) AS phone, COUNT(*) AS requests FROM orders GROUP BY email ORDER BY MAX(created_at) DESC LIMIT 200",
        ).all(),
      ]);
      return json({
        orders: orders.results,
        products: products.results.map((p) => ({
          ...p,
          price: catalog[p.sku],
        })),
        stats,
        customers: customers.results,
        live: env.ORDERS_ENABLED === "true",
        shipping: "manual",
      });
    }
    if (path === "/admin/api/order" && method === "POST") {
      const d = await body(req);
      if (
        !d ||
        !validText(d.id, 36) ||
        !statuses.includes(d.status) ||
        !codStatuses.includes(d.cod_status) ||
        !validText(d.awb, 80) ||
        !validText(d.notes, 2000)
      )
        return json({ error: "invalid" }, 400);
      const r = await env.DB.prepare(
        "UPDATE orders SET status=?,cod_status=?,awb=?,notes=? WHERE id=?",
      )
        .bind(d.status, d.cod_status, d.awb.trim(), d.notes, d.id)
        .run();
      return json(
        { ok: r.meta.changes === 1 },
        r.meta.changes === 1 ? 200 : 404,
      );
    }
    if (path === "/admin/api/stock" && method === "POST") {
      const d = await body(req);
      if (
        !d ||
        !Object.hasOwn(catalog, d.sku) ||
        !Number.isInteger(d.stock) ||
        d.stock < 0 ||
        d.stock > 100000
      )
        return json({ error: "invalid" }, 400);
      const r = await env.DB.prepare("UPDATE products SET stock=? WHERE sku=?")
        .bind(d.stock, d.sku)
        .run();
      return json(
        { ok: r.meta.changes === 1 },
        r.meta.changes === 1 ? 200 : 404,
      );
    }
    return json({}, 404);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}

