import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("schema.sql", "utf8"));
const env = {
  ORDERS_ENABLED: "true",
  DB: {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind(...args) {
          return {
            run: () => ({ success: true, meta: stmt.run(...args) }),
            first: () => stmt.get(...args),
          };
        },
      };
    },
  },
};
const origin = "https://example.test";
const order = {
  id: crypto.randomUUID(),
  lang: "ro",
  customer: "Test O'Neil",
  email: "test@example.com",
  phone: "0722 000 000",
  county: "Cluj",
  city: "Cluj-Napoca",
  locker: "Locker 1",
  items: [1, 1, 1, 1],
  total: 1,
};
async function check(patch, status, source = origin) {
  const r = await worker.fetch(
    new Request(origin + "/api/orders", {
      method: "POST",
      headers: { Origin: source, "Content-Type": "application/json" },
      body: JSON.stringify({ ...order, ...patch }),
    }),
    env,
  );
  assert.equal(r.status, status);
  return r.json();
}
assert.equal((await check({}, 201)).total, 566);
await check({}, 201);
await check({ city: "Other" }, 409);
await check({}, 403, "https://other.example");
for (const items of [
  [0, 0, 0, 0],
  [-1, 1, 1, 1],
  [1.5, 0, 0, 0],
  [11, 1, 1, 1],
  [1],
  [1, 1, 1, 1, 1],
  null,
])
  await check({ items }, 400);
for (const key of [
  "phone",
  "email",
  "id",
  "customer",
  "locker",
  "city",
  "county",
  "lang",
])
  await check({ [key]: " " }, 400);
await check({ customer: "X".repeat(11000) }, 400);
await check(
  {
    id: crypto.randomUUID(),
    items: null,
    details: "Personalizare negru",
    lang: "en",
  },
  201,
);
const lockerOrderId = crypto.randomUUID();
await check({ id: lockerOrderId, lockerId: 12345, lockerAddress: "Test address" }, 201);
const savedLocker = JSON.parse(db.prepare("SELECT details FROM orders WHERE id=?").get(lockerOrderId).details);
assert.equal(savedLocker.lockerId, 12345);
assert.equal(savedLocker.lockerAddress, "Test address");
assert.equal(savedLocker.lockerVerified, false);
for (const lockerId of [0, -1, 1.1, "123", null, Number.MAX_SAFE_INTEGER+1]) await check({id:crypto.randomUUID(), lockerId, lockerAddress:"Test address"},400);
await check({id:crypto.randomUUID(), lockerId: 123},400);
await check({id:crypto.randomUUID(), lockerAddress: "Test address"},400);
assert.deepEqual(await (await worker.fetch(new Request(origin+"/api/locker-config"), env)).json(), {enabled:false});
env.SAMEDAY_LOCKER_CLIENT_ID="test-client"; env.SAMEDAY_LOCKER_API_USERNAME="test-username";
assert.deepEqual(await (await worker.fetch(new Request(origin+"/api/locker-config"), env)).json(), {enabled:true, clientId:"test-client",apiUsername:"test-username"});
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM orders").get().n, 3);
env.ORDERS_ENABLED = "false";
await check({}, 503);
console.log("Order and quote tests passed");
