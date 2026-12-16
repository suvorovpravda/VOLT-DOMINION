/* ============================================================
     Banc d'audit intégré — registre complet (slice 7 refonte DA).
     ------------------------------------------------------------
     Même harnais jetable que admin-tabs-run.cjs : campagne en
     mémoire, écritures bloquées (seules les lectures
     /api/play read|presence passent), axe-core servi same-origin
     (CSP du jeu), audit de contraste maison.
     Périmètre : TOUS les modules du registre UI (source de vérité
     = VOLT_UI_MANIFEST compilé dans dist/server/index.js), ouverts
     par la racine uniforme #/app/<module-id>. Pour chaque module ×
     skin (mac / ubuntu) : mesure du rendu (texte + cartes + module
     actif), audit de contraste, axe-core. Les rendus vides (état
     vide légitime d'une partie fraîche) sont signalés « vide » mais
     ne font pas échouer le strict — à re-mesurer sur partie avancée.
     Sort en JSON ; VD_A11Y_STRICT=1 → exit 1 si échec contraste,
     violation axe, erreur JS ou erreur de visite ;
     VD_A11Y_OUT=<fichier> → rapport complet ;
     VD_A11Y_ONLY=a,b,c → sous-ensemble de modules ;
     VD_A11Y_WIDTH=<px> → largeur de viewport (défaut 1440).
     Usage : node scripts/a11y/full-audit-run.cjs
     Outil de test —aperçu jetable, jamais la sauvegarde réelle.
     Voir docs/REPRISE-REFONTE-UI.md (§5, slice 7).
     ============================================================ */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {DatabaseSync}=require('node:sqlite'),{createHmac,randomBytes}=require('node:crypto');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(process.env.VOLT_QA_CHECKOUT??path.join(__dirname,'../..'));
 const source=path.join(root,'dist/server/index.js'), src=fs.readFileSync(source,'utf8');
 const AUDIT=fs.readFileSync(path.join(root,'scripts/e2e/contrast-audit.page.js'),'utf8');
 const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone});
 const worker=(await import(pathToFileURL(source))).default;
 // Registre compilé = source de vérité du périmètre (CLIENT encodé en JSON dans le worker).
 const client=JSON.parse(src.match(/^const CLIENT=(.*);$/m)[1]);
 const manifest=JSON.parse(client.match(/^const VOLT_UI_MANIFEST=(.*);$/m)[1]);
 let modules=manifest.modules;
 const only=process.env.VD_A11Y_ONLY;
 if(only){const want=new Set(only.split(',').map(s=>s.trim()).filter(Boolean));modules=modules.filter(m=>want.has(m.id));assert(modules.length,'VD_A11Y_ONLY : aucun module connu');}
 const LOT=1; // id de lot jetable pour la route entité mining.room/:id
 const visits=modules.map(m=>({id:m.id,app:m.appId,hash:'#'+m.route.path.replace('/:id','/'+LOT),entity:Boolean(m.route.entity)}));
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
 const width=Number(process.env.VD_A11Y_WIDTH||1440);
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const runs=[], forbidden=[];
 try{
  for(const theme of ['mac','ubuntu']){
   const context=await browser.newContext({viewport:{width,height:1000},serviceWorkers:'block'});
   await context.addInitScript(t=>{localStorage.setItem('volt-ui-shell-v1','os');localStorage.setItem('volt-appearance',t);},theme);
   await context.route('**/*',async rt=>{
    const req=rt.request(),u=new URL(req.url());
    if(u.origin!==origin){await rt.abort();return;}
    if(req.method()==='GET'&&u.pathname==='/_recette/axe.js'){
     await rt.fulfill({contentType:'text/javascript',body:require('axe-core').source});return;
    }
    const body=req.method()==='POST'?req.postData():undefined;
    if(req.method()!=='GET'&&(u.pathname!=='/api/play'||!['read','presence'].includes(JSON.parse(body??'{}').op))){
     forbidden.push([req.method(),u.pathname]);await rt.abort();return;
    }
    const headers=new Headers(req.headers());headers.set('Cookie',cookie);
    if(body!==undefined)headers.set('Origin',origin);
    const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env);
    await rt.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
   });
   const page=await context.newPage();
   let visitErrors=[];page.on('pageerror',e=>visitErrors.push(e.message));
   for(const v of visits){
    const start=visitErrors.length;
    let visitError=null,content=null,contrast=null,axeViolations=[],incomplete=[];
    try{
     await page.goto(origin+'/'+v.hash,{waitUntil:'domcontentloaded'});
     // system.archive-saves rend la surface sauvegardes (#vd-work-saves) ;
     // #viewpanel est alors masqué par workspace.css — on attend la bonne surface.
     const savesSurface=v.id==='system.archive-saves';
     await page.locator(savesSurface?'#vd-work-saves':'#viewpanel').waitFor({state:'visible',timeout:20000});
     await page.waitForTimeout(900);
     assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
     content=await page.evaluate(savesSurface=>{
      const vp=document.querySelector(savesSurface?'#vd-work-saves':'#viewpanel');
       const doc=document.documentElement;
      return {
       activeModule:document.querySelector('[data-ui-module][aria-current="page"]')?.getAttribute('data-ui-module')??null,
       uiApp:document.querySelector('#viewpanel')?.dataset?.uiApp??null,
       text:(vp?.innerText??'').length,
       cards:vp?vp.querySelectorAll('section,article,.card,.tile').length:0,
        overflowPx:Math.max(0,doc.scrollWidth-doc.clientWidth)
      };
     },savesSurface);
     await page.evaluate(AUDIT);
     contrast=await page.evaluate(()=>window.__vdContrastAudit());
     await page.addScriptTag({url:origin+'/_recette/axe.js'});
     const axe=await page.evaluate(()=>window.axe.run());
     assert(axe.testEngine.version&&axe.passes.length>0,'axe doit avoir réellement exécuté des règles');
     axeViolations=axe.violations.map(x=>[x.id,x.impact,x.nodes.length,x.nodes.slice(0,4).map(n=>[n.target,n.html.slice(0,140)])]);
     incomplete=axe.incomplete.map(x=>x.id);
    }catch(e){visitError=String(e&&e.message||e).slice(0,300);}
    const jsErrors=visitErrors.slice(start);
    runs.push({module:v.id,app:v.app,entity:v.entity,theme,hash:v.hash,visitError,jsErrors,content,
     contrast:contrast?{checked:contrast.checked,fails:contrast.fails,failList:contrast.failList.slice(0,8)}:null,
     axe:{violations:axeViolations,incomplete}});
   }
   await context.close();
  }
  const build=(await (await worker.fetch(new Request(origin+'/api/version'),env)).json()).version;
  const report={build,width,modules:visits.length,runs,forbidden};
  const output=process.env.VD_A11Y_OUT;
  if(output)fs.writeFileSync(output,JSON.stringify(report,null,2));
  const line=r=>JSON.stringify({module:r.module,theme:r.theme,app:r.content?.uiApp,moduleActif:r.content?.activeModule,texte:r.content?.text,cartes:r.content?.cards,debordement:r.content?.overflowPx??0,vide:(r.content?.text??0)<50,contraste:r.contrast?[r.contrast.checked,r.contrast.fails]:null,echecs:r.contrast?.failList??null,axe:r.axe.violations.map(x=>x[0]+'×'+x[2]),erreur:r.visitError,js:r.jsErrors});
  for(const r of runs)console.log(line(r));
  const vides=runs.filter(r=>(r.content?.text??0)<50).map(r=>r.module+'/'+r.theme);
  const errors=runs.filter(r=>r.visitError||r.jsErrors.length);
  const debordements=runs.filter(r=>(r.content?.overflowPx??0)>0).map(r=>r.module+'/'+r.theme+':'+r.content.overflowPx);
   console.log(JSON.stringify({build,largeur:width,visites:runs.length,rendusVides:vides.length,echecsVisite:errors.length,debordements:debordements.length}));
   if(debordements.length)console.log('DEBORDS '+debordements.join(' ; '));
  assert.deepEqual(forbidden,[],'aucune écriture ne doit passer le banc');
  assert.deepEqual(row(),snapshotBefore,'la consultation ne modifie la campagne jetable');
  assert.equal(runs.length,visits.length*2);
  if(process.env.VD_A11Y_STRICT==='1'){
   const bad=runs.filter(r=>r.visitError||r.jsErrors.length||r.contrast.fails>0||r.axe.violations.length>0);
   assert.equal(bad.length,0,'au moins un échec sur le registre complet : '+bad.map(r=>r.module+'/'+r.theme+(r.visitError?' ['+r.visitError+']':'')).join(' ; '));
  }
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});