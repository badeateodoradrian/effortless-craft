import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("schema.sql", "utf8"));
const env = {
  ORDERS_ENABLED: "true",
  PACKETA_WIDGET_KEY: "0123456789abcdef",
  PACKETA_FETCH: async (_url, req) => {const {point} = JSON.parse(req.body); return Response.json({isValid:true,point:{name:"Locker 1",carrierId:point.carrierId,address:{street:"Test street",city:"Cluj-Napoca",zip:"400000",country:point.carrierId ? "pl" : "ro"}}});},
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
  pickup: {id:"12345",carrierId:"",name:"Locker 1",city:"Cluj-Napoca",country:"ro",address:"Test street, Cluj-Napoca"},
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
await check({ items: [2,1,1,1] }, 409);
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
  "pickup",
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
await check({id:lockerOrderId, phone:"+48600111222",pickup:{...order.pickup,id:"ABC123",carrierId:"3060",country:"pl"}},201);
const savedLocker=JSON.parse(db.prepare("SELECT details FROM orders WHERE id=?").get(lockerOrderId).details);
assert.equal(savedLocker.lockerId,"ABC123");
assert.equal(savedLocker.carrierId,"3060");
assert.equal(savedLocker.country,"pl");
assert.equal(savedLocker.lockerVerified,true);
for (const pickup of [null, {...order.pickup,id:""}, {...order.pickup,country:"us"}, {...order.pickup,carrierId:123}]) await check({id:crypto.randomUUID(),pickup},400);
assert.equal((await (await worker.fetch(new Request(origin+"/api/locker-config"),env)).json()).enabled,true);
assert.deepEqual(await (await worker.fetch(new Request(origin+"/api/locker-config"),{})).json(),{enabled:false});
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM orders").get().n,3);
env.ORDERS_ENABLED="false";
await check({},503);
console.log("Order and quote tests passed");
