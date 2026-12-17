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
 const origin='https://volt-lot6-ui.invalid';
 const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1','12345678901234567890').update(stamp).digest(),code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const setup=await worker.fetch(new Request(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({pin:'FixtureJetable!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'})}),env);
 assert.equal(setup.status,200);
 const cookie=setup.headers.get('set-cookie').split(';')[0];
 const s=process.env.VD_HVDC_FIXTURE?JSON.parse(JSON.parse(fs.readFileSync(process.env.VD_HVDC_FIXTURE,"utf8")).gameJson):G.configure(G.campaign(),"aix","easy","producer");
 s.owned=[0,1,2];s.linked=[0,1,2];s.cash=900_000;
 const plain=()=>({on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0});
 s.plants.push({id:840,k:"ccgt",z:0,...plain(),fuelChain:true,fuelDepotId:842,fuelFeedAt:0},
  {id:841,k:"battery",model:"stationary_10h",z:0,...plain()});
 s.marketOn=false;s.batteryBalances={841:90};s.batteryPowerCaps={841:"50"};s.gridRoutes??={};
 // Synthetic second corridor keeps an unbuilt route available in Administration.
 if(s.gridRoutes[1]?.voltage!=="hvdc")s.gridRoutes[1]={voltage:"hvdc",capacityMW:150,lossRate:.0127167};
 s.fuelInfrastructure??=[];s.fuelInfrastructure.push({id:842,key:"depot",z:0,at:0,on:true,capacity:5000,stock:5000});
 db.prepare('UPDATE mw_player SET game=?,speed=0,lease_until=0 WHERE id=1').run(JSON.stringify(s));
 const row=()=>db.prepare('SELECT game,rev,speed FROM mw_player WHERE id=1').get(), snapshotBefore=row();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await context.addInitScript(()=>localStorage.setItem('volt-ui-shell-v1','os'));
  const actions=[],errors=[],traffic=[];
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin){await route.abort();return;}
   const body=req.method()==='POST'?req.postData():undefined;
   const headers=new Headers(req.headers());headers.set('Cookie',cookie);
   if(body!==undefined)headers.set('Origin',origin);
   const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env);
   const data=Buffer.from(await r.arrayBuffer());
   traffic.push({path:u.pathname,status:r.status,body:r.status>=400?String(data).slice(0,160):null});
   if(u.pathname==='/api/play'&&body){
    const input=JSON.parse(body);
    if(input.op==='action')actions.push({input,response:JSON.parse(data)});
   }
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:data});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  const out=process.env.VD_CAPTURE;if(out)fs.mkdirSync(out,{recursive:true});
  const save=async(name,locator)=>{if(out)await (locator??page).screenshot({path:path.join(out,name+".png"),timeout:15000});};
  await page.goto(origin+'/#poste-ops',{waitUntil:'domcontentloaded',timeout:60000});
  const scada=page.locator('#vd-scada-sector');
  await scada.waitFor({timeout:30000});assert.match(await scada.innerText(),/Interconnexion HVDC/);
  const loss=scada.locator('[data-scada-zone="1"] [data-scada-field="lineLossPowerMW"]');
  const lossMW=Number(await loss.getAttribute('data-mw'));assert(lossMW>0);
  const ccgt=page.getByRole('heading',{name:'Cycles combinés gaz',exact:true});
  await ccgt.waitFor();
  assert.doesNotMatch(await ccgt.locator('..').innerText(),/Indisponible/);
  await save('03-conduite-hvdc',scada);
  await save('04-conduite-cycle-combine',ccgt.locator('..'));
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Feuille de route',exact:true}).click();
  const roadmap=page.locator('#vd-roadmap');await roadmap.waitFor();
  const roadmapText=await roadmap.innerText();
  assert.doesNotMatch(roadmapText,/Choc énergétique 2022/i);
  assert.match(roadmapText,/Lot 6 · Réseau, stockage, contrats et dette\s+Publié · à fiabiliser/);
  assert.match(roadmapText,/Sortie d’audience et redressement\s+Blocage confirmé · correction attendue/);
  assert.match(roadmapText,/Référence publiée au bilan/);
  await save('01-feuille-de-route',page.locator('dialog[open]'));
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');
  await page.evaluate(()=>workspaceGoto('projects','files'));
  const desk=page.locator('#project-aid-desk');await desk.waitFor();
  const pick=async(k,z)=>{await desk.locator('[name=aid-sector]').selectOption(z);await desk.locator('[name=aid-model]').selectOption(k);await desk.locator('[data-a=project-aid-check]').evaluate(x=>x.click());};
  await pick('hvdc:','2');
  assert.match(await desk.innerText(),/Renforcement des réseaux de transport/);
  assert.match(await desk.innerText(),/Pertes par traversée/);
  await desk.scrollIntoViewIfNeeded();
  await desk.evaluate(x=>x.scrollIntoView({block:'start'}));
  await save('02-administration-hvdc');
  await pick('ccgt:','0');
  assert.match(await desk.innerText(),/Centrale gaz à cycle combiné/);
  await pick('battery:stationary_10h','0');
  assert.match(await desk.innerText(),/Stockage longue durée/);
  await page.evaluate(()=>workspaceGoto('plant'));
  const battery=page.locator('.live-battery[data-battery-id="841"]');
  await battery.waitFor({timeout:18000}).catch(async e=>{console.error(JSON.stringify({errors,traffic:traffic.slice(-12),view:page.url(),text:(await page.locator('body').innerText()).slice(0,2200)}));throw e;});
  assert.match(await battery.innerText(),/Estuaire 10H/);
  assert.equal(await battery.locator('[data-a="batteryPower"][data-k="50"]').getAttribute('aria-pressed'),"true");
  await save('05-conduite-stockage',battery);
  assert.equal(actions.length,0,"la recette Chromium n'envoie aucune décision");
  assert.deepEqual(errors,[]);
  assert.deepEqual(row(),snapshotBefore);
  console.log(JSON.stringify({test:'Lot 6 Chromium · Feuille de route, Conduite, Administration et stockage',readOnly:true,errors,lossMW,openScreens:5}));
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
