import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import vm from "node:vm";
import {randomUUID,createHmac} from "node:crypto";
const worker=(await import(process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../dist/server/index.js",import.meta.url))).default;
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const x of q)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"abcdef1234567890".repeat(4)};
const origin="https://qa.invalid";
let now=1796800000000;
Date.now=()=>now;
const cnt=Buffer.alloc(8);cnt.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const h=createHmac("sha1","12345678901234567890").update(cnt).digest();
const secret=String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");
let cookie="";
async function req(path,data){
 const r=await worker.fetch(new Request(origin+path,{
  method:data===undefined?"GET":"POST",
  headers:{Origin:origin,Cookie:cookie,...(data===undefined?{}:{"Content-Type":"application/json"})},
  body:data===undefined?undefined:JSON.stringify(data)
 }),env);
 const body=await r.text();
 return {status:r.status,headers:r.headers,body,json:r.headers.get("Content-Type")?.includes("application/json")?JSON.parse(body):null};
}
assert.equal((await req("/api/play",{op:"read",view:"overview"})).status,401);
const setup=await req("/api/setup",{pin:"FixtureAudit!42Plan",code:secret,seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"});
assert.equal(setup.status,200,setup.body);cookie=setup.headers.get("set-cookie").split(";")[0];
const before=await req("/api/play",{op:"read",view:"overview"});
assert.equal(before.json.game.hq,null);
const bundle=(await req("/assets/client.js")).body;
const page=(await req("/")).body;
assert.match(page,/id="auth"/);
const mapExpr=bundle.match(/const r=(\{overview:companyDesk,[^\n]+\});/)?.[1];
const viewNames=bundle.match(/const views=(\{overview:"Accueil",[^\n]+\});/)?.[1];
assert.ok(mapExpr&&viewNames, "Répertoire des postes introuvable");
const ctx=vm.createContext({document:{addEventListener(){},getElementById(){return {addEventListener(){}}}},window:{addEventListener(){}},Intl,URL,Set,setInterval(){},setTimeout(){},clearTimeout(){}});
vm.runInContext(bundle.replace("void boot();","").replace("mountSpotifyPanel();","")+ `
this.audit={renderers:${mapExpr}, viewNames:${viewNames},hubRefView,hubPause,opening,pcShortcutsHelp,bankPortalSelect,shiftDeck};
`,ctx);
const A=ctx.audit;
const list=Object.keys(A.renderers);
assert.deepEqual(list.slice().sort(),Object.keys(A.viewNames).sort());
const spec=[
 ["home before HQ",'hubScreen="home"',before.json],
 ["tutorial before HQ",'hubScreen="guide"',before.json],
 ["wiki before HQ",'hubScreen="wiki"',before.json],
 ["credits before HQ",'hubScreen="credits"',before.json],
];
const audit={pages:[],menus:[],actions:[],warnings:[],findings:[]};
const acts=x=>[...new Set([...x.matchAll(/\bdata-a=["']?([\w-]+)/g)].map(x=>x[1]))].sort();
function record(section,name,render){
 try{
 const html=render();assert.equal(typeof html,"string");assert.ok(html.length>80,html.slice(0,80));
 const ill=/(?:>[^<]*|placeholder=")[^<>]{0,60}(?:\bNaN\b|\bundefined\b|\[object Object\])/g;
 const bad=[...html.matchAll(ill)].map(x=>x[0]).slice(0,5);
 const dead=[...new Set([...html.matchAll(/\bdata-v="([^"]+)"/g)].map(x=>x[1]).filter(k=>!list.includes(k)))];
 audit[section].push({name,ok:true,n:html.length,actions:acts(html),bad,dead});
 if(bad.length||dead.length)audit.warnings.push({name,bad,dead});
 }catch(e){audit[section].push({name,ok:false,error:e.message});}
}
for(const [label,code,x] of spec){vm.runInContext(code,ctx);record("menus",label,()=>A.hubRefView(x));}
record("menus","campaign configuration",()=>A.opening(before.json));
const configured=await req("/api/play",{op:"hq",view:"overview",hub:"aix",level:"easy",business:"producer",guide:false});
assert.equal(configured.json?.ok,true,configured.body);
for(const [label,code] of spec){vm.runInContext(code,ctx);record("menus",label.replace("before","after"),()=>A.hubRefView(configured.json));}
record("menus","pause",()=>A.hubPause(configured.json.game));
record("menus","keyboard shortcuts",()=>A.pcShortcutsHelp());
vm.runInContext('hubScreen="game"',ctx);
const query=async(view,extra={})=>req("/api/play",{op:"read",view,...extra});
const action=async (view,type,p={})=>query(view,{op:"action",commandId:randomUUID(),action:{type,...p}});
const buildAtCurrentQuote=async (view,p)=>{
 const state=(await query("plant")).json;
 const row=state.ui.catalog.find(x=>x.k===p.k&&(x.model??"")===(p.model??""));
 const quote=row?.quotes?.[p.z];
 assert.ok(quote?.materials?.token,"devis matériaux émis par le serveur");
 return action(view,"build",{...p,quote:quote.materials.token,requestRef:randomUUID()});
};
async function exercise(name,call,test){
 try{const r=await call();assert.equal(r.status,200,r.body);assert.equal(r.json?.ok,true,r.body);test?.(r.json);audit.actions.push({name,ok:true,notice:r.json.msg??null});}
 catch(e){audit.actions.push({name,ok:false,error:e.message.slice(0,400)});}
}
for(const view of list){
 const r=await query(view);record("pages",view,()=>{
 assert.equal(r.status,200,r.body);assert.equal(r.json.view,view);
 return A.renderers[view](r.json.game,r.json.ui);
 });
}
await exercise("comparatif concurrentiel filtré côté serveur",()=>query("arena"),x=>{
 const b=x.ui.benchmark;assert.ok(b?.self&&b.rivals.length>=9);
 assert.equal(b.self.output,x.game.output);assert.equal(b.self.cash,x.game.cash);
 assert.ok(b.self.capacity>=b.self.connectedCapacity);
 assert.ok(b.rivals.every(r=>r.capacity>0&&Number.isFinite(r.capitalization)&&!Object.hasOwn(r,"cash")&&!Object.hasOwn(r,"debt")&&!Object.hasOwn(r,"output")));
 assert.ok(b.rivals.some(r=>r.scope==="world"&&r.financials.revenue>0&&r.project));
 assert.ok(b.rivals.some(r=>r.scope==="europe"));
});
await exercise("Atlas : emprises publiques distinctes",()=>query("map"),x=>{
 assert.ok(x.ui.mapAssets.length>0&&x.ui.competitors.length>=1);
 assert.ok(x.ui.competitors.every(r=>["base","concession","project"].includes(r.ownership)&&r.geo.length===2));
 assert.equal(new Set(x.ui.competitors.map(r=>[r.i,r.z,r.ownership].join(":"))).size,x.ui.competitors.length);
});
// The map renderer consumes the actual authenticated worker response, not a public staging fixture.
const atlasSnapshot=(await query("map")).json;
const campaignBefore=sqlite.prepare("SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").get();
const installations=atlasSnapshot.ui.mapAssets.filter(asset=>asset.z===0);
assert.ok(installations.length>0);
for(const mapScope of ["europe","france"]){
 vm.runInContext(`mapscope="${mapScope}";euroLayer="assets";euAssetId=null;zone=0`,ctx);
 const html=A.renderers.map(atlasSnapshot.game,atlasSnapshot.ui);
 const buttons=[...html.matchAll(/data-a="eu-asset" data-id="-1" data-z="0"[^>]*>▣ (\d+)<\/button>/g)];
 assert.equal(buttons.length,1,mapScope+": compteur du Pays d’Aix absent ou dupliqué");
 assert.equal(Number(buttons[0][1]),installations.length);
}
vm.runInContext('mapscope="local";euAssetId=-1;zone=0',ctx);
const listHTML=A.renderers.map(atlasSnapshot.game,atlasSnapshot.ui).match(/id=euro-selection[\s\S]*?<\/section>/)?.[0]??"";
for(const asset of installations)
 assert.match(listHTML,new RegExp(`data-id="${asset.id}" data-z="0"`));
vm.runInContext(`euAssetId=${installations[0].id}`,ctx);
const detailHTML=A.renderers.map(atlasSnapshot.game,atlasSnapshot.ui).match(/id=euro-selection[\s\S]*?<\/section>/)?.[0]??"";
assert.match(detailHTML,new RegExp(`data-kind="asset" data-id="${installations[0].id}"`));
assert.deepEqual(sqlite.prepare("SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").get(),campaignBefore);
vm.runInContext('mapscope="local";euroLayer="base";euAssetId=null',ctx);
console.log("PASS : compteurs Europe/France, liste et fiche sur campagne isolée authentifiée ; état inchangé.");
async function variants(view,items){
 const r=await query(view);for(const [name,cmd] of items){record("menus",view+"/"+name,()=>{vm.runInContext(cmd,ctx);return A.renderers[view](r.json.game,r.json.ui);});}
}
await variants("market",["overview","credit","property","inbox","compliance","providers"].map(k=>[k,`bankPortalSelect("${k}")`]));
await variants("carbon",["register","orders","returns"].map(k=>[k,`carbonTab="${k}"`]));
await variants("arena",["FR","DE-LU","ES","BE"].map(k=>[k,`arenaZone="${k}"`]));
await variants("arena",[["veille monde",'vdArenaMode="intelligence";vdArenaScope="world";vdArenaRival="8"'],["veille Europe",'vdArenaScope="europe"']]);
await variants("map",[["europe",'mapscope="europe"'],["local/ign",'mapscope="local";useIgn=true'],["local/vector",'mapscope="local";useIgn=false']]);
await variants("log",["all","building","finance","energy","security","identity"].map(k=>[k,`journalMode="${k}"`]));
const miningTabs=bundle.includes('mineTab="room"')?["room","configure","fleet","compute","history"]:["fleet","configure","sites","wallet","history"];
await variants("mining",miningTabs.map(k=>[k,`mineTab="${k}"`]));
record("menus","watch controls",()=>A.shiftDeck(configured.json.game));
const deck=A.shiftDeck(configured.json.game);
if(![6,12,24,48].every(n=>deck.includes('data-k="'+n+'"')&&deck.includes("shift-choose")))audit.findings.push({name:"Durée de veille",error:"6/24/48 h disponibles côté serveur, mais aucun choix de durée dans le menu Atlas."});
const operationJournal=await query("log");
vm.runInContext('journalMode="all"',ctx);
const clock=operationJournal.json.game.clock;
const journal=A.renderers.log(operationJournal.json.game,operationJournal.json.ui);
if(clock.hourInt===8&&journal.includes("J1 · 00 h 00"))audit.findings.push({name:"Heure du journal",error:"Horodatage d'action au démarrage J1 · 00 h 00, horloge J1 · 08:00."});
await exercise("pause",()=>query("overview",{op:"speed",speed:0}),x=>assert.equal(x.game.speed,0));
await exercise("checkpoint",()=>query("overview",{op:"checkpoint"}),x=>assert.ok(x.game.checkpointAt));
await exercise("relecture guide",()=>query("guide",{op:"guideReplay",step:1}),x=>assert.equal(x.game.tutorial.step,1));
await exercise("chiffrage lot hébergé gratuit",()=>query("mining",{op:"fleetQuote",quote:{asset:"ORV",machine:"pro",host:"sla",term:"medium",deal:"buy",plan:"growth",settle:"store"}}),
 x=>{assert.ok(x.ui.miningQuote?.main.cost>0);assert.equal(x.game.cash,configured.json.game.cash);});
await exercise("nombre maximal de machines calculé sans commande",()=>query("mining",{op:"fleetQuote",maximum:true,quote:{asset:"ORV",machine:"pro",host:"sla",term:"medium",deal:"buy",plan:"growth",settle:"store",rigs:1}}),
 x=>{assert.ok(x.ui.miningMax?.rigs>0);assert.equal(x.game.cash,configured.json.game.cash);assert.equal(x.ui.workshop.fleet.length,0);});
await exercise("dépôt solaire avec demandes mairie + État",()=>buildAtCurrentQuote("projects",{k:"solar",z:0,aid:["municipal","state"],finance:"credit"}),
 x=>{assert.notEqual(x.rejected,true);assert.ok(x.ui.projects.some(p=>p.k==="solar"));});
await exercise("demande de charge batterie",()=>action("plant","storageMode",{k:"charge"}),x=>assert.equal(x.ui.storageMode,"charge"));
await exercise("exercice de conduite",()=>action("ops","exercise"),x=>assert.equal(x.ui.incident?.exercise,true));
await exercise("effacement",()=>action("ops","flex"),x=>assert.equal(x.ui.flexOn,true));
await exercise("achat crypto",async()=>{
 const q=await query("cryptomarket",{op:"read"}), ticket=q.json.ui.assets.find(a=>a.ticker==="ORV").tickets.find(t=>t.side==="buy"&&t.selection===10);
 return action("cryptomarket","cryptoBuy",{k:"ORV",amount:10,quote:ticket.token,requestRef:randomUUID()});
},x=>{assert.notEqual(x.rejected,true);assert.equal(x.marketReceipt.amountCents,-1_000_000);});
await exercise("commande conseil atlas",()=>action("advisory","consult",{k:"atlas",z:0}),x=>assert.ok(x.ui.consulting?.total>0));
await exercise("audit carbone et correctif chiffré côté serveur",async()=>{
 const a=await action("advisory","consult",{k:"carbon",z:0}), r=a.json?.ui?.consulting?.reports[0], opt=r?.options?.find(x=>x.key==="carbonBuy");
 assert.ok(opt?.enabled);assert.ok(opt.price>0);
 const fixed=await action("advisory","auditFix",{id:r.id,k:opt.key,token:opt.token});
 assert.equal(fixed.json.rejected,false);
 assert.ok(Math.abs(a.json.game.cash-fixed.json.game.cash-opt.price)<1e-6);
 return fixed;
}, x=>assert.ok(x.ui.consulting.reports[0].done.some(k=>k.key==="carbonBuy")));

await exercise("temps réel de veille : 48 h",()=>query("map",{op:"shift",enabled:true,hours:48}),
 x=>{assert.equal(x.game.shift.hours,48);assert.match(A.shiftDeck(x.game),/Veille jusqu/);});
await exercise("fin de veille manuelle",()=>query("map",{op:"shift",enabled:false}),x=>assert.equal(x.game.shift,null));
await exercise("rejeu météo/prix",async()=>{const x=await query("archive");return action("archive","archive",{k:x.json.ui.scenarios[1].key});},x=>assert.notEqual(x.rejected,true));
await exercise("désactiver achat automatique de quotas",()=>action("carbon","carbonAuto"),x=>assert.equal(x.ui.carbon.auto,false));
await exercise("acheter 500 quotas",()=>action("carbon","carbonBuy"),x=>assert.ok(x.ui.carbon.bank>=3000));
await exercise("contrat de continuité",()=>action("powerdesk","contract",{k:"regulier"}),x=>assert.equal(x.ui.contract?.name,"Continuité 98 %"));
await exercise("couverture prix import",()=>action("powerdesk","hedge"),x=>assert.equal(x.ui.hedge?.mw,18));
await exercise("tirage de crédit",()=>action("market","loan",{amount:100}),x=>assert.notEqual(x.rejected,true));
const fixture=sqlite.prepare("SELECT game FROM mw_player WHERE id=1").get();
const paused=JSON.parse(fixture.game);paused.owned=Array.from(new Set([...paused.owned,1]));
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(paused));
const route={z:1,voltage:"standard",points:[]};
let quote;
await exercise("devis ligne sans débit",()=>query("connections",{op:"lineQuote",route}),
 x=>{quote=x.ui.lineQuote;assert.ok(quote?.valid&&quote.cost>0);assert.equal(x.game.cash,paused.cash);});
await exercise("confirmation ligne avec débit",()=>action("connections","lineBuild",route),
 x=>{assert.ok(x.ui.routes.some(r=>r.z===1&&!r.linked));assert.equal(x.game.cash,paused.cash-quote.cost);});
// Regression issued by the inspection audit, active only on builds supporting the queue.
if((await query("plant")).json.ui.inspections){
 const mutate=x=>{const p=JSON.parse(sqlite.prepare("SELECT game FROM mw_player WHERE id=1").get().game);x(p);sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(p));};
 const advance=async()=>{await query("plant",{op:"speed",speed:16});now+=350;return query("plant",{op:"speed",speed:0});};
 mutate(s=>{s.plants[0].nextInspectionAt=s.t+1;});
 let id;
 await exercise("préavis du parc visible",()=>query("plant"),x=>{
  const next=x.ui.inspections.upcoming.find(a=>a.warning);assert.ok(next);id=next.id;
  assert.match(A.renderers.plant(x.game,x.ui),/Contrôles et remises en service/);
 });
 await exercise("contrôle suspendant l’ouvrage",advance,x=>assert.ok(x.ui.inspections.active.some(a=>a.id===id)));
 mutate(s=>{s.plants.find(a=>a.id===id).inspection.until=s.t+1;});
 await exercise("fin de contrôle sans démarrage",advance,x=>{
  const task=x.ui.inspections.restart.find(a=>a.id===id);assert.equal(task?.canStart,true);
  assert.equal(x.ui.plants.find(a=>a.id===id).on,false);
  assert.match(A.renderers.plant(x.game,x.ui),/Redémarrer manuellement/);
 });
 await exercise("ordre unique de redémarrage",()=>action("plant","inspectionRestart",{id}),x=>{
  assert.equal(x.ui.plants.find(a=>a.id===id).on,true);assert.equal(x.ui.inspections.restart.length,0);
 });
 await exercise("second ordre sans effet",()=>action("plant","inspectionRestart",{id}),x=>{
  assert.equal(x.rejected,true);assert.equal(x.ui.plants.find(a=>a.id===id).on,true);
 });
 let ordinary, signedOff;
 mutate(s=>{
  const ordinaryPlant=s.plants.find(a=>a.id===id), sanctioned=s.plants.find(a=>a.id!==id&&a.on);
  ordinary=ordinaryPlant.id;signedOff=sanctioned.id;
  ordinaryPlant.on=false;ordinaryPlant.inspectionRestart={at:s.t,kind:"official"};
  sanctioned.on=false;sanctioned.inspectionRestart={at:s.t,kind:"sanction"};
 });
 const cashBefore=(await query("plant")).json.game.cash;
 await exercise("reprise groupée : ordinaire uniquement",()=>action("plant","inspectionRestartReady"),x=>{
  assert.equal(x.game.cash,cashBefore);
  assert.equal(x.ui.plants.find(a=>a.id===ordinary).on,true);
  assert.equal(x.ui.plants.find(a=>a.id===signedOff).on,false);
  assert.equal(x.ui.inspections.restart.find(a=>a.id===signedOff).routine,false);
 });
 await exercise("automatisation des prochains contrôles",()=>action("plant","inspectionAuto",{k:"on"}),x=>{
  assert.equal(x.ui.inspections.autoRestart,true);
  assert.match(A.renderers.plant(x.game,x.ui),/Désactiver la reprise automatique/);
  assert.equal(x.ui.plants.find(a=>a.id===signedOff).on,false);
 });
 await action("plant","inspectionRestart",{id:signedOff});
}
// Energy catalogue: the server selects and prices the model, not the browser.
const catalogueFixture=(await query("plant")).json;
if(catalogueFixture.ui.catalog.some(x=>x.model)){
 const catalogue=catalogueFixture.ui.catalog, model=catalogue.find(x=>x.k==="battery"&&x.model&&x.quotes[0]?.allowed);
 const offshore=catalogue.find(x=>x.k==="wind"&&x.site==="coast");
 assert.ok(model&&offshore);assert.ok(catalogue.filter(x=>x.model).length>=13);
 await exercise("catalogue des modèles sur le vrai poste",()=>query("plant"),x=>{
  const html=A.renderers.plant(x.game,x.ui);assert.match(html,new RegExp('data-model="'+model.model+'"'));
  assert.match(html,/Implantation bloquée/);assert.match(html,/MWh/);
 });
 const cash=catalogueFixture.game.cash;
 await exercise("offshore impossible au siège sans débit",()=>buildAtCurrentQuote("projects",{k:"wind",z:0,model:offshore.model}),x=>{
  assert.equal(x.rejected,true);assert.equal(x.game.cash,cash);
 });
 await exercise("dépôt de la variante électrique exacte",()=>buildAtCurrentQuote("projects",{k:"battery",z:0,model:model.model}),x=>{
  assert.notEqual(x.rejected,true);assert.equal(x.game.cash,cash-model.quotes[0].deposit);
  const project=x.ui.projects.find(p=>p.model===model.model);assert.equal(project?.name,model.name);assert.equal(project?.budget,model.quotes[0].cost);
 });
}
const energyFixture=(await query("fuels")).json;
if(energyFixture.ui.gasInfra){
 const risk=energyFixture.ui.gasInfra,design=risk.design;
 assert.match(A.renderers.fuels(energyFixture.game,energyFixture.ui),/Dépôts et livraisons/);
 assert.doesNotMatch(A.renderers.fuels(energyFixture.game,energyFixture.ui),/data-a="fuelBuy"/);
 let storageID;let upper;
 await exercise("location d’un dépôt gaz sans stock créé",()=>action("fuels","gasRent",{k:"depot",z:0}),x=>{
  const site=x.ui.gasInfra.sites.find(s=>s.z===0);
  assert.equal(site.depot?.kind,"leased");assert.equal(site.depot?.stock,0);assert.equal(x.game.cash,energyFixture.game.cash-design.depot.rent);
  storageID=site.depot.id;
  const tariff=site.transport.depot;
  upper=Math.ceil((1234/1000*(x.ui.gasInfra.price.gas*1.05+tariff.unitFee)+tariff.baseFee)*1000)/1000;
 });
 await exercise("achat de 1 234 MWh choisis, livraison différée",()=>action("fuels","gasFill",{k:"market",id:storageID,amount:1234,maxCost:upper}),x=>{
  const site=x.ui.gasInfra.sites.find(s=>s.z===0);
  assert.equal(x.rejected,false);assert.equal(site.depot.stock,0);assert.equal(site.depot.incoming[0]?.amount,1234);
  assert.match(A.renderers.fuels(x.game,x.ui),/arrivée dans/);
 });
}
for(const view of ["projects","mining","plant","ops","log","advisory","cryptomarket"]){
 const r=await query(view);record("menus",view+"/après commande",()=>A.renderers[view](r.json.game,r.json.ui));
}
if(process.env.AUDIT_JSON)console.log(JSON.stringify(audit,null,2));
else for(const [scope,array] of Object.entries(audit)){
 console.log(scope+": "+array.length);for(const x of array)console.log((x.ok?"  OK ":"  ! ")+x.name+(x.error?": "+x.error:"")+(x.bad?.length?" — "+x.bad.join(" | "):"")+(x.dead?.length?" — destinations: "+x.dead.join(","):"")+(x.notice?" — "+x.notice:""));
}
if(audit.pages.some(x=>!x.ok)||audit.menus.some(x=>!x.ok)||audit.actions.some(x=>!x.ok))process.exitCode=1;
