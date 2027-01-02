import {normalizePhone} from "./public/configuration.mjs";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
const valid=(s,min,max)=>typeof s==="string"&&s.trim().length>=min&&s.length<=max&&!s.includes("\0");
export async function ensureRequests(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS customer_requests (id TEXT PRIMARY KEY, kind TEXT NOT NULL, order_number TEXT NOT NULL, customer TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, message TEXT NOT NULL, pickup TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created TEXT DEFAULT CURRENT_TIMESTAMP)").run();
}
export async function receiveRequest(req,db,readBody,notify){
 if(req.method!=="POST"||req.headers.get("Origin")!==new URL(req.url).origin)return json({},403);
 const d=await readBody(req,10000);
 if(!d||!["withdrawal","service"].includes(d.kind)||!valid(d.customer,2,160)||!valid(d.email,3,160)||!/^\S+@\S+\.\S+$/.test(d.email)||!valid(d.orderNumber,0,80)||!valid(d.message,d.kind==="service"?2:0,2000)||!normalizePhone(d.phone)||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(d.id))return json({error:"invalid"},400);
 let p={};
 if(d.pickup!==null&&d.pickup!==undefined){const q=d.pickup;if(!q||!valid(q.id,1,100)||!valid(q.carrierId,0,100)||!valid(q.name,1,160)||!valid(q.address,2,240)||!valid(q.country,2,2))return json({error:"pickup_invalid"},400);p={id:q.id,carrierId:q.carrierId,name:q.name,address:q.address,country:q.country};}
 // A customer request is a notice only: it never changes an order or generates a shipment.
 await ensureRequests(db);
 const r=await db.prepare("INSERT INTO customer_requests(id,kind,order_number,customer,email,phone,message,pickup) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(d.id,d.kind,d.orderNumber.trim().replace(/^#/,""),d.customer.trim(),d.email.trim(),normalizePhone(d.phone),d.message.trim(),JSON.stringify(p)).run();
 if(r.meta.changes>0)await notify(d.kind);
 return json({ok:true});
}
