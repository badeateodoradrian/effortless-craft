import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("schema.sql", "utf8"));
const env = {
  ADMIN_KEY: "Test123",
  ORDERS_ENABLED: "false",
  DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          return {
            first: () => stmt.get(...args),
            all: () => ({ results: stmt.all(...args) }),
            run: () => ({ success: true, meta: stmt.run(...args) }),
          };
        },
        first: () => stmt.get(),
        all: () => ({ results: stmt.all() }),
        run: () => ({ success: true, meta: stmt.run() }),
      };
    },
  },
};
let session = "";
const origin = "https://example.test";
async function call(
  path,
  status,
  { data, cookie = session, source = origin } = {},
) {
  const r = await worker.fetch(
    new Request(origin + path, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        Origin: source,
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    }),
    env,
  );
  assert.equal(r.status, status, path);
  return r;
}
await call("/admin/api/dashboard", 401);
await call("/admin/api/stock", 401, { data: { sku: "AIR", stock: 9 } });
await call("/admin/api/login", 403, {
  data: { key: env.ADMIN_KEY },
  source: "https://evil.example",
});
await call("/admin/api/login", 401, { data: { key: "wrong" } });
const login = await call("/admin/api/login", 200, {
  data: { key: env.ADMIN_KEY },
});
const set = login.headers.get("Set-Cookie");
assert.match(set, /Secure; HttpOnly; SameSite=Strict/);
session = set.split(";")[0];
await call("/admin/api/dashboard", 401, { cookie: session.slice(0, -1) + "z" });
let r = await call("/admin/api/dashboard", 200);
let d = await r.json();
assert.equal(d.products.length, 5);
assert.equal(d.products.find(p=>p.sku==="BESPOKE").mode,"preorder");
assert.equal(d.products.find(p=>p.sku==="AIR").mode,"made_to_order");
assert.equal(d.live, false);
assert.equal(d.stats.count, 0);
await call("/admin/api/stock", 403, {
  data: { sku: "AIR", stock: 9 },
  source: "https://evil.example",
});
for (const stock of [-1, 1.5, 100001, "5"])
  await call("/admin/api/stock", 400, { data: { sku: "AIR", stock,mode:"made_to_order" } });
await call("/admin/api/stock", 400, { data: { sku: "FALSE", stock: 3 } });
await call("/admin/api/stock", 200, { data: { sku: "AIR", stock: 7,mode:"in_stock" } });
assert.equal(
  db.prepare("SELECT stock FROM product_availability WHERE sku='AIR'").get().stock,
  7,
);
await call("/admin/api/stock",400,{data:{sku:"AIR",stock:0,mode:"in_stock"}});
await call("/admin/api/stock",400,{data:{sku:"AIR",stock:3,mode:"other"}});
for(const sku of ["CORE","PRO","SIGNATURE","BESPOKE"])await call("/admin/api/stock",200,{data:{sku,stock:0,mode:"preorder"}});
const pub=await (await call("/api/catalog",200,{cookie:""})).json();
assert.deepEqual(pub.products.find(p=>p.sku==="AIR"),{sku:"AIR",mode:"in_stock"});
assert.equal(pub.products.every(p=>!Object.hasOwn(p,"stock")),true);
await call("/admin/api/stock",200,{data:{sku:"AIR",stock:0,mode:"made_to_order"}});
assert.equal((await (await call("/api/catalog",200)).json()).products[0].mode,"made_to_order");
const id = crypto.randomUUID();
db.prepare(
  "INSERT INTO orders (id,kind,lang,customer,email,phone,details,total_ron) VALUES (?,?,?,?,?,?,?,?)",
).run(id, "order", "ro", "Test", "test@example.com", "0722000000", "{}", 69);
await call("/admin/api/order", 400, {
  data: { id, status: "shipped", cod_status: "bogus", awb: "1", notes: "" },
});
await call("/admin/api/order", 200, {
  data: {
    id,
    status: "delivered",
    cod_status: "remitted",
    awb: "TEST",
    notes: "test only",
  },
});
d = await (await call("/admin/api/dashboard", 200)).json();
assert.equal(d.stats.remitted, 69);
assert.equal(d.stats.total, 69);
assert.equal(d.customers.length, 1);
await call("/api/orders", 503, { data: {} });
assert.deepEqual(await (await call("/api/status", 200)).json(), {
  live: false,
});
const logout = await call("/admin/api/logout", 200, { data: {} });
assert.match(logout.headers.get("Set-Cookie"), /Max-Age=0/);
env.ADMIN_KEY = "";
await call("/admin/api/dashboard", 503);
const salt = "0123456789abcdef0123456789abcdef";
const { pbkdf2Sync, randomBytes } = await import("node:crypto");
db.prepare("INSERT INTO admin_credentials VALUES (1,?,?,?)").run(salt, pbkdf2Sync("Test123", salt, 100000, 32, "sha256").toString("hex"), randomBytes(32).toString("hex"));
await call("/admin/api/dashboard", 401, {cookie:""});
const fallbackLogin = await call("/admin/api/login", 200, { data: { key: "Test123" }, cookie:"" });
await call("/admin/api/dashboard", 200, {cookie:fallbackLogin.headers.get("Set-Cookie").split(";")[0]});
env.ADMIN_KEY = "Test123";
await call("/admin/api/dashboard", 401, {cookie:fallbackLogin.headers.get("Set-Cookie").split(";")[0]});
db.exec("DELETE FROM admin_attempts");
for (let n = 0; n < 12; n++)
  await call("/admin/api/login", 401, { data: { key: "wrong" }, cookie: "" });
await call("/admin/api/login", 429, { data: { key: "wrong" }, cookie: "" });
console.log("Admin security, stock, order, customer and refund tests passed.");
