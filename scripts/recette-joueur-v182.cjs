const {chromium}=require('playwright');
const {DatabaseSync}=require('node:sqlite');
const {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync}=require('node:fs');
const {createHash,createHmac,randomBytes}=require('node:crypto');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {performance}=require('node:perf_hooks');
const {setTimeout:wait}=require('node:timers/promises');
const assert=require('node:assert/strict');
const sha=x=>createHash('sha256').update(x).digest('hex');
const out=process.env.VD_OUT||'/tmp/volt-player/results';
const capture=process.env.VD_CAPTURE||'';
const pilot=process.env.VD_DESKTOP_PILOT==='1'||process.env.VD_DESKTOP_PILOT==='suite';
const extension=process.env.VD_DESKTOP_PILOT==='suite';
const origin='https://recette-volt-joueur.invalid';
const input=process.env.VD_COPY;
if(!input)throw Error('Export officiel requis');
const original=readFileSync(input),envelope=JSON.parse(original),payload=envelope.gameJson,seed=JSON.parse(payload);
assert.equal(envelope.format,'volt-campaign-copy/v2');
assert.equal(envelope.bytes,Buffer.byteLength(payload));assert.equal(envelope.sha256,sha(payload));
mkdirSync(out,{recursive:true});
const txt=x=>String(x??'').replace(/\s+/g,' ').trim().slice(0,460);
const log=(test,data={})=>console.log(JSON.stringify({test,...data}));
const nround=n=>Number.isFinite(n)?Math.round(n*1e6)/1e6:null;
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),'volt-isole-')),db=new DatabaseSync(join(dir,'joueur.sqlite'));
 const now=Date.now;let ms=now(),browser;
 const snapshots=new Map(),history=[],errors=[],timings=[],during=[],blockedRemote=new Set();let fault=false,cutNextCrypto=false,cryptoCut=null,releaseCrypto;
 try{
  db.exec(readFileSync(join(__dirname,'../drizzle/0000_player.sql'),'utf8'));
  const DB={prepare(sql){return {bind(...a){const p=db.prepare(sql);return {first:async()=>p.get(...a)??null,run:async()=>p.run(...a),all:async()=>({results:p.all(...a)})}}}},async batch(q){db.exec('BEGIN');try{const r=[];for(const x of q)r.push(await x.run());db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}};
  const worker=(await import(pathToFileURL((process.env.VD_WORKER||join(__dirname,'../dist/server/index.js'))))).default;
  const env={DB,MEGAWATT_AUTH_KEY:randomBytes(32).toString('hex')};
  const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(ms/30000)));
  const h=createHmac('sha1','12345678901234567890').update(stamp).digest(),code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
  const setup=await worker.fetch(new Request(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({pin:'CopieJetable!43',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'})}),env);
  assert.equal(setup.status,200);const cookie=setup.headers.get('set-cookie').split(';')[0];
  db.prepare('UPDATE mw_player SET game=?,speed=0,clock_at=?,lease_until=0 WHERE id=1').run(payload,ms);
  const row=()=>db.prepare('SELECT game,rev,speed FROM mw_player WHERE id=1').get(), game=()=>JSON.parse(row().game);
  assert.equal(row().game,payload);
  const isolatedFlags=[];
  if(seed.shift||seed.autoContinue||seed.backgroundLease){
   isolatedFlags.push(...['shift','autoContinue','backgroundLease'].filter(k=>seed[k]));
   const s={...seed,shift:null,autoContinue:false};delete s.backgroundLease;
   db.prepare('UPDATE mw_player SET game=? WHERE id=1').run(JSON.stringify(s));
  }
  const version=await worker.fetch(new Request(origin+'/api/version'),env);
  log('source',{build:(await version.json()).version,sha256:envelope.sha256,bytes:envelope.bytes,t:seed.t,cashKEUR:nround(seed.cash),owned:seed.owned,linked:seed.linked,batteries:seed.plants.filter(p=>p.k==='battery').length,isolatedFlags});
  Date.now=()=>ms;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage',...(capture?['--disable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])]});
  const ctx=await browser.newContext({viewport:{width:1440,height:pilot?900:1000},serviceWorkers:'block'});
  await ctx.addInitScript(()=>localStorage.setItem('volt-ui-shell-v1','os'));
  await ctx.route('**/*',async route=>{
   const rq=route.request(),u=new URL(rq.url());
   if(u.origin!==origin){blockedRemote.add(u.hostname);return route.abort();}
   try{
    const a=rq.method()==='POST'?rq.postDataJSON():null;
    // Never leave this in-memory account or perform destructive account/campaign operations.
    if(a&&((u.pathname==='/api/play'&&['reset','restore','hq','shift'].includes(a.op))||/pin|rotate|reset|restore|login|setup/i.test(u.pathname))){return route.abort();}
    const s=performance.now();
    const r=await worker.fetch(new Request(rq.url(),{method:rq.method(),headers:{...rq.headers(),Cookie:cookie},body:rq.postData()??undefined}),env);
    const raw=Buffer.from(await r.arrayBuffer()),dt=performance.now()-s;
    if(a&&u.pathname.startsWith('/api/')){
     let j={};try{j=JSON.parse(raw)}catch{}
     if(cutNextCrypto&&a.action?.type==="cryptoBuy"){
      cutNextCrypto=false;cryptoCut={action:a.action,receipt:j.marketReceipt};
      await Promise.race([new Promise(resolve=>{releaseCrypto=resolve;}),wait(5000)]);
      return route.abort("connectionreset");
     }
     if(j.game&&j.ui&&a.view)snapshots.set(a.view,j);
     if(a.op==='read')timings.push({view:a.view,ms:nround(dt)});
     else if(!['presence'].includes(a.op)){
      const q=j.marketReceipt??j.order??null;
      history.push({path:u.pathname,view:a.view,op:a.op??null,action:a.action?.type??null,http:r.status,rejected:!!j.rejected,reason:txt(j.msg??j.error??j.reason),t:j.game?.t??game().t,cashKEUR:nround(j.game?.cash??game().cash),receipt:q?{status:q.status,quantity:q.quantity??null,amountCents:q.amountCents??q.costCents??null,due:q.at??null}:null,fulfillment:j.fulfillment?.status??j.fulfillment?.state??null});
     }
    }
    if(fault&&u.pathname==='/api/gas-market/status')await wait(650);
    await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:raw});
   }catch(e){errors.push({type:'route',path:u.pathname,error:e.name});await route.abort().catch(()=>{});}
  });
  const page=await ctx.newPage();
  const watch=p=>{
   p.on('pageerror',e=>errors.push({type:'js',error:txt(e.message)}));
   p.on('console',m=>{if(m.type()==='error')errors.push({type:'console',error:txt(m.text()).replace(/https?:\/\/[^\s]+/g,'[origine]')});});
  };watch(page);
  const tap=async(sel)=>{const b=page.locator(sel).filter({visible:true}).first();if(!await b.count()||!await b.isEnabled())return false;await b.evaluate(el=>el.click());return true};
  const clickInPage=async sel=>page.locator(sel).filter({visible:true}).first().evaluate(el=>el.disabled?false:(el.click(),true));
  const dialog=page.locator('dialog[open]').first();
  const exists=async sel=>!!await page.locator(sel).filter({visible:true}).count();
  const textView=()=>page.locator('#viewpanel').innerText({timeout:3000});
  async function route(view,part,selector){
   await page.evaluate(([v,p])=>workspaceGoto(v,p),[view,part??null]);
   await page.locator('#game[data-view="'+view+'"] #viewpanel :is('+selector+')').first().waitFor({timeout:24000});
   await page.waitForFunction(v=>snapshot?.view===v,view,{timeout:12000});
  }
  async function step(name,fn){if(process.env.VD_FILTER&&!new RegExp(process.env.VD_FILTER).test(name))return null;try{const x=await fn();log(name,typeof x==='object'&&x?x:{ok:x??true});return x}catch(e){log(name,{ok:false,error:txt(e.message)});return null}}
  async function idle(){await page.waitForFunction(()=>!busy&&!polling,undefined,{timeout:12000}).catch(()=>{});}
  async function advance(n){const s=row().speed;assert(s>0,'Vitesse effective nulle'); const t=game().t;
   for(let i=0;i<n;i+=5){ms+=Math.min(5,n-i)*5000/s;await page.evaluate(()=>read(true));await idle();
    const st=game();during.push({t:st.t,speed:row().speed,cashKEUR:nround(st.cash),shortage:nround(st.shortage??st.lastShortage),safety:st.safeFlag?.heading??null,batteries:st.plants.filter(p=>p.k==='battery').length});if(!row().speed)break;}
   return game().t-t;
  }
  async function speed(k){
   await idle();
   const sel='#vd-work-toolbar [data-a="speed"][data-k="'+k+'"], #vd-work-toolbar [data-speed="'+k+'"]';
   let found=await clickInPage(sel).catch(()=>false);
   if(!found){
    const label=k===0?/^(Pause|Mettre en pause)$/:new RegExp('^(×'+k+'|Vitesse '+k+')$');
    const c=page.locator('#vd-work-toolbar').getByRole('button',{name:label}).first();
    if(await c.count()){await c.evaluate(b=>b.click());found=true;}
   }
   if(!found)return {ok:false,reason:'Commande de vitesse introuvable'};
   await idle();
   const pending=await dialog.count()?txt(await dialog.innerText()):null;
   if(k&&row().speed!==k&&pending){
    const b=dialog.getByRole('button',{name:/Poursuivre|Reprendre malgré|Confirmer la reprise|Continuer sans|Reprendre quand même/i}).first();
    if(await b.count()){await b.click();await idle();}
   }
   return {ok:row().speed===k,requested:k,effective:row().speed,pending};
  }
  async function escape(){if(await dialog.count()){await page.keyboard.press('Escape');await idle();}}
  const spot=()=>snapshots.get('ops')?.ui.sectorTransport??[];
  function currentFinancial(){const st=game();return {tick:st.t,cashKEUR:nround(st.cash),depot:(st.fuelInfrastructure??[]).length,co2:nround(st.co2Bank??st.quotas??NaN),assets:st.plants.length}}
  await page.goto(origin+'/#poste-ops',{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('#game[data-view="ops"] #vd-scada-sector').waitFor({timeout:45000});
  if(process.env.VD_CRYPTO_RECOVERY==="1"){
   await route('cryptomarket',null,'.mkt-terminal');
   const orv='[data-k="ORV"]';
   await tap('[data-a="mkt-coin-focus"]'+orv);
   const ticket=(side,size)=>'[data-a=crypto-trade-review][data-side="'+side+'"][data-size="'+size+'"]'+orv;
   const confirm='dialog[open] [data-a=crypto-trade-confirm]';
   const shownReceipt=/REÇU SERVEUR[\s\S]*Ordre enregistré/;
   const cashCents=()=>Math.round(game().cash*100000);
   const coins=()=>game().mining.sideWallet.BTC??0;
   const beforeBuy={cash:cashCents(),coins:coins()};
   assert(await tap(ticket("buy",10)));
   cutNextCrypto=true;
   assert(await tap(confirm));
   await page.waitForFunction(()=>document.querySelector('dialog[open] [data-a=crypto-trade-confirm]')?.disabled);
   const timeout=performance.now()+5000;
   while(!cryptoCut&&performance.now()<timeout)await wait(25);
   assert(cryptoCut?.receipt,"Le serveur a enregistré l’ordre avant la coupure");
   assert.equal(cryptoCut.receipt.amountCents,-1_000_000);
   const locked=await page.locator(confirm).isDisabled();
   await page.locator(confirm).evaluate(el=>el.click());
   releaseCrypto();
   await dialog.getByText("Reprendre la même référence",{exact:true}).waitFor({timeout:15000});
   assert(locked);
   const afterCut={cash:cashCents(),coins:coins()};
   assert.equal(afterCut.cash-beforeBuy.cash,-1_000_000);
   assert(afterCut.coins>beforeBuy.coins);
   await page.reload({waitUntil:"domcontentloaded"});
   await route('cryptomarket',null,'.mkt-terminal');
   assert(await tap(ticket("buy",10)));
   assert.match(await dialog.innerText(),new RegExp(cryptoCut.receipt.id));
   assert(await tap('dialog[open] [data-a=market-order-retry]'));
   await dialog.getByText("Ordre enregistré",{exact:true}).waitFor({timeout:15000});
   assert.match(await dialog.innerText(),shownReceipt);
   assert.match(await dialog.innerText(),new RegExp(cryptoCut.receipt.id));
   assert.equal(cashCents(),afterCut.cash);
   assert.equal(coins(),afterCut.coins);
   assert.equal(Object.values(game().marketOrderReceipts??{}).filter(r=>r.type==="cryptoBuy").length,
    Object.values(seed.marketOrderReceipts??{}).filter(r=>r.type==="cryptoBuy").length+1);
   await escape();
   await page.waitForFunction(()=>!marketOrderBusy);
   await route('cryptomarket',null,'.mkt-terminal');
   await tap('[data-a="mkt-coin-focus"]'+orv);
   assert(await tap(ticket("sell",25)));
   assert(await tap(confirm));
   await dialog.getByText("Ordre enregistré",{exact:true}).waitFor({timeout:15000});
   const sale=Object.values(game().marketOrderReceipts).findLast(r=>r.type==="cryptoSell");
   assert.match(await dialog.innerText(),shownReceipt);
   assert(sale?.amountCents>0&&sale.quantity<0);
   assert.equal(cashCents()-afterCut.cash,sale.amountCents);
   assert(Math.abs(coins()-afterCut.coins-sale.quantity)<1e-12);
   await escape();
   await page.waitForFunction(()=>!marketOrderBusy);
   await route('cryptomarket',null,'.mkt-terminal');
   const cashBeforeNormalBuy=cashCents();
   assert(await tap(ticket("buy",10)));
   assert(await tap(confirm));
   await dialog.getByText("Ordre enregistré",{exact:true}).waitFor({timeout:15000});
   assert.match(await dialog.innerText(),shownReceipt);
   assert.equal(cashCents()-cashBeforeNormalBuy,-1_000_000);
   assert(!errors.some(e=>e.type==="js"||e.type==="route"),JSON.stringify(errors));
   assert.equal(readFileSync(input).equals(original),true);
   assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,"ok");
   log('crypto-campagne-coupure-et-recu',{ok:true,tick:game().t,buyCents:cryptoCut.receipt.amountCents,buyUnits:cryptoCut.receipt.quantity,
    cutAfterCommit:true,locked,reload:true,sameRef:true,extraDebitCents:0,sellCents:sale.amountCents,sellUnits:sale.quantity,
    immediateBuyReceipt:true,immediateSellReceipt:true,integrity:"ok",originalUnchanged:true});
   return;
  }
  if(capture){
   const screens=extension?[['atlas','map','local','#euro-stage'],['minage','mining','chia','.vd-chia-fleet'],['marches','rivals',null,'.mkt-table'],['agenda','agenda',null,'.vd-agenda-calendar']]:pilot?[['accueil','overview',null,'.company-priorities'],['banque','market',null,'.vd-bank-metrics'],['administration','projects','files','#energy-project-files'],['conduite','ops',null,'#vd-scada-sector']]:[['banque','market',null,'.vd-bank'],['administration','projects',null,'.vd-admin-project-layout'],['atlas','map','local','#euro-stage'],['minage','mining','chia','#chia-farming-main'],['conduite','ops',null,'#vd-scada-sector']];
   for(const [label,v,p,sel] of screens){
    await step('capture-'+label,async()=>{
     await route(v,p,sel);await idle();await page.evaluate(()=>window.scrollTo(0,0));
     const scope=await page.locator('#viewpanel '+sel).first().boundingBox();
     const theme=await page.evaluate(()=>({id:document.documentElement.dataset.uiTheme,scrollHeight:document.scrollingElement.scrollHeight,screen:innerHeight,body:getComputedStyle(document.body).backgroundColor,panels:[...document.querySelectorAll('#briefpanel,#advisory-rail,#agenda-rail')].map(x=>({id:x.id,height:x.getBoundingClientRect().height})),content:document.querySelector('#viewpanel').getBoundingClientRect().top}));
     await page.screenshot({path:join(out,capture+'-'+label+'.png'),animations:'disabled',timeout:45000});
     if(pilot){
      const bounds=await page.evaluate(selector=>{
       const box=x=>{const b=x?.getBoundingClientRect();return b?{x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom}:null};
       const work=document.getElementById("vd-desk-work");
       const drawer=document.getElementById("vd-desk-drawer");
       const kpis=[...document.querySelectorAll("#vd-desk-kpis dl>div, #viewpanel .vd-bank-five > div, #viewpanel .pc-desk > .pc-kpis>*")].filter(x=>x.getClientRects().length&&!x.closest("[hidden]"));
       return {window:box(document.getElementById("main")),sidebar:box(document.getElementById("vd-work-sections")),
        work:box(work),focus:box(document.querySelector("#viewpanel "+selector)),dock:box(document.querySelector(".os-dock")),drawerClosed:drawer?.hidden,
        pageOverflow:document.scrollingElement.scrollHeight-innerHeight,pageScroll:window.scrollY,innerOverflow:work?.scrollHeight-work?.clientHeight,
        kpis:kpis.map(box),sidebarItems:document.querySelectorAll("#vd-work-sections button").length};
      },sel);
      assert(bounds.window.x>=30&&bounds.sidebar.w>=220&&bounds.sidebar.w<=240&&bounds.sidebar.x<bounds.work.x);
      assert(bounds.focus.y>=80&&bounds.focus.y<500&&bounds.dock.y>bounds.window.bottom,JSON.stringify(bounds));
      assert(bounds.drawerClosed);
      if(extension&&label==='atlas')assert(bounds.focus.y<345&&bounds.focus.bottom<=bounds.work.bottom+2,JSON.stringify(bounds));
      if(!extension)assert(bounds.kpis.length>=4&&bounds.kpis.length<=5&&new Set(bounds.kpis.map(x=>x.y)).size===1);
      assert(bounds.pageScroll===0&&bounds.pageOverflow<=4,JSON.stringify(bounds));
      await page.locator("#vd-desk-alerts").press("Enter");
      assert.equal(await page.locator("#vd-desk-drawer").isVisible(),true);
      await page.locator('#vd-desk-drawer [data-desk-toggle="close"]').press("Enter");
      assert.equal(await page.locator("#vd-desk-drawer").isVisible(),false);
      return {ok:true,...bounds};
     }
     const fold=page.locator('#vd-campaign-alerts');
     let layout=null;
     if(await fold.count()){
      await fold.locator('summary').press('Enter');
      const alertOpen=await fold.evaluate(e=>e.open);
      await fold.locator('summary').press('Enter');
      layout=await page.evaluate(()=>{const p=document.querySelector('#viewpanel'),g=document.querySelector('#game'),d=document.querySelector('.os-dock');
       const rect=el=>el?.getBoundingClientRect();const at=document.scrollingElement;
       window.scrollTo(0,at.scrollHeight);const bottom=rect(p).bottom,dockTop=rect(d)?.top;
       const res={paddingBottom:parseInt(getComputedStyle(g).paddingBottom,10),endAboveDock:Math.round(dockTop-bottom),
        pageOverflow:Math.max(0,at.scrollWidth-innerWidth),foldClosed:!document.querySelector('#vd-campaign-alerts').open,
        dataBeforeAssistant:p.compareDocumentPosition(document.querySelector('#agency-panel'))&Node.DOCUMENT_POSITION_FOLLOWING?true:false};
       window.scrollTo(0,0);return res;
      });layout.alertOpenByKeyboard=alertOpen;
     }
     return {ok:true,top:Math.round(scope?.y??-1),...theme,layout};
    });
   }
   return;
  }
  await step('decision-conduite-initiale',async()=>{const x=snapshots.get('ops');return {ok:!!x,now:currentFinancial(),game:{t:x?.game?.t,shortage:x?.game?.shortage,production:x?.game?.production},bilan:x?.ui?.sectorTransport,links:x?.ui?.storageLines}});
  await step('speed-x1',async()=>{const r=await speed(1);if(!r.ok)return r;
   const initial=await advance(36),stop=game().safeFlag?.heading??null;
   let after=0,policyChanged=false;
   if(initial<36&&stop){
    if(await tap('[data-a=clock-policy][data-k=notify]')){await idle();policyChanged=game().clockPolicy==='notify';}
    if(policyChanged&&(await speed(1)).ok)after=await advance(36-initial);
   }
   return {...r,advance:initial+after,initial,stop,policyChanged};});
  await step('pause-et-rechargement',async()=>{const p=await speed(0);const before=row();await page.reload({waitUntil:'domcontentloaded',timeout:40000});await page.locator('#vd-scada-sector').waitFor({timeout:25000});await idle();const after=row();return {ok:p.ok&&before.game===after.game&&before.rev===after.rev,tick:game().t,speed:after.speed,saveIdentical:before.game===after.game}});
  await step('territoire-raccordements',async()=>{await route('connections',null,'.connection-hero,#line-planner');return{ok:true,controls:await page.locator('#viewpanel button').allTextContents().then(a=>a.slice(0,22).map(txt))}});
  await step('contrat-puissance-chia',async()=>{await route('mining','chia','#chia-farming-main');const b=page.getByRole('button',{name:/Dimensionner un contrat|Devis de puissance|Contrat de puissance|Puissance réseau|Demander de la puissance/i}).filter({visible:true}).first();
   const available=await b.count();if(available){await b.evaluate(el=>el.click());await idle();if(await exists('[data-a="mine-power-quote-ui"]')){await tap('[data-a="mine-power-quote-ui"]');await idle();}}
   const x=snapshots.get('mining');const f=x?.ui?.workshop?.chia?.farms??[];
   const quote=await dialog.count()?txt(await dialog.innerText()):null;await escape();
   return {ok:true,quote,visibleControl:!!available,farms:f.map(p=>({id:p.id,plots:p.plots,target:p.target,W:nround(p.kw*1000),xch:nround(p.xch),pending:nround(p.pendingXCH),reason:p.why}))};
  });
  await step('afioul-depot-et-achat',async()=>{
   await route('fuels','depot','.gas-site');
   await tap('[data-gas-act="fuel"][data-gas-k="oil"]');
   const b='[data-gas-act="rent"][data-gas-k="oilDepot"]';
   if(await tap(b)){await idle();if(await dialog.count()){log('devis-bail-fioul',{text:txt(await dialog.innerText())});await tap('dialog[open] [data-gas-act="confirm"]');await idle();}}
   const f=page.locator('form[data-gas-k="market"]').filter({visible:true}).first();
   const inventory=snapshots.get('fuels')?.ui?.gasInfra?.sites?.map(x=>({z:x.z,oil:x.oilDepot??x.oil??null}));
   if(!await f.count())return {ok:false,reason:'Dépôt fioul absent, pas encore livré ou non disponible',inventory};
   const i=f.locator('input[name="quantity"]');const q=Math.min(350,Number(await i.getAttribute('max')));await i.fill(String(q));await f.locator('button[type=submit]').evaluate(b=>b.click());await dialog.waitFor({timeout:10000});
   const issued=txt(await dialog.innerText());await tap('dialog[open] [data-gas-act="market-confirm"]');await idle();const receipt=await dialog.count()?txt(await dialog.innerText()):null;await escape();
   return {ok:!!receipt,issued,receipt,quantity:q,now:currentFinancial()};
  });
  await step('speed-x4',async()=>{const r=await speed(4);return r.ok?{...r,advance:await advance(70)}:r});
  await step('pause-x4',async()=>speed(0));
  await step('bfioul-livraison-vente',async()=>{
   await route('fuels','depot','.gas-site');await tap('[data-gas-act="fuel"][data-gas-k="oil"]');
   const stock=await page.locator('.gas-store').filter({visible:true}).first().innerText({timeout:2500}).catch(()=>null);
   const f=page.locator('form[data-gas-name="sell"]').filter({visible:true}).first();
   if(!await f.count())return {ok:false,stock,reason:'Aucun ticket de vente ouvert'};
   const i=f.locator('input[name="quantity"]'),lo=Number(await i.getAttribute('min')),hi=Number(await i.getAttribute('max'));const q=Math.min(hi,Math.max(lo,120));
   await i.fill(String(q));await f.locator('button[type=submit]').evaluate(b=>b.click());await dialog.waitFor({timeout:10000});
   const issued=txt(await dialog.innerText());await tap('dialog[open] [data-gas-act="market-confirm"]');await idle();const receipt=await dialog.count()?txt(await dialog.innerText()):null;await escape();
   return {ok:!!receipt,stock,issued,receipt,quantity:q};
  });
  await step('administration-aides-et-dossiers',async()=>{await route('projects',null,'.vd-admin-project-layout');const x=snapshots.get('projects'),n=x?.ui?.projects?.length;
   const request=await exists('[data-a="projectAidRequest"]');
   return {ok:true,dossiers:n,depotVisible:request,aides:x?.ui?.offers?.map(o=>({state:o.status,place:o.place,reward:o.reward})),screen:txt(await textView())};
  });
  await step('banque-releve-prets-garanties-echap',async()=>{
   await route('market',null,'.vd-bank');const b=snapshots.get('market');
   const sections={};
   for(const p of ['credit','collateral','statement']){await route('market',p,'.vd-bank');sections[p]=txt(await textView());}
   await page.keyboard.press('Escape');const pause=await dialog.count()?txt(await dialog.innerText()):null;await escape();
   return {ok:true,lineCount:b?.ui?.bankStatement?.rows?.length,banque:b?.ui?.bankProfile?.name,sections,pause};
  });
  await step('recu-retarde-vs-pause',async()=>{
   await route('fuels','depot','.gas-site');await tap('[data-gas-act="fuel"][data-gas-k="oil"]');
   const sel='[data-gas-act="market-status"]';if(!await exists(sel))return {ok:false,reason:'Aucun reçu de dépôt à rouvrir'};
   fault=true;await clickInPage(sel);await page.keyboard.press('Escape');await wait(760);
   const content=await dialog.count()?txt(await dialog.innerText()):null;await escape();
   fault=false;return {ok:!!content&&/pause|reprendre|campagne/i.test(content),content,delayMs:650};
  });
  await step('atlas-trois-portees-comparaison-fonds',async()=>{
   await route('map','local','#euro-stage');const cols=[];
   for(const k of ['europe','france','local']){
    const sidebar='#vd-work-sections [data-ui-module="atlas.map-'+k+'"]';
    const fallback='[data-a=atlas-scope][data-k='+k+']',scoped=await exists(sidebar);
    const sel=scoped?sidebar:fallback;await tap(sel);await idle();
    const active=await page.locator(sel).first().getAttribute(scoped?'aria-current':'aria-pressed');cols.push({k,active:scoped?String(active==='page'):active});
   }
   const compared=await tap('[data-a="eu-compare"]');
   const relief=await tap('[data-a="eu-basemap"][data-k="relief"]'),ign=await tap('[data-a="eu-basemap"][data-k="ign"]');
   const vector=await tap('[data-atlas-render="vector"]');
   const loaded=vector&&await page.locator('[data-vd-vector-active]').waitFor({timeout:35000}).then(()=>true,()=>false);
   const vectorStatus=await page.locator('.vd-atlas-vector-status').textContent().catch(()=>null);
   const result={vectorStatus,ok:cols.every(q=>q.active==='true')&&compared&&relief&&ign&&loaded,cols,compared,relief,ign,vector:loaded,noHiddenSVG:loaded?!(await page.locator('#euro-stage').count()):null};
   if(vector)await tap('[data-atlas-render=compat]').catch(()=>false);
   return result;
  });
  await step('atlas-aix-3d',async()=>{
   const scene=await ctx.newPage();watch(scene);try{
    await scene.goto(origin+'/banc/secteur-aix?vue=campagne',{waitUntil:'domcontentloaded',timeout:30000});
    const feed=scene.locator('#feed-status');await feed.waitFor({timeout:26000});
    await scene.waitForFunction(()=>document.querySelector('#feed-status')?.innerText.trim().length>0,undefined,{timeout:18000});
    const result=await scene.locator('#stage-label').innerText(),status=await feed.innerText();await scene.locator('#zoom-in').evaluate(el=>el.click());
    return {ok:!/préparation|indisponible/i.test(result),render:txt(result),feed:txt(status),canvas:await scene.locator('canvas#scene').count(),fallback:await scene.locator('#fallback-scene').isVisible()};
   }finally{await scene.close()}
  });
  await step('minage-lots-chia-materiel',async()=>{
   await route('mining','chia','#chia-farming-main');const x=snapshots.get('mining');const f=x?.ui?.workshop?.chia?.farms??[];
   const visible=await page.locator('#chia-farming-main').innerText();
   const quote=page.getByRole('button',{name:/Devis|Préparer un lot|Configurer un lot/i}).filter({visible:true}).first();
   const clicked=await quote.count()?await quote.evaluate(el=>el.click()).then(()=>true,()=>false):false;await idle();
   const modal=await dialog.count()?txt(await dialog.innerText()):null;await escape();
   await route('mining',null,'.mine-page,.mine-console,.mkt-terminal').catch(()=>{});const st=game();
   return {ok:f.length>0,farms:f.map(p=>({id:p.id,plots:p.plots,W:nround(p.kw*1000),xch:nround(p.xch),pending:nround(p.pendingXCH)})),lots:st.mining.fleet?.map(p=>p.id),engineVisible:visible.includes('plots'),materialControl:clicked,quote:modal};
  });
  for(const [name,view,open,confirm] of [
   ['ordre-actions','rivals','[data-a=block]:not([disabled]),[data-a=blockSell]:not([disabled])','[data-a=market-order-confirm]'],
   ['ordre-crypto','cryptomarket','[data-a=crypto-trade-review]:not([disabled])','[data-a=crypto-trade-confirm]'],
   ['ordre-co2','carbon','[data-a=carbonBuy]:not([disabled]),[data-a=carbonSell]:not([disabled])','[data-a=market-order-confirm]']
  ]) await step(name,async()=>{
   await route(view,null,'.mkt-terminal,.mkt-equity,.mkt-crypto,.mkt-table,.carbon-portal');
   if(view==='carbon')await tap('[data-a=carbon-tab][data-k=orders]');
   if(view==='rivals'&&!await exists(open)){
    const eligible=(snapshots.get('rivals')?.ui?.rivals??[]).filter(r=>!r.acquired&&(r.units>=50000||(r.owned<45&&r.block<=game().cash))).sort((a,b)=>a.block-b.block);
    if(eligible.length)await tap('[data-a=mkt-stock-focus][data-k="'+eligible[0].i+'"]');
   }
   const before=currentFinancial(),len=history.length;
   if(!await tap(open))return {ok:false,reason:'Aucun ticket disponible sur ce compte',excerpt:txt(await textView())};
   await dialog.waitFor({timeout:8000});const quote=txt(await dialog.innerText());
   if(!await tap('dialog[open] '+confirm))return {ok:false,quote,reason:'Confirmation absente'};
   await idle();await wait(200);const receipt=await dialog.count()?txt(await dialog.innerText()):null;await escape();
   return {ok:history.slice(len).some(r=>r.op==='action'&&!r.rejected&&r.http===200),quote,receipt,before,after:currentFinancial()};
  });
  await step('energie-spot-conditions',async()=>{
   await route('fuels','spot','.mkt-energy');
   const choices=await page.locator('#viewpanel button').filter({visible:true}).allTextContents();
   const targets=choices.map(txt).filter(s=>/importe|export|spot|ordre|échange|acheter|vendre/i.test(s)).slice(0,24);
   return {ok:true,tickets:targets,note:'Comparer avec le ticket fioul physique ci-dessus ; ne pas appeler ordre spot une cotation.'};
  });
  await step('speed-x16',async()=>{const r=await speed(16);return r.ok?{...r,advance:await advance(Math.max(100,205-(game().t-seed.t)))}:r});
  await step('fin-pause',async()=>speed(0));
  await step('fioul-encaissement',async()=>{
   await route('fuels','depot','.gas-site');await tap('[data-gas-act=fuel][data-gas-k=oil]');
   const receipt=page.locator('[data-gas-act=market-status]').filter({hasText:/reçu de vente/i,visible:true}).first();
   if(!await receipt.count())return {ok:false,reason:'Reçu de vente absent'};
   await receipt.evaluate(b=>b.click());await dialog.waitFor({timeout:12000});const content=txt(await dialog.innerText());await escape();
   return {ok:/encaiss/i.test(content),content,inventory:await page.locator('.gas-store').filter({visible:true}).first().innerText().catch(()=>null)};
  });
  await step('batterie-et-aide-sur-nouveau-dossier',async()=>{
   await route('plant',null,'.catalogue-model,[data-a=project-catalogue-filter]');
   await tap('[data-a=project-catalogue-filter][data-k=battery]');
   const b='[data-a=project-budget][data-k=battery]';
   if(!await tap(b))return {ok:false,reason:'Aucun devis batterie immédiatement exploitable'};
   await dialog.waitFor({timeout:8000});const quote=txt(await dialog.innerText());
   const deposit=await tap('dialog[open] [data-a=project-budget-confirm]');await idle();await escape();
   await route('projects','files','.vd-admin-project-layout');const id=game().projects.filter(q=>q.k==='battery').at(-1)?.seq;
   const aid=id!=null&&await tap('[data-a=projectAidRequest][data-id="'+id+'"]');
   let decision=null;if(aid){await idle();decision=await dialog.count()?txt(await dialog.innerText()):null;await escape();}
   return {ok:deposit,quote,deposit,aid:!!aid,decision,project:id??null,operatingBatteries:game().plants.filter(p=>p.k==='battery'&&p.on).length};
  });
  await step('bilan-final',async()=>({ok:game().t-seed.t>=200,elapsedTicks:game().t-seed.t,financial:currentFinancial(),batteries:game().plants.filter(p=>p.k==='battery').map(p=>p.id),sqlite:db.prepare('PRAGMA integrity_check').get().integrity_check,sourceUnchanged:sha(readFileSync(input))===sha(original),externalBlocked:[...blockedRemote],errors,traffic:history.length}));
  writeFileSync(join(out,'journal-ordres.ndjson'),history.map(x=>JSON.stringify(x)).join('\n')+'\n');
  writeFileSync(join(out,'horloge.ndjson'),during.map(x=>JSON.stringify(x)).join('\n')+'\n');
  writeFileSync(join(out,'latences.ndjson'),timings.map(x=>JSON.stringify(x)).join('\n')+'\n');
 }finally{Date.now=now;if(browser)await Promise.race([browser.close(),wait(7000,{},{ref:false})]).catch(()=>{});db.close();rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
