// Read-only monitoring. Never count application traffic by writing a D1 row per request.
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});
export const limits={
 requests:100000,reads:5000000,writes:100000,db:500000000,storage:5000000000,databases:10,
 actions:2000,artifacts:500000000,cache:10000000000,repo:1000000000
};
const finite=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const point=(value,source,at)=>({value:finite(value)?value:null,source,at});
const config={
 shield:{name:'EFFORTLESS CRAFT SHIELD',worker:'effortless-craft-shield',repo:'badeateodoradrian/effortless-craft',publicRepo:true,org:false,repoKb:6199,snapshot:'2027-01-01',theme:'gold'},
 dent:{name:'EFFORTLESS DENT',worker:'effortless-dent',repo:'Academia-Dentara/effortless-dent',publicRepo:false,org:true,repoKb:1539,snapshot:'2027-01-01',theme:'green'}
};
export function periods(now=new Date()){
 const day=now.toISOString().slice(0,10),month=day.slice(0,7);return {day,month,start:day+'T00:00:00Z',end:now.toISOString()};
}
const manualKeys={requests:'day',reads:'day',writes:'day',storage:'all',databases:'all',actions:'month',artifacts:'all',cache:'all'};
async function getManual(db){
 try{const row=await db.prepare("SELECT value FROM resource_monitor WHERE id=1").first();return row?JSON.parse(row.value):{};}catch{return {};}
}
export function normalizeManual(data,old,now=new Date()){
 const p=periods(now),next={...old};
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 for(const [key,value] of Object.entries(data)){
  if(!Object.hasOwn(manualKeys,key))return null;
  if(value===null){delete next[key];continue;}
  if(!finite(value)||value>1e15)return null;
  const period=manualKeys[key];next[key]={value,at:now.toISOString(),period:period==='day'?p.day:period==='month'?p.month:'all'};
 }return next;
}
export function manualCurrent(data,key,now=new Date()){
 const item=data[key],p=periods(now),period=manualKeys[key];
 if(!item||!finite(item.value)||!item.at)return null;
 const matches=period==='day'?item.period===p.day:period==='month'?item.period===p.month:true;
 return matches?point(item.value,'Introdus manual din panoul furnizorului',item.at):null;
}
class ProviderError extends Error{constructor(code){super(code);this.code=code;}}
const safeError=e=>e instanceof ProviderError?e.code:'invalid_response';
const diagnostics=(names,settled)=>Object.fromEntries(names.map((name,i)=>[name,settled[i].status==='fulfilled'?'ok':safeError(settled[i].reason)]));
async function requestJson(url,options={},fetcher=fetch){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
 try{
  let res;
  try{res=await fetcher(url,{...options,signal:controller.signal,redirect:'manual'});}
  catch{throw new ProviderError(controller.signal.aborted?'timeout':'network_error');}
  if(!res.ok)throw new ProviderError('HTTP '+res.status);
  try{return await res.json();}catch{throw new ProviderError('invalid_response');}
 }finally{clearTimeout(timeout);}
}
export async function cloudflareMetrics(env,now,fetcher=fetch){
 const result={};const token=env.RESOURCE_CF_TOKEN,account=env.RESOURCE_CF_ACCOUNT;
 if(!token||!(/^[a-f0-9]{32}$/i.test(account||'')))return {points:result,status:'not_configured'};
 const {start,end}=periods(now),at=now.toISOString();
 const graph=async (query,variables)=>{
  const r=await requestJson('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{accountTag:account,...variables}})},fetcher);
  if(r.errors?.length)throw new ProviderError('graphql_error');
  if(!r.data?.viewer?.accounts?.[0])throw new ProviderError('account_not_available');
  return r.data.viewer.accounts[0];
 };
 const workerQuery='query($accountTag:string!,$start:Time!,$end:Time!){viewer{accounts(filter:{accountTag:$accountTag}){workersInvocationsAdaptive(limit:1,filter:{datetime_geq:$start,datetime_leq:$end}){sum{requests errors}}}}}';
 const d1Query='query($accountTag:string!,$day:Date!){viewer{accounts(filter:{accountTag:$accountTag}){d1AnalyticsAdaptiveGroups(limit:1,filter:{date_geq:$day,date_leq:$day}){sum{rowsRead rowsWritten}}}}}';
 const tasks=[
  (async()=>{const r=await graph(workerQuery,{start,end});const rows=r.workersInvocationsAdaptive;if(!Array.isArray(rows))throw Error();const v=rows.length?rows[0].sum?.requests:0;if(!finite(v))throw new ProviderError('invalid_response');result.requests=point(v,'Cloudflare Analytics · cont',at);})(),
  (async()=>{const r=await graph(d1Query,{day:periods(now).day});const rows=r.d1AnalyticsAdaptiveGroups;if(!Array.isArray(rows))throw Error();const v=rows.length?rows[0].sum:{rowsRead:0,rowsWritten:0};if(!finite(v?.rowsRead)||!finite(v?.rowsWritten))throw new ProviderError('invalid_response');result.reads=point(v.rowsRead,'Cloudflare Analytics · cont',at);result.writes=point(v.rowsWritten,'Cloudflare Analytics · cont',at);})(),
  (async()=>{const headers={Authorization:'Bearer '+token};let dbs=[],page=1;
   while(page<=5){const r=await requestJson('https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database?per_page=100&page='+page,{headers},fetcher);
    if(!r.success||!Array.isArray(r.result))throw Error();dbs.push(...r.result);
    const total=r.result_info?.total_count;if(finite(total)){result.databases=point(total,'Cloudflare D1 API · cont',at);if(dbs.length>=total)break;}
    else if(r.result.length<100){result.databases=point(dbs.length,'Cloudflare D1 API · cont',at);break;}page++;
   }
   if(result.databases?.value===dbs.length&&dbs.every(d=>finite(d.file_size)))result.storage=point(dbs.reduce((s,d)=>s+d.file_size,0),'Cloudflare D1 API · cont',at);
  })()
 ];
 const settled=await Promise.allSettled(tasks);return {points:result,diagnostics:diagnostics(['Workers','D1 Analytics','D1 metadata'],settled),status:settled.every(x=>x.status==='fulfilled')?'connected':Object.keys(result).length?'partial':'unavailable'};
}
export async function githubMetrics(env,cfg,now,fetcher=fetch){
 const at=now.toISOString(),token=env.RESOURCE_GH_TOKEN,result={repo:point(cfg.repoKb*1024,'GitHub · instantaneu verificat',cfg.snapshot)};
 if(!cfg.publicRepo&&!token)return {points:result,status:'not_configured'};
 const headers={Accept:'application/vnd.github+json','User-Agent':'Effortless-Resource-Monitor','X-GitHub-Api-Version':'2022-11-28'};
 if(token)headers.Authorization='Bearer '+token;
 const api=path=>requestJson('https://api.github.com/repos/'+cfg.repo+path,{headers},fetcher);
 const tasks=[
  (async()=>{const r=await api('');if(finite(r.size))result.repo=point(r.size*1024,'GitHub REST · repository',at);})(),
  (async()=>{const r=await api('/actions/cache/usage');if(finite(r.active_caches_size_in_bytes))result.cache=point(r.active_caches_size_in_bytes,'GitHub REST · cache repository',at);})(),
  (async()=>{const r=await api('/actions/artifacts?per_page=100');if(Array.isArray(r.artifacts)&&finite(r.total_count)&&r.total_count<=r.artifacts.length&&r.artifacts.every(x=>finite(x.size_in_bytes)))result.repoArtifacts=point(r.artifacts.filter(x=>!x.expired).reduce((s,x)=>s+x.size_in_bytes,0),'GitHub REST · artefacte repository',at);})(),
  (async()=>{const r=await api('/actions/runs?per_page=1&created='+encodeURIComponent(periods(now).month+'-01..'+periods(now).day));if(finite(r.total_count))result.runs=point(r.total_count,'GitHub REST · rulări repository, nu minute',at);})()
 ];
 const settled=await Promise.allSettled(tasks);
 // Repository token is intentionally not used for billing-administration APIs.
 return {points:result,diagnostics:diagnostics(['Repository','Actions cache','Actions artifacts','Actions runs'],settled),status:settled.every(x=>x.status==='fulfilled')?'connected':Object.keys(result).length>1||result.repo.source.includes('REST')?'partial':'unavailable'};
}
const responseCache=new Map();
async function sources(env,cfg,now){
 const key=cfg.repo+'|'+(env.RESOURCE_CF_ACCOUNT||'')+'|'+periods(now).day;
 const prior=responseCache.get(key);
 if(prior&&now.getTime()-prior.ms<120000)return prior.data;
 const data=await Promise.all([cloudflareMetrics(env,now),githubMetrics(env,cfg,now)]);
 responseCache.set(key,{ms:now.getTime(),data});return data;
}
export async function resourceApi(request,env,db,kind,readBody){
 const cfg=config[kind],now=new Date();if(!cfg)return json({error:'Configurație invalidă'},400);
 if(request.method==='POST'){
  const d=await readBody(request),old=await getManual(db),next=normalizeManual(d?.values,old,now);
  if(!next)return json({error:'Valori invalide.'},400);
  await db.prepare('CREATE TABLE IF NOT EXISTS resource_monitor (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL)').run();
  await db.prepare('INSERT INTO resource_monitor(id,value) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value').bind(JSON.stringify(next)).run();return json({ok:true});
 }
 if(request.method!=='GET')return json({error:'Metodă invalidă.'},405);
 const manual=await getManual(db),[cf,gh]=await sources(env,cfg,now),points={...cf.points,...gh.points};
 try{const r=await db.prepare('SELECT 1 AS resource_probe').all();if(finite(r.meta?.size_after))points.db=point(r.meta.size_after,'Cloudflare D1 · dimensiune bază curentă',now.toISOString());}catch{}
 for(const key of Object.keys(manualKeys)){const m=manualCurrent(manual,key,now);if(!points[key]&&m)points[key]=m;}
 return json({name:cfg.name,worker:cfg.worker,repo:cfg.repo,publicRepo:cfg.publicRepo,theme:cfg.theme,limits,points,manual,periods:periods(now),status:{cf:cf.status,gh:gh.status},diagnostics:{cf:cf.diagnostics||{},gh:gh.diagnostics||{}},configured:{cf:Boolean(env.RESOURCE_CF_TOKEN&&env.RESOURCE_CF_ACCOUNT),gh:Boolean(env.RESOURCE_GH_TOKEN)}});
}
export function resourcePage(kind){
 const cfg=config[kind];
 return '<!doctype html><html lang="ro" data-theme="'+cfg.theme+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Resurse și limite | '+cfg.name+'</title><link rel="stylesheet" href="/resource-monitor.css?v=1"><script src="/resource-monitor.js?v=2" defer></script></head><body><header><a href="/admin/">← Administrare</a><strong>'+cfg.name+'</strong><button id="refresh" type="button">Actualizează</button></header><main><h1>Resurse și limite</h1><p id="subtitle">Cloudflare · GitHub</p><div id="resource-app" aria-live="polite"><p>Se verifică resursele…</p></div></main></body></html>';
}
