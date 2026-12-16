/* ============================================================
     Captures de preuves visuelles — Banque & Administration.
     ------------------------------------------------------------
     Même harnais jetable que structure-run.cjs : campagne en
     mémoire, écritures bloquées. Ouvre chaque écran × skin et
     enregistre un PNG dans docs/preuves/refonte-ui-2026-12-16/.
     Usage : node scripts/a11y/shot-preuves.cjs
     Outil de test —aperçu jetable, jamais la sauvegarde réelle.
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
 const outDir=path.join(root,'docs/preuves/refonte-ui-2026-12-16');
 const shots=[
  ['mac','#poste-market','17-banque-h3-mac.png'],
  ['mac','#poste-market/statement','18-releve-h3-mac.png'],
  ['ubuntu','#poste-projects','19-admin-h3-ubuntu.png'],
  ['ubuntu','#poste-tenders','20-offres-h3-ubuntu.png'],
  ['mac','#poste-market/credit','21-credit-bouton-desactive-mac.png',true],
  ['mac','#poste-market/property','22-propriete-titres-h3-mac.png'],
  ['mac','#poste-projects/municipal','23-collectivites-section-mac.png'],
  ['ubuntu','#poste-projects/municipal','24-collectivites-section-ubuntu.png'],
 ];
 const errors=[], forbidden=[];
 try{
  for(const [theme,route,file,full] of shots){
   const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
   await context.addInitScript(t=>{localStorage.setItem('volt-ui-shell-v1','os');localStorage.setItem('volt-appearance',t);},theme);
   await context.route('**/*',async rt=>{
    const req=rt.request(),u=new URL(req.url());
    if(u.origin!==origin){await rt.abort();return;}
    const body=req.method()==='POST'?req.postData():undefined;
    if(req.method()!=='GET'&&(u.pathname!=='/api/play'||!['read','presence'].includes(JSON.parse(body??'{}').op))){
     forbidden.push([req.method(),u.pathname]);await rt.abort();return;
    }
    const headers=new Headers(req.headers());headers.set('Cookie',cookie);
    if(body!==undefined)headers.set('Origin',origin);
    const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env);
    await rt.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/'+route,{waitUntil:'domcontentloaded'});
   await page.locator('#viewpanel').waitFor({state:'visible',timeout:20000});
   await page.waitForTimeout(900);
   assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
   if(full===true){await page.locator('button:has-text("Demander un crédit")').scrollIntoViewIfNeeded();await page.waitForTimeout(400);}
   await page.screenshot({path:path.join(outDir,file)});
   await context.close();
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(forbidden,[]);
  assert.deepEqual(row(),snapshotBefore,'la consultation ne modifie pas la campagne jetable');
  console.log('CAPTURES OK :',shots.map(x=>x[2]).join(', '));
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});