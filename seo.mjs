import {mediaUrl} from "./public/content-runtime.mjs";
import {storefront} from "./public/app.js";
import {storePath,pageCopy} from "./public/search-copy.mjs";
import {modelIds,defaults} from "./public/configuration.mjs";
import {finishGallery} from "./public/variants/photos.mjs";
import {commerce} from "./commerce.mjs";
import {inventory} from "./inventory.mjs";

const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const serialize=d=>JSON.stringify(d).replaceAll("<","\\u003c");
const langs=["ro","en"];
const fail=(code,lang)=>new Response(lang==="en"?(code===404?"Page not found":"Temporarily unavailable"):(code===404?"Pagina nu a fost găsită":"Temporar indisponibil"),{status:code,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store",...(code===503?{"Retry-After":"120"}:{"X-Robots-Tag":"noindex"})}});
const reply=(body,type,method)=>new Response(method==="HEAD"?null:body,{headers:{"Content-Type":type+"; charset=utf-8","Cache-Control":"public, max-age=300"}});
export async function searchPage(request,env){
 const {origin,pathname,search}=new URL(request.url),method=request.method;
 if(!["GET","HEAD"].includes(method))return new Response(null,{status:405,headers:{Allow:"GET, HEAD"}});
 if(pathname==="/robots.txt")return reply("User-agent: *\nDisallow: /admin/\nDisallow: /api/studio/\nDisallow: /api/orders\nDisallow: /api/metrics\nDisallow: /api/rewards\nDisallow: /api/discount\nDisallow: /api/certificate\nSitemap: "+origin+"/sitemap.xml\n","text/plain",method);
 const lang=pathname.startsWith("/en")?"en":"ro";
 const match=pathname.match(/^\/(ro|en)\/([a-z]+)\/?$/);
 const id=match?.[2]||"";
 if(!["/","/index.html","/ro","/ro/","/en","/en/","/sitemap.xml"].includes(pathname)&&(!match||!modelIds.includes(id)))return fail(404,lang);
 const canonical=origin+storePath(lang,id);
 if(pathname!=="/sitemap.xml"&&origin+pathname!==canonical)return Response.redirect(canonical+search,301);
 try{
  const catalog=await commerce(env.DB,false,true).catch(e=>{if(String(e).includes("no such table"))return commerce(env.DB);throw e;});
  const items=catalog.products.filter(p=>!p.hidden);
  const visible=items.map(p=>p.sku.toLowerCase());
  if(pathname==="/sitemap.xml"){
   const urls=["",...visible].flatMap(model=>langs.map(l=>origin+storePath(l,model)));
   return reply('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>"<url><loc>"+escape(u)+"</loc></url>").join("")+"</urlset>","application/xml",method);
  }
  if(id&&!visible.includes(id))return fail(404,lang);
  const [asset,stock]=await Promise.all([env.ASSETS.fetch(new Request(origin+"/")),inventory(env.DB,true)]);
  if(!asset.ok)return fail(503,lang);
  const availability=Object.fromEntries(stock.map(p=>[p.sku.toLowerCase(),p.mode]));
  const shop={...catalog,variants:catalog.variants.map(({key,stock,hidden,mode})=>({key,available:stock>0||mode!=="in_stock",hidden,mode}))};
  const product=items.find(p=>p.sku.toLowerCase()===id);
  const {title,description}=pageCopy(lang,id,product,catalog.content?.text);
  const label=lang==="en"?"SHIELD wallets":"Portofele SHIELD";
  const name=product?"SHIELD "+product.sku:label;
  const gallery=product&&finishGallery(id,defaults(modelIds.indexOf(id)));
  const override=product&&product.sku+"-CARBON-STEEL-exterior";
  const image=override&&shop.photos.includes(override)?"/api/photo?key="+override:gallery?.exterior;
  const preview=origin+(image||(id?"/brand/logo-gold.webp":mediaUrl(catalog.content?.media,"hero","/presentation/overview.webp")));
  const brand={"@type":"Brand",name:"EFFORTLESS CRAFT"};
  const graph=[{"@type":"WebSite","@id":origin+"/#website",url:origin+"/",name:"Effortless Craft",inLanguage:langs}];
  if(product){
   const item={"@type":"Product",name,url:canonical,description,brand,model:product.sku,category:lang==="en"?"Wallets":"Portofele"};
   if(image)item.image=[origin+image];
   // Sales are paused. Do not promise availability, invent reviews or publish a zero-price quote.
   graph.push(item,{"@type":"BreadcrumbList",itemListElement:[
    {"@type":"ListItem",position:1,name:label,item:origin+storePath(lang)},
    {"@type":"ListItem",position:2,name,item:canonical}
   ]});
  }else graph.push({"@type":"ItemList",name:label,itemListElement:visible.map((m,i)=>({"@type":"ListItem",position:i+1,name:"SHIELD "+m.toUpperCase(),url:origin+storePath(lang,m)}))});
  const metadata=`<title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}">
    <meta name="robots" content="index,follow,max-image-preview:large">
    <link rel="canonical" href="${canonical}">
    ${[...langs,"x-default"].map(l=>`<link rel="alternate" hreflang="${l}" href="${origin+storePath(l==="x-default"?"ro":l,id)}">`).join("\n    ")}
    <meta property="og:type" content="${id?"product":"website"}">
    <meta property="og:site_name" content="Effortless Craft">
    <meta property="og:locale" content="${lang==="ro"?"ro_RO":"en_GB"}">
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:image" content="${escape(preview)}">
    <meta name="twitter:card" content="${image||!id?"summary_large_image":"summary"}">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(description)}">
    <meta name="twitter:image" content="${escape(preview)}">
    <script type="application/ld+json">${serialize({"@context":"https://schema.org","@graph":graph})}</script>`;
  const markup=storefront({lang,id,shop,availability});
  const boot={shop:{...shop,products:shop.products.map(p=>p.hidden?{sku:p.sku,hidden:true}:p)},availability};
  const html=(await asset.text()).replace('<html lang="ro">','<html lang="'+lang+'">')
   .replace(/<meta\s+name="description"[^>]*>/,"").replace(/<title>[^<]*<\/title>/,()=>metadata)
   .replace('<div id="site"></div>',()=>'<div id="site">'+markup+'</div><script type="application/json" id="store-data">'+serialize(boot)+'</script>');
  const headers=new Headers(asset.headers);
  for(const key of ["etag","last-modified","content-length","content-encoding","content-range"])headers.delete(key);
  headers.set("Content-Type","text/html; charset=utf-8");
  headers.set("Cache-Control","no-cache");
  return new Response(method==="HEAD"?null:html,{headers});
 }catch{return fail(503,lang);}
}
