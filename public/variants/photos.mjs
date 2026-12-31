// Exact configuration photographs can be added here when available.
// Keys: model-construction-surface-hardware-technology. NONE = no technology.
export const variantPhotos = Object.freeze({});
// Reference finish galleries shared only across CORE, PRO and SIGNATURE.
const referenceFinishes=Object.freeze({ORIGINAL:"original",CARBON:"carbon"});
const hardware=Object.freeze({BRONZE:"bronze",NICKEL:"nickel",STEEL:"steel"});
export function finishGallery(model,config){
  if(!["core","pro","signature"].includes(model)||!Object.hasOwn(referenceFinishes,config.finish)||!Object.hasOwn(hardware,config.hardware))return null;
  const dir="/variants/"+referenceFinishes[config.finish]+"/";
  return {artistic:dir+"art-"+hardware[config.hardware]+".webp",exterior:dir+hardware[config.hardware]+".webp",interior:dir+"interior.webp"};
}
