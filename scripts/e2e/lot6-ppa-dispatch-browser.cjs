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
 const origin='https://volt-lot6-c2-ui.invalid';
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
  try{
   await page.goto(origin+'/#poste-arena/ppa',{waitUntil:'domcontentloaded',timeout:60000});
   const desk=page.locator('#vd-ppa-desk'), form=desk.locator('#vd-ppa-negotiate');
   await form.waitFor({timeout:16000});
   await form.locator('[name=z]').selectOption('1');
   await form.locator('[name=kind]').selectOption('industrial');
   await form.locator('[name=mw]').fill('2');
   await form.locator('[name=days]').fill('30');
   await form.locator('[name=rate]').fill('100');
   await form.locator('button[type=submit]').click();
   await desk.locator('[data-a=ppa-sign]').waitFor();
   assert.deepEqual(row(),snapshotBefore,"le devis ne crée aucun mouvement");
   await desk.locator('[data-a=ppa-sign]').click();
   const contract=desk.locator('[data-ppa-contract]').first();await contract.waitFor();
   assert.equal(actions.filter(x=>x.input.action.type==='ppaSign').length,1);
   if(out){await contract.scrollIntoViewIfNeeded();await save('01-marches-ppa-signe');}
   await page.evaluate(()=>workspaceGoto('plant'));
   const settings=page.locator('#vd-dispatch-policy');await settings.waitFor();
   await settings.locator('[data-a=dispatch-edit]').click();
   const edit=page.locator('#dispatch-policy-form');await edit.waitFor();
   await edit.locator('[name=profile]').selectOption('local');
   await edit.locator('[name=spotCeil]').fill('200');
   await edit.locator('button[type=submit]').click();
   await page.waitForFunction(()=>!document.querySelector('#dispatch-policy-form'));
   const settled=JSON.parse(row().game);assert.deepEqual({profile:settled.dispatchPolicy.profile,spotCeil:settled.dispatchPolicy.spotCeil},{profile:'local',spotCeil:200});
   assert.match(await settings.innerText(),/Pas d’effacement au titre du prix/);
   await save('02-conduite-préséance',settings);
   settled.energyCrisis={profile:'reference',startTick:settled.t-2016,lastPhase:'Pic'};
   db.prepare('UPDATE mw_player SET game=? WHERE id=1').run(JSON.stringify(settled));
   await page.reload();
   await settings.waitFor();
   assert.match(await settings.innerText(),/200\b/);
   assert.match(await settings.innerText(),/Effacement actif/);
   await save('03-conduite-effacement',settings);
   await page.evaluate(()=>workspaceGoto('ops'));
   const scada=page.locator('#vd-scada-sector');
   const check=async width=>{
    await page.setViewportSize({width,height:1000});
    await scada.waitFor();
    const layout=await scada.evaluate(el=>{
     const badge=el.querySelector('.vd-scada-hvdc'),label=badge?.previousElementSibling;
     const last=el.querySelector('thead th:last-child'), spans=last?.querySelectorAll('span');
     const scroller=el.querySelector('.vd-scada-scroll');
     scroller.scrollLeft=scroller.scrollWidth;
     return {gap:badge.getBoundingClientRect().top-label.getBoundingClientRect().bottom,
      widths:[...spans].map(x=>[x.scrollWidth,x.clientWidth]),lastText:last.textContent,
      fullyInScroll:last.getBoundingClientRect().right<=scroller.getBoundingClientRect().right+2};
    });
    assert.equal(layout.lastText,'Décharge batterie');
    assert(layout.gap>=2,JSON.stringify(layout));
    assert(layout.widths.every(([scroll,client])=>scroll<=client+1)&&layout.fullyInScroll,JSON.stringify(layout));
    return {width,...layout};
   };
   const widths=[await check(960),await check(1440)];
   await save('04-conduite-liaisons-hvdc',scada);
   assert.deepEqual(actions.map(x=>x.input.action.type),['ppaSign','dispatchPolicy']);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({test:'Marchés PPA, consigne persistée, seuil sous choc et tableau HVDC',actions:actions.map(x=>x.input.action.type),widths,errors}));
  }catch(e){console.error(JSON.stringify({errors,traffic:traffic.slice(-18),url:page.url(),visible:(await page.locator('body').innerText()).slice(0,2800)}));throw e;}
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
