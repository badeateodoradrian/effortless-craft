(()=>{
 const root=document.querySelector('#resource-app'),refresh=document.querySelector('#refresh');
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
 const fmt=new Intl.NumberFormat('ro-RO',{maximumFractionDigits:2});
 const val=(n,unit)=>unit==='bytes'?n>=1e9?fmt.format(n/1e9)+' GB':n>=1e6?fmt.format(n/1e6)+' MB':n>=1e3?fmt.format(n/1e3)+' KB':fmt.format(n)+' B':fmt.format(n)+(unit?' '+unit:'');
 const dt=x=>x?x.length===10?x:new Date(x).toLocaleString('ro-RO',{timeZone:'Europe/Bucharest'}):'';
 const url='/admin/api/resources';
 async function api(data){
  const r=await fetch(url,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),credentials:'same-origin',cache:'no-store'});
  if(r.status===401||r.status===403)throw Error('Autentifică-te în panoul de administrare pentru a vedea resursele.');
  const d=await r.json();if(!r.ok)throw Error(d.error||'Date indisponibile.');return d;
 }
 const specs=[
  ['requests','Cereri Workers','/ zi UTC','', 'Limita contului; hit-urile statice care nu invocă Worker-ul sunt excluse.','Optimizează cache-ul și solicitările inutile.'],
  ['writes','Rânduri D1 scrise','/ zi UTC','','Limita totală pe cont, inclusiv indexuri.','Redu scrierile repetate și autosalvările.'],
  ['reads','Rânduri D1 citite','/ zi UTC','','Limita totală pe cont; scanările sunt incluse.','Indexează interogările și paginează listele.'],
  ['db','Baza D1 a acestui site','/ bază','bytes','Dimensiunea bazei active, inclusiv imagini și documente.','Optimizează fotografiile și arhivează datele conform politicilor.'],
  ['storage','Stocare D1 totală','/ cont','bytes','Toate bazele D1 din cont.','Verifică bazele și mediile neutilizate.'],
  ['databases','Baze D1','/ cont','','Numărul bazelor din cont.','Evită crearea bazelor redundante.']
 ];
 const githubSpecs=[
  ['actions','GitHub Actions','/ lună','min','Consum de facturare al contului. Pentru runner-ele standard ale depozitelor publice nu se consumă limita de minute.','Redu publicările inutile și workflow-urile repetitive.'],
  ['artifacts','Artefacte / Packages','/ cont','bytes','Stocarea totală facturabilă se verifică în Billing.','Scurtează retenția artefactelor, dacă nu mai sunt necesare.'],
  ['cache','Cache Actions','/ repository','bytes','Capacitatea implicită a cache-ului. Nu este consumul total al contului.','Evită cache-uri duplicate și verifică retenția.'],
  ['repo','Dimensiune repository','prag recomandat','bytes','Dimensiunea raportată de GitHub; 1 GB este prag de monitorizare, nu limită de blocare.','Nu încărca video-uri sau originale mari în Git.']
 ];
 function a(text,href){const n=el('a',text,'button secondary');n.href=href;n.target='_blank';n.rel='noopener noreferrer';return n;}
 function card(spec,d){
  const [key,title,period,unit,desc,tip]=spec,p=d.points[key],limit=d.limits[key],has=typeof p?.value==='number',exempt=key==='actions'&&d.publicRepo&&!has;
  const ratio=has?100*p.value/limit:null,c=el('article',undefined,'metric');
  const status=exempt?'Runner standard gratuit':!has?'Date indisponibile':ratio>=90?'Critic':ratio>=70?'Atenție':'Normal';
  c.classList.add(exempt?'neutral':!has?'unknown':ratio>=90?'critical':ratio>=70?'warning':'normal');
  const top=el('div',undefined,'metric-top');top.append(el('h3',title),el('span',status,'badge'));c.append(top);
  c.append(el('div',has?val(p.value,unit):'—','value'),el('p',(key==='repo'?'Prag: ':'Referință Free: ')+val(limit,unit)+' '+period,'muted'));
  if(has){const bar=el('progress');bar.max=100;bar.value=Math.min(100,ratio);bar.setAttribute('aria-label',title+' '+fmt.format(ratio)+'%');c.append(bar,el('p',fmt.format(ratio)+'% · rămas '+val(Math.max(0,limit-p.value),unit),'percent'));}
  c.append(el('p',desc,'description'),el('p',has?p.source+' · '+dt(p.at):exempt?'Runner-ele standard publice nu au plafonul de minute al repo-urilor private.':'Nu interpreta lipsa datelor drept consum zero.','source'));
  if(has&&ratio>=70)c.append(el('p',tip,'tip'));return c;
 }
 function render(d){
  root.replaceChildren();
  const head=el('div',undefined,'info');head.append(el('strong','Praguri de referință — plan Free'),el('p','Conturile pot avea alte planuri. Limitele zilnice sunt comune tuturor proiectelor din același cont; nu reprezintă o alocare individuală pe site. Avertizare la 70%, critic la 90%.'));root.append(head);
  const links=el('div',undefined,'actions');links.append(a('Cloudflare Dashboard','https://dash.cloudflare.com/'),a('GitHub Actions','https://github.com/'+d.repo+'/actions'),a('GitHub Billing',d.publicRepo?'https://github.com/settings/billing':'https://github.com/organizations/'+d.repo.split('/')[0]+'/settings/billing'));root.append(links);
  const groups=[['Cloudflare',specs],['GitHub',githubSpecs]];
  for(const [title,items] of groups){const sec=el('section');sec.append(el('h2',title));const grid=el('div',undefined,'grid');for(const spec of items)grid.append(card(spec,d));sec.append(grid);root.append(sec);}
  const extra=el('div',undefined,'info');extra.append(el('h3','Indicatori suplimentari repository'));
  for(const [key,title,unit] of [['runs','Rulări Actions luna curentă',''],['repoArtifacts','Artefacte active în acest repository','bytes']]){const p=d.points[key];extra.append(el('p',title+': '+(typeof p?.value==='number'?val(p.value,unit)+' · '+dt(p.at):'indisponibil')));}
  root.append(extra);
  const settings=el('details');settings.append(el('summary','Actualizare manuală / conectare automată'));
  const cf=d.status.cf,gh=d.status.gh;
  settings.append(el('p','Cloudflare API: '+({connected:'conectat',partial:'parțial disponibil',unavailable:'date indisponibile / verifică permisiunile',not_configured:'token de citire neconfigurat'}[cf])+' · GitHub API: '+({connected:'conectat',partial:'parțial disponibil',unavailable:'date indisponibile',not_configured:'token pentru repository privat neconfigurat'}[gh])));
  settings.append(el('p','Tokenuri configurate: Cloudflare '+(d.configured.cf?'da':'nu')+' · GitHub '+(d.configured.gh?'da':'nu')+'. Acces Cloudflare: Account Analytics Read. Nu acorda acces SQL la datele D1 doar pentru metadate. Pentru GitHub: Metadata Read și Actions Read.','muted')); for(const [provider,items] of Object.entries(d.diagnostics||{})){const label=provider==='cf'?'Cloudflare':'GitHub';for(const [name,code] of Object.entries(items))settings.append(el('p',label+' · '+name+': '+({ok:'conectat',network_error:'conexiune API eșuată',timeout:'timp de răspuns depășit',graphql_error:'interogare GraphQL respinsă',account_not_available:'cont indisponibil pentru token',invalid_response:'răspuns API invalid'}[code]||code),'muted'));}
  settings.append(el('p','Pentru valorile de facturare sau dacă API-ul nu este conectat, copiază cifrele din dashboard-urile oficiale. Valorile zilnice expiră la schimbarea zilei UTC; minutele la schimbarea lunii. Automatizarea are prioritate asupra datelor manuale.'));
  const inputs={},form=el('form'),fields=el('div',undefined,'manual-grid'),feedback=el('p','','feedback');feedback.setAttribute('role','status');
  for(const [key,title,unit] of [['requests','Cereri Workers azi',''],['writes','Rânduri scrise azi',''],['reads','Rânduri citite azi',''],['storage','Stocare D1 totală (MB)','bytes'],['databases','Număr baze D1',''],['actions','Minute Actions consumate (luna curentă)',''],['artifacts','Artefacte / Packages (MB)','bytes'],['cache','Cache repository (MB)','bytes']]){
   const label=el('label',title),input=el('input');input.type='number';input.min='0';input.step=unit==='bytes'?'0.01':'1';input.placeholder='Necunoscut';
   const existing=d.manual[key];const period=key==='actions'?d.periods.month:['requests','writes','reads'].includes(key)?d.periods.day:'all';
   if(existing&&existing.period===period){input.value=String(unit==='bytes'?existing.value/1e6:existing.value);label.append(el('small','Salvat '+dt(existing.at)));}
   inputs[key]={input,unit,initial:input.value};label.append(input);fields.append(label);
  }
  const save=el('button','Salvează valorile');save.type='submit';form.append(fields,save,feedback);form.addEventListener('submit',async e=>{e.preventDefault();save.disabled=true;feedback.textContent='Se salvează…';try{const values={};for(const [key,{input,unit,initial}] of Object.entries(inputs)){if(input.value===initial)continue;values[key]=input.value===''?null:Number(input.value)*(unit==='bytes'?1e6:1);}if(Object.keys(values).length)await api({values});await load();}catch(e){feedback.textContent=e.message;}finally{save.disabled=false;}});settings.append(form);root.append(settings);
  const footer=el('p','Surse: documentația oficială Cloudflare Workers / D1 și GitHub Actions. Datele API pot avea întârziere; nu se fac interogări în fundal.','muted');
  const sources=el('div',undefined,'actions');sources.append(a('Limite Cloudflare','https://developers.cloudflare.com/workers/platform/limits/'),a('D1 pricing','https://developers.cloudflare.com/d1/platform/pricing/'),a('GitHub billing','https://docs.github.com/en/billing/concepts/product-billing/github-actions'));root.append(footer,sources);
 }
 async function load(){refresh.disabled=true;try{render(await api());}catch(e){root.replaceChildren(el('p',e.message,'info'),a('Înapoi la administrare','/admin/'));}finally{refresh.disabled=false;}}
 refresh.addEventListener('click',load);load();
})();
