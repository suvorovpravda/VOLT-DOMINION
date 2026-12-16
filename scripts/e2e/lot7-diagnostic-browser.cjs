"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {pathToFileURL}=require("node:url"),{DatabaseSync}=require("node:sqlite"),{createHmac}=require("node:crypto"),{chromium}=require("playwright");
(async()=>{
 const url=path.resolve("dist/server/index.js"),raw=fs.readFileSync(url,"utf8");
 const G=vm.runInNewContext(raw.slice(0,raw.indexOf("const HTML="))+"\nGRID",{structuredClone});
 const {default:worker}=await import(pathToFileURL(url));
 const db=new DatabaseSync(":memory:");db.exec(fs.readFileSync("drizzle/0000_player.sql","utf8"));
 const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:async()=>q.get(...args)??null,run:async()=>q.run(...args),all:async()=>({results:q.all(...args)})};}}},async batch(q){db.exec("BEGIN");try{const res=[];for(const item of q)res.push(await item.run());db.exec("COMMIT");return res;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:"1234abcd5678ef90".repeat(4)},origin="https://lot7-diagnostic-fixture.invalid";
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
 db.prepare("UPDATE mw_player SET game=?,rev=100,speed=0,lease_until=0 WHERE id=1").run(JSON.stringify(campaign));
 const row=()=>db.prepare("SELECT game,rev,speed,lease_until FROM mw_player WHERE id=1").get(), calls=[], errors=[];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 try{
  const ctx=await browser.newContext({viewport:{width:1536,height:1050},serviceWorkers:"block"});
  await ctx.addInitScript(()=>localStorage.setItem("volt-ui-shell-v1","os"));
  let lose=true;
  await ctx.route("**/*",async route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin!==origin)return route.abort();
   const body=req.method()==="POST"?req.postData():undefined, headers=new Headers(req.headers());headers.set("Cookie",cookie);
   if(body!==undefined)headers.set("Origin",origin);
   const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env),buf=Buffer.from(await r.arrayBuffer());
   if(u.pathname==="/api/play"&&body){
    const x=JSON.parse(body);calls.push({op:x.op,ref:x.requestRef});
    if(x.op==="spotApply"&&lose&&r.ok){lose=false;return route.abort("connectionreset");}
   }
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:buf});
  });
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  const out=process.env.VD_LOT7_CAPTURES;
  if(out)fs.mkdirSync(out,{recursive:true});
  const shot=async n=>{if(out)await page.screenshot({path:path.join(out,n+".png")});};
  const go=async (view,part)=>page.evaluate(([v,p])=>workspaceGoto(v,p),[view,part??null]);
  await page.goto(origin+"/#poste-ops",{waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:"Ouvrir le diagnostic",exact:true}).waitFor();
  const before=row();
  await page.getByRole("button",{name:"Ouvrir le diagnostic",exact:true}).click();
  await page.locator("#vd-diagnostic-report").waitFor();
  assert.match(await page.locator("#vd-diagnostic-report").innerText(),/12\/12 pas mesurés|Recharge du stockage/);
  assert.match(await page.locator("#vd-diagnostic-report").innerText(),/Déficit public/);await shot("01-conduite-diagnostic");
  assert.deepEqual(row(),before);
  await page.keyboard.press("Escape");await go("market","overview");
  await page.getByRole("button",{name:"Ouvrir le diagnostic",exact:true}).click();
  await page.locator("#vd-diagnostic-report").waitFor();
  assert.match(await page.locator("#vd-diagnostic-report").innerText(),/Service de la dette/);await shot("02-banque-diagnostic");
  assert.deepEqual(row(),before);
  await page.keyboard.press("Escape");await go("plant");
  await page.getByRole("button",{name:"Simuler et calibrer le plafond",exact:true}).click();
  const form=page.locator("#vd-spot-calibrate");
  await form.locator("input").fill("0, 60, 120, off");
  await form.getByRole("button",{name:"Simuler une heure",exact:true}).click();
  const tbl=page.locator("#vd-spot-table");await tbl.waitFor();
  assert.match(await tbl.innerText(),/Gain de caisse|Non dégradée|Conseillé/);assert.deepEqual(row(),before);
  await shot("03-conduite-simulateur");
   const apply=page.locator('[data-a="spot-calibration-apply"][data-k="0"]');
 const recap=page.locator(".vd-spot-recap");
 const confirmBtn=page.locator('[data-a="spot-recap-confirm"]');
 const cancelBtn=page.locator('[data-a="spot-recap-cancel"]');
 const activeA=()=>page.evaluate(()=>document.activeElement?.getAttribute("data-a")??null);
 const activeK=()=>page.evaluate(()=>document.activeElement?.getAttribute("data-k")??null);
 const applied=()=>calls.filter(x=>x.op==="spotApply").length;
 // Le bouton Appliquer ouvre le récapitulatif distinct — aucun ordre avant confirmation.
 await apply.click();await recap.waitFor();
 assert.match(await recap.innerText(),/Récapitulatif de la consigne spot/);
 assert.match(await recap.innerText(),/Plafond retenu/);
 assert.match(await recap.innerText(),/n’envoie rien/);
 assert.equal(await activeA(),"spot-recap-confirm");
 assert.equal(applied(),0);assert.deepEqual(row(),before);
 await shot("03b-conduite-recapitulatif");
 // Annuler : devis conservé, focus renvoyé sur le bouton du même plafond, zéro écriture.
 await cancelBtn.click();await tbl.waitFor();
 assert.equal(await activeK(),"0");
 assert.equal(applied(),0);assert.deepEqual(row(),before);
 // Échap dans le récapitulatif : retour au devis, dialogue ouvert, zéro ordre.
 await apply.click();await recap.waitFor();
 await page.keyboard.press("Escape");await tbl.waitFor();
 assert.equal(await page.evaluate(()=>document.querySelector("#modal")?.open),true);
 assert.equal(await activeK(),"0");
 assert.equal(applied(),0);assert.deepEqual(row(),before);
 await shot("03c-conduite-annulation");
 // Confirmer : application (réponse perdue simulée), puis reprise avec la même référence.
 await apply.click();await recap.waitFor();await confirmBtn.click();
 await page.waitForFunction(()=>document.querySelector("#vd-spot-status")?.textContent.includes("Reçu non vérifié"));
 const after=row();assert.equal(after.rev,before.rev+1);assert.equal(JSON.parse(after.game).dispatchPolicy.spotCeil,0);
 await confirmBtn.click();
 await page.waitForFunction(()=>document.querySelector("#vd-spot-status")?.textContent.includes("Reçu serveur"));
 assert.deepEqual(row(),after);assert.equal(applied(),2);
 assert.equal(calls.filter(x=>x.op==="spotApply")[0].ref,calls.filter(x=>x.op==="spotApply")[1].ref);
 await shot("04-conduite-recu");
  await page.keyboard.press("Escape");await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Feuille de route",exact:true}).click();await page.locator("#vd-roadmap").waitFor();
  const roadmap=page.locator("#vd-roadmap");
  const next=roadmap.locator('.vd-roadmap-lane[data-status="lot7-details"]');
  const statuses=next.locator(".vd-roadmap-status");
  assert.equal(await statuses.count(),4);
  for(const [i,status] of Array(4).fill("Publié · à fiabiliser").entries()){
   const item=next.locator("li").nth(i);
   assert.match(await item.locator("strong").innerText(),new RegExp("^Chantier "+(i+1)+" · "));
   assert.equal(await item.locator(".vd-roadmap-status").innerText(),status);
  }
  assert.match(await roadmap.locator('.vd-roadmap-lane[data-status="etat-lots"]').innerText(),/Lot 6\s+Publié · à fiabiliser/);
  assert.match(await roadmap.innerText(),/jeu n’est pas validé comme jouable de bout en bout/);
  await shot("05-feuille-de-route");
  assert.deepEqual(errors,[]);assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  console.log(JSON.stringify({test:"Lot 7 Chromium",diagnosticViews:2,projectionNoWrite:true,recapCancelNoOrder:true,singleCommitAfterLostResponse:true,errors,sqlite:"ok",screens:out?7:0}));
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
