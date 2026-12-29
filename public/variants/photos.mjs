// Exact configuration photographs can be added here when available.
// Keys: model-construction-surface-hardware-technology. NONE = no technology.
export const variantPhotos = Object.freeze({});
// Original finish reference photos, shared only across CORE, PRO and SIGNATURE.
const originalFront = Object.freeze({
  BRONZE: "/variants/original/bronze.webp",
  NICKEL: "/variants/original/nickel.webp",
  STEEL: "/variants/original/steel.webp",
});
const originalInterior = "/variants/original/interior.webp";
export function originalFinishGallery(model,config){
  if(!["core","pro","signature"].includes(model)||config.finish!=="ORIGINAL"||!Object.hasOwn(originalFront,config.hardware))return null;
  return {exterior:originalFront[config.hardware],interior:originalInterior};
}
