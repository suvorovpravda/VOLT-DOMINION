"use strict";
// E2E permanent #49/#65 — minage spot local, deux cas sur le même commit :
//  A) « plafond d'achat seul » : lot local alimenté par le surplus du groupe, plafond spot à 20 MW →
//     le lot produit, vend automatiquement ; le revenu affiché par lot correspond aux écritures
//     « Vente automatique de cryptos » du grand livre bancaire (réconciliation en centimes).
//  B) « véritable effacement réseau » : déficit réel derrière une liaison saturée →
//     état « Effacé : clients prioritaires », lot à 0 MW, aucune écriture crypto au grand livre.
// Calqué sur scripts/e2e/lot6-bank-patrimony-browser.cjs ; état construit comme la recette
// smoke-mining-spot-local.cjs (valeurs vérifiées par sonde). Ne pas modifier aurelius/*.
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
 const origin='https://volt-mining-spot-local.invalid';
 const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1','12345678901234567890').update(stamp).digest(),code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const setup=await worker.fetch(new Request(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({pin:'FixtureJetable!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'})}),env);
 assert.equal(setup.status,200);
 const cookie=setup.headers.get('set-cookie').split(';')[0];

 // ── Recette moteur (identique à la sonde vérifiée de la recette smoke-mining-spot-local) ──
 const run=(s,act)=>{const [n,m]=G.act(s,act);if(n===s)throw Error("action refusée : "+m);return n;};
 const change=(s,k,spotCeil)=>G.act(s,{type:"dispatchPolicy",k,spotCeil})[0];
 const base=(o={})=>{
  const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
  Object.assign(s,{cash:600000,rule:"solo",marketOn:true,supplyHome:o.supplyHome??false,
   owned:o.owned??[0],linked:o.linked??[0],storageMode:"charge"});
  const plants=[];
  if(o.generation!==false)plants.push({id:201,k:"ccgt",z:0,on:true,readyAt:0,wireAt:0,wear:0,fuelChain:true,fuelDepotId:204,fuelFeedAt:0},
   {id:202,k:"gas",z:0,on:true,readyAt:0,wireAt:0,wear:0});
  if(o.nuclear!==false)plants.push({id:205,k:"nuclear",z:0,on:true,readyAt:0,wireAt:0,wear:0});
  plants.push({id:203,k:"battery",z:0,model:"stationary_10h",on:true,readyAt:0,wireAt:0,wear:0});
  s.plants=plants;
  s.fuelInfrastructure=[{id:204,key:"depot",z:0,on:true,at:0,stock:1e6,capacity:1e6}];
  s.batteryBalances={203:70};
  if(o.gridRoutes)s.gridRoutes=structuredClone(o.gridRoutes);
  return s;
 };
 const seeded=(o={})=>{let s=base(o);s=run(s,{type:"chiaOrder",k:"one",site:0});
  s=run(s,{type:"fleetOrder",asset:"BTC",machine:"pro",rigs:20,host:"sla",term:"medium",plan:"growth",deal:"buy",settle:"store"});
  s.mining.fleet[0].at=0;s.mining.fleet[0].end=null;s.mining.fleet[0].paused=false;return s;};
 const addGridLot=(s,site,id,settle)=>{
  const proto=s.mining.fleet[0];
  s.mining.buildings=[{id:1,kind:"hall",z:site,deal:"buy",stage:"ready",end:null}];
  s.mining.fleet.push({...proto,id,host:"local",source:"grid",building:1,site,wireAt:0,started:true,supplyChain:false,settle,
   energyIntegration:{sectorId:site,link:"curtailment",required:true}});
  s.mining.chia.readyAt=0;
  return s;};
 const cryptoFlows=s=>(s.bankLedger?.rows??[]).reduce((t,r)=>t+(r.flows?.crypto??0),0);
 const autoCashSum=s=>Object.values(s.mining.ledger?.byAsset??{}).reduce((t,x)=>t+(x.autoCash??0),0);

 // ── Phase A · surplus accessible + plafond d'achat seul → le lot grille, revenu encaissé ──
 const s1=addGridLot(change(seeded(),"local",20),0,1002,"sell");
 for(let i=0;i<288;i++)G.tick(s1);
 const p1=G.preview(s1), r1002=p1.fleetRows.find(r=>r.id===1002);
 assert.equal(r1002.state,"En production","phase A : le lot doit produire sur le surplus");
 assert.ok(r1002.mw>0,"phase A : puissance appelée positive");
 assert.ok(r1002.bought<1e-6,"phase A : aucun achat au comptant (plafond seul, surplus suffisant)");
 assert.ok(r1002.cashPerHour>0,"phase A : revenu horaire positif");
 assert.ok(p1.spotProtection&&p1.spotProtection.spotCeil===20,"phase A : plafond d'achat appliqué");
 assert.ok(Math.abs(cryptoFlows(s1)-autoCashSum(s1))<1e-9,"phase A : écritures crypto == autoCash portefeuille");
 const obs1=s1.mining.fleet.find(l=>l.id===1002).observedFinance;
 assert.ok(obs1&&obs1.soldEUR>0,"phase A : suivi réel du lot mesuré");
 assert.ok(Math.abs(obs1.soldEUR-cryptoFlows(s1)*1000)<1e-3,"phase A : soldEUR du lot == écritures crypto du grand livre");

 // ── Phase B · déficit réel derrière liaison saturée → effacement « clients prioritaires » ──
 const s2raw=seeded({owned:[0,1],linked:[0,1]});
 const DE=G.preview(s2raw).zoneDemand[1].projected;
 s2raw.gridRoutes={1:{voltage:"hvdc",capacityMW:Math.max(0,DE-5),lossRate:.01243,distanceKm:23.89,at:s2raw.t,cost:100}};
 const s2=change(addGridLot(s2raw,1,1002,"sell"),"local",20);
 for(let i=0;i<24;i++)G.tick(s2);
 const p2=G.preview(s2), e1002=p2.fleetRows.find(r=>r.id===1002);
 assert.equal(e1002.state,"Effacé : clients prioritaires","phase B : effacement par déficit clients");
 assert.ok(e1002.mw<1e-8,"phase B : le lot ne consomme plus");
 assert.ok(!(e1002.cashPerHour>0),"phase B : plus de revenu horaire");
 assert.equal(cryptoFlows(s2),0,"phase B : aucune écriture crypto au grand livre");
 const obs2=s2.mining.fleet.find(l=>l.id===1002).observedFinance;
 assert.ok(obs2&&obs2.soldEUR===0,"phase B : suivi réel du lot à zéro");

 // ── Injection en base puis navigateur ──
 const inject=s=>db.prepare('UPDATE mw_player SET game=?,speed=0,lease_until=0 WHERE id=1').run(JSON.stringify(s));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM??'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const errors=[],traffic=[],uiSnaps=[];
 let page;
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await context.addInitScript(()=>localStorage.setItem('volt-ui-shell-v1','os'));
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
    try{
     const input=JSON.parse(body),resp=JSON.parse(data);
     if(resp&&resp.ok&&resp.ui)uiSnaps.push({view:input.view??resp.view??null,ui:resp.ui});
    }catch{}
   }
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:data});
  });
  page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  const out=process.env.VD_CAPTURE;if(out)fs.mkdirSync(out,{recursive:true});
  const save=async(name,locator)=>{if(out)await (locator??page).screenshot({path:path.join(out,name+".png"),timeout:15000});};
  // Montants fr-FR : « 1 234,56 € », espaces fines, signe moins typographique.
  const parseMoney=s=>{const m=String(s).replace(/[\s\u00a0\u202f\u2009]/g,"").replace(/−/g,"-").match(/-?\d+(?:[.,]\d+)?/);return m?parseFloat(m[0].replace(",",".")):null;};
  // Valeur d'une ligne `<div class="row"><span>libellé</span><b>valeur</b></div>`.
  const getRow=async(scope,label)=>{const rows=scope.locator('div.row');const n=await rows.count();
   for(let i=0;i<n;i++){const r=rows.nth(i);if(((await r.locator('span').first().innerText()).trim())===label)return (await r.locator('b').innerText()).trim();}
   return null;};
  const uiFor=(view,key)=>{for(let i=uiSnaps.length-1;i>=0;i--){const s=uiSnaps[i];if((s.view===view||s.view==null)&&s.ui[key])return s.ui;}return null;};
  const selectLot=async id=>{
   await page.locator(`button[data-a="mine-select-lot"][data-id="${id}"]`).click();
   await page.waitForFunction(lot=>{const b=document.querySelector(`button[data-a="mine-select-lot"][data-id="${lot}"]`);return b?.getAttribute("aria-pressed")==="true";},id,{timeout:15000});
  };
  const openOperations=async()=>{
   const det=page.locator('details[data-live-details="bank-statement-operations"]');
   await det.waitFor({timeout:15000});
   if(!(await det.evaluate(el=>el.open)))await det.locator('summary').click();
  };

  // ── Phase A dans l'UI : parc miné, puis relevé bancaire réconcilié ──
  inject(s1);
  await page.goto(origin+'/#poste-mining/fleet',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('.mine-lot-index button[data-id="1002"]',{timeout:20000});
  const uiA=uiFor('mining','workshop');
  assert.ok(uiA,"phase A : payload UI du poste minage capturé");
  const rowA=uiA.workshop.fleet.find(l=>l.id===1002);
  assert.ok(rowA,"phase A : lot 1002 présent dans le parc");
  assert.equal(rowA.state,"En production");
  assert.ok(rowA.mw>0&&rowA.bought<1e-6);
  assert.ok(rowA.cashPerHour>0);
  assert.ok(rowA.observedFinance&&rowA.observedFinance.soldEUR>0,"phase A : suivi réel du lot capturé");
  assert.ok(uiA.workshop.portfolio.autoCash>0,"phase A : portefeuille avec ventes automatiques");
  assert.ok(Math.abs(uiA.workshop.sold-uiA.workshop.portfolio.autoCash)<1e-9,"phase A : ventes du parc == portefeuille");

  const fleetA=page.locator('.mine-profit-fleet');
  assert.match(await fleetA.innerText(),/Diagnostic du parc/);
  const lotSecA=fleetA.locator('.mine-work-grid > section').filter({hasText:"Lot 1002"});
  assert.equal((await getRow(lotSecA,"État")),"En production","phase A : état affiché par lot dans le diagnostic du parc");
  const portATxt=await fleetA.locator('> p',{hasText:"Ventes automatiques enregistrées"}).innerText();
  const portA=parseMoney(portATxt.match(/portefeuille\) :([^€]+)€/)[1]);
  assert.ok(portA!==null&&Math.abs(portA-uiA.workshop.portfolio.autoCash*1000)<0.02,"phase A : montant portefeuille affiché == autoCash");

  await selectLot(1002);
  const detailA=page.locator('#mine-lot-detail');
  assert.match(await detailA.locator('header').innerText(),/LOT 1002/);
  assert.equal((await detailA.locator('.mine-status').innerText()).trim(),"En production");
  assert.match(await detailA.locator('.mine-state p').innerText(),/Production au rythme actuel/);
  const hourA=parseMoney(await getRow(detailA,"Ventes régulières au rythme actuel"));
  assert.ok(hourA!==null&&hourA>0.5&&Math.abs(hourA-rowA.cashPerHour)<0.02,"phase A : revenu horaire affiché == cashPerHour");
  assert.ok((await detailA.innerText()).includes("Vente automatique"),"phase A : règlement automatique affiché pour le lot 1002");
  const soldA=parseMoney(await getRow(detailA,"Ventes automatiques réellement encaissées"));
  assert.ok(soldA!==null&&Math.abs(soldA-rowA.observedFinance.soldEUR)<0.02,"phase A : ventes réellement encaissées affichées == suivi réel du lot");
  await save('mining-a-parc');

  await page.evaluate(()=>workspaceGoto('market','statement'));
  const stA=page.locator('section.vd-bank-statement[aria-labelledby="bank-statement-title"]');
  await stA.waitFor({timeout:20000});
  assert.match(await stA.locator('#bank-statement-title').innerText(),/Relevé du compte/);
  assert.match(await stA.innerText(),/Écart de rapprochement/);
  const uiBankA=uiFor('market','bankStatement');
  assert.ok(uiBankA&&uiBankA.cashLedger,"phase A : relevé bancaire capturé");
  const ledgerA=uiBankA.cashLedger;
  assert.equal(ledgerA.reconciled,true,"phase A : grand livre rapproché de la caisse");
  assert.ok(Math.abs(ledgerA.gapCents)<=1,"phase A : écart de rapprochement ≤ 1 centime");
  const cryptoCentsA=ledgerA.byFlowCents?.crypto??0;
  assert.ok(cryptoCentsA>0,"phase A : écritures « Vente automatique de cryptos » au grand livre");
  assert.ok(Math.abs(cryptoCentsA-uiA.workshop.portfolio.autoCash*100000)<=1,"phase A : centimes crypto == portefeuille en centimes");
  const sumRowsA=uiBankA.bankStatement.rows.reduce((t,r)=>t+(r.flows?.crypto??0),0);
  assert.ok(Math.abs(sumRowsA-uiA.workshop.portfolio.autoCash)<1e-6,"phase A : somme des flux crypto du relevé == autoCash");
  assert.ok(Math.abs(rowA.observedFinance.soldEUR-cryptoCentsA/100)<0.01,"phase A : suivi réel du lot == écritures crypto en euros");
  await openOperations();
  const flowA=stA.locator('tbody tr').filter({hasText:"Flux d’exploitation"}).first();
  await flowA.locator('button[data-a="bank-statement-detail"]').click();
  const drawerA=stA.locator('#vd-bank-operation-detail');
  await drawerA.waitFor({timeout:8000});
  assert.match(await drawerA.innerText(),/Vente automatique de cryptos/,"phase A : le détail nominalise les ventes de cryptos");
  await save('mining-a-releve');

  // ── Phase B dans l'UI : effacement réseau, lot arrêté, zéro écriture crypto ──
  inject(s2);
  await page.reload({waitUntil:'domcontentloaded',timeout:60000});
  const stB=page.locator('section.vd-bank-statement[aria-labelledby="bank-statement-title"]');
  await stB.waitFor({timeout:20000});
  const uiBankB=uiFor('market','bankStatement');
  assert.ok(uiBankB&&uiBankB.cashLedger,"phase B : relevé bancaire capturé");
  const ledgerB=uiBankB.cashLedger;
  assert.equal(ledgerB.reconciled,true,"phase B : grand livre toujours rapproché");
  assert.ok(!(ledgerB.byFlowCents?.crypto>0),"phase B : aucune écriture crypto au grand livre");
  await openOperations();
  const flowB=stB.locator('tbody tr').filter({hasText:"Flux d’exploitation"});
  if(await flowB.count()){
   await flowB.first().locator('button[data-a="bank-statement-detail"]').click();
   const drawerB=stB.locator('#vd-bank-operation-detail');
   await drawerB.waitFor({timeout:8000});
   assert.ok(!(await drawerB.innerText()).includes("Vente automatique de cryptos"),"phase B : le détail d'un flux n'affiche aucune vente de cryptos");
  }
  await save('mining-b-releve');

  await page.evaluate(()=>workspaceGoto('mining','fleet'));
  await page.waitForSelector('.mine-lot-index button[data-id="1002"]',{timeout:20000});
  const uiB=uiFor('mining','workshop');
  assert.ok(uiB,"phase B : payload UI du poste minage capturé");
  const rowB=uiB.workshop.fleet.find(l=>l.id===1002);
  assert.ok(rowB);
  assert.equal(rowB.state,"Effacé : clients prioritaires");
  assert.ok(rowB.mw<1e-8,"phase B : le lot ne consomme plus dans l'UI");
  assert.ok(!(rowB.cashPerHour>0),"phase B : revenu horaire nul dans l'UI");
  assert.ok(rowB.observedFinance&&rowB.observedFinance.soldEUR===0,"phase B : suivi réel du lot à zéro");
  assert.ok(Math.abs(uiB.workshop.portfolio.autoCash)<1e-9,"phase B : portefeuille sans ventes automatiques");

  assert.equal((await page.locator('button[data-a="mine-select-lot"][data-id="1002"] small').innerText()).trim(),"Effacé : clients prioritaires","phase B : motif affiché dans l'index des lots");
  await selectLot(1002);
  const detailB=page.locator('#mine-lot-detail');
  assert.match(await detailB.locator('header').innerText(),/LOT 1002/);
  assert.equal((await detailB.locator('.mine-status').innerText()).trim(),"Effacé : clients prioritaires","phase B : motif affiché sur la carte du lot");
  assert.match(await detailB.locator('.mine-state p').innerText(),/clients prioritaires/,"phase B : note pédagogique « Le réseau livre d'abord les clients prioritaires »");
  const soldB=parseMoney(await getRow(detailB,"Ventes automatiques réellement encaissées"));
  assert.ok(soldB!==null&&soldB===0,"phase B : ventes réellement encaissées à zéro");
  const portBTxt=await page.locator('.mine-profit-fleet > p',{hasText:"Ventes automatiques enregistrées"}).innerText();
  const portB=parseMoney(portBTxt.match(/portefeuille\) :([^€]+)€/)[1]);
  assert.ok(portB!==null&&Math.abs(portB)<0.005,"phase B : portefeuille à zéro");
  await save('mining-b-parc');

  assert.deepEqual(errors,[],"aucune erreur JavaScript page pendant le parcours");
  console.log(JSON.stringify({test:'Minage spot local : plafond seul → revenu réconcilié ; effacement réseau → lot arrêté',
   phaseA:{state:rowA.state,soldEUR:+rowA.observedFinance.soldEUR.toFixed(4),cashPerHourEURh:+rowA.cashPerHour.toFixed(4),cryptoCents:cryptoCentsA,gapCents:ledgerA.gapCents,drawernominalise:"Vente automatique de cryptos"},
   phaseB:{state:rowB.state,soldEUR:rowB.observedFinance.soldEUR,cryptoCents:ledgerB.byFlowCents?.crypto??0,gapCents:ledgerB.gapCents},errors}));
 }catch(e){console.error(JSON.stringify({errors,traffic:traffic.slice(-18),url:page.url(),visible:(await page.locator('body').innerText()).slice(0,2800)}));throw e;}
 finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});