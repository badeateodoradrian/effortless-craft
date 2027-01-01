// Stable keys for translation pairs; no full legal/editor catalogue in the storefront bundle.
export function copyKey(ro,en){
 const s=JSON.stringify([ro,en]);let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519);}
 return "copy-"+(a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0");
}
export const contentValue=(map,key,lang,fallback)=>typeof map?.[key]?.[lang]==="string"?map[key][lang]:fallback;
export const mediaUrl=(media,slot,fallback="")=>media?.[slot]?"/api/site-media?slot="+encodeURIComponent(slot)+"&v="+encodeURIComponent(media[slot].version):fallback;
