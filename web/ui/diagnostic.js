const vdDiagEUR=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const vdDiagNumber=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:3});
const vdDiagCash=x=>Number.isFinite(x)?vdDiagEUR.format(x/100):"—";
const vdDiagUnit=(x,u)=>Number.isFinite(x)?vdDiagNumber.format(Math.abs(x)<1e-8?0:x)+" "+u:"—";
const vdDiagFlows={mix7Heat:"Chaleur C4 · vente",compute7HPC:"IA/HPC · service disponible",compute7SLA:"IA/HPC · pénalités SLA",
 forwardElectricitySettlement:"Électricité à terme · règlement",forwardGasSettlement:"Gaz à terme · règlement",
 forwardElectricityClose:"Électricité à terme · dénouement",forwardGasClose:"Gaz à terme · dénouement",
 forwardMarginPosted:"Marge à terme · déposé",forwardMarginReturned:"Marge à terme · restitué",
 publicSales:"Desserte publique · recettes",publicPenalties:"Desserte publique · pénalités",
 ppaSales:"PPA · recettes encaissées",ppaPenalties:"PPA · pénalités",
 ccgtDispatch:"Cycle combiné 58 % · coût variable brut",simpleGasDispatch:"Turbine simple 41 % · coût variable brut",
 otherGasDispatch:"Autres usages gaz · coût brut",oilDispatch:"Fioul · coût brut",fuelStockOffset:"Combustibles prélevés du stock · correction de caisse",
 thermalCarbonOffset:"CO₂ déjà intégré au coût thermique · correction",carbonPurchases:"CO₂ · achats",
 spotPurchaseOther:"Achats spot hors recharge et minage",spotSale:"Ventes spot",fixedPurchase:"Import sous couverture fixe",
 storageSpotPurchase:"Recharge du stockage · coût spot",miningLocal:"Minage local · contribution nette de caisse",
 miningHosted:"Minage distant · contribution nette de caisse",miningCommon:"Minage · frais et produits communs",
 gpu:"Calcul GPU · contribution de caisse",overhead:"Autres frais d’exploitation",flex:"Indemnités d’effacement",
 interestRevolving:"Dette · intérêts de ligne",interestTerm:"Dette · intérêts des prêts",debtPrincipal:"Dette · capital remboursé",
 debtCombined:"Dette · échéances non ventilées",otherJournal:"Autres écritures et événements",unclassifiedCash:"Écart non ventilé"
};
const vdDiagIndicator={
 operationsCashLoss:"Contribution d’exploitation négative sur la période mesurée",publicDeficit:"Déficit de desserte publique constaté",ppaWithheld:"Livraison PPA en défaut",
 spotCeiling:"Import au-dessus du plafond : charges facultatives effacées",storageSpotPurchase:"Recharge achetée au spot",
 storageSpotNegativeAtCurrentSale:"Recharge : prix d’achat supérieur au seuil de revente après pertes (repère, pas une perte réalisée)",
 miningSpotAboveBreakEven:"Minage local : import au-dessus du seuil de rentabilité du lot",miningLocalCashLoss:"Minage local déficitaire en caisse",miningHostedCashLoss:"Minage distant déficitaire en caisse",
 simpleGasDispatch:"Turbine simple mobilisée plus chère que le cycle combiné",refinance:"Prêt refinançable : économie nette estimée après frais"
};
function diagnosticEntry(){
 return '<section class="tile vd-diagnostic-entry"><h3>Analyse et diagnostic</h3><p>Vérifie les marges par poste, les écarts réseau et le service de la dette, sans ordre ni avance de l’horloge.</p>'+button("diagnostic-open","Ouvrir le diagnostic","","primary")+'</section>';
}
function vdDiagPeriod(label,p,open){
 const t=p?.totals;
 const headline=label+" · "+(p?.observedTicks??0)+"/"+(p?.expectedTicks??0)+" pas mesurés";
 const show=new Set(["publicSales","publicPenalties","ppaSales","ppaPenalties","ccgtDispatch","simpleGasDispatch","spotPurchaseOther","spotSale",
  "storageSpotPurchase","miningLocal","miningHosted","interestRevolving","interestTerm","debtPrincipal"]);
 return '<details class="vd-diagnostic-period" '+(open?"open":"")+'><summary>'+e(headline)+'</summary>'+
  (!t?'<p>Pas encore de pas mesuré. Les écritures du Lot 6 ne sont pas recréées.</p>':
  (p.complete?'':'<p class="meta">Fenêtre partielle : seuls les pas réellement enregistrés sont comptés.</p>')+
  '<dl class="vd-diagnostic-summary">'+row("Contribution d’exploitation",vdDiagCash(t.operatingContributionCents))+
  row("Service de la dette (sorties)",vdDiagCash(-t.debtCashCents))+row("Variation de caisse liée aux pas",vdDiagCash(t.cashDeltaCents))+
  row("Mouvements entre deux pas",vdDiagCash(t.betweenTicksCashCents))+
  (t.forward?.realizedCents||t.forward?.marginNetCents?row("Résultat à terme réalisé (hors exploitation)",vdDiagCash(t.forward.realizedCents))+
   row("Mouvements de garantie à terme",vdDiagCash(t.forward.marginNetCents)):"")+
  (t.betweenTicksForwardCents?.realizedCents||t.betweenTicksForwardCents?.marginNetCents?
   row("Dénouements à terme entre les pas",vdDiagCash(t.betweenTicksForwardCents.realizedCents))+
   row("Marge à terme entre les pas",vdDiagCash(t.betweenTicksForwardCents.marginNetCents)):"")+row("Contrôle de rapprochement",vdDiagCash(t.reconciliationCents))+'</dl>'+
  (t.miningIndicative?.localLotTicks||t.miningIndicative?.hostedLotTicks?'<p>Marges estimées des lots instrumentés, après coût direct et coût d’opportunité, hors amortissement :<br> Local <strong>'+
   e(vdDiagCash(t.miningIndicative.localLotTicks?t.miningIndicative.localCents:null))+'</strong> · distant <strong>'+
   e(vdDiagCash(t.miningIndicative.hostedLotTicks?t.miningIndicative.hostedCents:null))+'</strong>. Ce ne sont pas des encaissements.</p>':"")+
  '<div class="vd-diagnostic-table"><table><thead><tr><th scope="col">Poste</th><th scope="col">Montant</th></tr></thead><tbody>'+
  Object.entries(t.byFlowCents).filter(([k,v])=>show.has(k)||v!==0).map(([k,v])=>'<tr><th scope="row">'+e(vdDiagFlows[k]??k)+'</th><td>'+e(vdDiagCash(v))+'</td></tr>').join("")+
  '<tr><th scope="row">Arrondis</th><td>'+e(vdDiagCash(t.roundingCents))+'</td></tr></tbody></table></div>'+
  '<p class="meta">Le coût de recharge spot et les coûts du minage sont ventilés hors du reste des achats spot. Les apports de stocks et recettes non encaissées peuvent différer de la marge économique.</p>')+
  '</details>';
}
function vdDiagnosticMarkup(d){
 const net=d.network, r=d.refinance, storage=d.storageOpportunity;
 const flags=d.indicators.length?'<ul class="vd-diagnostic-flags">'+d.indicators.map(x=>'<li class="'+(x.level==="critical"?"warn":"")+'">'+e(vdDiagIndicator[x.id]??x.id)+' : <strong>'+
  e(x.unit==="cents"?vdDiagCash(x.value):vdDiagUnit(x.value,x.unit==="EUR/MWh"?"€/MWh":x.unit))+'</strong></li>').join("")+'</ul>':'<p>Aucune alerte calculée sur les pas mesurés.</p>';
 return '<div class="vd-diagnostic-content" id="vd-diagnostic-report"><p class="meta">Relevé au dernier pas enregistré, '+e(caseMoment(d.lastHour?.throughTick))+' · lecture seule.</p>'+
  '<h3>Réseau au relevé</h3><dl class="vd-diagnostic-summary">'+row("Public servi",vdDiagUnit(net.publicServedMW,"MW"))+
  row("Déficit public",vdDiagUnit(net.publicDeficitMW,"MW"))+row("Déficit prioritaire",vdDiagUnit(net.criticalDeficitMW,"MW"))+
  row("Prix d’import",vdDiagUnit(net.importPrice,"€/MWh"))+'</dl>'+
  '<details><summary>Bilan par secteur raccordé</summary>'+net.sectors.map(x=>row(e(x.name),vdDiagUnit(x.servedMW,"MW")+' servis · '+vdDiagUnit(x.deficitMW,"MW")+' de déficit'+
   (x.limitMW===null?'':' · transit net '+vdDiagUnit(x.transitMW,"MW")+' / '+vdDiagUnit(x.limitMW,"MW")+' · pertes '+vdDiagUnit(x.lossMW,"MW")))).join("")+'</details>'+
  '<h3>Postes à examiner</h3>'+flags+
  (storage?.positions?.length?'<details><summary>Recharge spot : seuil de revente après pertes</summary><p>Dernier pas de recharge mesuré : import '+
   e(vdDiagUnit(storage.buyEURPerMWh,"€/MWh"))+' ; cours de vente '+e(vdDiagUnit(storage.saleEURPerMWh,"€/MWh"))+
   '. Repère à la sortie de batterie : aucune vente n’est présumée et les pertes du trajet retour ne sont pas incluses.</p>'+
   storage.positions.map(x=>row("Batterie #"+e(x.id),vdDiagUnit(x.breakEvenSaleEURPerMWh,"€/MWh")+' · <strong>'+e(vdDiagCash(x.hypotheticalMarginCents))+'</strong> au cours affiché')).join("")+'</details>':"")+
  (d.miningSpotAlert?'<p>Lot de minage #'+e(d.miningSpotAlert.id)+' : import '+e(vdDiagUnit(d.miningSpotAlert.costEURPerMWh,"€/MWh"))+
   ' pour un seuil de '+e(vdDiagUnit(d.miningSpotAlert.breakEvenEURPerMWh,"€/MWh"))+' au pas observé.</p>':"")+
  (r?'<p>Prêt #'+e(r.loanId)+' · '+e(r.bankName)+' : '+e(vdDiagUnit(r.oldRate*100,"%"))+' → '+e(vdDiagUnit(r.rate*100,"%"))+
  '. Gain net estimé '+e(vdDiagCash(r.netGainCents))+'. Aucun refinancement engagé.</p>':'')+
  (d.afterLastTick?.forward&&(d.afterLastTick.forward.realizedCents||d.afterLastTick.forward.marginNetCents)?'<p class="meta">Depuis le dernier pas : dénouements à terme '+
   e(vdDiagCash(d.afterLastTick.forward.realizedCents))+' ; mouvements de garantie '+e(vdDiagCash(d.afterLastTick.forward.marginNetCents))+'.</p>':"")+
  vdDiagPeriod("Dernière heure simulée",d.lastHour,true)+vdDiagPeriod("Dernières 24 h simulées",d.lastDay,false)+'</div>';
}
async function vdOpenDiagnostic(view){
 modal('<div class="vd-diagnostic-dialog"><div class="label">ANALYSE / LECTURE SEULE</div><h2>Diagnostic réseau et financier</h2><div id="vd-diagnostic-result" aria-live="polite">Chargement du relevé…</div></div>');
 const result=$("vd-diagnostic-result");
 try{
  const x=await api("/api/play",{op:"diagnosticRead",view});
  if(result?.isConnected)result.innerHTML=x.ok?vdDiagnosticMarkup(x.diagnostic):'<p role="alert">'+e(x.error??"Relevé indisponible.")+'</p>';
 }catch{if(result?.isConnected)result.textContent="Relevé indisponible. Aucun ordre n’a été envoyé.";}
}
let vdSpotOffer=null;
let vdSpotRecapK=null;
let vdSpotRecapCancelBound=false;
const vdSpotStorage="volt-spot-calibration-outstanding-v1";
function vdSpotPending(read=true,value){
 try{
  if(read)return JSON.parse(sessionStorage.getItem(vdSpotStorage)??"null");
  if(value)sessionStorage.setItem(vdSpotStorage,JSON.stringify(value));else sessionStorage.removeItem(vdSpotStorage);
 }catch{return null;}
}
const vdSpotCeiling=x=>x===null?"Désactivé":vdDiagUnit(x,"€/MWh");
const vdSpotToken=x=>x===null?"off":String(x);
function vdOpenSpotCalibration(p){
 if(!p)return;
 vdSpotOffer=null;
 vdSpotRecapK=null;
 vdSpotBindRecapCancel();
 const spot=Math.ceil(p.importPrice);
 const defaults=[Math.min(3000,Math.max(0,spot-25)),Math.min(3000,Math.max(0,spot+25))];
 if(defaults[0]===defaults[1])defaults.pop();
 const outstanding=vdSpotPending();
 modal('<div class="vd-diagnostic-dialog"><div class="label">CONDUITE / SIMULATION</div><h2>Calibrer le plafond d’effacement spot</h2>'+
 '<p>Le Worker rejoue les 12 prochains pas simulés sur des copies, avec la préséance actuelle. Un prix plafond inférieur au prix d’import efface les usages facultatifs. Aucun ordre n’est envoyé par la simulation.</p>'+
 '<form id="vd-spot-calibrate"><label>Plafonds candidats (€/MWh)<input name="ceilings" required maxlength="36" value="'+e(defaults.join(", "))+'" autocomplete="off"></label>'+
 '<p class="meta">1 à 4 entiers distincts de 0 à 3 000, séparés par des virgules. Saisis « off » pour comparer sans plafond.</p>'+
 '<button class="btn primary" type="submit">Simuler une heure</button></form>'+
 (outstanding?'<p class="warn">Un reçu précédent reste à vérifier.</p>'+button("spot-calibration-retry","Reprendre la confirmation précédente"):"")+
 '<div id="vd-spot-results" aria-live="polite"></div><p id="vd-spot-status" role="status"></p></div>');
}
function vdSpotMarkup(q){
 const b=q.baseline;
 const candidate=q.alternatives.filter(a=>a.publicProtected&&a.ceiling!==q.currentCeiling&&a.cashDeltaCents>0).sort((a,z)=>z.cashDeltaCents-a.cashDeltaCents||(z.ceiling??3001)-(a.ceiling??3001))[0];
 const measure=(x,u)=>e(vdDiagUnit(x,u));
 return '<h3>Projection · '+e(caseMoment(q.fromTick))+' · 1 h</h3><p>Référence : '+e(vdSpotCeiling(q.currentCeiling))+
 ' · caisse '+e(vdDiagCash(b.cashChangeCents))+' · '+measure(b.publicDeficitMWh,"MWh")+' non desservis. Le contrôle compare chaque secteur et priorité ; il ne garantit pas les heures suivantes.</p>'+
 '<div class="vd-diagnostic-table" id="vd-spot-table"><table><thead><tr><th scope="col">Plafond</th><th scope="col">Gain de caisse vs référence</th><th scope="col">MWh effacés</th><th scope="col">Surcoût pénalités PPA</th><th scope="col">Desserte publique</th><th scope="col">Consigne</th></tr></thead><tbody>'+
 q.alternatives.map(a=>'<tr><th scope="row">'+e(vdSpotCeiling(a.ceiling))+(candidate===a?' <small>Conseillé</small>':'')+'</th><td>'+e(vdDiagCash(a.cashDeltaCents))+'</td>'+
 '<td>Recharge '+measure(a.shedMWh.storage,"MWh")+'<br>Minage '+measure(a.shedMWh.localMining,"MWh")+'<br>PPA '+measure(a.shedMWh.ppa,"MWh")+'</td>'+
 '<td>'+e(vdDiagCash(a.ppaPenaltyCents-b.ppaPenaltyCents))+'</td><td>'+
 (a.publicProtected?('Non dégradée'+(a.publicDeficitMWh>1e-7?' · déficit déjà présent':'')):'Dégradée, application bloquée')+'</td><td>'+
 (a.ceiling===q.currentCeiling?'Déjà actif':a.publicProtected?button("spot-calibration-apply","Appliquer",'data-k="'+vdSpotToken(a.ceiling)+'"',"ghost"):'—')+'</td></tr>').join("")+
 '</tbody></table></div>';
}
function vdSpotBindRecapCancel(){
 const d=$("modal");
 if(vdSpotRecapCancelBound||!d)return;
 vdSpotRecapCancelBound=true;
 d.addEventListener("cancel",ev=>{if(vdSpotRecapK!==null&&d.open&&d.querySelector(".vd-spot-recap")){ev.preventDefault();vdSpotCloseRecap();}});
}
function vdSpotRenderTable(){
 const out=$("vd-spot-results");
 if(out&&vdSpotOffer)out.innerHTML=vdSpotMarkup(vdSpotOffer.projection);
}
function vdSpotRecapMarkup(k,alt,base){
 const measure=x=>e(vdDiagUnit(x,"MWh"));
 return '<div class="vd-spot-recap"><h3>Récapitulatif de la consigne spot</h3>'+
  '<dl class="vd-diagnostic-summary">'+
  row("Plafond retenu",e(vdSpotCeiling(alt.ceiling)))+
  row("Gain de caisse vs référence",e(vdDiagCash(alt.cashDeltaCents)))+
  row("MWh effacés · recharge",measure(alt.shedMWh.storage))+
  row("MWh effacés · minage",measure(alt.shedMWh.localMining))+
  row("MWh effacés · PPA",measure(alt.shedMWh.ppa))+
  row("Surcoût pénalités PPA",e(vdDiagCash(alt.ppaPenaltyCents-base.ppaPenaltyCents)))+
  row("Desserte publique","Non dégradée")+'</dl>'+
  '<p class="meta">Garde du devis : révision '+e(String(vdSpotOffer?.guard?.revision??"—"))+' · portée '+e(String(vdSpotOffer?.guard?.scope??"—"))+
  '. Confirmer envoie l’ordre au serveur avec une référence unique ; annuler ou presser Échap n’envoie rien et conserve ce devis.</p>'+
  '<div class="group">'+button("spot-recap-confirm","Confirmer l’ordre",'data-k="'+k+'"',"primary")+button("spot-recap-cancel","Annuler","","ghost")+'</div></div>';
}
function vdSpotOpenRecap(k){
 vdSpotBindRecapCancel();
 const out=$("vd-spot-results"),status=$("vd-spot-status");
 const alt=vdSpotOffer?.projection?.alternatives.find(a=>a.ceiling===(k==="off"?null:Number(k))&&a.publicProtected);
 if(!out||!alt)return;
 vdSpotRecapK=k;
 out.innerHTML=vdSpotRecapMarkup(k,alt,vdSpotOffer.projection.baseline);
 if(status)status.textContent="Récapitulatif — aucun ordre envoyé avant confirmation.";
 document.querySelector('[data-a="spot-recap-confirm"]')?.focus({preventScroll:true});
}
function vdSpotCloseRecap(){
 const k=vdSpotRecapK;vdSpotRecapK=null;
 vdSpotRenderTable();
 const status=$("vd-spot-status");
 if(status)status.textContent="Projection terminée. Aucune consigne appliquée.";
 if(k!=null)document.querySelector('[data-a="spot-calibration-apply"][data-k="'+k+'"]')?.focus({preventScroll:true});
}
function vdSpotRecapConfirm(k){vdSpotRecapK=null;void vdApplyCalibratedSpot(k,false);}
document.addEventListener("submit",async ev=>{
 const form=ev.target;
 if(form.id!=="vd-spot-calibrate")return;
 ev.preventDefault();
 const btn=form.querySelector('button[type="submit"]'),out=$("vd-spot-results"),status=$("vd-spot-status");
 if(btn.disabled)return;
 const parts=String(new FormData(form).get("ceilings")??"").split(",").map(x=>x.trim().toLowerCase());
 if(parts.length>4||parts.some(x=>x!=="off"&&(!/^\d{1,4}$/.test(x)||Number(x)>3000))){
  status.textContent="Saisis de 1 à 4 entiers de 0 à 3 000, ou « off ».";return;
 }
 const candidates=parts.map(x=>x==="off"?null:Number(x));
 if(new Set(candidates).size!==candidates.length){status.textContent="Chaque plafond doit être distinct.";return;}
 btn.disabled=true;vdSpotOffer=null;vdSpotRecapK=null;out.replaceChildren();status.textContent="Projection en cours…";
 try{
  const x=await api("/api/play",{op:"spotSimulate",view:"plant",candidates});
  if(!form.isConnected)return;
  if(!x.ok){status.textContent=x.error??"Projection indisponible.";return;}
  vdSpotOffer=x;out.innerHTML=vdSpotMarkup(x.projection);status.textContent="Projection terminée. Aucune consigne appliquée.";
 }catch{if(form.isConnected)status.textContent="Projection non reçue. Aucune consigne appliquée.";}
 finally{btn.disabled=false;}
});
let vdSpotSending=false;
async function vdApplyCalibratedSpot(k,retry=false){
 const status=$("vd-spot-status");if(!status||vdSpotSending)return;
 const outstanding=vdSpotPending();
 const ceiling=k==="off"?null:Number(k);
 const q=vdSpotOffer?.projection?.alternatives.find(a=>a.ceiling===ceiling&&a.publicProtected);
 if(!retry&&(!q||outstanding&&
  (outstanding.ceiling!==ceiling||outstanding.guard.revision!==vdSpotOffer.guard.revision||outstanding.guard.scope!==vdSpotOffer.guard.scope))){
  status.textContent="Vérifie la confirmation précédente ou recalcule la projection.";return;
 }
 const body=outstanding??(!retry?{op:"spotApply",view:"plant",ceiling,guard:vdSpotOffer.guard,requestRef:crypto.randomUUID()}:null);
 if(!body)return;
 vdSpotPending(false,body);vdSpotSending=true;
 status.textContent="Confirmation en cours…";
 try{
  const x=await api("/api/play",body);
  if(x.ok&&x.receipt){
   vdSpotPending(false,null);vdSpotOffer=null;
   if(status.isConnected){
    $("vd-spot-results")?.replaceChildren();
    status.textContent="Plafond enregistré : "+vdSpotCeiling(x.receipt.ceiling)+". Reçu serveur "+x.receipt.id.slice(0,8)+".";
   }
   void read(true);
  }else if(x.status===409||x.status===400){
   vdSpotPending(false,null);vdSpotOffer=null;
   if(status.isConnected){$("vd-spot-results")?.replaceChildren();status.textContent=x.error??"Consigne refusée. Recalcule la projection.";}
  }else if(status.isConnected)status.textContent="Reçu non vérifié. Réessaie l’application avec la même référence.";
 }catch{if(status.isConnected)status.textContent="Reçu non vérifié. Réessaie l’application avec la même référence.";}
 finally{vdSpotSending=false;}
}
