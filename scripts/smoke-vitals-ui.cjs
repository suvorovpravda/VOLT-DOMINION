// Chromium DOM proof for the authority-independent client formatting and layout.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const css=read("web/atlas/desktop-toolbar.css")+read("web/ui/shell.css")+read("web/ui/desktop-pilot.css");
const shell=read("web/ui/shell.js");
const caseMoment=read("web/atlas/project-dossier.js").split("\n").find(s=>s.startsWith("const caseMoment="));
const fixture={
 cashEUR:2103004.649,operatingEURPerHour:-848.17,injectedPowerMW:97.517,demandPowerMW:131.194,unservedPriorityPowerMW:33.677,
 spotEURPerMWh:186.47,energyCrisis:true,competition:true,
 nextEvent:{label:"Livraison de carburant au terminal du Pays d’Aix · commande longue",tick:169033},criticalCount:7
};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
 try{
  const p=await browser.newPage({viewport:{width:960,height:900}});
  await p.setContent('<style>*{box-sizing:border-box} body{font-family:system-ui,sans-serif} nav[hidden],aside[hidden]{display:none!important}'+css+'</style>'+
   '<main id=main data-workspace="on" data-os-ready=yes data-desk-pilot=bank><div id=os-window-bar class=os-window-bar>Banque</div><div id=game><h2>Contenu métier</h2><aside id=vd-desk-drawer hidden><button data-desk-toggle=close>Fermer</button></aside></div></main>');
  await p.addScriptTag({content:'const $=id=>document.getElementById(id),f=(n,d=2)=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:d}).format(n),e=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll(\'"\',"&quot;");'+caseMoment+shell});
  for(const mode of ["bank","scada"]){
   for(const [width,height] of [[960,900],[1280,1440]]){
    await p.setViewportSize({width,height});
    const geometry=await p.evaluate(({v,mode})=>{
     document.documentElement.dataset.uiShell="os";
     const main=$("main");main.dataset.deskPilot=mode;
     uiDeskVitals(main,{vitals:v},true);
     const box=id=>$(id).getBoundingClientRect(),strip=box("vd-desk-vitals"),title=box("os-window-bar"),game=box("game");
     const clipped=[...document.querySelectorAll("#vd-desk-vitals .vd-vital-tag,#vd-desk-vitals .vd-vital-flow,#vd-desk-vitals .vd-vital-value:not(.vd-vital-event)")].filter(el=>{
      const {left,right}=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();
      return left<p.left-1||right>p.right+1||right>strip.right+1;
     }).map(el=>el.textContent);
     return {height:strip.height,afterTitle:strip.top===title.bottom,beforeWork:strip.bottom===game.top,clipped,blocks:$("vd-desk-vitals").children.length};
    },{v:fixture,mode});
    assert.deepEqual(geometry,{height:34,afterTitle:true,beforeWork:true,clipped:[],blocks:4});
    console.log(JSON.stringify({viewport:[width,height],mode,...geometry}));
   }
  }
  for(const [id,module] of [["bank","bank.market-overview"],["network","scada.ops"],["market","markets.fuels-spot"],["agenda","agenda.agenda"]]){
   assert.equal(await p.locator("#vd-vital-"+id).getAttribute("data-ui-module"),module);
   assert.equal(JSON.parse(read("ui/modules/"+module+".json")).id,module);
  }
  assert.match(await p.locator("#vd-vital-network").getAttribute("aria-label"),/33,677 MW non servis/);
  assert.match(await p.locator("#vd-vital-market").getAttribute("aria-label"),/186,47 €\/MWh · Choc \+ Pression/);
  assert.equal(await p.locator(".vd-vital-flow").getAttribute("data-tone"),"warning");
  await p.locator("#vd-vitals-alerts").click();
  assert.equal(await p.locator("#vd-desk-drawer").isVisible(),true);
  assert.equal(await p.locator("#vd-vitals-alerts").getAttribute("aria-expanded"),"true");
  await p.locator("#vd-desk-drawer button").click();
  assert.equal(await p.locator("#vd-desk-drawer").isVisible(),false);
  assert.equal(await p.locator("#vd-vitals-alerts").evaluate(el=>el===document.activeElement),true);
  await p.evaluate(v=>uiDeskVitals($("main"),{vitals:{...v,criticalCount:0,operatingEURPerHour:0,nextEvent:null}},true),fixture);
  assert.match(await p.locator(".vd-vital-event").textContent(),/Aucune échéance critique/);
  assert.equal(await p.locator(".vd-vital-flow").getAttribute("data-tone"),null);
  assert.equal(await p.locator("#vd-vitals-alerts").evaluate(el=>el===document.activeElement),true,"Conserver le focus lors d’un tick");
  await p.evaluate(()=>uiDeskVitals($("main"),{},false));
  assert.equal(await p.locator("#vd-desk-vitals").count(),0);
  console.log("PASS Ruban : 4 destinations exactes, déficit/pression/flux négatif, ouverture et retour focus du tiroir, mise à jour et désactivation.");
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
