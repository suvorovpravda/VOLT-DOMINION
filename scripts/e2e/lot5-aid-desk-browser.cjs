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
 const origin='https://voltaidqa.invalid';
 const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1','12345678901234567890').update(stamp).digest(),code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const setup=await worker.fetch(new Request(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({pin:'FixtureJetable!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'})}),env);
 assert.equal(setup.status,200);
 const cookie=setup.headers.get('set-cookie').split(';')[0];
 const s=G.configure(G.campaign(),"aix","easy","producer");s.cash=30_000;
 db.prepare('UPDATE mw_player SET game=?,speed=0,lease_until=0 WHERE id=1').run(JSON.stringify(s));
 const state=()=>JSON.parse(db.prepare('SELECT game FROM mw_player WHERE id=1').get().game);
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
  await page.goto(origin+'/#poste-ops',{waitUntil:'domcontentloaded',timeout:60000});
  try{
   await page.locator('#game[data-view="ops"] #vd-scada-sector').waitFor({timeout:30000});
   await page.evaluate(()=>workspaceGoto('projects','files'));
  }catch(e){console.error(JSON.stringify({traffic,errors,url:page.url(),page:(await page.locator('body').innerText()).slice(0,600)}));throw e;}
  const desk=page.locator('#project-aid-desk');
  await desk.waitFor({timeout:15000}).catch(async e=>{console.error(JSON.stringify({traffic,errors,url:page.url(),page:(await page.locator('body').innerText()).slice(0,600)}));throw e;});
  const click=async locator=>{await locator.waitFor({timeout:10000});await locator.evaluate(x=>x.click());};
  const start=state();
  await desk.locator('[name=aid-sector]').selectOption('2');
  await desk.locator('[name=aid-model]').selectOption('solar:');
  await click(desk.locator('[data-a=project-aid-check]'));
  await desk.getByText('Concession requise.').waitFor({timeout:10000});
  assert.equal(await desk.locator('[data-a=project-aid-budget]').count(),0);
  await desk.locator('[name=aid-sector]').selectOption('0');
  await click(desk.locator('[data-a=project-aid-check]'));
  await desk.getByText('Éligible au dépôt',{exact:true}).first().waitFor();
  assert.equal(state().cash,start.cash);
  assert.equal(state().projects.length,0);
  assert.equal(actions.length,0);
  await click(desk.locator('[data-a=project-aid-budget]'));
  const dialog=page.locator('dialog[open]');
  await dialog.waitFor();
  assert.match(await dialog.innerText(),/Aides publiques de campagne/);
  await dialog.locator('[name=project-aid][value=municipal]').check();
  assert.equal(state().cash,start.cash);
  await click(dialog.locator('[data-a=project-budget-confirm]'));
  await page.waitForFunction(()=>!document.querySelector('dialog[open]'),undefined,{timeout:12000});
  const q=state().projects.at(-1);
  assert.equal(actions.length,1);
  assert.equal(actions[0].response.rejected,false,actions[0].response.msg);
  assert.equal(q.stage,'finance');
  assert.equal(q.aids.municipal.status,'pending');
  assert.equal(start.cash-state().cash,q.deposit);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({test:'Administration / simulation, puis dépôt réel sur SQLite jetable',blocageTerritorial:true,simulationsSansDébit:2,dossiers:state().projects.length,acompteEUR:q.deposit*1000,aideEUR:q.aids.municipal.amount*1000,aide:q.aids.municipal.status,errors}));
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
