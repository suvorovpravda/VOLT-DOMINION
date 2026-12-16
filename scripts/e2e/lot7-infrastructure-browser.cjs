"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {pathToFileURL}=require("node:url"),{DatabaseSync}=require("node:sqlite"),{createHmac}=require("node:crypto"),{chromium}=require("playwright");
(async()=>{
 const url=path.resolve("dist/server/index.js"),raw=fs.readFileSync(url,"utf8");
 const [G,H2]=vm.runInNewContext(raw.slice(0,raw.indexOf("const HTML="))+"\n[GRID,H2_ADV]",{structuredClone});
 const {default:worker}=await import(pathToFileURL(url));
 const db=new DatabaseSync(":memory:");db.exec(fs.readFileSync("drizzle/0000_player.sql","utf8"));
 const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:async()=>q.get(...args)??null,run:async()=>q.run(...args),all:async()=>({results:q.all(...args)})};}}},async batch(q){db.exec("BEGIN");try{const res=[];for(const item of q)res.push(await item.run());db.exec("COMMIT");return res;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:"1234abcd5678ef90".repeat(4)},origin="https://lot7-civil-capture.invalid";
 const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
 const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
 const setup=await worker.fetch(new Request(origin+"/api/setup",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({pin:"Synthetic-volt!92",code,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"})}),env);
 assert.equal(setup.status,200);const cookie=setup.headers.get("set-cookie").split(";")[0];
 const campaign=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 const parts=["electrolyser","cavern","reconverter"];
 const h=H2.create(0); Object.assign(h,{units:{electrolyser:1,cavern:1,reconverter:1},greenMWh:400,otherMWh:100});
 Object.assign(campaign,{t:5000,cash:7_000_000,debt:0,rule:"rivals",owned:[0],linked:[0],exchange:220,done:G.goals.map(x=>x[0]),uid:105,
  plants:[{id:101,k:"nuclear",model:"smr",z:0,on:true,readyAt:0,wireAt:0,wear:0,repairUntil:0,lot7ProjectId:4}],
  greenH2Hubs:[h],lot7Infra:{nextId:5,receipts:[],projects:[...parts.map((kind,i)=>({kind,id:i+1,z:0,status:"online",paidCents:45e8,onlineAt:10})),
   {kind:"smr",id:4,z:0,status:"online",paidCents:950e8,onlineAt:10,assetId:101}]},
  bankLedger:{opening:7_000_000,start:5000,rows:[]}});
 db.prepare("UPDATE mw_player SET game=?,rev=100,speed=0,lease_until=0 WHERE id=1").run(JSON.stringify(campaign));
 const row=()=>db.prepare("SELECT game,rev,speed,lease_until FROM mw_player WHERE id=1").get(), errors=[], refs=[];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:["--no-sandbox","--disable-dev-shm-usage"]});
 try{
  const ctx=await browser.newContext({viewport:{width:1536,height:1050},serviceWorkers:"block"});let lose=true;
  await ctx.addInitScript(()=>localStorage.setItem("volt-ui-shell-v1","os"));
  await ctx.route("**/*",async route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin!==origin)return route.abort();
   const body=req.method()==="POST"?req.postData():undefined,heads=new Headers(req.headers());heads.set("Cookie",cookie);
   if(body!==undefined)heads.set("Origin",origin);
   const r=await worker.fetch(new Request(u,{method:req.method(),headers:heads,body}),env),buf=Buffer.from(await r.arrayBuffer());
   if(u.pathname==="/api/play"&&body){
    const x=JSON.parse(body);
    if(x.op==="infraOrder"&&x.quote.kind==="nuclearReload"&&r.ok){
     refs.push(x.requestRef);
     if(lose){lose=false;return route.abort("connectionreset");}
    }
   }
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:buf});
  });
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  const out=process.env.VD_INFRA_CAPTURES;if(out)fs.mkdirSync(out,{recursive:true});
  const shot=async (n,l)=>{if(l)await l.evaluate(x=>x.scrollIntoView({block:"center"}));if(out)await page.screenshot({path:path.join(out,n+".png")});};
  const go=async (v,p=null)=>page.evaluate(([v,p])=>workspaceGoto(v,p),[v,p]);
  await page.goto(origin+"/#poste-projects/files",{waitUntil:"domcontentloaded"});
  const admin=page.locator("#vd-nuclear-admin");await admin.waitFor();
  const initial=row(), form=admin.locator('[data-nuclear-spec="base_tranche"] form');
  await form.locator('button[type="submit"]').click();await admin.locator("[data-nuclear-quote]").waitFor();
  assert.deepEqual(row(),initial);await shot("01-administration-nucleaire",admin.locator("[data-nuclear-quote]"));
  await go("fuels","h2");
  const h2=page.locator("#vd-h2-desk");await h2.waitFor();
  assert.match(await h2.innerText(),/PCI/);
  await shot("02-conduite-hydrogene",h2.locator("[data-h2-hub]").first());
  const hf=h2.locator("form[data-h2-policy]").first();
  await hf.locator('[name="chargeMode"]').selectOption("surplus");
  await hf.getByRole("button",{name:"Prévisualiser la consigne"}).click();await h2.locator("[data-h2-quote]").waitFor();
  assert.deepEqual(row(),initial);
  await h2.locator('[data-h2-action="order"]').click();await h2.locator("[data-h2-receipt]").waitFor();
  assert.equal(JSON.parse(row().game).greenH2Hubs[0].chargeMode,"surplus");
  await go("plant");const plant=page.locator("#vd-nuclear-scada");await plant.waitFor();
  assert.match(await plant.innerText(),/crédit|combustible/i);
  const before=row(), reload=plant.locator('form[data-nuclear-form="nuclearReload"]');
  await reload.locator('button[type="submit"]').click();await plant.locator("[data-nuclear-quote]").waitFor();
  assert.deepEqual(row(),before);await shot("03-conduite-nucleaire-rechargement",plant.locator("[data-nuclear-quote]"));
  await plant.locator('[data-nuclear-click="confirm"]').click();await plant.locator('[data-nuclear-click="resume"]').waitFor();
  const after=row();assert.equal(after.rev,before.rev+1);
  await plant.locator('[data-nuclear-click="resume"]').click();await plant.locator("[data-nuclear-receipt]").waitFor();
  assert.deepEqual(row(),after);assert.equal(refs.length,2);assert.equal(refs[0],refs[1]);
  await go("agenda");
  await page.getByText(/Arrêt programmé.*rechargement civil/).first().waitFor();
  await page.getByText(/Reprise prévue.*cycle rechargé/).first().waitFor();
  await shot("04-agenda-nucleaire",page.getByText(/Reprise prévue.*cycle rechargé/).first());
  await go("market","overview");
  const bank=page.locator("#vd-bank-patrimony");await bank.waitFor();
  const amount=await bank.locator('[data-patrimony-line="stock"]').innerText();
  assert.match(amount,/Stocks valorisés/);await shot("05-banque-bilan-h2",bank);
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Feuille de route",exact:true}).click();
  const road=page.locator("#vd-roadmap");await road.waitFor();
  assert.equal(await road.locator('[data-status="lot7-details"] .vd-roadmap-status').allTextContents().then(x=>x.join(",")),Array(4).fill("Publié · à fiabiliser").join(","));
  assert.equal(await road.locator('[data-status="lot8-details"] .vd-roadmap-status').count(),4);
  await shot("06-feuille-de-route",road);
  assert.deepEqual(errors,[]);assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  console.log(JSON.stringify({test:"Lot 7 Chromium Administration, Conduite, Agenda et Banque",zeroErrors:true,depositQuoteNoWrite:true,
   replayReload:true,agenda:true,stockBank:true,captures:out?6:0}));
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
