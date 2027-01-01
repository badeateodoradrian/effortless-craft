import {modelIds,finishes,hardwareFinishes,constructionOptions,techOptions,personalisations} from "./public/configuration.mjs";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});
const models=["home",...modelIds];
const sources=["direct","google","bing","social","internal","other","campaign"];
const allEvents=["view","finish","hardware","construction","technology","custom","add","checkout","quote","complete","checkout_error","pickup_error"];
export function validMetric(d){
 if(!d||!models.includes(d.model)||!allEvents.includes(d.event)||!["ro","en"].includes(d.lang))return false;
 const i=modelIds.indexOf(d.model);
 if(d.event==="view")return sources.includes(d.value);
 if(["complete","checkout_error","pickup_error"].includes(d.event))return (d.model==="home"||d.event==="complete"&&d.model==="bespoke")&&d.value==="";
 if(d.event==="checkout")return d.model==="home"&&d.value==="";
 if(i<0)return false;
 return ({
 finish:i<4&&finishes.includes(d.value),
 hardware:hardwareFinishes.includes(d.value),
 construction:i<4&&constructionOptions(i).includes(d.value),
 technology:techOptions(i).includes(d.value),
 custom:i>=3&&personalisations.includes(d.value),
 add:i<4&&d.value==="",
 quote:i===4&&d.value===""
 })[d.event]===true;
}
async function ensure(db){
 await db.prepare("CREATE TABLE IF NOT EXISTS shield_metrics (day TEXT NOT NULL, event TEXT NOT NULL, model TEXT NOT NULL, value TEXT NOT NULL, lang TEXT NOT NULL, country TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,event,model,value,lang,country))").run();
}
export async function collectMetric(req,db,body){
 if(req.method!=="POST")return json({},405);
 const url=new URL(req.url);
 if(req.headers.get("Origin")!==url.origin||req.headers.get("Sec-Fetch-Site")==="cross-site")return json({},403);
 if(req.headers.get("Content-Type")?.split(";")[0]!=="application/json")return json({},415);
 const d=await body(req,512);
 if(!validMetric(d))return json({},400);
 // Country is coarse, obtained from the edge. Never persist IPs, cookies, IDs, URLs or form inputs.
 const country=/^[A-Z]{2}$/.test(req.cf?.country||"")?req.cf.country:"XX";
 try{
  await ensure(db);
  await db.prepare("INSERT INTO shield_metrics(day,event,model,value,lang,country,count) VALUES(date('now'),?,?,?,?,?,1) ON CONFLICT(day,event,model,value,lang,country) DO UPDATE SET count=min(count+1,100000)").bind(d.event,d.model,d.value,d.lang,country).run();
  return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
 }catch{return json({},503);}
}
export async function metricsSummary(db,days){
 await ensure(db);
 // Remove aggregates outside the reporting period once viewed by the administrator.
 await db.prepare("DELETE FROM shield_metrics WHERE day<date('now','-365 days')").run();
 const since="-"+(days-1)+" days";
 const read=async(sql)=>(await db.prepare(sql).bind(since).all()).results;
 const [models,options,sources,countries,daily,language]=await Promise.all([
 read("SELECT model,event,SUM(count) count FROM shield_metrics WHERE day>=date('now',?) AND event IN('view','add','checkout','quote','complete','checkout_error','pickup_error') GROUP BY model,event"),
 read("SELECT model,event,value,SUM(count) count FROM shield_metrics WHERE day>=date('now',?) AND event IN('finish','hardware','construction','technology','custom') GROUP BY model,event,value ORDER BY count DESC"),
 read("SELECT value,SUM(count) count FROM shield_metrics WHERE day>=date('now',?) AND event='view' GROUP BY value ORDER BY count DESC"),
 read("SELECT country,SUM(count) count FROM shield_metrics WHERE day>=date('now',?) AND event='view' GROUP BY country ORDER BY count DESC LIMIT 50"),
 read("SELECT day,SUM(count) count FROM shield_metrics WHERE day>=date('now',?) AND event='view' GROUP BY day ORDER BY day"),
 read("SELECT lang,SUM(count) count FROM shield_metrics WHERE day>=date('now',?) AND event='view' GROUP BY lang")
 ]);
 const sales=await read("SELECT upper(json_extract(i.value,'$.model')) AS sku,SUM(CAST(json_extract(i.value,'$.quantity') AS INTEGER)) AS units,SUM(CAST(json_extract(i.value,'$.quantity') AS INTEGER)*CAST(json_extract(i.value,'$.price') AS REAL)) AS gross FROM orders o,json_each(o.details,'$.items') i WHERE o.kind='order' AND o.status NOT IN ('cancelled','returned') AND o.created_at>=date('now',?) GROUP BY sku");
 return {models,options,sources,countries,daily,language,days,sales};
}
