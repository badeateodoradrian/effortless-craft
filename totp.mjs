// RFC 6238, 6 digits, 30-second step, Base32 secret. Optional via Cloudflare secret.
const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function decodeSecret(raw){
 if(typeof raw!=="string")return null;
 const s=raw.toUpperCase().replace(/\s/g,"").replace(/=+$/,"");
 if(!/^[A-Z2-7]{32,128}$/.test(s))return null;
 let acc=0,bits=0;const bytes=[];
 for(const c of s){acc=(acc<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;bytes.push((acc>>>bits)&255);}}
 return bytes.length>=20&&(!bits||(acc&((1<<bits)-1))===0)?new Uint8Array(bytes):null;
}
export async function codeAt(key,slot,digits=6){
 const k=await crypto.subtle.importKey("raw",key,{name:"HMAC",hash:"SHA-1"},false,["sign"]);
 const data=new ArrayBuffer(8);new DataView(data).setBigUint64(0,BigInt(slot));
 const h=new Uint8Array(await crypto.subtle.sign("HMAC",k,data)),offset=h[h.length-1]&15;
 const n=new DataView(h.buffer).getUint32(offset)&0x7fffffff;
 return String(n%10**digits).padStart(digits,"0");
}
export async function verifyTotp(db,secret,code){
 const key=decodeSecret(secret);
 if(!key||typeof code!=="string"||!/^\d{6}$/.test(code))return false;
 const now=Math.floor(Date.now()/30000);
 let valid=null;
 for(const d of [-1,0,1]){const next=await codeAt(key,now+d);let diff=0;for(let i=0;i<6;i++)diff|=code.charCodeAt(i)^next.charCodeAt(i);if(!diff)valid=now+d;}
 if(valid===null)return false;
 await db.prepare("CREATE TABLE IF NOT EXISTS admin_totp_used(slot INTEGER PRIMARY KEY)").run();
 const r=await db.prepare("INSERT INTO admin_totp_used VALUES(?) ON CONFLICT(slot) DO NOTHING").bind(valid).run();
 await db.prepare("DELETE FROM admin_totp_used WHERE slot<?").bind(now-2).run();
 return r.meta.changes===1;
}
