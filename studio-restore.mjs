import {ensureOrderNumbers} from "./order-number.mjs";
import {ensureRequests} from "./service-requests.mjs";
import {ensureSiteContent} from "./site-content.mjs";
import {ensureDocuments} from "./documents.mjs";
import {ensurePacketa} from "./packeta-ledger.mjs";
import {ensureReviews} from "./reviews.mjs";
/* Offline backup validation and restoration into a NEW SQLite database.
 * Never writes a production D1 database. Run with Node.js 24+.
 * usage: node studio-restore.mjs backup.json [new-database.sqlite]
 * With no second argument, validates in memory only. */
import {DatabaseSync} from "node:sqlite";
import {readFileSync,openSync,closeSync,unlinkSync} from "node:fs";
import {ensureCommerce} from "./commerce.mjs";
import {ensureStudio} from "./studio.mjs";
import {ensureRewards} from "./rewards.mjs";
import {ensureWorkflow} from "./workflow.mjs";
import {ensureWhatsApp} from "./whatsapp.mjs";
const allowed=["orders","order_numbers","customer_requests","products","product_availability","shop_products","shop_variants","shop_variant_modes","shop_photos","shop_settings","shop_discounts","shop_certificates","shop_stock_applied","studio_jobs","studio_job_images","studio_materials","studio_recipes","studio_passports","studio_profiles","studio_profile_controls","studio_audit","studio_withdrawals","studio_settings","studio_sales","studio_videos","reward_requests","reward_feedback","reward_destination","whatsapp_templates","whatsapp_notifications","studio_deadlines","studio_wa_days","studio_service","studio_reservations","studio_capacity","studio_reviews","studio_documents","studio_document_templates","studio_manual_documents","site_text","site_media","site_media_chunks","packeta_ledger","packeta_voids"];
const [, , source, target]=process.argv;
if(!source||target===":memory:"){console.error("Usage: node studio-restore.mjs backup.json [new-database.sqlite]");process.exit(1);}
const backup=JSON.parse(readFileSync(source,"utf8"));
if(!backup?.tables||typeof backup.tables!=="object"||Object.keys(backup.tables).some(k=>!allowed.includes(k)))throw Error("Invalid backup file/table.");
if(target)closeSync(openSync(target,"wx",0o600));
let db;
try{
 db=new DatabaseSync(target||":memory:");
 db.exec(readFileSync(new URL("./schema.sql",import.meta.url),"utf8"));
 const wrapper={prepare(sql){const stmt=db.prepare(sql);const b=(...args)=>({first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({success:true,meta:stmt.run(...args)})});return {...b(),bind:b};}};
 await ensureCommerce(wrapper);await ensureStudio(wrapper);await ensureRewards(wrapper);await ensureWhatsApp(wrapper);await ensureWorkflow(wrapper);await ensureReviews(wrapper);await ensureDocuments(wrapper);await ensureSiteContent(wrapper);await ensurePacketa(wrapper);await ensureOrderNumbers(wrapper);await ensureRequests(wrapper);
 db.exec("BEGIN; DROP TRIGGER IF EXISTS shield_order_number; DROP TRIGGER IF EXISTS reward_claim; DROP TRIGGER IF EXISTS shop_confirm_stock; DROP TRIGGER IF EXISTS studio_order_audit; DROP TRIGGER IF EXISTS studio_reservation_guard; DROP TRIGGER IF EXISTS studio_consume_material; DROP TRIGGER IF EXISTS studio_release_material;");
 for(const t of allowed){
  if(!(t in backup.tables))continue;
  const rows=backup.tables[t];if(!Array.isArray(rows))throw Error("Invalid table "+t);
  const columns=db.prepare("PRAGMA table_info("+t+")").all().map(c=>c.name);
  db.exec("DELETE FROM "+t);
  for(const row of rows){
   if(!row||Object.keys(row).length!==columns.length||columns.some(c=>!Object.hasOwn(row,c)||!["string","number","boolean"].includes(typeof row[c])&&row[c]!==null))throw Error("Invalid row in "+t);
   db.prepare("INSERT INTO "+t+" ("+columns.join(",")+") VALUES ("+columns.map(()=>"?").join(",")+")").run(...columns.map(c=>typeof row[c]==="boolean"?+row[c]:row[c]));
  }
 }
 db.exec("COMMIT");
 await ensureCommerce(wrapper);await ensureStudio(wrapper);await ensureRewards(wrapper);await ensureWhatsApp(wrapper);await ensureWorkflow(wrapper);await ensureReviews(wrapper);await ensureDocuments(wrapper);await ensureSiteContent(wrapper);await ensurePacketa(wrapper);await ensureOrderNumbers(wrapper);await ensureRequests(wrapper);
 if(db.prepare("PRAGMA integrity_check").get().integrity_check!=="ok")throw Error("SQLite integrity check failed");
 console.log("Backup verified. "+(target?"New local database created.":"No database file written.")+" Tables: "+Object.keys(backup.tables).length+". No production data changed.");
 db.close();
}catch(e){try{db?.close();}catch{}if(target)unlinkSync(target);throw e;}

