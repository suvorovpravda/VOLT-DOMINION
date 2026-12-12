(async()=>{
 const out=document.createElement("pre");out.id="lot3cd-qa";out.hidden=true;document.body.append(out);
 const log=x=>{out.textContent+=JSON.stringify(x)+"\n";},wait=ms=>new Promise(r=>setTimeout(r,ms));
 const el=q=>document.querySelector(q),must=(ok,h)=>{if(!ok)throw Error(h);};
 const until=async(fn,msg)=>{for(let i=0;i<400;i++){const r=fn();if(r)return r;await wait(20);}throw Error(msg);};
 const call=async(path,method="GET")=>{const r=await fetch(path,{method});must(r.ok,path+" "+r.status);return r.json();};
 const refresh=async(v,p)=>{p?pcGoPart(v,p):pcGo(v);await read(true);await until(()=>snapshot?.view===v&&tab===v&&(!p||pcPart(v)===p),v+"/"+p);};
 const vectorStart=performance.now();
 const mode=new URL(location.href).searchParams.get("recette");
 const chart=async(view)=>await until(()=>scadaChartHost?.view===view&&scadaChartHost.plots.length>0&&scadaChartHost,"uPlot "+view);
 try{
  await until(()=>snapshot?.view==="map"&&el("[data-atlas-render=vector]"),"ouvrir Atlas historique");
  el("[data-atlas-render=vector]").click();
  if(mode==="fallback"){
   const note=await until(()=>el(".vd-atlas-vector-status")?.textContent.includes("WebGL indisponible")&&el(".vd-atlas-vector-status"),"repli WebGL indisponible");
   must(el("#euro-stage").getBoundingClientRect().height>0&&!el("[data-vd-vector-active]"),"Atlas historique visible");
   must(!atlasVectorLive,"pas d’instance après repli");
   const base=el("#euro-base"),land=base.firstElementChild;
   for(const scope of ["france","europe","local"]){
    const selector='[data-a="atlas-scope"][data-k="'+scope+'"]';
    el(selector).click();
    must(el(selector).getAttribute("aria-pressed")==="true"&&el("#euro-base")===base&&base.firstElementChild===land,"géométrie historique réutilisée "+scope);
   }
   log({suite:"Repli WebGL",note:note.textContent,route:location.hash});
   out.dataset.result="pass";return;
  }
  let a=await until(()=>atlasVectorLive?.map.getSource("volt-positions")&&el("[data-vd-vector-active]")&&atlasVectorLive,"MapLibre WebGL avec source validée");
  const state=atlasVectorData(snapshot.ui,"local",snapshot.game.hq),worker=snapshot.ui.mapAssets.filter(x=>x.kind==="chia");
  const farms=state.features.filter(x=>x.properties.kind==="chia");
  must(farms.length>0&&farms.length===worker.length,"une ferme Worker = une feature Chia");
  must(farms.every(f=>worker.some(w=>w.id===f.properties.id&&w.z===f.properties.z&&w.loadMW===f.properties.loadMW)),"charge et identité Chia exactes");
  const actual=await a.map.getSource("volt-positions").getData();
  must(JSON.stringify(actual)===JSON.stringify(state),"la source réelle MapLibre reçoit exactement la projection");
  const expected=snapshot.ui.zones.find(x=>x.z===1),actualZone=actual.features.find(x=>x.id==="sector:1");
  must(actualZone.properties.linked===expected.linked&&actualZone.properties.owned===expected.owned,"droits et raccordement identiques");
  log({suite:"MapLibre",version:window.maplibregl.getVersion?.()??"5.24.0 (bundle local)",readyMs:Math.round(performance.now()-vectorStart),features:actual.features.length,chia:farms.map(x=>x.properties),sector:actualZone.properties});
  if(mode==="capture"){out.dataset.result="pass";return;}
  const staticBoundaries=a.map.getSource("volt-boundaries");
  const assertNoHistoricalMap=()=>must(!el("#euro-stage,#euro-svg,#euro-base")&&!euMeasuredStage&&euFrame===null,"SVG arrêté pendant MapLibre");
  assertNoHistoricalMap();
  for(const scope of ["france","europe","local"]){
   el('.maphead [data-a="atlas-scope"][data-k="'+scope+'"]').click();
   await until(()=>mapscope===scope&&atlasVectorLive?.map.getSource("volt-positions")&&el("[data-vd-vector-active]"),"portée "+scope);
   assertNoHistoricalMap();
   must(atlasVectorLive===a&&a.map.getSource("volt-boundaries")===staticBoundaries,"même carte et même fond vectoriel en "+scope);
   const vec=atlasVectorLive, got=await vec.map.getSource("volt-positions").getData();
   must(JSON.stringify(got)===JSON.stringify(atlasVectorData(snapshot.ui,scope,snapshot.game.hq)),"projection "+scope);
   log({suite:"Portée Atlas",scope,count:got.features.length});
  }
  const asset=state.features.find(f=>f.properties.kind==="asset");
  if(asset){
   atlasVectorSelect(asset);
   must(el(".eum-vector-details #euro-selection")?.textContent.includes(asset.properties.name),"fiche de l’actif dans MapLibre, sans SVG");
   assertNoHistoricalMap();
  }
  el("[data-atlas-render=compat]").click();
  must(el("#euro-stage").getBoundingClientRect().height>0&&!atlasVectorLive,"retour au SVG après changements de portée");
  const aside=el(".eum-layout > aside.stack");
  must(aside&&parseFloat(getComputedStyle(aside).paddingTop)>=16,"dégagement du panneau latéral");
  await refresh("mining","chia");must(!atlasVectorLive,"MapLibre libéré en sortie");
  const farming=snapshot.ui.workshop.chia.farms[0], farmBox=el("#chia-farming-main");
  must(farming&&farmBox&&farmBox.textContent.includes("plots"),"fiche Chia");
  const description=farmBox.textContent;
  must(description.includes(String(farming.plots))&&description.includes(String(farming.target)),"parité plots");
  log({suite:"Chia Worker",plots:farming.plots,target:farming.target,watts:farming.kw*1000,kWh:farming.energyKWh,xch:farming.xch,pendingXCH:farming.pendingXCH});
  await refresh("mining","configure");
  const field=await until(()=>el("#mine-rigs"),"champ numérique Nouveau lot");
  field.value="17";field.dispatchEvent(new Event("input",{bubbles:true}));
  const input=el("#mine-rigs");input.focus({preventScroll:true});input.scrollIntoView({block:"center"});await wait(65);
  const start=snapshot.game.t,scroll=scrollY,firstChart=await chart("mining"),realPlot=firstChart.plots[0],chiaPlot=firstChart.plots[1];
  for(const p of [realPlot,chiaPlot]){
   const axis=p.axes[0], ctx=p.ctx;
   ctx.save();ctx.font=Array.isArray(axis.font)?axis.font[0]:axis.font;
   const labelWidth=ctx.measureText(caseMoment(p.data[0].at(-1))).width/(devicePixelRatio||1);
   ctx.restore();
   must(axis.space(p,0,p.scales.x.min,p.scales.x.max,p.width)>labelWidth+12,"graduations temporelles espacées");
  }
  for(let i=1;i<=24;i++){
   const r=await call("/__qa/step","POST");must(r.t===start+i,"le moteur a exécuté un tick");
   await read();await until(()=>snapshot.game.t===r.t,"relevé reçu");
   await until(()=>realPlot.data[0].at(-1)===r.t-1,"graphe mis à jour "+i);
   must(el("#mine-rigs")===input&&document.activeElement===input&&input.value==="17","saisie et focus au tick "+i+" · même champ "+(el("#mine-rigs")===input)+" · focus "+(document.activeElement?.id||document.activeElement?.tagName)+" · valeur "+el("#mine-rigs")?.value);
   must(Math.abs(scrollY-scroll)<2,"défilement au tick "+i);
   must(scadaChartHost===firstChart&&scadaChartHost.plots[0]===realPlot,"instance uPlot réutilisée");
   must(JSON.stringify(realPlot.data[1])===JSON.stringify(snapshot.ui.tickReadings.map(r=>r[1]))&&JSON.stringify(chiaPlot.data[1])===JSON.stringify(snapshot.ui.tickReadings.map(r=>r[2])),"séries Minage et Chia exactes du Worker");
   log({suite:"uPlot Minage",tick:r.t,last:realPlot.data.map(a=>a.at(-1)),chiaWatts:chiaPlot.data[1].at(-1),sampleCount:realPlot.data[0].length,focused:true});
  }
  for(const [v,p] of [["ops"],["fuels","spot"],["carbon"],["cryptomarket"],["rivals"]]){
   const old=scadaChartHost?.deck;await refresh(v,p);const item=await chart(v);
   const expected=v==="rivals"?(snapshot.ui.rivals.find(r=>r.i===vdEquityFocus)??snapshot.ui.rivals[0]).prices.map(r=>r.px).slice(-24):snapshot.ui.tickReadings.map(r=>r[1]);
   must(!old?.isConnected&&item.plots[0].data[1].at(-1)===expected.at(-1),"parité/libération "+v);
   log({suite:"uPlot poste",view:v,count:item.plots[0].data[0].length,visible:!!item.deck.querySelector("canvas")});
  }
  const receipt=await call("/__qa/status");must(receipt.mutations===0&&receipt.hardwareSameRef&&receipt.hardwareSecondDebitEUR===0&&receipt.cryptoSecondDebitEUR===0,"aucun double débit");
  log({suite:"Rejeu Worker",...receipt});
  authentication(false);must(!el("#vd-tick-charts")&&!scadaChartHost&&!atlasVectorLive,"pas d’instance après fermeture de session");
  log({suite:"Libération adaptateurs",déconnexion:true});out.dataset.result="pass";
 }catch(err){log({error:err.message,route:location.hash,tick:snapshot?.game.t,atlas:el(".vd-atlas-vector-status")?.textContent});console.error(err);out.dataset.result="fail";}
})();
