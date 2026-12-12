// Actual browser + production client and Worker against a seeded SQLite database.
(async()=>{
 const out=document.createElement("pre");out.id="lot3-qa";out.hidden=true;document.body.append(out);
 const log=x=>out.textContent+=JSON.stringify(x)+"\n",wait=ms=>new Promise(r=>setTimeout(r,ms));
 const el=q=>document.querySelector(q),must=(c,k)=>{if(!c)throw Error(k);};
 const until=async(fn,k)=>{for(let i=0;i<300;i++){const r=fn();if(r)return r;await wait(20);}throw Error(k);};
 const call=async(path,method="GET")=>{const r=await fetch(path,{method});must(r.ok,path+" "+r.status);return r.json();};
 const scenario=k=>call("/__qa/scenario?case="+encodeURIComponent(k),"POST");
 const step=()=>call("/__qa/step","POST");
 const view=async(v,p)=>{p?pcGoPart(v,p):pcGo(v);await until(()=>snapshot?.view===v&&tab===v&&(!p||pcPart(v)===p),v+"/"+p);};
 const fields=["capacityPowerMW","netExportPowerMW","deficitPowerMW","curtailedPowerMW","chargePowerMW","dischargePowerMW"];
 const compare=(q)=>{const tr=el('[data-scada-zone="1"]');must(tr,"ligne Étang de Berre");
  for(const k of fields)must(Number(tr.querySelector('[data-scada-field="'+k+'"]').dataset.mw)===q[k],k);
  must(tr.textContent.includes("Étang de Berre"),"nom secteur");
  must(tr.textContent.includes("±3,000 MW")&&tr.textContent.includes((q.netExportPowerMW>0?"+":"−")+"3,000 MW"),"lecture signée affichée");
  return Object.fromEntries(fields.map(k=>[k,q[k]]));
 };
 try{
  await until(()=>el("#viewpanel")?.dataset.uiTheme==="scada"&&snapshot?.view==="ops","accès au jeu");
  for(const key of ["surplus-charge","surplus-empty","deficit-discharge","deficit-empty"]){
   const start=await scenario(key);await read(true);
   for(let i=0;i<24;i++){
    await until(()=>Number(el("#vd-scada-sector")?.dataset.scadaTick)===start.t+i,"tick rendu "+i);
    const q=snapshot.ui.sectorTransport.find(x=>x.z===1);
    const data=compare(q);
    log({suite:"Berre",case:key,t:snapshot.game.t,...data});
    await step();await read();
   }
   await until(()=>el("#vd-scada-chart .uplot canvas"),"uPlot rendu : "+JSON.stringify(snapshot.ui.telemetry)+" · Hôte "+String(Boolean(scadaChartHost)));
   const plots=scadaChartHost.plots;
   must(plots.length===2&&plots[0].data[0].length===snapshot.ui.telemetry.length,"deux graphes, séries brutes");
   must(JSON.stringify(plots[0].data[1])===JSON.stringify(snapshot.ui.telemetry.map(x=>x.dem)),"série de puissance Worker");
  }
  await view("connections");compare(snapshot.ui.sectorTransport.find(q=>q.z===1));
  must(scadaChartHost===null,"graphiques détruits en quittant le synoptique");
  await scenario("admin");
  for(const [v,p] of [["projects","files"],["projects","mining"],["projects","opportunities"],["projects","municipal"],["tenders"],["market","property"],["market","people"]]){
   await view(v,p);
   await until(()=>el("#viewpanel")?.dataset.uiTheme==="admin"&&el(".vd-admin-brief"),"charte "+v+"/"+p);
   if(p==="files"){
    const actual=snapshot.ui.projects.find(q=>q.seq===1);
    const aid=el("#dossier-file-1 .vd-admin-timeline[aria-label='Aides et encaissements']");
    must(aid?.textContent.includes(caseMoment(actual.aids.municipal.decided)),"date de décision exacte");
    must(!aid.textContent.includes("Encaissée"),"aucune aide affectée présentée encaissée");
    log({suite:"Aide municipale",tick:actual.aids.municipal.decided,montantKEUR:actual.aids.municipal.amount,status:actual.aids.municipal.status,texte:aid.textContent});
   }
   log({suite:"Administration",route:location.hash,theme:el("#viewpanel").dataset.uiTheme,heading:el(".vd-admin-brief h2").textContent});
  }
  for(const [v,p] of [["plant"],["arena","market"],["powerdesk"],["fuels","h2"],["fuels","trace"],["fuels","depot"]]){
   await view(v,p);await until(()=>el("#viewpanel")?.dataset.uiTheme==="scada"&&el(".vd-scada-brief"),"poste "+v+"/"+p);
   log({suite:"Conduite",route:location.hash,heading:el(".vd-scada-brief h2").textContent});
  }
  // Re-run the real keyboard path and 24-step focus regression on the new shell.
  await scenario("depot");
  await view("connections");await read(true);
  (await until(()=>el('[data-a="line-target"]'),"choix secteur")).click();
  (await until(()=>el('[data-a="line-voltage"]'),"choix tension")).click();
  const input=await until(()=>el("#line-lat"),"champ latitude");
  input.value="43.53217";input.dispatchEvent(new Event("input",{bubbles:true}));input.focus({preventScroll:true});
  input.scrollIntoView({block:"center"});await wait(50);
  const scroll=scrollY,baseline=snapshot.game.t;
  for(let i=1;i<=24;i++){
   const tick=await step();await read();
   must(tick.t===baseline+i,"tick simulation");
   await until(()=>snapshot.game.t===tick.t,"tick Raccordements");
   must(el("#line-lat")===input&&document.activeElement===input&&input.value==="43.53217","saisie ou focus perdu");
   must(Math.abs(scrollY-scroll)<=1,"défilement changé "+scroll+" → "+scrollY);
  }
  log({suite:"Stabilité SCADA",ticks:24,value:input.value,focus:"intact",scroll:"intact"});
  input.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true,bubbles:true,cancelable:true}));
  const search=await until(()=>!el("#os-launch").hidden&&el("#os-search"),"Spotlight Ctrl+K");
  search.value="dépôts livraisons";search.dispatchEvent(new Event("input",{bubbles:true}));
  const target=await until(()=>el('#os-section-results [data-ui-module="scada.fuels-depot"]'),"entrée Dépôts");
  must(document.querySelectorAll('#os-section-results [data-ui-module="scada.fuels-depot"]').length===1,"route Spotlight unique");
  target.click();
  await until(()=>snapshot?.view==="fuels"&&location.hash==="#poste-fuels/depot","navigation depuis Spotlight");
  log({suite:"Spotlight",route:location.hash,unique:true});
  gasFocus="oil";show(snapshot,true);
  const receipt=(await call("/__qa/status")).order;
  const control=await until(()=>el('[data-gas-act="market-status"][data-gas-id="'+receipt+'"]'),"bouton reçu réel");
  control.click();
  await until(()=>el("#modal").open&&el("#modal").textContent.includes("Réception enregistrée"),"première consultation");
  const received=el("#modal").textContent;
  el("#modal [data-a=close]").click();
  control.click();
  await wait(30);
  document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
  await until(()=>gasMarketBusy===false&&el("#modal").open,"réponse retardée achevée");
  must(el("#modal").textContent.includes("Menu de campagne")&&!el("#modal").textContent.includes("Réception enregistrée"),"Pause reste ouverte");
  must((await call("/__qa/status")).mutations===0,"zéro écriture demandée par la recette");
  log({suite:"Dépôts et Pause",delayMs:450,received,mutations:0});
  out.dataset.result="pass";
 }catch(err){log({error:err.message,tick:snapshot?.game.t,route:location.hash,theme:el("#viewpanel")?.dataset.uiTheme});out.dataset.result="fail";console.error(err);}
})();
