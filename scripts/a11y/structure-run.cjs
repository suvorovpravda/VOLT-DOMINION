/* ============================================================
    Pilote d'audit structurel axe-core — Banque & Administration.
    ------------------------------------------------------------
    Même harnais que conduite.cjs : campagne jetable en mémoire,
    écritures bloquées (seules les lectures /api/play passent),
    axe-core servi via la route factice /_recette/axe.js.
    Pour chaque écran × skin (mac / ubuntu) : ouvre la route,
    attend #viewpanel, exécute axe.run() et rapporte les
    violations (headings, toolbars ARIA, landmarks…).
    Usage : node scripts/a11y/structure-run.cjs
    Env   : VD_A11Y_STRICT=1 → exit 1 si au moins une violation ;
            VD_A11Y_OUT=<fichier> → rapport JSON complet.
    Outil de test —aperçu jetable, jamais la sauvegarde réelle.
    Voir docs/REPRISE-REFONTE-UI.md (§4, note Banque/Admin).
    ============================================================ */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {DatabaseSync}=require('node:sqlite'),{createHmac,randomBytes}=require('node:crypto');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(process.env.VOLT_QA_CHECKOUT??path.join(__dirname,'../..'));
 const source=path.join(root,'dist/server/index.js'), src=fs.readFileSync(source,'utf8');
 const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone});
 const worker=(await import(pathToFileURL(source))).default;
 const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(path.join(root,'drizzle/0000_player.sql'),'utf8'));
 const DB={prepare(sql){return {bind(...a){const p=db.prepare(sql);return {first:async()=>p.get(...a)??null,run:async()=>p.run(...a),all:async()=>({results:p.all(...a)})};}}},async batch(q){db.exec('BEGIN');try{const r=[];for(const x of q)r.push(await x.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:randomBytes(32).toString('hex')};
 const origin='https://volt-a11y.invalid';
 const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1','12345678901234567890').update(stamp).digest(),code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const setup=await worker.fetch(new Request(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({pin:'FixtureJetable!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'})}),env);
 assert.equal(setup.status,200);
 const cookie=setup.headers.get('set-cookie').split(';')[0];
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 s.owned=[0,1];s.linked=[0,1];s.cash=280000;s.t=4096;s.supplyHome=false;s.marketOn=true;s.exchange=55;
 s.rule="rivals";s.clockPolicy="notify";
 const plain=()=>({on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0});
 s.plants=[{id:839,k:"nuclear",z:0,...plain()},{id:840,k:"nuclear",z:0,...plain()},
  {id:841,k:"battery",model:"stationary_10h",z:1,...plain()}];
 s.batteryBalances={841:90};s.batteryModes={841:"charge"};
 s.gridRoutes={1:{voltage:"hvdc",capacityMW:150,lossRate:.01243,distanceKm:23.89}};
 db.prepare('UPDATE mw_player SET game=?,speed=0,lease_until=0 WHERE id=1').run(JSON.stringify(s));
 const row=()=>db.prepare('SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1').get(), snapshotBefore=row();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const runs=[], errors=[], forbidden=[];
 const routes=[
  ['banque-overview','/#poste-market','#viewpanel'],
  ['banque-releve','/#poste-market/statement','#viewpanel'],
  ['administration-dossiers','/#poste-projects','#viewpanel'],
  ['administration-offres','/#poste-tenders','#viewpanel'],
 ];
 const output=process.env.VD_A11Y_OUT;
 try{
  for(const theme of ['mac','ubuntu']){
   const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
   await context.addInitScript(theme=>{localStorage.setItem('volt-ui-shell-v1','os');localStorage.setItem('volt-appearance',theme);},theme);
   await context.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!==origin){await route.abort();return;}
    if(req.method()==='GET'&&u.pathname==='/_recette/axe.js'){
     await route.fulfill({contentType:'text/javascript',body:require('axe-core').source});return;
    }
    const body=req.method()==='POST'?req.postData():undefined;
    if(req.method()!=='GET'&&(u.pathname!=='/api/play'||!['read','presence'].includes(JSON.parse(body??'{}').op))){
     forbidden.push([req.method(),u.pathname]);await route.abort();return;
    }
    const headers=new Headers(req.headers());headers.set('Cookie',cookie);
    if(body!==undefined)headers.set('Origin',origin);
    const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env);
    await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   for(const [name,route,selector] of routes){
    await page.goto(origin+route,{waitUntil:'domcontentloaded'});
    await page.locator(selector).waitFor({state:'visible',timeout:20000});
    await page.waitForTimeout(700);
    assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
    await page.addScriptTag({url:origin+'/_recette/axe.js'});
    const axe=await page.evaluate(()=>window.axe.run());
    assert(axe.testEngine.version&&axe.passes.length>0,'axe doit avoir réellement exécuté des règles');
    runs.push({name,theme,url:page.url(),axe});
   }
   await context.close();
  }
  const build=(await (await worker.fetch(new Request(origin+'/api/version'),env)).json()).version;
  const report={build,browser:browser.version(),runs,errors,forbidden};
  if(output)fs.writeFileSync(output,JSON.stringify(report,null,2));
  for(const {name,theme,url,axe} of runs)console.log(JSON.stringify({name,theme,url,violations:axe.violations.map(r=>[r.id,r.impact,r.nodes.length,r.nodes.slice(0,4).map(n=>[n.target,n.html.slice(0,160)])]),incomplete:axe.incomplete.map(x=>x.id)}));
  assert.deepEqual(errors,[]);
  assert.deepEqual(forbidden,[]);
  assert.deepEqual(row(),snapshotBefore,'la consultation ne modifie pas la campagne jetable');
  assert.equal(runs.length,routes.length*2);
  if(process.env.VD_A11Y_STRICT==='1')assert(!runs.some(x=>x.axe.violations.length),'au moins une violation axe est détectée dans le périmètre Banque/Admin');
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});