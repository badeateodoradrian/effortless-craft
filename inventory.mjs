import {modelIds,modelPrices,deliveryModes} from "./public/configuration.mjs";
const skuList=modelIds.map(x=>x.toUpperCase());
// Non-destructive migration: old products.stock remains the fallback until edited.
async function ensure(db){
  await db.prepare("CREATE TABLE IF NOT EXISTS product_availability (sku TEXT PRIMARY KEY, stock INTEGER NOT NULL CHECK(stock>=0 AND stock<=100000), mode TEXT NOT NULL CHECK(mode IN ('in_stock','made_to_order','preorder')))").run();
}
export async function inventory(db,readOnly=false){
  if(!readOnly)await ensure(db);
  const {results}=await db.prepare("SELECT p.sku, COALESCE(a.stock,p.stock) AS stock, a.mode FROM products p LEFT JOIN product_availability a ON p.sku=a.sku").all();
  return skuList.map((sku,i)=>{
    const row=results.find(r=>r.sku===sku),stock=row?.stock??0;
    let mode=deliveryModes.includes(row?.mode)?row.mode:(sku==="BESPOKE"?"preorder":stock>0?"in_stock":"made_to_order");
    if(mode==="in_stock"&&stock===0)mode=sku==="BESPOKE"?"preorder":"made_to_order";
    return {sku,stock,mode,price:modelPrices[i]};
  });
}
export async function saveInventory(db,{sku,stock,mode}){
  if(!skuList.includes(sku)||!Number.isInteger(stock)||stock<0||stock>100000||!deliveryModes.includes(mode)||(mode==="in_stock"&&stock===0))return false;
  await ensure(db);
  const result=await db.prepare("INSERT INTO product_availability(sku,stock,mode) VALUES (?,?,?) ON CONFLICT(sku) DO UPDATE SET stock=excluded.stock,mode=excluded.mode").bind(sku,stock,mode).run();
  return result.success && result.meta.changes===1;
}

