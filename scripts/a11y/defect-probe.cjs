/* Sonde jetable de défauts — slice 7 refonte DA.
   Rejoue le harnais du banc intégré sur un sous-ensemble de modules et
   dumpe : séquence de titres, landmarks (rôle + nom), état DOM.
   Usage : node scripts/a11y/defect-probe.cjs [module,...]  (défaut : défauts connus) */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pathToFileURL}=require('node:url');
const {DatabaseSync}=require('node:sqlite'),{createHmac,randomBytes}=require('node:crypto');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(process.env.VOLT_QA_CHECKOUT??path.join(__dirname,'../..'));
 const source=path.join(root,'dist/server/index.js'), src=fs.readFileSync(source,'utf8');
 const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone});
 const worker=(await import(pathToFileURL(source))).default;
 const want=(process.argv[2]||'markets.fuels-materials,markets.carbon,mining.mining-compute,mining.mining-networks,system.archive-saves').split(',');
 const client=JSON.parse(src.match(/^const CLIENT=(.*);$/m)[1]);
 const manifest=JSON.parse(client.match(/^const VOLT_UI_MANIFEST=(.*);$/m)[1]);
 const modules=manifest.modules.filter(m=>want.includes(m.id));
 const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(path.join(root,'drizzle/0000_player.sql'),'utf8'));
 const DB={prepare(sql){return {bind(...a){const p=db.prepare(sql);return {first:async()=>p.get(...a)??null,run:async()=>p.run(...a),all:async()=>({results:p.all(...a)})};}}},async batch(q){db.exec('BEGIN');try{const r=[];for(const x of q)r.push(await x.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:randomBytes(32).toString('hex')};
 const origin='https://volt-a11y.invalid';
 const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1','12345678901234567890').update(stamp).digest(),code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const setup=await worker.fetch(new Request(origin+'/api/setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({pin:'FixtureJetable!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'})}),env);
 const cookie=setup.headers.get('set-cookie').split(';')[0];
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 s.owned=[0,1];s.linked=[0,1];s.cash=280000;s.t=4096;s.supplyHome=false;s.marketOn=true;s.exchange=55;
 s.rule="rivals";s.clockPolicy="notify";
 const plain=()=>({on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0});
 s.plants=[{id:839,k:"nuclear",z:0,...plain()},{id:840,k:"nuclear",z:0,...plain()},{id:841,k:"battery",model:"stationary_10h",z:1,...plain()}];
 s.batteryBalances={841:90};s.batteryModes={841:"charge"};
 s.gridRoutes={1:{voltage:"hvdc",capacityMW:150,lossRate:.01243,distanceKm:23.89}};
 db.prepare('UPDATE mw_player SET game=?,speed=0,lease_until=0 WHERE id=1').run(JSON.stringify(s));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await context.addInitScript(()=>{localStorage.setItem('volt-ui-shell-v1','os');localStorage.setItem('volt-appearance','mac');});
  await context.route('**/*',async rt=>{
   const req=rt.request(),u=new URL(req.url());
   if(u.origin!==origin){await rt.abort();return;}
   const headers=new Headers(req.headers());headers.set('Cookie',cookie);
   const body=req.method()==='POST'?req.postData():undefined;
   if(body!==undefined)headers.set('Origin',origin);
   const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env);
   await rt.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
  });
  const page=await context.newPage();
  page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE-ERR:',m.text().slice(0,200));});
  page.on('pageerror',e=>console.log('PAGEERROR:',String(e.message).slice(0,200)));
  for(const m of modules){
   console.log('\n===== '+m.id+' ('+m.route.path+') =====');
   await page.goto(origin+'/#'+m.route.path,{waitUntil:'domcontentloaded'});
   await page.waitForTimeout(2500);
   const dump=await page.evaluate(()=>{
    const vis=el=>!el.closest('[hidden]')&&!el.hidden&&el.offsetParent!==null;
    const headings=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map(h=>h.tagName+' '+h.textContent.trim().slice(0,50));
    const roles=['banner','navigation','main','complementary','contentinfo','region','search','form','status','alert'];
    const roleSel=roles.map(r=>'[role="'+r+'"]').join(',');
    const landmarks=[...document.querySelectorAll(roleSel+',aside,nav,main,header:not([role]),footer:not([role]),section[aria-label],section[aria-labelledby],form[aria-label]')].filter(vis).map(el=>{
     const role=el.getAttribute('role')??({ASIDE:'complementary',NAV:'navigation',MAIN:'main',HEADER:'banner',FOOTER:'contentinfo',SECTION:'region',FORM:'form'}[el.tagName]??el.tagName.toLowerCase());
     const lab=el.getAttribute('aria-label')??(el.getAttribute('aria-labelledby')?(document.getElementById(el.getAttribute('aria-labelledby'))?.textContent.trim()??'#'+el.getAttribute('aria-labelledby')+'?'):null);
     return role+' | '+(lab??'(sans nom)')+' | '+el.tagName.toLowerCase()+'.'+String(el.className).slice(0,36);
    });
    const vp=document.querySelector('#viewpanel');
    return {headings,landmarks,viewpanel:vp?{hidden:vp.hidden,offsetParent:vp.offsetParent!==null,app:vp.dataset.uiApp,module:vp.dataset.uiModule??null,textLen:(vp.innerText||'').length}:null,
     mainHidden:document.querySelector('#main')?.hidden??null,hash:location.hash,
     mineOsTitles:[...document.querySelectorAll('[id=mine-os-title]')].map(x=>x.textContent.trim())};
   });
   console.log(JSON.stringify(dump,null,1));
  }
  await context.close();
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});