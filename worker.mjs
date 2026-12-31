import {submitReward,rewardDiscount} from "./rewards.mjs";
import {commerce,publicPhoto,certificate,discount,variantKey} from "./commerce.mjs";
import {inventory} from "./inventory.mjs";
import {studioPublic,salesLive} from "./studio.mjs";
import { admin,body } from "./admin.mjs";
import {modelIds,modelPrices,hardwareFinishes,normalizeBag,normalizeCustom,personalisations} from "./public/configuration.mjs";
const countries = "ro,at,be,bg,hr,cy,cz,dk,ee,fi,fr,de,gr,hu,ie,it,lv,lt,lu,mt,nl,pl,pt,sk,si,es,se,gb,ch,no,is,li,al,ba,md,me,mk,rs,ua";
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
  const phone = body.phone.replace(/[ ()-]/g, "").replace(/^0(?=[67]\d{8}$)/, "+40");
  if (!/^\+[1-9]\d{6,14}$/.test(phone)) return;
  const quote = body.items === null;
  let details,
    total = null;
  if (quote) {
    const custom=normalizeCustom(body.quoteCustom??[],personalisations.length);
    if(!custom)return;
    if(body.quoteHardware!==undefined&&!hardwareFinishes.includes(body.quoteHardware))return;
    details = { model: "BESPOKE", custom, ...(body.quoteHardware?{hardware:body.quoteHardware}:{}) };
  } else {
    const {pickup:p}=body;
    const items=normalizeBag(body.items);
    if (!p || !valid(p.id,1,100) || typeof p.carrierId !== "string" || p.carrierId.length > 100 ||
      !valid(p.name) || !valid(p.city) || !valid(p.address,2,240) ||
      !countries.split(",").includes(p.country) ||
      !items) return;
    total=items.reduce((sum,l)=>sum+l.quantity*modelPrices[modelIds.indexOf(l.model)],0);
    details = {
      country:p.country, city:p.city, locker:p.name, lockerId:p.id, lockerAddress:p.address,
      carrierId:p.carrierId, lockerSource:"packeta", lockerVerified:false,
      shipping:"packeta",
      payment: "COD",
      items:items.map(l=>({...l,model:l.model.toUpperCase(),price:modelPrices[modelIds.indexOf(l.model)]})),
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
    if(url.pathname.startsWith("/api/studio/")){try{return await studioPublic(request,env.DB,body);}catch{return reply({error:"unavailable"},503);}}
    const live = await salesLive(env);
    if(url.pathname==="/api/rewards"){
      if(request.method==="POST"&&!live)return reply({error:"closed"},503);
      return submitReward(request,env.DB);
    }
    if (url.pathname === "/api/status") return reply({ live });
    if(url.pathname==="/api/shop"&&request.method==="GET"){try{const shop=await commerce(env.DB);return reply({...shop,variants:shop.variants.map(({key,stock,hidden,mode})=>({key,available:stock>0||mode!=="in_stock",hidden,mode}))});}catch{return reply({error:"unavailable"},503);}}
    if(url.pathname==="/api/photo"&&request.method==="GET")return publicPhoto(env.DB,url.searchParams.get("key"));
    if(url.pathname==="/api/certificate"&&request.method==="GET"){const result=await certificate(env.DB,url.searchParams.get("code"));return reply(result||{},result?200:404);}
    if(url.pathname==="/api/discount"&&request.method==="GET"){const code=url.searchParams.get("code");const result=code?.startsWith("SR-")?await rewardDiscount(env.DB,code):await discount(env.DB,code);return reply(result||{},result?200:404);}
    if (url.pathname === "/api/catalog") {
      if(request.method!=="GET")return reply({},405);
      try { return reply({products:(await inventory(env.DB)).map(({sku,mode})=>({sku,mode}))}); }
      catch { return reply({error:"unavailable"},503); }
    }
    if (url.pathname === "/api/locker-config") {
      const apiKey = env.PACKETA_WIDGET_KEY;
      return reply(valid(apiKey,16,16) ? { enabled:true, apiKey, countries } : { enabled:false });
    }
    if(request.method==="GET"&&url.pathname==="/robots.txt")return new Response("User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /studio\nSitemap: "+url.origin+"/sitemap.xml\n",{headers:{"Content-Type":"text/plain; charset=utf-8"}});
    if(request.method==="GET"&&url.pathname==="/sitemap.xml"){
      let visible=modelIds;try{const shop=await commerce(env.DB);visible=modelIds.filter(m=>!shop.products.find(p=>p.sku===m.toUpperCase())?.hidden);}catch{}
      const paths=["/",...["ro","en"].flatMap(l=>visible.map(m=>"/"+l+"/"+m))];
      return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>"<url><loc>"+url.origin+p+"</loc></url>").join("")+"</urlset>",{headers:{"Content-Type":"application/xml; charset=utf-8"}});
    }
    const clean=url.pathname.match(/^\/(ro|en)\/(air|core|pro|signature|bespoke)\/?$/);
    if(request.method==="GET"&&clean){
      const asset=await env.ASSETS.fetch(new Request(url.origin+"/",request));
      if(!asset.ok)return asset;
      const name="SHIELD "+clean[2].toUpperCase(),lang=clean[1];
      const canonical=url.origin+"/"+lang+"/"+clean[2];
      const data=JSON.stringify({"@context":"https://schema.org","@type":"Product",name,brand:{"@type":"Brand",name:"EFFORTLESS CRAFT"},url:canonical,description:lang==="ro"?"Portofel SHIELD, o creație EFFORTLESS CRAFT.":"SHIELD wallet, an EFFORTLESS CRAFT design."}).replaceAll("<","\\u003c");
      const html=(await asset.text()).replace('<html lang="ro">','<html lang="'+lang+'">').replace("<title>SHIELD — Effortless Craft</title>","<title>"+name+" — Effortless Craft</title><link rel=\"canonical\" href=\""+canonical+"\"><link rel=\"alternate\" hreflang=\"ro\" href=\""+url.origin+"/ro/"+clean[2]+"\"><link rel=\"alternate\" hreflang=\"en\" href=\""+url.origin+"/en/"+clean[2]+"\">");
      return new Response(html.replace("</head>","<script type=\"application/ld+json\">"+data+"</script></head>"),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache"}});
    }
    if (url.pathname !== "/api/orders") return env.ASSETS.fetch(request);
    if (!live) return reply({ error: "closed" }, 503);
    if (request.method !== "POST") return reply({}, 405);
    if (request.headers.get("Origin") !== url.origin) return reply({}, 403);
    if (
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json"
    )
      return reply({}, 415);
    if (!request.body || Number(request.headers.get("Content-Length")) > 25000)
      return invalid();
    let values, payload;
    try {
      const reader = request.body.getReader(),
        decoder = new TextDecoder();
      let data = "",
        bytes = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 25000) {
          await reader.cancel();
          return invalid();
        }
        data += decoder.decode(value, { stream: true });
      }
      payload=JSON.parse(data + decoder.decode());
      values = parse(payload);
    } catch {
      return invalid();
    }
    if (!values) return invalid();
    try{
      const shop=await commerce(env.DB,true);
      const d=JSON.parse(values[6]);
      if(values[1]==="quote"){if(shop.products.find(p=>p.sku==="BESPOKE").hidden)return invalid();}
      else{
       let subtotal=0,cost=0,costKnown=true;const counts={};
       for(const item of d.items){
        const p=shop.products.find(p=>p.sku===item.model);
        const key=variantKey(item),v=shop.variants.find(x=>x.key===key);
        counts[key]=(counts[key]||0)+item.quantity;
        if(!p||p.hidden||v?.hidden||(v&&v.mode==="in_stock"&&counts[key]>v.stock))return reply({error:"stock"},409);
        item.price=p.price;subtotal+=item.quantity*p.price;
        if(p.cost===null)costKnown=false;else cost+=item.quantity*p.cost;
       }
       let percent=0;const code=typeof payload.discount==="string"?payload.discount:"";
       if(code){const r=code.startsWith("SR-")?await rewardDiscount(env.DB,code,values[4]):await discount(env.DB,code);if(!r)return invalid();percent=r.percent;}
       const reduction=Math.round(subtotal*percent/100);values[7]=subtotal-reduction;
       Object.assign(d,{subtotal,discount:reduction,discountCode:code,gift:shop.settings.gift&&payload.gift===true,cost:costKnown?cost:null});
       if(payload.expectedTotal!==undefined&&payload.expectedTotal!==values[7])return reply({error:"price_changed"},409);
      }
      values[6]=JSON.stringify(d);
    }catch{return reply({error:"unavailable"},503);}
    if (values[1] === "order") {
      const d = JSON.parse(values[6]);
      try {
        const response = await (env.PACKETA_FETCH || fetch)("https://widget.packeta.com/v6/pps/api/widget/v1/validate", {
          method:"POST", headers:{"Content-Type":"application/json","X-Language":values[2]},
          body:JSON.stringify({apiKey:env.PACKETA_WIDGET_KEY, options:{country:countries,cashOnDelivery:true},
            point:d.carrierId ? {carrierId:d.carrierId,carrierPickupPointId:d.lockerId} : {id:d.lockerId}}),
          signal:AbortSignal.timeout(8000)
        });
        if (!response.ok) return reply({error:"pickup_unavailable"},503);
        const result = await response.json(), point = result.point, address = point?.address;
        if (result.isValid !== true || !address || address.country !== d.country ||
          !valid(point.name) || !valid(address.city) ||
          (d.carrierId && String(point.carrierId) !== d.carrierId)) return invalid();
        const full = [address.street,address.city,address.zip].filter(Boolean).join(", ");
        if (!valid(full,2,240)) return invalid();
        values[6] = JSON.stringify({...d,locker:point.name,city:address.city,lockerAddress:full,lockerVerified:true});
      } catch { return reply({error:"pickup_unavailable"},503); }
    }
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
    } catch(e) {
      if(String(e).includes("reward_invalid"))return reply({error:"invalid_discount"},409);
      return reply({ error: "unavailable" }, 503);
    }
  },
};


