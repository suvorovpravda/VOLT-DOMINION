const {chromium}=require('playwright');
const {DatabaseSync}=require('node:sqlite');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHmac,createHash}=require('node:crypto');
const host='https://volt.test';
(async()=>{
 const worker=(await import('../dist/server/index.js')).default;
 const db=new DatabaseSync(':memory:');
 db.exec(fs.readFileSync(new URL('../drizzle/0000_player.sql','file://'+__filename),'utf8'));
 const DB={prepare(sql){return {bind(...args){const s=db.prepare(sql);return {first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},async batch(prepared){db.exec('BEGIN');try{const r=[];for(const q of prepared)r.push(await q.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:'abcdef1234567890'.repeat(4)};
 const stamp=Buffer.alloc(8);stamp.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const h=createHmac('sha1','12345678901234567890').update(stamp).digest();
 const code=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,'0');
 const req=(path,data,cookie='')=>worker.fetch(new Request(host+path,{method:'POST',headers:{Origin:host,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(data)}),env);
 const setup=await req('/api/setup',{pin:'FixtureAudit!42Plan',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'});
 assert.equal(setup.status,200,await setup.text());const cookie=setup.headers.get('set-cookie').split(';')[0];
 const configured=await req('/api/play',{op:'hq',view:'plant',hub:'aix',level:'easy',business:'producer',guide:false},cookie);
 const data=await configured.json();assert.equal(data.ok,true);
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  async function openPage(opts={}){
   const page=await browser.newPage(opts),calls=[],errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.route(host+'/**',async route=>{
    const r=route.request();if(r.url().includes('/api/')){const op=r.postDataJSON()?.op;calls.push(op);}
    const response=await worker.fetch(new Request(r.url(),{method:r.method(),headers:{...r.headers(),Cookie:cookie},body:r.postData()??undefined}),env);
    await route.fulfill({status:response.status(),headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
   });return {page,calls,errors};
  }
  const {page,calls,errors}=await openPage({viewport:{width:1440,height:980}});
  await page.goto(host+'/#poste-plant');
  const btn=page.getByRole('button',{name:'Catalogue 3D'});
  await btn.click({timeout:8000});
  const dlg=page.getByRole('dialog',{name:'Centrale à gaz'}), stage=page.locator('.volt-model-stage'),select=page.locator('#volt-model-kind');
  await dlg.waitFor();
  await page.locator('[data-rendered="gas"]').waitFor();
  const canvas=page.locator('.volt-model-stage canvas');
  const hash=async()=>createHash('sha256').update(await canvas.screenshot()).digest('hex');
  const original=await hash();
  await page.getByRole('button',{name:'Tourner à droite'}).click();
  assert.notEqual(original,await hash());
  await page.getByRole('button',{name:'Recentrer'}).click();
  assert.equal(original,await hash());
  const keys=await select.locator('option').evaluateAll(ns=>ns.map(n=>n.value));
  assert.equal(keys.length,12);
  const distinct=new Set();
  for(const key of keys){
   await select.selectOption(key);await page.locator('[data-rendered="'+key+'"]').waitFor();
   assert.equal(await page.locator('.volt-model-parts li').count(),3);
   distinct.add(await hash());
   if(process.env.VOLT_3D_IMAGES)await canvas.screenshot({path:process.env.VOLT_3D_IMAGES+'/'+key+'.png'});
  }
  assert.equal(distinct.size,12);
  const before=calls.filter(op=>op==='action'||op==='speed').length;
  await canvas.focus();await page.keyboard.press('Space');await page.keyboard.press('Escape');
  await stage.waitFor({state:'hidden'});
  assert.equal(await page.locator('#modal').evaluate(n=>n.open),false);
  assert.equal(calls.filter(op=>op==='action'||op==='speed').length,before);
  const assets=page.locator('[data-volt-model-name]:not([data-volt-model-name=""])');
  const n=await assets.count();
  if(n){
   const a=assets.first(), name=await a.getAttribute('data-volt-model-name'), model=await a.getAttribute('data-volt-model');
   await a.click();await page.getByRole('dialog',{name,exact:true}).waitFor();await page.locator('[data-rendered="'+model+'"]').waitFor();
   await page.getByRole('button',{name:'Fermer',exact:true}).click();
  }
  assert.deepEqual(errors,[]);
  const no=await openPage({viewport:{width:414,height:880}});
  await no.page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...args){return name==='webgl2'?null:get.call(this,name,...args);};});
  await no.page.goto(host+'/#poste-plant');
  await no.page.getByRole('button',{name:'Catalogue 3D'}).click();
  await no.page.getByText('WebGL 2 indisponible',{exact:false}).waitFor();
  await no.page.locator('#volt-model-kind').selectOption('heat');
  await no.page.getByText('Sous-station de livraison',{exact:true}).waitFor();
  await no.page.getByRole('button',{name:'Fermer',exact:true}).click();
  assert.deepEqual(no.errors,[]);
  console.log('PASS Chromium : 12 rendus distincts, orbitage, recentrage, fermeture et repli sans WebGL. Aucun ordre envoyé par la visite.');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
