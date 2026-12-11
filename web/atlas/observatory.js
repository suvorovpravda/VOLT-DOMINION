// Browser observer stores only ephemeral readings. Actual reports never change campaign inputs.
let eoCampaignPoint=null;
let eoMode=false,eoPending=false,eoLast=null,eoPoint=null,eoPendingPoint=null,eoPointArmed=false,eoError="",eoRequest=0,eoInterval=0;
const eoStamp=ts=>Number.isFinite(ts)?new Intl.DateTimeFormat("fr-FR",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"}).format(new Date(ts))+" (Paris)":"—";
function eoSite(){
 const g=snapshot?.game,u=snapshot?.ui;if(!g||!u)return null;
 let id=g.hq??startPick.hub;
 if(g.hq&&mapscope!=="local")id=(u.hubs??[]).find(h=>h.id===euroInspect&&(mapscope!=="france"||h.country==="France"))?.id??(mapscope==="france"?(u.hubs??[]).find(h=>h.id===g.hq&&h.country==="France")?.id??"aix":g.hq);
 return {hub:id,scope:g.hq&&mapscope==="local"?"sector":"europe"};
}
const eoSame=(a,b)=>!!a&&!!b&&a.hub===b.hub&&a.scope===b.scope;
function eoSettle(){
 clearInterval(eoInterval);eoInterval=eoMode?setInterval(()=>{if(tab==="map"&&!document.hidden)void eoLoad()},300000):0;
}
async function eoLoad(point){
 const site=eoSite();if(!site)return;
 const ticket=++eoRequest,scope=point?"point":site.scope;
 eoPending=true;eoPendingPoint=point??null;eoError="";if(snapshot)show(snapshot,true);
 try{
  const x=await api("/api/observation",{hub:site.hub,scope,...(point?{lon:point[0],lat:point[1]}:{})});
  if(ticket!==eoRequest)return;
  if(x.ok){if(point){eoPoint={...x,mapScope:site.scope};}else eoLast=x;}
  else eoError=x.error||"Relevé indisponible.";
 }catch{if(ticket===eoRequest)eoError="Le service de relevés est indisponible.";}
 finally{if(ticket===eoRequest){eoPending=false;eoPendingPoint=null;if(snapshot&&tab==="map")show(snapshot,true);}}
}
function eoToggle(){
 eoMode=!eoMode;eoPointArmed=false;
 eoSettle();
 if(eoMode)void eoLoad();
 else{eoRequest++;eoPending=false;eoPendingPoint=null;eoPoint=null;eoCampaignPoint=null;if(snapshot)show(snapshot,true);}
}
function eoToolbar(){
 return `<div class=eo-toolbar><div class=group>${button("eo-mode",eoMode?"Relevés réels":"Partie · suivi actif",`aria-pressed="${eoMode}"`,eoMode?"primary":"ghost")}${eoMode?button("eo-refresh","Actualiser","","ghost"):""}</div><small>${eoMode?"Météo modélisée et publications réseau · sans effet sur la partie":"Marchés et météo historiques rejoués · demande et IA recalculées par la partie"}</small></div>`;
}
function eoPointPanel(local,subject){
 const site=eoSite(), data=eoSame(site,eoLast)?eoLast:null, point=eoPoint?.hub===site?.hub&&eoPoint?.mapScope===site?.scope?eoPoint:null;
 if(!eoMode&&!point&&!eoCampaignPoint)return "";
 const forecast=point?point.weather?.point:data?.weather?.[local?String(subject.z):subject.id], co=eoPendingPoint??point?.point??eoCampaignPoint?.point;
 const shown=eoPendingPoint?null:forecast;
 const loc=co?euCoordLabel(co):e(subject.name);
 const clock=shown?eoStamp(shown.time):"—";
 const item=(n,v,u,d)=>row(n,unit(v,u,d));
 return card(co?"Relevé au point":"Observatoire · "+e(subject.name),`<p class=meta>${co?loc:"Météo modélisée par Open-Meteo · "+clock}</p>
 ${co&&shown?`<p class=meta>Modèle du ${clock}.</p>`:""}
 ${shown?item("Altitude du terrain",shown.elevation,"m",0)+item("Vent à 80 m",shown.wind,"m/s",1)+item("Rafales à 10 m",shown.gust,"m/s",1)+item("Flux solaire GHI",shown.solar,"W/m²",0)+item("Précipitations"+(shown.interval?" · "+Math.round(shown.interval/60)+" min":""),shown.rain,"mm",1)+item("Température",shown.temp,"°C",1):'<p class=muted>Aucune observation météo récente affichable.</p>'}
 ${!co&&data?.load?item("Charge publiée · "+e(data.country),data.load.value,"MW",0)+`<p class=meta>Échelle nationale · ${eoStamp(data.load.time)}.</p>`:""}
 ${!co&&data?.price?item("Prix publié · "+e(data.bzn),data.price.value,"€/MWh",2)+`<p class=meta>Créneau du ${eoStamp(data.price.time)}.</p>`:""}
 ${eoPending?'<p class=meta role=status>Chargement du relevé…</p>':eoError?`<p class=act-error>${e(eoError)}</p>`:""}${co?button("eo-clear","Retirer le point","","ghost"):""}
 <p class=meta>Ces chiffres renseignent l’atlas. Les contrats et la trésorerie suivent uniquement l’horloge de la campagne.</p>`,"Services météo et réseau");
}
function eoTakePoint(pt,stage){
 const u=snapshot?.ui;
 const reference=mapscope==="local"?(u?.zones??[]).slice().sort((a,b)=>euKm(pt,a.geo)-euKm(pt,b.geo))[0]:
  euHubForCountry(pt,stage?euroCountryAt(stage,pt):null,u?.hubs??[]);
 eoCampaignPoint={point:pt,name:reference?.name??null,wind:reference?.weather?.wind??reference?.atlasWeather?.wind,solar:reference?.weather?.ghi??reference?.atlasWeather?.solar};
 eoPoint=null;eoPointArmed=false;eoMode=true;eoSettle();void eoLoad(pt);
}
document.addEventListener("pointerdown",ev=>{
 if(!eoPointArmed||!ev.target.closest?.("#euro-stage")||ev.target.closest("button,a"))return;
 if(ev.pointerType==="mouse"&&ev.button!==0)return;
 const stage=ev.target.closest("#euro-stage"),c=euCamera();if(!c)return;
 const pt=euScreenCoord(stage,ev.clientX,ev.clientY);if(!pt)return;
 euroGesture=null;
 if(euroPointers.has(ev.pointerId)){euroPointers.delete(ev.pointerId);try{stage.releasePointerCapture(ev.pointerId);}catch{}}
 eoTakePoint(pt,stage);
});

function eoMiniReading(){
 const point=eoPendingPoint??eoPoint?.point??eoCampaignPoint?.point, w=eoPendingPoint?null:eoPoint?.weather?.point;
 if(!point)return eoPointArmed?"<b>Clique sur le terrain pour prendre un relevé.</b>":"<b>Mode carte agrandie</b><br><small>Échap pour revenir à la fiche d’implantation.</small>";
 return `<b>${euCoordLabel(point)}</b><br><small>${eoPendingPoint?"Chargement du relevé…":w?`Altitude ${unit(w.elevation,"m",0)} · Vent ${unit(w.wind,"m/s",1)} · Soleil ${unit(w.solar,"W/m²",0)} · Pluie ${unit(w.rain,"mm",1)}<br>${eoStamp(w.time)} · Modèle météo`:eoCampaignPoint?.name&&(Number.isFinite(eoCampaignPoint.wind)||Number.isFinite(eoCampaignPoint.solar))?
   `Météo réelle indisponible. <b>Campagne · ${e(eoCampaignPoint.name)}</b> : vent ${unit(eoCampaignPoint.wind,"m/s",1)} · soleil ${unit(eoCampaignPoint.solar,"W/m²",0)}.<br>Repère régional, pas une mesure à ce point.`:
   e(eoError||"Aucune donnée récente disponible.")}</small>`;
}
