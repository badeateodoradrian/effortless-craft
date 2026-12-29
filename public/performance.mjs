export const performanceFinishes=Object.freeze(["CARBON","ORIGINAL","GRANITE"]);
export const performanceMetrics=Object.freeze([
 ["wear","Rezistență la uzură","Wear resistance"],
 ["scratch","Rezistență la zgâriere","Scratch resistance"],
 ["water","Rezistență la apă","Water resistance"],
 ["oil","Rezistență la uleiuri","Oil resistance"],
 ["solar","Rezistență la expunerea solară","Solar exposure resistance"],
 ["dimensional","Stabilitate dimensională după solicitări termice și mecanice","Dimensional stability after thermal and mechanical stress"],
 ["mechanical","Rezistență la rupere și solicitări mecanice","Tear and mechanical resistance"],
 ["care","Ușurință în întreținere","Ease of maintenance"]
]);
export function defaultPerformance(model){
 const air=String(model).toUpperCase()==="AIR";
 return Object.fromEntries(performanceFinishes.map((f,i)=>[f,{wear:[5,4,5][i],scratch:[4,3,5][i],water:5,oil:5,solar:5,dimensional:4,mechanical:air?4:5,care:5}]));
}
export function normalizePerformance(value){
 if(!value||typeof value!=="object"||Array.isArray(value))return null;
 const result={};
 for(const f of performanceFinishes){
  const group=value[f];if(!group||typeof group!=="object"||Array.isArray(group))return null;
  result[f]={};
  for(const [key] of performanceMetrics){const n=group[key];if(!Number.isInteger(n)||n<1||n>5)return null;result[f][key]=n;}
 }
 return result;
}
