export const modelIds = Object.freeze(["air","core","pro","signature","bespoke"]);
export const modelPrices = Object.freeze([69,99,149,249,null]);
export const finishes = Object.freeze(["CARBON","ORIGINAL","GRANITE"]);
export const hardwareFinishes = Object.freeze(["BRONZE","NICKEL","STEEL"]);
export const personalisations = Object.freeze(["COLOUR","PATTERN","SIGNATURE","CONTRAST","EDGE","RELIEF"]);
export const techOptions = i => i===2 || i===3 ? ["NFC","RFID"] : [];
export const constructionOptions = i => i===0 || i===1 ? ["SLIM","SOLID"] : ["SOLID"];
export function defaults(i) {
  return {construction:constructionOptions(i)[0],finish:"ORIGINAL",hardware:"STEEL",technology:techOptions(i)[0] || null,custom:[]};
}
export function normalizeLine(raw) {
  if(!raw || typeof raw!=="object" || Array.isArray(raw))return null;
  const i=modelIds.indexOf(raw.model);
  if(i<0||i>3||!Number.isInteger(raw.quantity)||raw.quantity<1||raw.quantity>10)return null;
  if(!constructionOptions(i).includes(raw.construction)||!finishes.includes(raw.finish)||!hardwareFinishes.includes(raw.hardware))return null;
  const tech=techOptions(i);
  if(tech.length ? !tech.includes(raw.technology) : raw.technology!==null)return null;
  if(!Array.isArray(raw.custom)||raw.custom.length>(i===3?2:0))return null;
  const custom=[];
  for(const entry of raw.custom){
    if(!entry||!personalisations.includes(entry.option)||custom.some(c=>c.option===entry.option)||typeof entry.detail!=="string"||entry.detail.length>120||!entry.detail.trim()||/[\u0000-\u001f\u007f]/.test(entry.detail))return null;
    custom.push({option:entry.option,detail:entry.detail.trim()});
  }
  custom.sort((a,b)=>personalisations.indexOf(a.option)-personalisations.indexOf(b.option));
  return {model:raw.model,quantity:raw.quantity,construction:raw.construction,finish:raw.finish,hardware:raw.hardware,technology:raw.technology,custom};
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
  return [model,config.construction,config.finish,config.hardware,config.technology||"NONE"].join("-").toLowerCase();
}
