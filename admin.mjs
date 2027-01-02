import {ensureOrderNumbers,numberSql} from "./order-number.mjs";
import {emailAdmin,emailPage} from "./email-alerts.mjs";
import {resourceApi,resourcePage} from "./resource-monitor.mjs";
import {siteAdmin} from "./site-content.mjs";
import {syncDocuments} from "./documents.mjs";
import {verifyTotp} from "./totp.mjs";
import {whatsappAdmin} from "./whatsapp.mjs";
import {studioAdmin,audit,ensureStudio,salesLive} from "./studio.mjs";
import {rewardsList,reviewReward,rewardDestination,saveRewardDestination,rewardMessage} from "./rewards.mjs";
import {commerce,saveCommerce,ensureCommerce} from "./commerce.mjs";
import {inventory,saveInventory} from "./inventory.mjs";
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
export async function body(req,limit=10000) {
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
      if (bytes > limit) {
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
  if(["/admin/studio","/admin/studio.html","/admin/studio/"].includes(path)){
    if(req.method!=="GET"&&req.method!=="HEAD")return json({},405);
    return new Response(null,{status:308,headers:{Location:"/admin/","Cache-Control":"no-store"}});
  }
  if (
    path === "/admin" ||
    path === "/admin/" ||
    path === "/admin/index.html" ||
    path === "/admin/admin.js" ||
    path === "/admin/admin.css" || ["/admin/studio","/admin/studio.html","/admin/studio.js","/admin/document-center.js","/admin/content-editor.js","/admin/studio.css","/admin/qr.js","/admin/whatsapp.js","/admin/whatsapp.css"].includes(path)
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
  const resourceView=path==="/admin/resources"||path==="/admin/resources/";
  const emailView=path==="/admin/email-alerts"||path==="/admin/email-alerts/";
  if (!path.startsWith("/admin/api/")&&!resourceView&&!emailView) return json({}, 404);
  if (!env.DB) return json({ error: "setup_db" }, 503);
  const configured = typeof env.ADMIN_KEY === "string" && env.ADMIN_KEY.length > 0;
  let fallback = null;
  if (!configured) {
    try {
      fallback = await env.DB.prepare("SELECT salt, verifier, session_key FROM admin_credentials WHERE id=1").first();
    } catch { return json({ error: "setup" }, 503); }
    if (!fallback || !/^[0-9a-f]{32}$/.test(fallback.salt) || !/^[0-9a-f]{64}$/.test(fallback.verifier) || !/^[0-9a-f]{64}$/.test(fallback.session_key)) return json({ error: "setup" }, 503);
  }
  const baseSecret = configured ? env.ADMIN_KEY : fallback.session_key,
    method = req.method;
  if (method !== "GET" && req.headers.get("Origin") !== new URL(req.url).origin)
    return json({ error: "origin" }, 403);
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS admin_session_epoch (id INTEGER PRIMARY KEY CHECK(id=1), epoch TEXT NOT NULL)").run();
    const epoch=await env.DB.prepare("SELECT epoch FROM admin_session_epoch WHERE id=1").first();
    const secret=epoch?await sign(baseSecret,"epoch:"+epoch.epoch):baseSecret;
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
        ? equal(await sign(baseSecret, "verify:" + data.key), await sign(baseSecret, "verify:" + baseSecret))
        : equal(await passwordHash(data.key, fallback.salt), fallback.verifier);
      if (!validPassword || (env.ADMIN_TOTP_SECRET && !await verifyTotp(env.DB,env.ADMIN_TOTP_SECRET,data.otp)))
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
    if (!(await authorised(req, secret))) return (resourceView||emailView)?new Response(null,{status:303,headers:{Location:"/admin/","Cache-Control":"no-store"}}):json({ error: "auth" },401);
    if(resourceView)return method==="GET"?new Response(resourcePage("shield"),{headers:{...headers,"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}}):json({},405);
    if(emailView)return method==="GET"?new Response(emailPage("shield"),{headers:{...headers,"Content-Type":"text/html; charset=utf-8","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"}}):json({},405);
    if(path==="/admin/api/email-alerts")return await emailAdmin(req,env,env.DB,"shield");
    if(path==="/admin/api/resources")return await resourceApi(req,env,env.DB,"shield",body);
    if(path==="/admin/api/revoke-sessions"&&method==="POST"){
      await env.DB.prepare("INSERT INTO admin_session_epoch VALUES(1,?) ON CONFLICT(id) DO UPDATE SET epoch=excluded.epoch").bind(toHex(crypto.getRandomValues(new Uint8Array(32)))).run();
      return json({ok:true},200,{"Set-Cookie":cookie("",0)});
    }
    if (path.startsWith("/admin/api/whatsapp/")) return await whatsappAdmin(req,env.DB,body);
    if(path==="/admin/api/content")return await siteAdmin(req,env.DB,body);
    if (path.startsWith("/admin/api/studio/")) return await studioAdmin(req,env.DB,body,env);
    if (path === "/admin/api/logout" && method === "POST")
      return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
    if(path==="/admin/api/rewards"&&method==="GET")return json({requests:await rewardsList(env.DB),destination:await rewardDestination(env.DB)});
    if(path==="/admin/api/rewards/feedback"&&method==="GET"){const result=await rewardMessage(env.DB,new URL(req.url).searchParams.get("id"));return json(result||{},result?200:404);}
    if(path==="/admin/api/rewards"&&method==="POST"){const d=await body(req);const ok=d?.action==="destination"?await saveRewardDestination(env.DB,d):await reviewReward(env.DB,d);return json({ok},ok?200:409);}
    if (path === "/admin/api/dashboard" && method === "GET") {
      const query=new URL(req.url).searchParams;
      const page=Math.max(0,Math.min(100000,parseInt(query.get("page")||"0",10)||0));
      const filter=(query.get("q")||"").replace(/^#/,"").slice(0,160).toLowerCase();
      await ensureOrderNumbers(env.DB);
      const [orders, products, stats, customers, shop] = await Promise.all([
        env.DB.prepare(
          `SELECT orders.*, ${numberSql} AS orderNumber FROM orders WHERE instr(lower(customer||' '||email||' '||phone||' '||awb||' '||id||' '||details||' '||COALESCE(${numberSql},'')),?)>0 OR ?='' ORDER BY created_at DESC,id LIMIT 200 OFFSET ?`,
        ).bind(filter,filter,page*200).all(),
        inventory(env.DB),
        env.DB.prepare(
          "SELECT COUNT(*) AS count, COALESCE(SUM(CASE WHEN kind='order' AND status NOT IN ('cancelled','returned') THEN total_ron ELSE 0 END),0) AS total, COALESCE(SUM(CASE WHEN kind='order' AND cod_status='remitted' THEN total_ron ELSE 0 END),0) AS remitted, SUM(CASE WHEN status='new' THEN 1 ELSE 0 END) AS fresh, COALESCE(SUM(CASE WHEN kind='order' AND cod_status='collected' THEN total_ron ELSE 0 END),0) AS collected FROM orders",
        ).first(),
        env.DB.prepare(
          "SELECT email, MAX(customer) AS customer, MAX(phone) AS phone, COUNT(*) AS requests FROM orders WHERE instr(lower(customer||' '||email||' '||phone),?)>0 OR ?='' GROUP BY email ORDER BY MAX(created_at) DESC,email LIMIT 200 OFFSET ?",
        ).bind(filter,filter,page*200).all(),
        commerce(env.DB,true),
      ]);
      return json({
        page,
        shop,
        orders: orders.results,
        products,
        stats,
        customers: customers.results,
        live: await salesLive(env),
        shipping: "manual",
      });
    }
    if(path.startsWith("/admin/api/shop/")&&method==="POST"){const action=path.split("/").pop();if(action==="certificate")return json({},404);const d=await body(req,action==="photo"?720000:10000);const ok=await saveCommerce(env.DB,action,d);if(ok)try{await audit(env.DB,"catalog:"+action,String(d.sku||d.key||d.code||"").slice(0,100));}catch{}return json({ok},ok?200:400);}
    if (path === "/admin/api/order" && method === "POST") {
      const d = await body(req);
      if (
        !d ||
        !validText(d.id, 36) ||
        !statuses.includes(d.status) ||
        !validText(d.notes, 2000)
      )
        return json({ error: "invalid" }, 400);
      await ensureCommerce(env.DB);
      await ensureStudio(env.DB);
      let r;try {r= await env.DB.prepare(
        "UPDATE orders SET status=?,cod_status=CASE WHEN ?='delivered' AND kind='order' THEN 'remitted' ELSE cod_status END,notes=? WHERE id=?",
      )
        .bind(d.status,d.status,d.notes,d.id)
        .run();}catch(e){if(String(e).includes("variant_stock"))return json({error:"stock"},409);throw e;}
      if(r.meta.changes===1)try{await syncDocuments(env.DB,d.id);}catch{}
      return json(
        { ok: r.meta.changes === 1 },
        r.meta.changes === 1 ? 200 : 404,
      );
    }
    if (path === "/admin/api/stock" && method === "POST") {
      const d = await body(req);
      if(!d || !(await saveInventory(env.DB,d))) return json({error:"invalid"},400);
      try{await audit(env.DB,"stock",d.sku);}catch{}return json({ok:true});

    }
    return json({}, 404);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}





