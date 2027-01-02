import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
import {defaults,modelIds,normalizeLine,photoKey} from "./public/configuration.mjs";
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
            all: () => ({results:stmt.all(...args)}),
          };
        },
        first:()=>stmt.get(),all:()=>({results:stmt.all()}),run:()=>({success:true,meta:stmt.run()}),
      };
    },
  },
};
assert.equal(normalizeLine({model:"air",quantity:1,...defaults(0),construction:"SLIM"}).construction,"FLEX");
assert.equal(normalizeLine({model:"pro",quantity:1,...defaults(2),construction:"SOLID"}).construction,"RIGID");
assert.equal(normalizeLine({model:"pro",quantity:1,...defaults(2),construction:"FLEX"}),null);
assert.equal(photoKey("air",defaults(0)),"air-flex-carbon-steel-none");
assert.equal(photoKey("pro",defaults(2)),"pro-rigid-carbon-steel-nfc");
const origin = "https://example.test";
const order = {
  id: crypto.randomUUID(),
  lang: "ro",
  customer: "Test O'Neil",
  email: "test@example.com",
  phone: "0722 000 000",
  pickup: {id:"12345",carrierId:"",name:"Locker 1",city:"Cluj-Napoca",country:"ro",address:"Test street, Cluj-Napoca"},
  items: modelIds.slice(0,4).map((model,i)=>({model,quantity:1,...defaults(i)})),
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
const configOrder=crypto.randomUUID();
const signature={model:"signature",quantity:1,...defaults(3),finish:"GRANITE",hardware:"BRONZE",technology:"RFID",custom:[{option:"EDGE"},{option:"LOGO"}]};
assert.equal((await check({id:configOrder,items:[signature]},201)).total,249);
const saved=JSON.parse(db.prepare("SELECT details FROM orders WHERE id=?").get(configOrder).details);
assert.equal(saved.items[0].hardware,"BRONZE");assert.equal(saved.items[0].technology,"RFID");assert.equal(saved.items[0].custom.length,2);assert.deepEqual(saved.items[0].custom,[{option:"EDGE"},{option:"LOGO"}]);
for(const bad of [{...signature,construction:"FLEX"},{...signature,technology:["NFC","RFID"]},{...signature,hardware:"GOLD"},{...signature,custom:[...signature.custom,{option:"RELIEF",detail:"Logo"}]},{...signature,custom:[{option:"RELIEF"}]},{...signature,model:"air"},{...signature,quantity:11}])await check({id:crypto.randomUUID(),items:[bad]},400);
await check({id:crypto.randomUUID(),items:[{...signature,quantity:6},{...signature,quantity:5}]},400);
await check({ items: order.items.map((l,i)=>i===0?{...l,quantity:2}:l) }, 409);
await check({}, 403, "https://other.example");
for (const items of [
  [0, 0, 0, 0],
  [-1, 1, 1, 1],
  [1.5, 0, 0, 0],
  [11, 1, 1, 1],
  [1],
  [1, 1, 1, 1, 1],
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
    quoteCustom: [{option:"CUTOUT"},{option:"LOGO"}],
    lang: "en",
  },
  201,
);
await check({id:crypto.randomUUID(),items:null,quoteCustom:[{option:"RELIEF"}]},400);
const quoteDetails=JSON.parse(db.prepare("SELECT details FROM orders WHERE kind='quote'").get().details);assert.deepEqual(quoteDetails.custom,[{option:"CUTOUT"},{option:"LOGO"}]);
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
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM orders").get().n,4);
env.ORDERS_ENABLED="false";
await check({},503);
console.log("Order and quote tests passed");



// Packeta COD mismatch: permit only a valid point requiring explicit manual COD confirmation.
env.ORDERS_ENABLED="true";
let calls=[];
env.PACKETA_FETCH=async(_url,req)=>{
  const {point,options}=JSON.parse(req.body);
  calls.push(options.cashOnDelivery);
  return Response.json(options.cashOnDelivery?{isValid:false,errors:[{code:"NoCashOnDelivery"}]}:{isValid:true,point:{name:"Easybox",carrierId:point.carrierId,address:{street:"Test",city:"Craiova",zip:"200000",country:"ro"}}});
};
const manualId=crypto.randomUUID();
const ext={...order.pickup,id:"ABC123",carrierId:"7455",country:"ro"};
assert.equal((await check({id:manualId,pickup:ext,phone:"0700000000"},201)).paymentConfirmationRequired,true);
assert.deepEqual(calls,[true,false]);
const manualRow=db.prepare("SELECT phone,details FROM orders WHERE id=?").get(manualId);
assert.equal(manualRow.phone,"+40700000000");
assert.equal(JSON.parse(manualRow.details).lockerCodVerified,false);
calls=[];
env.PACKETA_FETCH=async()=>{calls.push(true);return Response.json({isValid:false,errors:[{code:"PickupPointIsFull"},{code:"NoCashOnDelivery"}]});};
assert.equal((await check({id:crypto.randomUUID(),pickup:ext},400)).error,"pickup_invalid");
assert.equal(calls.length,1);
assert.equal((await check({id:crypto.randomUUID(),phone:"abc"},400)).error,"invalid_phone");
console.log("Checkout regression tests passed");
const numbers=db.prepare("SELECT seq,order_id FROM order_numbers ORDER BY seq").all();
assert.equal(numbers.length,db.prepare("SELECT COUNT(*) n FROM orders").get().n);
assert.deepEqual(numbers.map(n=>n.seq),numbers.map((_,i)=>i+1));
const requestData={kind:"withdrawal",id:crypto.randomUUID(),customer:"Local test",email:"test@example.test",phone:"0712345678",orderNumber:"#888",message:"Return test",pickup:{id:"test",carrierId:"7455",name:"Test locker",address:"Test street",country:"ro"}};
const requestCall=async(data,originHeader=origin)=>worker.fetch(new Request(origin+"/api/studio/request",{method:"POST",headers:{"Content-Type":"application/json","Origin":originHeader},body:JSON.stringify(data)}),env);
assert.equal((await requestCall(requestData)).status,200);
assert.equal((await requestCall(requestData)).status,200);
assert.equal(db.prepare("SELECT COUNT(*) n FROM customer_requests").get().n,1);
assert.equal((await requestCall({...requestData,kind:"service",message:""})).status,400);
assert.equal((await requestCall(requestData,"https://other.example")).status,403);
assert.equal((await requestCall({...requestData,id:crypto.randomUUID(),kind:"service",message:"Defect",pickup:null})).status,200);
console.log("Order numbers and customer service request tests passed");
