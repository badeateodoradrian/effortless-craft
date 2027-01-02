export const modelIds = Object.freeze(["air","core","pro","signature","bespoke"]);
export const modelPrices = Object.freeze([69,99,149,249,null]);
export const finishes = Object.freeze(["CARBON","ORIGINAL","GRANITE"]);
export const hardwareFinishes = Object.freeze(["STEEL","NICKEL","BRONZE"]);
export const personalisations = Object.freeze(["COLOUR","PATTERN","SIGNATURE","CONTRAST","EDGE","CUTOUT","LOGO"]);
export const deliveryModes = Object.freeze(["in_stock","made_to_order","preorder"]);
export const techOptions = i => i===2 || i===3 ? ["NFC","RFID"] : [];
export const constructionOptions = i => i===0 || i===1 ? ["FLEX","RIGID"] : ["RIGID"];
// Accept legacy variant identifiers from saved carts, but always store the new names.
export const normalizeConstruction = value => value==="SLIM"?"FLEX":value==="SOLID"?"RIGID":value;
export function defaults(i) {
  return {construction:constructionOptions(i)[0],finish:"CARBON",hardware:"STEEL",technology:techOptions(i)[0] || null,custom:[]};
}
export function normalizeCustom(raw,max){
  if(!Array.isArray(raw)||raw.length>max)return null;
  const custom=[];
  for(const entry of raw){
    if(!entry||!personalisations.includes(entry.option)||custom.some(c=>c.option===entry.option))return null;
    custom.push({option:entry.option});
  }
  custom.sort((a,b)=>personalisations.indexOf(a.option)-personalisations.indexOf(b.option));
  return custom;
}
export function normalizeLine(raw) {
  if(!raw || typeof raw!=="object" || Array.isArray(raw))return null;
  const i=modelIds.indexOf(raw.model);
  if(i<0||i>3||!Number.isInteger(raw.quantity)||raw.quantity<1||raw.quantity>10)return null;
  const construction=normalizeConstruction(raw.construction);
  if(!constructionOptions(i).includes(construction)||!finishes.includes(raw.finish)||!hardwareFinishes.includes(raw.hardware))return null;
  const tech=techOptions(i);
  if(tech.length ? !tech.includes(raw.technology) : raw.technology!==null)return null;
  const custom=normalizeCustom(raw.custom,i===3?2:0);
  if(!custom)return null;
  return {model:raw.model,quantity:raw.quantity,construction,finish:raw.finish,hardware:raw.hardware,technology:raw.technology,custom};
}
export function normalizeBag(raw){
  if(!Array.isArray(raw)||!raw.length||raw.length>40)return null;
  const lines=raw.map(normalizeLine);
  if(lines.some(x=>!x))return null;
  const totals=[0,0,0,0];
  for(const l of lines){const i=modelIds.indexOf(l.model); totals[i]+=l.quantity;if(totals[i]>10)return null;}
  return lines;
}
export function lineKey(line){
  return JSON.stringify([line.model,line.construction,line.finish,line.hardware,line.technology,line.custom]);
}
export function photoKey(model,config){
  return [model,normalizeConstruction(config.construction),config.finish,config.hardware,config.technology||"NONE"].join("-").toLowerCase();
}



// Romanian national numbers and international numbers share one normalizer.
export function normalizePhone(value) {
  if(typeof value !== "string" || value.length > 40) return null;
  let phone=value.trim().replace(/[\s().-]/g,"").replace(/^00/,"+");
  phone=phone.replace(/^0(?=[67]\d{8}$)/,"+40").replace(/^\+400(?=[67]\d{8}$)/,"+40");
  if(/^\+40/.test(phone) && !/^\+40[1-9]\d{8}$/.test(phone)) return null;
  return /^\+[1-9]\d{6,14}$/.test(phone)?phone:null;
}
