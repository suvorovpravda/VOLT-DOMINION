"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {pathToFileURL}=require("node:url"),{DatabaseSync}=require("node:sqlite"),{createHmac}=require("node:crypto"),{chromium}=require("playwright");
(async()=>{
 const url=path.resolve("dist/server/index.js"),raw=fs.readFileSync(url,"utf8");
 const [G,H2]=vm.runInNewContext(raw.slice(0,raw.indexOf("const HTML="))+"\n[GRID,H2_ADV]",{structuredClone});
 const {default:worker}=await import(pathToFileURL(url));
 const db=new DatabaseSync(":memory:");db.exec(fs.readFileSync("drizzle/0000_player.sql","utf8"));
 const DB={prepare(sql){return {bind(...args){const q=db.prepare(sql);return {first:async()=>q.get(...args)??null,run:async()=>q.run(...args),all:async()=>({results:q.all(...args)})};}}},async batch(q){db.exec("BEGIN");try{const res=[];for(const item of q)res.push(await item.run());db.exec("COMMIT");return res;}catch(e){db.exec("ROLLBACK");throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:"1234abcd5678ef90".repeat(4)},origin="https://lot7-mutation-capture.invalid";
 const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
 const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
 const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
 const setup=await worker.fetch(new Request(origin+"/api/setup",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({pin:"Synthetic-volt!92",code,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"})}),env);
 assert.equal(setup.status,200);const cookie=setup.headers.get("set-cookie").split(";")[0];
 const campaign=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 const tick=365*288+12;
 Object.assign(campaign,{t:tick,cash:7_000_000,debt:0,rule:"rivals",owned:[0,1,2],linked:[0,1,2],exchange:220,done:G.goals.map(x=>x[0]),
  compute:{racks:[{id:1,model:"matrix80",count:16,deal:"buy",cost:100,at:0,end:null,online:true,mode:"market"}],jobs:[],nextId:2},
  mix7:{next:8,projects:[],assets:[{id:7,kind:"biomass_chp",z:0,onlineAt:0,stockMWh:500,costCents:2100e5}]},
  fission7:{obligationCents:927400,reserveCents:200000,remainderMicroCents:0,creditMicroUnits:0,lastTick:tick-1},
  bankLedger:{opening:7_000_000,start:tick,rows:[]}});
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
    if (process.env.VD_MUTATION_DEBUG&&x.op.startsWith("compute7")) console.error(x,buf.toString().slice(0,1000));
    if(x.op==="compute7Order"&&x.quote.kind==="upgrade"&&r.ok){
     refs.push(x.requestRef);
     if(lose){lose=false;return route.abort("connectionreset");}
    }
   }
   await route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:buf});
  });
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
  const out=process.env.VD_MUTATION_CAPTURES;if(out)fs.mkdirSync(out,{recursive:true});
  const shot=async (n,l)=>{if(l)await l.evaluate(x=>x.scrollIntoView({block:"center"}));if(out)await page.screenshot({path:path.join(out,n+".png")});};
  const go=async (v,p=null)=>page.evaluate(([v,p])=>workspaceGoto(v,p),[v,p]);
  await page.goto(origin+"/#poste-mining/compute",{waitUntil:"domcontentloaded"});
  const compute=page.locator("#vd-c7-desk");await compute.waitFor();
  const before=row(), rack=compute.locator('[data-c7-rack="1"]');
  assert.match(await compute.innerText(),/HPC|ZK|DePIN/);
  await rack.locator('[data-c7-action=upgrade]').click();
  await compute.locator("[data-c7-quote]").waitFor({timeout:5000}).catch(async(e)=>{console.error("statut",await compute.locator("#vd-c7-status").innerText(),errors,await page.evaluate(()=>({tab,scope:vdC7NowScope(),data:vdC7Panel,static:document.querySelector("#vd-c7-desk")?.outerHTML.slice(0,180)})));throw e;});
  assert.deepEqual(row(),before);
  await compute.locator('[data-c7-action=submit]').click();
  await compute.locator('[data-c7-action=resume]').waitFor();
  const after=row();assert.equal(after.rev,before.rev+1);
  await compute.locator('[data-c7-action=resume]').click();
  const receipt=compute.locator("[data-c7-receipt]");await receipt.waitFor();
  assert.deepEqual(row(),after);assert.equal(refs.length,2);assert.equal(refs[0],refs[1]);await shot("01-minage-calcul-recu-pq",receipt);
  await rack.locator('[data-c7-form] button').click();await compute.locator("[data-c7-quote]").waitFor({timeout:5000}).catch(async(e)=>{console.error("statut",await compute.locator("#vd-c7-status").innerText(),errors,await page.evaluate(()=>({tab,scope:vdC7NowScope(),data:vdC7Panel,static:document.querySelector("#vd-c7-desk")?.outerHTML.slice(0,180)})));throw e;});
  assert.deepEqual(row(),after);await shot("02-minage-devis-hpc",compute.locator("[data-c7-quote]"));
  await go("projects","files");
  const admin=page.locator("#vd-mix7-desk");await admin.waitFor();
  const biomass=admin.locator('[data-mix7-spec="biomass_chp"]');
  await biomass.locator('form button[type=submit]').click();await admin.locator("[data-mix7-quote]").waitFor();
  assert.deepEqual(row(),after);await shot("03-administration-devis-biomasse",admin.locator("[data-mix7-quote]"));
  await shot("04-administration-programmes-recherche",admin.getByText(/Fusion/, {exact:false}).first());
  await go("plant");
  const plant=page.locator("#vd-mix7-desk");await plant.waitFor();
  await shot("05-conduite-production",plant.getByText(/Stock d’intrants/).first());
  await go("market","overview");
  const bank=page.locator("#vd-bank-patrimony");await bank.waitFor();
  assert.match(await bank.innerText(),/déchets/i);await shot("06-banque-provision",bank.getByText(/déchets/i).first());
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Feuille de route",exact:true}).click();
  const road=page.locator("#vd-roadmap");await road.waitFor();
  assert.equal(await road.locator('[data-status="lot7-details"] .vd-roadmap-status').allTextContents().then(x=>x.join(",")),Array(4).fill("Publié · à fiabiliser").join(","));
  assert.equal(await road.locator('[data-status="lot8-details"] .vd-roadmap-status').count(),4);
  await shot("07-feuille-de-route",road.getByText(/Chantier 4/).last());
  assert.deepEqual(row(),after);assert.deepEqual(errors,[]);
  assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  console.log("LOT 7 / C4 CHROMIUM : 7 parcours/captures, devis sans écriture, reçu PQ même référence après coupure, SQLite ok");
 }finally{await browser.close();db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
