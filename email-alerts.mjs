// Administrative alerts only. No customer/patient data, arbitrary recipients or external API.
const sites={
 shield:{name:'EFFORTLESS CRAFT SHIELD',url:'https://effortless-craft-shield.badeateodoradrian.workers.dev/admin/',events:{order:'Comandă nouă',quote:'Cerere BESPOKE nouă',withdrawal:'Cerere de retur nouă',service:'Cerere de service nouă',feedback:'Cerere de recompensă – feedback',recycle:'Cerere de recompensă – reciclare',test:'Test notificare'}},
 dent:{name:'EFFORTLESS DENT',url:'https://effortless-dent.academiadentara.workers.dev/admin/',events:{appointment:'Programare nouă',cancellation:'Programare anulată',test:'Test notificare'}}
};
const validEmail=value=>typeof value==='string'&&value.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value);
export const emailReady=env=>Boolean(env.ADMIN_EMAIL?.send&&validEmail(env.ADMIN_EMAIL_FROM)&&validEmail(env.ADMIN_EMAIL_TO));
export async function sendAdminEmail(env,site,event){
 const config=sites[site],label=config?.events[event];
 if(!label||!emailReady(env))return {ok:false,status:'not_configured'};
 // Recipient and sender are trusted server-side configuration, never supplied by a request.
 try{
  await env.ADMIN_EMAIL.send({from:env.ADMIN_EMAIL_FROM,to:env.ADMIN_EMAIL_TO,subject:'['+config.name+'] '+label,text:label+'. Accesează panoul de administrare pentru detalii:\n'+config.url+'\n\nNotificare administrativă automată. Nu conține date de identificare ale clienților sau pacienților.'});
  return {ok:true,status:'accepted'};
 }catch{console.warn('Admin email failed',site,event);return {ok:false,status:'send_failed'};}
}
export async function notifyAdmin(env,site,event,ctx){
 if(!emailReady(env))return;
 const task=sendAdminEmail(env,site,event);
 if(typeof ctx?.waitUntil==='function'){try{ctx.waitUntil(task);return;}catch{/* fall back to awaiting the existing task */}}
 await task;
}
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex,nofollow'}});
export async function emailAdmin(request,env,db,site){
 if(request.method==='GET')return json({configured:emailReady(env),events:Object.entries(sites[site].events).filter(([key])=>key!=='test').map(([,label])=>label)});
 if(request.method!=='POST')return json({error:'Metodă neacceptată.'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Origine neautorizată.'},403);
 if(!emailReady(env))return json({error:'Configurează domeniul expeditor, destinatarul verificat și binding-ul Cloudflare înainte de test.'},409);
 try{
  // Atomic per-site test throttle. No per-visit writes.
  await db.prepare('CREATE TABLE IF NOT EXISTS admin_email_test (id INTEGER PRIMARY KEY CHECK(id=1), last_ms INTEGER NOT NULL)').run();
  const now=Date.now(),r=await db.prepare('INSERT INTO admin_email_test(id,last_ms) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET last_ms=excluded.last_ms WHERE last_ms<=?').bind(now,now-60000).run();
  if(!r.meta?.changes)return json({error:'Așteaptă un minut înainte de alt test.'},429);
  const sent=await sendAdminEmail(env,site,'test');
  return sent.ok?json({ok:true,message:'Cloudflare a acceptat mesajul de test. Verifică inbox-ul și Spam.'}):json({error:'Cloudflare nu a acceptat mesajul. Verifică domeniul, binding-ul și destinatarul.'},502);
 }catch{return json({error:'Test indisponibil momentan.'},503);}
}
export function emailPage(site){
 const name=sites[site].name;
 return '<!doctype html><html lang="ro" data-theme="'+(site==='shield'?'gold':'green')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Notificări e-mail | '+name+'</title><link rel="stylesheet" href="/resource-monitor.css?v=1"><script src="/email-alerts.js?v=1" defer></script></head><body><header><a href="/admin/">← Administrare</a><strong>'+name+'</strong></header><main><h1>Notificări e-mail</h1><p>Cloudflare Email · alerte administrative</p><div class="info"><p id="email-status" role="status">Se verifică configurația…</p><ul id="email-events"></ul><button id="email-test" type="button" disabled>Trimite e-mail de test</button><p id="email-result" role="status"></p></div><p>Notificările conțin doar tipul evenimentului și linkul către admin. Comunicarea cu clienții rămâne manuală prin WhatsApp.</p></main></body></html>';
}

