export async function ensureOrderNumbers(db){
  await db.prepare("CREATE TABLE IF NOT EXISTS order_numbers (seq INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL UNIQUE)").run();
  await db.prepare("INSERT INTO order_numbers(order_id) SELECT id FROM orders WHERE NOT EXISTS (SELECT 1 FROM order_numbers n WHERE n.order_id=orders.id) ORDER BY created_at,id").run();
  await db.prepare("CREATE TRIGGER IF NOT EXISTS shield_order_number AFTER INSERT ON orders BEGIN INSERT INTO order_numbers(order_id) VALUES(NEW.id); END").run();
}
export const numberSql="(SELECT '888'||CASE WHEN seq=1 THEN '' ELSE CAST(seq-1 AS TEXT) END FROM order_numbers WHERE order_id=orders.id)";
export async function orderNumber(db,id){
  const row=await db.prepare("SELECT seq FROM order_numbers WHERE order_id=?").bind(id).first();
  return row ? "888"+(row.seq===1?"":String(row.seq-1)) : null;
}
