import {ensureOrderNumbers,orderNumber} from "./order-number.mjs";
import {notifyAdmin} from "./email-alerts.mjs";
import {getSiteContent,siteMedia} from "./site-content.mjs";
import {syncDocuments} from "./documents.mjs";
import {reviewsPublic} from "./reviews.mjs";
import {collectMetric} from "./analytics.mjs";
import {searchPage} from "./seo.mjs";
import {submitReward,rewardDiscount} from "./rewards.mjs";
import {commerce,publicPhoto,discount,variantKey} from "./commerce.mjs";
import {inventory} from "./inventory.mjs";
import {studioPublic,salesLive} from "./studio.mjs";
import { admin,body } from "./admin.mjs";
import {modelIds,modelPrices,hardwareFinishes,normalizeBag,normalizeCustom,personalisations,normalizePhone} from "./public/configuration.mjs";
const countries = "ro,at,be,bg,hr,cy,cz,dk,ee,fi,fr,de,gr,hu,ie,it,lv,lt,lu,mt,nl,pl,pt,sk,si,es,se,gb,ch,no,is,li,al,ba,md,me,mk,rs,ua";
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const invalid = (error="invalid") => reply({ error }, 400);
const checkoutFailure = (error,status,extra={}) => {
  // Never log customer information, identifiers, payloads, or API credentials.
  console.warn("shield_checkout", JSON.stringify({error,...extra}));
  return reply({error},status);
};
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
  const phone = normalizePhone(body.phone);
  if (!phone) return;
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
  if(body.nfcInstructions!==undefined){if(!valid(body.nfcInstructions,0,1500)||!details.items?.some(x=>x.technology==="NFC"))return;details.nfcInstructions=body.nfcInstructions.trim();}
  if(body.observations!==undefined){if(!valid(body.observations,0,500))return;details.observations=body.observations.trim();}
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
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/admin" || url.pathname.startsWith("/admin/"))
      return admin(request, env);
    if(["/api/studio/review","/api/studio/reviews"].includes(url.pathname)){try{return await reviewsPublic(request,env.DB,body);}catch{return reply({error:"unavailable"},503);}}
    if(url.pathname.startsWith("/api/studio/")){try{return await studioPublic(request,env.DB,body,event=>notifyAdmin(env,'shield',event,ctx));}catch{return reply({error:"unavailable"},503);}}
    if(["/","/index.html","/ro","/en","/robots.txt","/sitemap.xml"].includes(url.pathname)||/^\/(ro|en)\//.test(url.pathname))return searchPage(request,env);
    if(url.pathname==="/api/site-media")return siteMedia(request,env.DB);
    if(url.pathname==="/api/site-content"&&request.method==="GET"){try{return reply(await getSiteContent(env.DB));}catch{return reply({error:"unavailable"},503);}}
    if(url.pathname==="/api/metrics")return collectMetric(request,env.DB,body);
    const live = await salesLive(env);
    if(url.pathname==="/api/rewards"){
      if(request.method==="POST"&&!live)return reply({error:"closed"},503);
      return submitReward(request,env.DB,event=>notifyAdmin(env,'shield',event,ctx));
    }
    if (url.pathname === "/api/status") return reply({ live });
    if(url.pathname==="/api/shop"&&request.method==="GET"){try{const shop=await commerce(env.DB);return reply({...shop,variants:shop.variants.map(({key,stock,hidden,mode})=>({key,available:stock>0||mode!=="in_stock",hidden,mode}))});}catch{return reply({error:"unavailable"},503);}}
    if(url.pathname==="/api/photo"&&request.method==="GET")return publicPhoto(env.DB,url.searchParams.get("key"));
    if(url.pathname==="/api/certificate")return reply({},404);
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
    if (!values) {
      if(!normalizePhone(payload?.phone))return checkoutFailure("invalid_phone",400);
      if(!valid(payload?.customer))return checkoutFailure("invalid_customer",400);
      if(!valid(payload?.email)||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email))return checkoutFailure("invalid_email",400);
      if(payload?.items!==null&&!normalizeBag(payload?.items))return checkoutFailure("invalid_configuration",400);
      return checkoutFailure("invalid",400);
    }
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
       if(code){const r=code.startsWith("SR-")?await rewardDiscount(env.DB,code,values[4]):await discount(env.DB,code);if(!r)return checkoutFailure("invalid_discount",409);percent=r.percent;}
       const reduction=Math.round(subtotal*percent/100);values[7]=subtotal-reduction;
       if(shop.settings.gift&&payload.gift===true&&payload.giftMessage!==undefined){if(!valid(payload.giftMessage,0,250))return invalid();d.giftMessage=payload.giftMessage.trim();}
       Object.assign(d,{subtotal,discount:reduction,discountCode:code,gift:shop.settings.gift&&payload.gift===true,cost:costKnown?cost:null});
       if(payload.expectedTotal!==undefined&&payload.expectedTotal!==values[7])return reply({error:"price_changed"},409);
      }
      values[6]=JSON.stringify(d);
    }catch{return checkoutFailure("catalog_unavailable",503);}
    if (values[1] === "order") {
      const d = JSON.parse(values[6]);
      try {
        const validate = async (cod) => {
          const response=await (env.PACKETA_FETCH || fetch)("https://widget.packeta.com/v6/pps/api/widget/v1/validate", {
            method:"POST", headers:{"Content-Type":"application/json","X-Language":values[2]},
            body:JSON.stringify({apiKey:env.PACKETA_WIDGET_KEY,options:{country:countries,cashOnDelivery:cod},
              point:d.carrierId?{carrierId:d.carrierId,carrierPickupPointId:d.lockerId}:{id:d.lockerId}}),
            signal:AbortSignal.timeout(6000)
          });
          if(!response.ok) {
            console.warn("shield_checkout_packeta_http",response.status);
            return null;
          }
          return response.json();
        };
        let result=await validate(true), codVerified=true;
        if(!result)return checkoutFailure("pickup_unavailable",503);
        const codes=Array.isArray(result.errors)?result.errors.map(e=>e?.code).filter(c=>typeof c==="string"&&/^[A-Za-z]{1,48}$/.test(c)):[];
        // Dispatch is manual. A geometrically valid point rejected ONLY for COD
        // can be retained as a request, with manual payment confirmation required.
        // Never bypass carrier restrictions, closure, capacity, or invalid points.
        if(result.isValid===false&&codes.length>0&&codes.every(c=>c==="NoCashOnDelivery")){
          console.warn("shield_checkout_packeta", "NoCashOnDelivery; checking point separately");
          result=await validate(false);
          codVerified=false;
        }
        if(!result)return checkoutFailure("pickup_unavailable",503);
        if(result.isValid!==true)return checkoutFailure("pickup_invalid",400,{packetaCodes:codes});
        const point=result.point,address=point?.address;
        if(!address||String(address.country||"").toLowerCase()!==d.country||
          !valid(point.name)||!valid(address.city)||
          (d.carrierId&&String(point.carrierId)!==d.carrierId))
          return checkoutFailure("pickup_mismatch",400);
        const full=[address.street,address.city,address.zip].filter(Boolean).join(", ");
        if(!valid(full,2,240))return checkoutFailure("pickup_mismatch",400);
        values[6]=JSON.stringify({...d,locker:point.name,city:address.city,lockerAddress:full,lockerVerified:true,lockerCodVerified:codVerified});
      }catch{return checkoutFailure("pickup_unavailable",503);}
    }
    try {
      await ensureOrderNumbers(env.DB);
      const result = await env.DB.prepare(
        "INSERT INTO orders (id,kind,lang,customer,email,phone,details,total_ron) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      )
        .bind(...values)
        .run();
      if (!result.success) return checkoutFailure("storage_unavailable",503);
      if (result.meta.changes === 0) {
        const match = await env.DB.prepare(
          "SELECT id FROM orders WHERE id=? AND kind=? AND lang=? AND customer=? AND email=? AND phone=? AND details=? AND total_ron IS ?",
        )
          .bind(...values)
          .first();
        if (!match) return checkoutFailure("duplicate_conflict",409);
      }
      if(result.meta.changes>0)await notifyAdmin(env,'shield',values[1],ctx);
      try{await syncDocuments(env.DB,values[0]);}catch{}
      return reply({ id: values[0], orderNumber:await orderNumber(env.DB,values[0]), total: values[7], ...(values[1]==="order"?{paymentConfirmationRequired:JSON.parse(values[6]).lockerCodVerified===false}:{}) }, 201);
    } catch(e) {
      if(String(e).includes("reward_invalid"))return reply({error:"invalid_discount"},409);
      return checkoutFailure("storage_unavailable",503);
    }
  },
};



