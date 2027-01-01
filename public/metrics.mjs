// Optional measurement. A preference is stored, never a visitor or session identifier.
export function setupMetrics({language,model,privacy}){
 const key="shield-analytics-choice-v1",seen=new Set();
 let consent="";try{consent=localStorage.getItem(key)||"";}catch{}
 const en=language==="en",t=(ro,english)=>en?english:ro;
 function source(){
  try{const source=new URL(location.href).searchParams.get("utm_source")?.toLowerCase();if(["google","bing"].includes(source))return source;if(["facebook","instagram","tiktok","linkedin","pinterest","youtube","meta"].includes(source))return "social";if(source)return "campaign";}catch{}
  try{const u=new URL(document.referrer);if(u.origin===location.origin)return "internal";
   const h=u.hostname.toLowerCase();if(/(^|\.)google\.[a-z.]+$/.test(h))return "google";
   if(/(^|\.)bing\.com$/.test(h))return "bing";
   if(/(^|\.)(instagram\.com|facebook\.com|tiktok\.com|linkedin\.com|pinterest\.com|youtube\.com|youtu\.be|x\.com|twitter\.com)$/.test(h))return "social";
   return "other";
  }catch{return "direct";}
 }
 function metric(event,selected=model,value=""){
  if(consent!=="yes")return;
  const id=[event,selected,value].join("|");if(seen.has(id))return;seen.add(id);
  fetch("/api/metrics",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event,model:selected,value,lang:language}),keepalive:true,credentials:"omit",referrerPolicy:"no-referrer"}).catch(()=>{});
 }
 function preferences(){
  document.querySelector("#analytics-choice")?.remove();
  const box=document.createElement("aside");box.id="analytics-choice";box.setAttribute("aria-label",t("Preferințe statistici","Analytics preferences"));
  box.innerHTML='<p>'+t("Permiți statistici opționale despre utilizarea magazinului? Nu folosim identificatori de vizitator sau publicitate.","Allow optional store usage statistics? We use no visitor identifiers or advertising.")+' <a href="'+privacy+'">'+t("Confidențialitate","Privacy")+'</a></p><div><button type="button" data-choice="no">'+t("Refuz","Decline")+'</button><button type="button" data-choice="yes">'+t("Accept","Allow")+'</button></div>';
  document.body.append(box);
  box.addEventListener("click",e=>{const b=e.target.closest("[data-choice]");if(!b)return;consent=b.dataset.choice;try{localStorage.setItem(key,consent);}catch{}box.remove();if(consent==="yes")metric("view",model,source());});
 }
 document.addEventListener("click",e=>{if(e.target.closest("[data-action=analytics-preferences]"))preferences();});
 if(consent==="yes")metric("view",model,source());
 else if(!consent)preferences();
 return metric;
}
