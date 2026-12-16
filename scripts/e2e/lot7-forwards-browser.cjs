"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {pathToFileURL}=require("node:url"),{DatabaseSync}=require("node:sqlite"),{createHmac}=require("node:crypto"),{chromium}=require("playwright");
(async()=>{
 const url=path.resolve("dist/server/index.js"),raw=fs.readFileSync(url,"utf8");
 const G=vm.runInNewContext(raw.slice(0,raw.indexOf("const HTML="))+"\nGRID",{structuredClone});
 const {default:worker}=await import(pathToFileURL(url));
 const db=new DatabaseSync(":memory:");db.exec(fs.readFileSync("drizzle/0000_player.sql","utf8"));
 const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:async()=>q.get(...args)??null,run:async()=>q.run(...args),all:async()=>({results:q.all(...args)})};}}},async batch(q){db.exec("BEGIN");try{const res=[];for(const item of q)res.push(await item.run());db.exec("COMMIT");return res;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:"1234abcd5678ef90".repeat(4)},origin="https://lot7-forward-market.invalid";
 const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
 const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
 const setup=await worker.fetch(new Request(origin+"/api/setup",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({pin:"Synthetic-volt!92",code,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"})}),env);
 assert.equal(setup.status,200);const cookie=setup.headers.get("set-cookie").split(";")[0];
 const campaign=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 const plant=(id,k)=>({id,k,z:0,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0});
 Object.assign(campaign,{t:240,cash:40000,debt:0,rule:"rivals",marketOn:true,supplyHome:true,owned:[0,1],linked:[0,1],
  exchange:180,gridRoutes:{1:{voltage:"hvdc",capacityMW:150,lossRate:.01243,distanceKm:23.89}},dispatchPolicy:{profile:"local",spotCeil:null},
  inspectionAutoRestart:true,done:G.goals.map(x=>x[0]),bankLedger:{opening:40000,start:240,rows:[]},plants:[plant(100,"gas")]});
 const replace=db.prepare("UPDATE mw_player SET game=?,rev=?,speed=0,lease_until=0 WHERE id=1");
 replace.run(JSON.stringify(campaign),100);
 const row=()=>db.prepare("SELECT game,rev,speed,lease_until FROM mw_player WHERE id=1").get(), calls=[], errors=[];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 try{
  const ctx=await browser.newContext({viewport:{width:1536,height:1050},serviceWorkers:"block"});
  await ctx.addInitScript(()=>localStorage.setItem("volt-ui-shell-v1","os"));
  const lose=new Set(["forwardOpen","forwardClose"]);
  await ctx.route("**/*",async route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin!==origin)return route.abort();
   const body=req.method()==="POST"?req.postData():undefined,headers=new Headers(req.headers());headers.set("Cookie",cookie);
   if(body!==undefined)headers.set("Origin",origin);
   const r=await worker.fetch(new Request(u,{method:req.method(),headers,body}),env), buf=Buffer.from(await r.arrayBuffer());
   if(u.pathname==="/api/play"&&body){
    const x=JSON.parse(body);calls.push({op:x.op,ref:x.requestRef,quote:x.quote});
    if(lose.has(x.op)&&r.ok){lose.delete(x.op);return route.abort("connectionreset");}
   }
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:buf});
  });
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  const out=process.env.VD_LOT7_FORWARDS_CAPTURE;
  if(out)fs.mkdirSync(out,{recursive:true});
  const shot=async n=>{if(out)await page.screenshot({path:path.join(out,n+".png")});};
  const go=async (view,part)=>page.evaluate(([v,p])=>workspaceGoto(v,p),[view,part??null]);
  const assetRows=page.locator("[data-forward-contract]"),quoteForm=page.locator("#vd-forwards-form");
  const get=key=>page.locator('button[data-a="'+key+'"]').first();
  const awaitText=(selector,phrase)=>page.waitForFunction(([q,r])=>document.querySelector(q)?.textContent.includes(r),[selector,phrase]);
  await page.goto(origin+"/#poste-arena/forwards",{waitUntil:"domcontentloaded"});
  await quoteForm.waitFor();
  const before=row();
  await quoteForm.locator("[name=powerMW]").fill("8");
  await quoteForm.locator("[name=durationDays]").fill("12");
  await quoteForm.getByRole("button",{name:"Calculer le devis",exact:true}).click();
  await page.locator("[data-forward-quote]").waitFor();
  assert.deepEqual(row(),before);
  await shot("01-marches-devis-electricite");
  await get("forward-open").click();
  await awaitText("#vd-forwards-status","Réponse interrompue");
  const first=row();assert.equal(first.rev,before.rev+1);
  await get("forward-resume").click();
  await awaitText("#vd-forwards-status","Reçu serveur confirmé");
  await assetRows.waitFor();assert.deepEqual(row(),first);
  assert.equal(calls.filter(x=>x.op==="forwardOpen")[0].ref,calls.filter(x=>x.op==="forwardOpen")[1].ref);
  await quoteForm.locator("[name=product]").selectOption("gas");
  await quoteForm.locator("[name=powerMW]").fill("12");
  await quoteForm.locator("[name=durationDays]").fill("12");
  await quoteForm.getByRole("button",{name:"Calculer le devis",exact:true}).click();
  await page.locator("[data-forward-quote]").waitFor();
  assert.match(await page.locator("[data-forward-quote]").innerText(),/MWh PCI/);
  assert.deepEqual(row(),first);
  await get("forward-open").click();
  await awaitText("#vd-forwards-status","Reçu serveur confirmé");
  await page.waitForFunction(()=>document.querySelectorAll("[data-forward-contract]").length===2);
  const afterGas=row();
  assert.equal(afterGas.rev,first.rev+1);
  const shocked=JSON.parse(afterGas.game);
  shocked.energyCrisis={profile:"reference",startTick:shocked.t+288-2016,lastPhase:"Pic"};
  replace.run(JSON.stringify(shocked),afterGas.rev+1);
  await get("forward-refresh").click();
  await page.waitForFunction(()=>document.querySelector("#vd-forwards-desk")?.textContent.includes("Résultat latent restant"));
  await page.locator("#vd-forwards-desk").evaluate(x=>x.scrollIntoView({block:"start"}));await shot("02-marches-positions-sous-choc");
  await go("market","overview");
  const b=page.locator("#vd-bank-patrimony");
  await b.waitFor();await b.evaluate(x=>x.scrollIntoView({block:"start"}));
  const total=async key=>Number((await b.locator('[data-patrimony-line="'+key+'"] dd').innerText()).replace(/[^0-9,\-]/g,"").replace(",","."));
  assert.equal(await total("forwardMargin"),115637.76);
  assert((await total("forwardAsset"))>1000000);
  assert.equal(await total("forwardLiability"),0);
  await shot("03-banque-bilan-patrimonial");
  await go("arena","forwards");
  await assetRows.first().waitFor();
  const priorClose=row();await get("forward-review-close").click();await page.locator("[data-forward-close-quote]").waitFor();
  assert.deepEqual(row(),priorClose);
  await get("forward-close").click();await awaitText("#vd-forwards-status","Réponse interrompue");
  const closed=row();assert.equal(closed.rev,priorClose.rev+1);
  await get("forward-resume").click();await awaitText("#vd-forwards-status","Reçu serveur confirmé");
  assert.deepEqual(row(),closed);
  assert.equal(calls.filter(x=>x.op==="forwardClose")[0].ref,calls.filter(x=>x.op==="forwardClose")[1].ref);
  const receipt=page.getByRole("heading",{name:"Reçu de clôture",exact:true}).first();await receipt.waitFor();
  await receipt.evaluate(x=>x.scrollIntoView({block:"center"}));await shot("04-marches-recu-denouement");
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Feuille de route",exact:true}).click();
  await page.locator("#vd-roadmap").waitFor();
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
  await shot("05-feuille-de-route");
  assert.deepEqual(errors,[]);assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  console.log(JSON.stringify({test:"Lot 7 Chromium Marchés/Banque/Feuille de route",quotesReadOnly:true,replayedOpen:true,replayedClose:true,
   zeroErrors:errors.length===0,positions:2,pause:row().speed,sqlite:"ok",screens:out?5:0}));
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
