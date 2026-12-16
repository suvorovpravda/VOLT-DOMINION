"use strict";
// Lot 8 — campagne avancée : devis de maintenance à usure élevée, verrou usure nulle,
// calibration spot à gain non nul avec reçu unique, horloge réelle ×16/Pause.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {pathToFileURL}=require("node:url"),{DatabaseSync}=require("node:sqlite"),{createHmac}=require("node:crypto"),{chromium}=require("playwright");
(async()=>{
 const url=path.resolve("dist/server/index.js"),raw=fs.readFileSync(url,"utf8");
 const G=vm.runInNewContext(raw.slice(0,raw.indexOf("const HTML="))+"\nGRID",{structuredClone});
 const {default:worker}=await import(pathToFileURL(url));
 const db=new DatabaseSync(":memory:");db.exec(fs.readFileSync("drizzle/0000_player.sql","utf8"));
 const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:async()=>q.get(...args)??null,run:async()=>q.run(...args),all:async()=>({results:q.all(...args)})};}}},async batch(q){db.exec("BEGIN");try{const res=[];for(const item of q)res.push(await item.run());db.exec("COMMIT");return res;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:"1234abcd5678ef90".repeat(4)},origin="https://lot8-avancee-fixture.invalid";
 const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
 const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
 const setup=await worker.fetch(new Request(origin+"/api/setup",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({pin:"Synthetic-volt!92",code,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"})}),env);
 assert.equal(setup.status,200);const cookie=setup.headers.get("set-cookie").split(";")[0];
 const campaign=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 const asset=(id,k,more)=>({id,k,z:0,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0,...more});
 Object.assign(campaign,{t:228,cash:40000,debt:0,rule:"rivals",marketOn:true,supplyHome:true,owned:[0],linked:[0],
  storageMode:"charge",storageArbitrage:true,exchange:180,inspectionAutoRestart:true,done:G.goals.map(x=>x[0]),
  bankLedger:{opening:40000,start:228,rows:[]},plants:[asset(102,"battery",{model:"stationary_10h"}),asset(101,"nuclear",{readyAt:252,wireAt:252})],
  batteryBalances:{102:36},batteryModes:{102:"charge"}});
 for(let i=0;i<12;i++)G.tick(campaign);
 campaign.plants.find(a=>a.id===102).wear=42; // campagne avancée : usure 42 % « Révision conseillée »
 db.prepare("UPDATE mw_player SET game=?,rev=100,speed=0,lease_until=0 WHERE id=1").run(JSON.stringify(campaign));
 const row=()=>db.prepare("SELECT game,rev,speed,lease_until FROM mw_player WHERE id=1").get(), calls=[], errors=[];
 const setWear=w=>{const g=JSON.parse(row().game);g.plants.forEach(p=>{if(p.id===102)p.wear=w;});db.prepare("UPDATE mw_player SET game=?,rev=rev+1 WHERE id=1").run(JSON.stringify(g));};
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 try{
  const ctx=await browser.newContext({viewport:{width:1536,height:1050},serviceWorkers:"block"});
  await ctx.addInitScript(()=>localStorage.setItem("volt-ui-shell-v1","os"));
  await ctx.route("**/*",async route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin!==origin)return route.abort();
   const body=req.method()==="POST"?req.postData():undefined, headers=new Headers(req.headers());headers.set("Cookie",cookie);
   if(body!==undefined)headers.set("Origin",origin);
   const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env),buf=Buffer.from(await r.arrayBuffer());
   if(u.pathname==="/api/play"&&body){const x=JSON.parse(body);calls.push({op:x.op,ref:x.requestRef});}
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:buf});
  });
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  const out=process.env.VD_LOT8_CAPTURES;
  if(out)fs.mkdirSync(out,{recursive:true});
  const shot=n=>out?page.screenshot({path:path.join(out,n+".png"),fullPage:true}):Promise.resolve();
  await page.goto(origin+"/#poste-plant");
  await page.locator('[data-a="plant-maintenance"][data-id="102"]').waitFor();
  const before=row();
  // A — Usure 42 % : « Comparer les devis » ouvre le comparatif, devis activables, zéro écriture.
  await page.locator('[data-a="plant-maintenance"][data-id="102"]').click();
  const maint=page.locator(".maintenance-wide");await maint.waitFor();
  const mtxt=await maint.innerText();
  assert.match(mtxt,/MAINTENANCE \/ COMPARATIF DES DEVIS/);
  assert.ok(!mtxt.includes("Aucune intervention"),"usure 42 % → devis ouverts");
  assert.match(mtxt,/Atelier local/);assert.match(mtxt,/Mainteneur agréé/);assert.match(mtxt,/Service constructeur/);
  assert.ok(await page.locator('[data-a="plant-maintenance-confirm"]:not([disabled])').count()>=2,"devis activables à usure 42 %");
  assert.deepEqual(row(),before);
  await shot("25-avancee-comparer-devis");
  await page.keyboard.press("Escape");await page.waitForFunction(()=>!document.querySelector("#modal")?.open);
  // B — Verrou usure nulle : le comparatif s'ouvre mais aucun devis activable.
  setWear(0);await page.waitForTimeout(2300);
  await page.locator('[data-a="plant-maintenance"][data-id="102"]').click();
  await maint.waitFor();
  const mtxt2=await maint.innerText();
  assert.match(mtxt2,/Aucune intervention/,"usure 0 % → aucune intervention nécessaire");
  assert.equal(await page.locator('[data-a="plant-maintenance-confirm"]:not([disabled])').count(),0,"verrou visible : 0 devis activable");
  await shot("26-avancee-verrou-usure");
  await page.keyboard.press("Escape");await page.waitForFunction(()=>!document.querySelector("#modal")?.open);
  // C — Calibration spot en campagne avancée : effacement/gain non nuls, récapitulatif, reçu unique.
  setWear(42);await page.waitForTimeout(2300);
  await page.getByRole("button",{name:"Simuler et calibrer le plafond",exact:true}).click();
  await page.locator("#vd-spot-calibrate input").fill("0, 60, 120, off");
  await page.getByRole("button",{name:"Simuler une heure",exact:true}).click();
  await page.locator("#vd-spot-table").waitFor();
  await page.locator('[data-a="spot-calibration-apply"][data-k="0"]').click();
  const recap=page.locator(".vd-spot-recap");await recap.waitFor();
  const gain=await page.evaluate(()=>{const r=[...document.querySelectorAll(".vd-spot-recap .row")].find(x=>x.textContent.includes("Gain de caisse"));return r?r.querySelector("b").textContent:"";});
  assert.ok(gain&&!/0,00 €|^0 €$/.test(gain),"gain de caisse non nul dans le récapitulatif : "+gain);
  await shot("27-avancee-recap-gain");
  await page.locator('[data-a="spot-recap-confirm"]').click();
  await page.waitForFunction(()=>document.querySelector("#vd-spot-status")?.textContent.includes("Reçu serveur"));
  const after=row();
  assert.equal(JSON.parse(after.game).dispatchPolicy.spotCeil,0);
  assert.equal(calls.filter(x=>x.op==="spotApply").length,1,"un seul spotApply après confirmation");
  await page.keyboard.press("Escape");await page.waitForFunction(()=>!document.querySelector("#modal")?.open);
  // D — Temps réel : ×16 fait avancer l'horloge, Pause la fige, pas de saut instantané.
  // Deux groupes identiques (en-tête shell + barre workspace) : on vérifie les valeurs uniques.
  const speedKs=await page.evaluate(()=>[...new Set([...document.querySelectorAll('[data-a="speed"]')].map(b=>b.dataset.k))].sort());
  assert.deepEqual(speedKs,["0","1","16","4"],"seuls Pause/×1/×4/×16 existent, pas de saut instantané");
  const clock=page.locator("#h-clock");
  const t0=await clock.innerText();
  await page.locator('[data-a="speed"][data-k="16"]').first().click();
  await page.waitForFunction(()=>document.querySelector("#speedlabel")?.textContent.includes("×16"));
  await page.waitForTimeout(4200);
  const t1=await clock.innerText();
  assert.notEqual(t1,t0,"l'horloge avance en réel à ×16 ("+t0+" → "+t1+")");
  await shot("28-avancee-temps-x16");
  await page.locator('[data-a="speed"][data-k="0"]').first().click();
  await page.waitForFunction(()=>document.querySelector("#speedlabel")?.textContent.includes("pause"));
  await page.waitForTimeout(600);
  const t2=await clock.innerText();
  await page.waitForTimeout(3800);
  const t3=await clock.innerText();
  assert.equal(t3,t2,"Pause fige l'horloge ("+t2+")");
  assert.deepEqual(errors,[]);
  assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  console.log(JSON.stringify({test:"Lot 8 Chromium — campagne avancée",quotesEnabledAtWear42:true,lockAtZeroWear:true,nonZeroGain:true,singleReceiptAfterConfirm:true,realtimeClockAt16:true,pauseFreezes:true,speedControls:"Pause/×1/×4/×16",errors,sqlite:"ok",screens:out?4:0}));
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});