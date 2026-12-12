const {chromium}=require('playwright');
const {DatabaseSync}=require('node:sqlite');
const {readFileSync,mkdtempSync,rmSync}=require('node:fs');
const {createHash,createHmac,randomBytes}=require('node:crypto');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {performance}=require('node:perf_hooks');
const origin='https://volt-prepublication.invalid';
const sha=x=>createHash('sha256').update(x).digest('hex');
const assert=(ok,code)=>{if(!ok)throw Error(code);};
const stats=a=>{const b=[...a].sort((x,y)=>x-y);return {n:b.length,p50ms:+b[Math.ceil(.5*b.length)-1].toFixed(2),p95ms:+b[Math.ceil(.95*b.length)-1].toFixed(2)}};
const result={};
let stage='init';
(async()=>{
 const input=process.env.VD_COPY;
 const synthetic=process.env.VD_SYNTHETIC==='1';
 assert(input||synthetic,'COPY_REQUIRED');
 const source=input&&readFileSync(input);
 let payload;
 if(source){const e=JSON.parse(source);payload=e.gameJson??source.toString('utf8');
  if('gameJson' in e)assert(e.format==='volt-campaign-copy/v2'&&typeof payload==='string'&&Buffer.byteLength(payload)===e.bytes&&sha(payload)===e.sha256,'ENVELOPE_INTEGRITY');
  const s=JSON.parse(payload);assert(Number.isSafeInteger(s.t)&&Number.isFinite(s.cash)&&Array.isArray(s.plants)&&s.mining&&s.hq!==null,'COPY_SCHEMA');}
 const dir=mkdtempSync(join(tmpdir(),'vd-prepub-'));
 const db=new DatabaseSync(join(dir,'jetable.sqlite'));
 const realNow=Date.now; let ms=realNow(); let browser;
 try{
  db.exec(readFileSync(new URL('../drizzle/0000_player.sql','file://'+__filename),'utf8'));
  const DB={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},async batch(prepared){db.exec('BEGIN');try{const r=[];for(const q of prepared)r.push(await q.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
  const {default:worker}=await import(process.env.VD_WORKER||'../dist/server/index.js');
  const env={DB,MEGAWATT_AUTH_KEY:randomBytes(32).toString('hex')};
  const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(ms/30000)));
  const h=createHmac('sha1','12345678901234567890').update(stamp).digest();
  const code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
  let cookie='';
  const req=(path,data)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(data)}),env);
  stage='setup';
  const version=await worker.fetch(new Request(origin+'/api/version'),env); result.build=(await version.json()).version;
  const setup=await req('/api/setup',{pin:'FixturePrepub!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'});
  assert(setup.status===200,'SETUP_HTTP');
  cookie=setup.headers.get('set-cookie').split(';')[0];
  if(payload)db.prepare('UPDATE mw_player SET game=?,speed=0,clock_at=?,lease_until=0 WHERE id=1').run(payload,ms);
  const play=async(view,extra={})=>{const r=await req('/api/play',{op:'read',view,...extra});const j=await r.json();return {status:r.status,j}};
  if(!payload)assert((await play('plant',{op:'hq',hub:'aix',level:'easy',business:'producer',guide:false})).j.ok,'HQ');
  Date.now=()=>ms;
  const stored=()=>db.prepare('SELECT game,rev,speed FROM mw_player WHERE id=1').get();
  assert(!payload||stored().game===payload,'SEED_NOT_BYTE_EXACT');
  result.source=source?'COPIE_OCTETS_CONFORMES':'SYNTHETIQUE';
  const begin=JSON.parse(stored().game), ticks=[];
  result.isolatedClockReset=Boolean(begin.shift||begin.backgroundLease||begin.autoContinue);
  if(result.isolatedClockReset){
   const idle={...begin,shift:null,autoContinue:false};
   delete idle.backgroundLease;
   db.prepare('UPDATE mw_player SET game=? WHERE id=1').run(JSON.stringify(idle));
  }
  for(const speed of [1,16]){
   stage='worker-speed-'+speed;
   const s=await play('mining',{op:'speed',speed});
   if(s.status!==200||s.j.game?.speed!==speed){ticks.push({speed,ticks:0,blocked:true,http:s.status});continue;}
   const t0=JSON.parse(stored().game).t;
   for(let i=0;i<16;i++){ms+=5000/speed;const r=await play('mining');assert(r.j.ok,'TICK_READ');}
   await play('mining',{op:'speed',speed:0});
   const worked=JSON.parse(stored().game).t-t0; ticks.push({speed,ticks:worked,blocked:worked!==16,http:200});
  }
  result.workerClock=ticks;
  const after=JSON.parse(stored().game);
  assert(Number.isFinite(after.cash)&&after.t>=begin.t&&after.plants.length>=0&&db.prepare('PRAGMA integrity_check').get().integrity_check==='ok','COPY_INTEGRITY');
  const windows=[
   ['overview','#poste-overview','overview','.pc-desk .pc-kpis',u=>!!u.overview],
   ['bank','#poste-market','market','.vd-bank[data-bank-id]',u=>!!u.bankProfile],
   ['admin','#poste-projects','projects','.vd-admin-project-layout',u=>Array.isArray(u.projects)],
   ['scada','#poste-ops','ops','#vd-scada-sector',u=>Array.isArray(u.sectorTransport)],
   ['mining','#poste-mining/chia','mining','#chia-farming-main',u=>!!u.workshop?.chia],
   ['mining-sites','#poste-mining/sites','mining','.wm-market',u=>!!u.workshop],
   ['atlas','#poste-map/local','map','#euro-stage',u=>Array.isArray(u.mapAssets)],
   ['agenda','#poste-agenda','agenda','#vd-agenda-title',u=>Array.isArray(u.agenda)],
   ['markets','#poste-rivals','rivals','.mkt-equity .mkt-table tbody tr',u=>Array.isArray(u.rivals)&&u.rivals.length>0],
   ['energy','#poste-fuels/spot','fuels','.mkt-energy',u=>!!u.gasInfra&&!!u.prices],
  ];
  let validator=null;
  const viewErrors={page:0,consoleError:0,worker:0,externalBlocked:0};
  const diagnostic=new Set();
  const n=Number(process.env.VD_SAMPLES??24);assert(Number.isSafeInteger(n)&&n>=20&&n<=500,'SAMPLES_RANGE');
  stage='worker-p95';
  for(let i=0;i<4;i++)await play('mining');
  const samples=[];
  for(let i=0;i<n;i++){const s=performance.now();const x=await play('mining');samples.push(performance.now()-s);assert(x.j.ok&&x.j.ui.workshop,'WORKSHOP');}
  result.miningWorker=stats(samples);
  console.error(JSON.stringify({phase:'worker-done',build:result.build,workerClock:result.workerClock,miningWorker:result.miningWorker}));
  const frozen=stored(); assert(frozen.speed===0,'CLOCK_NOT_PAUSED');
  stage='chromium';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||process.env.VOLT_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:980},serviceWorkers:'block'});
  await page.addInitScript(()=>localStorage.setItem('volt-ui-shell-v1','os'));
  page.on('pageerror',e=>{viewErrors.page++;diagnostic.add('page:'+(e.name||'Error'));});
  page.on('console',m=>{if(m.type()==='error'){viewErrors.consoleError++;let p='inline'; try{const u=new URL(m.location().url);p=u.origin!==origin?'external':/\.(?:m?js|css)$/.test(u.pathname)?u.pathname:'local-resource';}catch{} diagnostic.add('console:'+p);}});
  const confirmed=new Set();
  await page.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url());
   if(u.origin!==origin){viewErrors.externalBlocked++;await route.abort();return;}
   try{
    const data=r.method()==='POST'?r.postDataJSON():null;
    if(data?.op&&!['read','presence'].includes(data.op)){viewErrors.worker++;await route.abort();return;}
    const resp=await worker.fetch(new Request(r.url(),{method:r.method(),headers:{...r.headers(),Cookie:cookie},body:r.postData()??undefined}),env);
    if(u.pathname==='/api/play'&&data?.op==='read'){if(resp.ok){const j=await resp.clone().json();if(j.ok&&j.ui&&validator?.(j.ui)) confirmed.add(data.view);}else viewErrors.worker++;}
    await route.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:Buffer.from(await resp.arrayBuffer())});
   }catch{viewErrors.worker++;await route.abort().catch(()=>{});}
  });
  result.views={}; const grouped=process.env.VD_GROUPED==='1'; let previousView=null;
  for(const [label,hash,view,selector,check] of (process.env.VD_ATLAS_ONLY==='1'?windows.filter(w=>w[0]==='atlas'):windows)){
   stage='chromium-'+label;if(view!==previousView)confirmed.clear();validator=check;console.error(stage);
   if(grouped&&previousView){const part=hash.split('/')[1]??null;await page.evaluate(([view,part])=>workspaceGoto(view,part),[view,part]);}
   else await page.goto(origin+'/?qa='+label+hash,{waitUntil:'domcontentloaded',timeout:40000});
   previousView=view;
   await page.locator('#game[data-view="'+view+'"] #viewpanel '+selector).first().waitFor({timeout:40000});
   assert(confirmed.has(view),'MISSING_WORKER_READ');
   result.views[label]=true; console.error('pass-'+label);
  }
  if(!grouped){
  stage='atlas-p95'; console.error(stage);
  if(!result.views.atlas||process.env.VD_ATLAS_ONLY!=='1')await page.goto(origin+'/?qa=atlas-bench#poste-map/local',{waitUntil:'domcontentloaded',timeout:40000});
  await page.locator('#euro-stage').waitFor({timeout:40000});
  const vector=process.env.VD_VECTOR==='1';
  if(vector){
   const init=performance.now();
   await page.locator('[data-atlas-render="vector"]').click();
   await page.locator('.vd-atlas-vector-canvas[data-vd-vector-active]').waitFor({timeout:40000});
   await page.waitForFunction(()=>atlasVectorLive?.ready&&atlasVectorLive.map.loaded()&&atlasVectorLive.map.areTilesLoaded(),null,{timeout:40000});
   result.atlasActivationMs=+(performance.now()-init).toFixed(2);
   assert(await page.locator('#euro-stage,#euro-svg').count()===0,'HISTORICAL_MAP_STILL_MOUNTED');
  }
  const measurements=await Promise.race([page.evaluate(({n,vector})=>{
   const o=[];let cold;
   const selectors=['[data-a="atlas-scope"][data-k="france"]','[data-a="atlas-scope"][data-k="europe"]','[data-a="atlas-scope"][data-k="local"]'];
   for(let i=0;i<n+(vector?1:3);i++){
    const control=document.querySelector(selectors[i%3]); if(!control)return null;
    const t=performance.now(); control.click();
    if(document.querySelector(selectors[i%3])?.getAttribute('aria-pressed')!=='true')return null;
    const stage=document.querySelector(vector?'[data-vd-vector-active]':'#euro-stage');
    if(!stage||vector&&document.querySelector('#euro-stage,#euro-svg'))return null;
    stage.getBoundingClientRect();
    const duration=performance.now()-t;
    if(i===0)cold=duration;
    if(i>=(vector?1:3))o.push(duration);
   } return {cold,durations:o};
  },{n,vector}),new Promise((_,reject)=>{const tm=setTimeout(()=>reject(Error('ATLAS_BENCH_TIMEOUT')),30000);tm.unref();})]);
  assert(measurements?.durations.length===n,'ATLAS_SCOPE_CONTROLS');
  result.atlasRenderer=vector?'MapLibre':'SVG';
  result.atlasColdMs=+measurements.cold.toFixed(2);
  result.atlasDOMClickLayout=stats(measurements.durations);
  result.atlasReleaseGate=result.atlasColdMs<=250&&result.atlasDOMClickLayout.p95ms<150;
  }
  const end=stored();
  result.sqliteReadsUnchanged=end.game===frozen.game&&end.rev===frozen.rev&&end.speed===0;
  result.sqliteIntegrity=db.prepare('PRAGMA integrity_check').get().integrity_check==='ok';
  result.errors=viewErrors; result.errorFamilies=[...diagnostic];
  result.pass=result.sqliteReadsUnchanged&&result.sqliteIntegrity&&!ticks.some(x=>x.blocked)&&!viewErrors.page&&!viewErrors.consoleError&&!viewErrors.worker;
  if(!result.pass)process.exitCode=1;
 }finally{
  Date.now=realNow;
  try{db.close();rmSync(dir,{recursive:true,force:true});
   result.sourceUnchanged=source?sha(readFileSync(input))===sha(source):null;
   if(source&&!result.sourceUnchanged){result.pass=false;process.exitCode=1;}
   console.log(JSON.stringify(result));
  }finally{if(browser)await Promise.race([browser.close(),new Promise(resolve=>{const tm=setTimeout(resolve,5000);tm.unref();})]);}
 }
})().catch(e=>{if(process.env.VD_SYNTHETIC==="1")console.error(e);console.error(JSON.stringify({stage,reason:/^[A-Z0-9_]+$/.test(e.message)?e.message:e.name}));process.exitCode=1;});
