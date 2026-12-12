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
 const origin='https://volt-lot6-c3-ui.invalid';
 const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1','12345678901234567890').update(stamp).digest(),code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const setup=await worker.fetch(new Request(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({pin:'FixtureJetable!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'})}),env);
 assert.equal(setup.status,200);
 const cookie=setup.headers.get('set-cookie').split(';')[0];
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false,worldSeed:"AIX-2021"});
 s.owned=[0,1];s.linked=[0,1];s.supplyHome=true;s.rule="rivals";
 Object.assign(s,{t:25920,cash:2900,debt:4500,rep:88,marketOn:false});
 s.gridRoutes={1:{voltage:"hvdc",capacityMW:150,lossRate:.01243,distanceKm:23.89,at:576,cost:92918}};
 s.plants=[{id:140,k:"nuclear",z:0,readyAt:360,wireAt:420,on:true,wear:0,repairUntil:0},
  {id:141,k:"solar",z:1,readyAt:360,wireAt:420,on:true,wear:0,repairUntil:0}];
 s.fuels.gas=400;s.fuels.oil=300;s.fuels.h2=100;
 const id=91,rate=.115,term=36;
 s.termLoans=[{id,amount:1200,balance:1200,term,rate,payment:1200*(rate/12)/(1-(1+rate/12)**-term),due:s.t+576,paid:0,lateSince:null,interestPaid:0,lender:"meridienne",lenderName:"Caisse méridienne"}];s.termSeq=92;
 const history=structuredClone(s);history.t=s.t-7*288;history.rule="solo";history.marketOn=true;history.exchange=175;
 history.bankLedger={start:history.t,opening:history.cash,clipped:false,rows:[]};
 while(history.t<s.t)G.tick(history);
 const offset=s.cash-history.cash;
 s.bankLedger={...history.bankLedger,opening:history.bankLedger.opening+offset,
  rows:history.bankLedger.rows.map(r=>({...r,balance:r.balance+offset}))};
 s.history=Array.from({length:36},(_,i)=>({t:s.t-432+i*12,m:1.1}));
 db.prepare('UPDATE mw_player SET game=?,speed=0,lease_until=0 WHERE id=1').run(JSON.stringify(s));
 const row=()=>db.prepare('SELECT game,rev,speed FROM mw_player WHERE id=1').get(), snapshotBefore=row();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await context.addInitScript(()=>localStorage.setItem('volt-ui-shell-v1','os'));
  const actions=[],quotes=[],errors=[],traffic=[];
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
    if(input.op==='debtQuote')quotes.push({input,response:JSON.parse(data)});
   }
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:data});
  });
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  const out=process.env.VD_CAPTURE;if(out)fs.mkdirSync(out,{recursive:true});
  const save=async(name,locator)=>{if(out)await (locator??page).screenshot({path:path.join(out,name+".png"),timeout:15000});};
  try{
   await page.goto(origin+'/#poste-market/overview',{waitUntil:'domcontentloaded',timeout:60000});
   const patrimony=page.locator('#vd-bank-patrimony');
   await patrimony.waitFor({timeout:16000});
   assert.match(await patrimony.innerText(),/bilan patrimonial/i);
   const assetsBefore=await patrimony.locator('[data-patrimony-line="netAssets"]').innerText();
   const loansBefore=await patrimony.locator('[data-patrimony-line="bankLoans"]').innerText();
   assert.match(await patrimony.locator('[data-patrimony-line="interestCoverage"]').innerText(),/×/);
   await patrimony.evaluate(el=>el.scrollIntoView({block:'start'}));
   await save('01-banque-synthese-patrimoine');
   await page.evaluate(()=>workspaceGoto('market','credit'));
   const debt=page.locator('#vd-debt-desk'),open=debt.locator('[data-a=debt-open][data-id="91"]');
   await open.waitFor();await open.click();
   const modal=page.locator('dialog[open]'), debtForm=page.locator('#vd-debt-form');
   await debtForm.waitFor();
   const kind=debtForm.locator('[name=kind]'),submit=debtForm.locator('button[type=submit]');
   await kind.selectOption('refinance');
   await debtForm.locator('[name=bank]').selectOption('sillon');
   await submit.click();await page.waitForFunction(()=>!!document.querySelector('[data-a=debt-confirm]'));
   assert(quotes.at(-1)?.response.ui.debtQuote.ok,JSON.stringify(quotes.at(-1)?.response.ui.debtQuote));
   await save('02-prets-et-lignes-simulateur',modal);
   const close=modal.locator('[data-a=close]').first();
   if(await close.count()) await close.click(); else await page.keyboard.press('Escape');
   await open.click();
   await debtForm.waitFor();await kind.selectOption('prepay');
   await debtForm.locator('[name=principal]').fill('300000');
   await submit.click();await page.waitForFunction(()=>!!document.querySelector('[data-a=debt-confirm]'));
   assert(quotes.at(-1)?.response.ui.debtQuote.ok,JSON.stringify(quotes.at(-1)?.response.ui.debtQuote));
   assert.deepEqual(row(),snapshotBefore,"les deux devis ne débitent rien");
   await save('03-remboursement-anticipé-devis',modal);
   await modal.locator('[data-a=debt-confirm]').click();
   await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
   const receipt=actions.find(x=>x.input.action.type==='debtConfirm')?.response.debtReceipt;
   assert.ok(receipt,JSON.stringify(actions.at(-1)));
   assert.equal(receipt.principalCents,30_000_000);
   assert.equal(Math.round((snapshotBefore?JSON.parse(snapshotBefore.game).cash-JSON.parse(row().game).cash:0)*100000),receipt.totalCents);
   const receiptPanel=debt.locator('[data-debt-receipt], #vd-debt-receipt').first();
   await receiptPanel.waitFor();
   await save('04-reçu-serveur-remboursement',receiptPanel);
   await page.evaluate(()=>workspaceGoto('market','overview'));
   await patrimony.waitFor();
   assert.notEqual(await patrimony.locator('[data-patrimony-line="netAssets"]').innerText(),assetsBefore);
   assert.notEqual(await patrimony.locator('[data-patrimony-line="bankLoans"]').innerText(),loansBefore);
   await patrimony.evaluate(el=>el.scrollIntoView({block:'start'}));
   await save('05-banque-patrimoine-après-remboursement');
   assert.deepEqual(actions.map(x=>x.input.action.type),['debtConfirm']);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({test:'Synthèse patrimoniale, refinancement et reçu de remboursement',quotes:quotes.length,receipt,errors}));
  }catch(e){console.error(JSON.stringify({errors,traffic:traffic.slice(-18),url:page.url(),visible:(await page.locator('body').innerText()).slice(0,2800)}));throw e;}
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
