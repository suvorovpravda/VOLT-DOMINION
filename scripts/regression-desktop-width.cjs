const {chromium}=require('playwright');
const {DatabaseSync}=require('node:sqlite');
const {readFileSync,mkdtempSync,rmSync}=require('node:fs');
const {createHash,createHmac,randomBytes}=require('node:crypto');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {performance}=require('node:perf_hooks');
const origin='https://volt-prepublication.invalid';
const sha=x=>createHash('sha256').update(x).digest('hex');
const assert=(ok,code)=>{if(!ok)throw Error(code);};
const stats=a=>{const b=[...a].sort((x,y)=>x-y);return {n:b.length,p50ms:+b[Math.ceil(.5*b.length)-1].toFixed(2),p95ms:+b[Math.ceil(.95*b.length)-1].toFixed(2)}};
const result={};
let stage='init';
(async()=>{
 const input=process.env.VD_COPY;
 const synthetic=process.env.VD_SYNTHETIC==='1';
 assert(input||synthetic,'COPY_REQUIRED');
 const source=input&&readFileSync(input);
 let payload;
 if(source){const e=JSON.parse(source);payload=e.gameJson??source.toString('utf8');
  if('gameJson' in e)assert(e.format==='volt-campaign-copy/v2'&&typeof payload==='string'&&Buffer.byteLength(payload)===e.bytes&&sha(payload)===e.sha256,'ENVELOPE_INTEGRITY');
  const s=JSON.parse(payload);assert(Number.isSafeInteger(s.t)&&Number.isFinite(s.cash)&&Array.isArray(s.plants)&&s.mining&&s.hq!==null,'COPY_SCHEMA');}
 const dir=mkdtempSync(join(tmpdir(),'vd-prepub-'));
 const db=new DatabaseSync(join(dir,'jetable.sqlite'));
 const realNow=Date.now; let ms=realNow(); let browser;
 try{
  db.exec(readFileSync(new URL('../drizzle/0000_player.sql','file://'+__filename),'utf8'));
  const DB={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},async batch(prepared){db.exec('BEGIN');try{const r=[];for(const q of prepared)r.push(await q.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
  const {default:worker}=await import(process.env.VD_WORKER||'../dist/server/index.js');
  const env={DB,MEGAWATT_AUTH_KEY:randomBytes(32).toString('hex')};
  const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(ms/30000)));
  const h=createHmac('sha1','12345678901234567890').update(stamp).digest();
  const code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
  let cookie='';
  const req=(path,data)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(data)}),env);
  stage='setup';
  const version=await worker.fetch(new Request(origin+'/api/version'),env); result.build=(await version.json()).version;
  const setup=await req('/api/setup',{pin:'FixturePrepub!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'});
  assert(setup.status===200,'SETUP_HTTP');
  cookie=setup.headers.get('set-cookie').split(';')[0];
  if(payload)db.prepare('UPDATE mw_player SET game=?,speed=0,clock_at=?,lease_until=0 WHERE id=1').run(payload,ms);
  const play=async(view,extra={})=>{const r=await req('/api/play',{op:'read',view,...extra});const j=await r.json();return {status:r.status,j}};
  if(!payload)assert((await play('plant',{op:'hq',hub:'aix',level:'easy',business:'producer',guide:false})).j.ok,'HQ');

  browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1656,height:1560},serviceWorkers:'block'});
  page.on('pageerror',e=>console.error('ERROR',e.message));
  await page.addInitScript(()=>localStorage.setItem('volt-ui-shell-v1','os'));
 let validator=null;const viewErrors={worker:0,externalBlocked:0}; const confirmed=new Set();
  await page.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url());
   if(u.origin!==origin){viewErrors.externalBlocked++;await route.abort();return;}
   try{
    const data=r.method()==='POST'?r.postDataJSON():null;
    if(data?.op&&!['read','presence'].includes(data.op)){viewErrors.worker++;await route.abort();return;}
    const resp=await worker.fetch(new Request(r.url(),{method:r.method(),headers:{...r.headers(),Cookie:cookie},body:r.postData()??undefined}),env);
    if(u.pathname==='/api/play'&&data?.op==='read'){if(resp.ok){const j=await resp.clone().json();if(j.ok&&j.ui&&validator?.(j.ui)) confirmed.add(data.view);}else viewErrors.worker++;}
    await route.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:Buffer.from(await resp.arrayBuffer())});
   }catch{viewErrors.worker++;await route.abort().catch(()=>{});}
  });

  await page.goto(origin+'/#poste-market/statement',{waitUntil:'domcontentloaded',timeout:40000});
  await page.locator('#bank-statement-title').waitFor({state:'attached',timeout:30000});
  const layout=()=>page.evaluate(()=>{
    const o={};
    for (const q of ['#main','#game','#vd-desktop-layout','#vd-work-sections','#vd-desk-work','#viewpanel','#bank-statement-title']){
      const el=document.querySelector(q);if(!el){o[q]=null;continue;}
      const c=getComputedStyle(el), r=el.getBoundingClientRect();o[q]={w:r.width,x:r.x,h:r.height,y:r.y,d:c.display,grid:c.gridTemplateColumns,position:c.position,overflow:c.overflow,sw:el.scrollWidth,sl:el.scrollLeft};
    }
    return o;
  });
  const samples=[];
  for(const [width,height] of [[960,980],[1170,980],[1280,1440],[1363,980],[1440,900],[1499,980],[1500,980],[1656,980],[1920,1080],[2560,1440]]){
    await page.setViewportSize({width,height});
    for(const placement of ['top','left','right']){
      await page.evaluate(value=>{applyVoltMenuPlacement(value);show(snapshot,true);},placement);
      const boxes=await layout();
      assert(boxes['#game'].w===boxes['#vd-desktop-layout'].w,'GAME_LAYOUT_WIDTH');
      for(const panel of ['#vd-desk-work','#viewpanel']){
        const box=boxes[panel];
        assert(box&&box.w>400&&box.h>300,'COLLAPSED_CONTENT '+panel+' '+width+'x'+height+' '+placement+': '+JSON.stringify(box));
      }
      assert(boxes['#viewpanel'].w>0,'HIDDEN_VIEWPANEL '+width+' '+placement);
      samples.push({width,height,placement,work:boxes['#vd-desk-work'].w,contentWidth:boxes['#viewpanel'].w,contentHeight:boxes['#viewpanel'].h});
    }
  }
  console.log(JSON.stringify({...result,caseCount:samples.length,minWidth:Math.min(...samples.map(x=>x.work)),samples}));
 }finally{if(browser)await browser.close();db.close();rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(stage,e);process.exitCode=1;});
