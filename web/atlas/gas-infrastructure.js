// Physical fuels in the campaign. Public figures and admissible quantities come from the game.
const gasFuels={
 gas:{name:"Gaz naturel",unit:"MWh PCI",priceUnit:"€/MWh PCI",depot:"depot",group:"group",chain:"Dépôt → liaison combustible → groupe → câble électrique du projet"},
 oil:{name:"Pétrole et fioul",unit:"barils",priceUnit:"€/baril",depot:"oilDepot",group:"oilGroup",chain:"Dépôt → liaison combustible → groupe → câble électrique du projet"},
 h2:{name:"Hydrogène",unit:"kg",priceUnit:"€/kg",depot:"h2Depot",group:null,chain:"Électrolyseur → liaison de sortie → dépôt → livraison"}
};
let gasFocus="gas",gasTerritory=null,gasReviewKey="",gasReviewCap=null;
let gasAgendaJump=false,gasAgendaContext=null;
function gasAgendaOpen(q){
 const t=q.target;
 if(!Number.isSafeInteger(t.id)||!Number.isSafeInteger(t.z)||!Object.hasOwn(gasFuels,t.fuel))return;
 if(typeof voltInvalidateDialogRoute==="function")voltInvalidateDialogRoute();
 gasFocus=t.fuel;gasTerritory=t.z;gasAgendaContext=q;gasAgendaJump=true;
 workspaceGoto("fuels","depot");
}
function gasAgendaFocus(){
 if(!gasAgendaJump)return;
 gasAgendaJump=false;
 const panel=document.getElementById("fuel-agenda-target");
 panel?.scrollIntoView({block:"start"});panel?.focus({preventScroll:true});
}
function gasAgendaNotice(infra,asset){
 const q=gasAgendaContext,t=q?.target;
 if(!t||asset&&asset.id!==t.id)return "";
 const live=(infra.agenda??[]).find(x=>x.target.id===t.id&&(t.ref?x.target.ref===t.ref:x.key===q.key));
 const label=!asset?"L’ouvrage de ce rappel est introuvable. Aucun autre dépôt n’a été sélectionné.":live?.target.stage==="completed"?(t.op==="sale"?"Encaissement enregistré. Rien à relancer.":"Réception enregistrée. Rien à relancer."):live?(t.op==="sale"?"Vente en transport, encaissement prévu à la livraison. Aucun ordre depuis l’Agenda.":"Encore en cours. Aucun ordre depuis l’Agenda."):"Ce rappel n’est plus actif. Vérifie le stock et le reçu ; aucun nouvel ordre n’a été lancé.";
 return '<aside class="card" id="fuel-agenda-target" tabindex="-1"><div class=label>RAPPEL DE L’AGENDA</div><h4>'+e(live?.title??q.title)+'</h4><p>'+e(live?.note??q.note)+'</p><p>'+e(label)+'</p>'+(t.op==='sale'&&Number.isFinite(live?.amount??q.amount)?row(live?.target.stage==='completed'?'Montant encaissé':'Montant prévu',gasCents(Math.round(Math.abs(live?.amount??q.amount)*100000))):'')+
  (asset&&gasValidReceipt(t.ref)?gasCmd("market-status","Consulter le reçu du rappel",{id:t.ref}):"")+
  gasCmd("agenda-close","Fermer le rappel")+'</aside>';
}
const gasDrafts=new Map();
const gasPendingKey="volt.gas-market.pending";
let gasMarketBusy=false,gasMarketPending=null;
const gasValidReceipt=id=>typeof id==="string"&&/^gm-[0-9a-f]{32}$/.test(id);
function gasPending(){
 try{const id=sessionStorage.getItem(gasPendingKey);if(gasValidReceipt(id))return id;}catch{}
 return gasMarketPending;
}
function gasRemember(id){
 gasMarketPending=id;
 try{if(id)sessionStorage.setItem(gasPendingKey,id);else sessionStorage.removeItem(gasPendingKey);}catch{}
}
const gasCents=c=>(c/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
function gasRenewPanel(q,bankView=false){
 const issued=q.status==="issued",finished=q.status==="completed";
 modal('<div class=label>INSTALLATIONS / BAIL DE DÉPÔT</div><h2>'+e(issued?"Confirmer le renouvellement":finished?"Reçu de renouvellement":"Renouvellement non effectué")+'</h2>'+
  row("Référence",e(q.id))+row("Dépôt",e(q.model)+" · nº "+e(q.assetId))+row("Combustible",e(q.supply))+
  row("Ancienne échéance",e(caseMoment(q.previousEnd)))+row(finished?"Nouvelle échéance":"Nouvelle échéance prévue",e(caseMoment(q.at)))+
  row(finished?"Loyer débité":"Loyer à la confirmation",gasCents(q.totalCents))+
  (bankView?row("Date du débit",e(caseMoment(q.chargedAt))):"")+
  (issued?row("Devis valable jusqu’à",e(caseMoment(q.expires)))+'<p>Le bail est prolongé de 30 jours simulés. Le stock, les arrivages et l’état du dépôt ne changent pas.</p>':'<p>'+e(q.message??"")+'</p>')+
  '<div class=group>'+(issued?gasCmd("market-confirm","Renouveler et payer le loyer",{id:q.id},true):"")+button("close","Fermer","","ghost")+'</div>');
}
function gasExtendReceiptPanel(q,bankView=null){
 const issued=q.status==="issued",finished=q.status==="completed";
 const amount=n=>q.unit==="MW électriques"?unit(n,"MW électriques",2):gasAmount(n,"MWh PCI");
 modal('<div class=label>INSTALLATIONS / EXTENSION</div><h2>'+e(issued?"Confirmer l’extension":finished?"Reçu d’extension":"Extension non commandée")+'</h2>'+
  row("Référence",e(q.id))+row("Ouvrage",e(q.supply)+" · "+e(q.model)+" · nº "+e(q.assetId))+row("Palier",e(q.tier))+
  row(finished?"Avant l’extension":"Capacité actuelle",amount(q.current))+row("Capacité à la livraison",amount(q.target))+
  (bankView?.state==="completed"&&Number.isSafeInteger(bankView.at)?row("Extension livrée",e(caseMoment(bankView.at))):
   row(finished?"Achèvement prévu":"Durée des travaux",finished?e(caseMoment(q.at)):unit(q.hours,"h simulées",0)))+
  (bankView?row("Date du débit",e(caseMoment(q.chargedAt)))+
   (bankView.state==="pending"?'<p class=meta>Travaux commandés, livraison en attente.</p>':bankView.state==="unknown"?'<p class=meta>Achèvement non confirmé dans l’historique visible.</p>':""):"")+
  row(finished?"Débit enregistré":"Coût des travaux",gasCents(q.totalCents))+
  (q.renewCost!=null?row("Prochain renouvellement",money(q.renewCost)+" / 30 j"):"")+
  (issued?'<p>La capacité actuelle reste utilisable pendant les travaux. Le bail et les stocks ne changent pas.</p>':bankView?"":'<p>'+e(q.message??"")+'</p>')+
  '<div class=group>'+(issued?gasCmd("market-confirm","Commander et payer l’extension",{id:q.id},true):"")+button("close","Fermer","","ghost")+'</div>');
}
function gasMarketPanel(q,settlement=null,settlementUnknown=false,delivery=null){
 if(q.family==="gas-renew"){gasRenewPanel(q);return;}
 if(q.family==="gas-extend"){gasExtendReceiptPanel(q);return;}
 const issued=q.status==="issued",finished=q.status==="completed",sale=q.family==="gas-sale",stock=q.family==="gas-stock";
 const fuel=q.fuel??"gas",name=({gas:"de gaz",oil:"de fioul",h2:"d’hydrogène"})[fuel]??"de combustible";
 const heading=sale?(issued?"Confirmer la vente ":finished?"Reçu d’expédition ":"Vente non effectuée · ")+name:
  stock?(issued?"Confirmer le transfert ":finished?"Reçu de transfert ":"Transfert non effectué · ")+name:
  (issued?"Confirmer la livraison":finished?"Reçu de livraison commandée":"Achat non effectué");
 const moneyRows=sale?row(finished?"Fret débité":"Fret à payer maintenant",gasCents(q.freightCents))+
  row(settlement?"Recette brute encaissée":settlementUnknown?"Recette brute au devis":"Recette brute prévue à la livraison",gasCents(settlement?.amountCents??q.proceedsCents))+row(settlement?"Résultat net encaissé":settlementUnknown?"Résultat net au devis":"Résultat net prévu",gasCents(q.netCents)):
  row("Marchandise",stock?"Déjà en garde · non facturée":gasCents(q.commodityCents))+row("Fret et manutention",gasCents(q.freightCents))+row(finished?"Débité":"Total",gasCents(q.totalCents));
 modal('<div class=label>INSTALLATIONS / '+(sale?"VENTE":stock?"TRANSFERT":"ACHAT")+' · '+e(gasFuels[fuel]?.name??"Combustible")+'</div><h2>'+e(heading)+'</h2>'+
  row("Référence",e(q.id))+row("Dépôt",e(q.model)+" · nº "+e(q.assetId))+row("Quantité",gasAmount(q.quantity,q.unit))+moneyRows+
  (delivery?.state==="received"&&Number.isSafeInteger(delivery.at)?row("Réception enregistrée",e(caseMoment(delivery.at))):
   row(settlement?"Encaissement enregistré":finished?(settlementUnknown||delivery?.state==="unknown"?"Date annoncée sur le reçu":sale?"Livraison prévue au reçu":delivery?"Arrivage prévu au reçu":"Arrivage prévu"):"Délai après confirmation",settlement?e(caseMoment(settlement.at)):finished?e(caseMoment(q.at)):unit(q.hours,"h simulées",1)))+
  (delivery?.state==="pending"?'<p class=meta>Livraison en attente de réception.</p>':delivery?.state==="unknown"?'<p class=meta>Réception non confirmée dans l’historique visible.</p>':"")+
  (issued?row("Devis valable jusqu’à",e(caseMoment(q.expires)))+(sale?"<p>Le stock quitte le dépôt à l’expédition. Le fret est débité maintenant, le produit de la vente sera versé à la livraison.</p>":"<p>Le stock ne sera utilisable qu’à réception.</p>"):delivery?row("Date du débit",e(caseMoment(q.chargedAt))):"<p>"+e(q.message??"")+"</p>")+
  (finished&&sale&&Number.isSafeInteger(q.chargedAt)?row("Expédition et débit du fret",e(caseMoment(q.chargedAt))):"")+
  (settlementUnknown?"<p>Encaissement non confirmé dans le relevé visible.</p>":"")+
  '<div class=group>'+(issued?gasCmd("market-confirm",sale?"Expédier et payer le fret":stock?"Transférer et payer le fret":"Confirmer et payer",{id:q.id},true):"")+button("close","Fermer","","ghost")+'</div>');
}
function gasMarketServerReceipt(q,f){
 const state=f?.state;
 if(q.status==="completed"&&q.family==="gas-sale"){
  const paid=state==="settled"&&Number.isSafeInteger(f.at)&&f.amountCents===q.proceedsCents;
  gasMarketPanel(q,paid?{at:f.at,amountCents:f.amountCents}:null,!paid&&state!=="pending");
 }else if(q.status==="completed"&&["gas-market","gas-stock"].includes(q.family)){
  const received=state==="received"&&Number.isSafeInteger(f.at);
  gasMarketPanel(q,null,false,{state:received?"received":state==="pending"?"pending":"unknown",at:received?f.at:null});
 }else gasMarketPanel(q);
}
async function gasResolveReceipt(id,confirm=false,opener){
 if(gasMarketBusy||!gasValidReceipt(id)||(confirm&&gasPending()&&gasPending()!==id))return;
 const intent=voltBeginDialogIntent(opener);
 if(confirm)gasRemember(id);
 gasMarketBusy=true;
 try{
  const x=await api(confirm?"/api/play":"/api/gas-market/status",confirm?{op:"gasMarketConfirm",view:"fuels",id}:{id}),q=x.order;
  if(q?.id!==id||!["issued","completed","refused","expired"].includes(q.status))throw Error("statut inconnu");
  if(!voltDialogSameSession(intent))return;
  if(q.status!=="issued"&&gasPending()===id)gasRemember(null);
  if(q.status==="completed"&&tab==="fuels"){try{await read(true);}catch{}}
  voltUseDialogIntent(intent,()=>gasMarketServerReceipt(q,x.fulfillment));
 }catch{
  if(!voltDialogIsCurrent(intent))return;
  toast("Statut indisponible : vérifie la même référence, sans repasser commande.");
  if(gasPending()===id){
   if($("modal")?.open)$("modal").close();
   show(snapshot,true);
  }
 }finally{gasMarketBusy=false;}
}
async function gasIssueMarket(id,amount,kind,opener){
 const pending=gasPending();
 if(pending){await gasResolveReceipt(pending,false,opener);return;}
 if(gasMarketBusy)return;
 const intent=voltBeginDialogIntent(opener);
 gasMarketBusy=true;
 try{
  const x=await api("/api/play",{op:kind==="extend"?"gasExtendIssue":kind==="renew"?"gasRenewIssue":kind==="sale"?"gasSaleIssue":kind==="stock"?"gasStockIssue":"gasMarketIssue",view:"fuels",id,...(kind==="extend"?{tier:amount}:kind==="renew"?{}:{amount})}),q=x.order;
  if(!voltDialogIsCurrent(intent))return;
  if(q?.status==="issued"&&gasValidReceipt(q.id))voltUseDialogIntent(intent,()=>gasMarketPanel(q));
  else toast(q?.message??"Le devis de gaz est indisponible. Aucun débit.");
 }catch{if(voltDialogIsCurrent(intent))toast("Le devis n’a pas pu être affiché. Aucun paiement demandé.");}
 finally{gasMarketBusy=false;}
}
const gasDraftKey=(name,k,id)=>[name,k??"",id].join(":");
const gasReady=(a,g)=>!!a&&a.at<=g.t&&a.ready!==false&&!a.expired;
const gasLive=(a,g)=>gasReady(a,g)&&a.on;
const gasVolume=(infra,field,fuel)=>typeof infra?.[field]==="number"?(fuel==="gas"?infra[field]:0):infra?.[field]?.[fuel]??null;
const gasAmount=(amount,unitName)=>unit(amount,e(unitName),0);
const gasAttrs=attrs=>Object.entries(attrs).filter(([,v])=>v!=null).map(([key,v])=>`data-gas-${key}="${e(v)}"`).join(" ");
const gasCmd=(name,label,attrs={},primary=false,disabled=false)=>`<button type="button" class="btn ${primary?"primary":"ghost"}" ${gasAttrs({act:name,...attrs})} ${disabled?"disabled":""}>${e(label)}</button>`;
const gasSiteMatch=(infra,id,keys)=>infra.sites.find(s=>keys.some(k=>k&&s[k]?.id===id));
const gasIncoming=d=>d?.incoming?.reduce((sum,s)=>sum+(s.amount??0),0)??0;
const gasFree=d=>Math.max(0,d.capacity-d.stock-gasIncoming(d));
const gasState=(p,g)=>!p?"Non construit":p.expired?"Location échue":p.at>g.t?"En préparation":p.on?"En service":"À l’arrêt";
const gasMoney=n=>unit(n,"k€",3);
function gasFreight(infra,s,depot,amount){
 const route=s.transport?.[depot],base=route?.baseFee??0,unitFee=route?.unitFee??0;
 return {total:base+amount*unitFee/1000,km:route?.km,hours:route?.hours??infra.design.deliveryHours};
}
const gasCargo=(amount,price)=>Math.max(0,(price??0)*1.05*amount/1000);
const gasRevenue=(amount,price)=>Math.max(0,(price??0)*.95*amount/1000);
const gasFeedSpec=(design,fuel)=>({cost:typeof design.feedCost==="number"?design.feedCost:design.feedCost?.[fuel],hours:typeof design.feedHours==="number"?design.feedHours:design.feedHours?.[fuel]});
const gasCeil=n=>Math.ceil((n-1e-10)*1000)/1000;
function gasStatus(kind,p,g,override){
 const css=p&&p.at<=g.t&&p.on?"on":p&&p.at>g.t?"pending":"";
 return `<div class="gas-step ${css}"><span>${e(kind)}</span><strong>${e(override??gasState(p,g))}</strong>${p?.at>g.t?`<small>Livraison dans ${e(remain(p.at,g.t))}</small>`:""}</div>`;
}
function gasQuantityLimits(g,infra,s,c,d,price,custody){
 const free=Math.floor(gasFree(d)+1e-8),live=Math.floor(d.stock+1e-8);
 const base=gasFreight(infra,s,c.depot,0).total, variable=gasFreight(infra,s,c.depot,1000).total/1000-base/1000;
 const budget=unitCost=>g.cash<base?0:unitCost>0?Math.floor((g.cash-base+1e-8)/unitCost):Math.floor(d.capacity);
 const marketPrice=Number.isFinite(price)&&price>=0, sellMargin=marketPrice?price*.95/1000-variable:0;
 const sellMin=sellMargin>0?Math.max(1,Math.floor(base/sellMargin)+1):Infinity;
 const stockMax=Math.min(free,Math.floor(custody+1e-8),budget(variable));
 const marketMax=marketPrice?Math.min(free,budget(variable+price*1.05/1000)):0;
 const sellMax=Math.min(live,budget(variable));
 return {
  stock:{min:1,max:stockMax,reason:custody<1?"Aucun volume entier en garde.":free<1?"Aucune capacité libre après les livraisons prévues.":"La trésorerie ne couvre pas le fret."},
  market:{min:1,max:marketMax,reason:!marketPrice?"Aucune cotation pour le moment.":free<1?"Aucune capacité libre après les livraisons prévues.":"Trésorerie insuffisante pour acheter et livrer."},
  sell:{min:sellMin,max:sellMax,reason:live<1?"Aucun volume entier livré dans ce dépôt.":sellMin>live?"Le stock disponible ne permet pas de couvrir le fret.":"La trésorerie ne couvre pas le fret à avancer."}
 };
}
function gasQuantityForm(c,d,name,k,title,copy,limits){
 const id="gas-quantity-"+d.id+"-"+(k??name), draft=gasDrafts.get(gasDraftKey(name,k,d.id))??"";
 const controls=limits.min<=limits.max?`<form class="gas-ticket" data-gas-quantity-form ${gasAttrs({name,k,id:d.id})}>
  <label for="${id}">Quantité (${e(c.unit)})</label>
  <div class="gas-ticket-controls"><input id="${id}" name="quantity" type="number" inputmode="numeric" min="${limits.min}" max="${limits.max}" step="1" value="${e(draft)}" required aria-describedby="${id}-limits">
  ${gasCmd("maximum","Max",{for:id})}<button type="submit" class="btn primary">Voir le devis</button></div>
  <small id="${id}-limits">De ${gasAmount(limits.min,c.unit)} à ${gasAmount(limits.max,c.unit)}.</small>
 </form>`:`<strong class=gas-order-reason>${e(limits.reason)}</strong>`;
 return `<div class=gas-order><h5>${e(title)}</h5><p>${e(copy)}</p>${controls}</div>`;
}
const gasPower=n=>n>0&&n<.1?unit(n*1000,"kW",2):unit(n,"MW",2);
const gasRate=(n,u)=>n>0&&n<.001?"< 0,001 "+u+" / h":unit(n,u+" / h",3);
const gasEuroHour=n=>n>0&&n<.01?"< 0,01 €/h":unit(n,"€/h",2);
function gasLivePanel(g,c,group,d){
 const x=group.telemetry;if(!x)return row("Production électrique",gasPower(group.liveMW??0));
 const status=x.outputMW>0?"En production":gasLive(group,g)?"Prêt · sans charge":"Indisponible";
 const lots=x.lots?.map(l=>`<li><div><strong>Lot ${l.id}</strong><small>${e(l.state)}${l.outputMW>0?" · "+gasPower(l.outputMW)+" · "+e(gasRate(l.fuelPerHour,c.unit)):""}</small></div>${button("mine-project-nav","Ouvrir le lot",`data-id="${l.id}"`,"ghost")}</li>`).join("")??"";
 const depotCost=d?.kind==="leased"&&d.leaseEnd>g.t?"Le renouvellement du dépôt est facturé à part. ":"";
 return `<section class="gas-live-panel" aria-label="Production et coûts du groupe">
 <header><span class=label>RELEVÉ DE LA SIMULATION · ${e(g.clock?time(g.clock):"À L’INSTANT")}${g.speed===0&&!g.shift?" · EN PAUSE":""}</span><strong class=chip>${e(status)}</strong></header>
 <p>${e(x.reason)}</p>
 <div class=gas-live-kpis><div><small>Puissance produite</small><strong>${gasPower(x.outputMW)}</strong></div><div><small>Combustible consommé</small><strong>${e(gasRate(x.fuelPerHour,c.unit))}</strong></div><div><small>Coût direct estimé</small><strong>${e(gasEuroHour(x.totalCostPerHour))}</strong></div></div>
 ${row("Combustible au cours du jeu",e(gasEuroHour(x.fuelCostPerHour)))}${row("CO₂ valorisé au cours du jeu",e(gasEuroHour(x.carbonCostPerHour)))}${row("Entretien variable du groupe",e(gasEuroHour(x.serviceCostPerHour)))}
 ${x.unitCost!=null?row("Coût direct de l’électricité",unit(x.unitCost,"€/MWh électrique",2)):""}
 <p class=meta>Estimation au rythme actuel par heure de jeu, pas un nouveau débit. ${e(depotCost)}Hors fret, investissement et frais propres au minage.</p>
 ${lots?'<h5>Lots concernés dans le secteur</h5><ul class=gas-live-lots>'+lots+'</ul>':button("view","Ouvrir l’atelier de minage",'data-v="mining"',"ghost")}
 </section>`;
}
function gasExtensionPanel(g,a){
 const amount=n=>a.key==="group"?gasPower(n):gasAmount(n,"MWh PCI"), q=a.extensionQuote;
 const guide=typeof pcMiningGuide!=="undefined"&&pcMiningGuide?.group===a.id?g.miningPowerAlerts?.find(x=>x.id===pcMiningGuide.source):null;
 const advice=guide?'<aside class=mine-guided-advice id=mining-guided-group tabindex="-1"><h5>Priorité pour le lot '+guide.id+'</h5>'+pcMiningAdviceMarkup(guide,g,true)+'</aside>':"";
 if(a.extension)return advice+row("Extension en chantier",amount(a.extension.target)+" · "+e(remain(a.extension.until,g.t)))+
  '<p class=meta>La capacité actuelle reste disponible selon la consigne en cours.</p>';
 if(q)return advice+'<div class=gas-order><h5>Augmenter la capacité</h5><p>'+amount(a.power??a.capacity)+' → <strong>'+amount(q.target)+'</strong> · '+unit(q.hours,"h simulées",0)+'</p>'+
  (q.renewCost!=null?'<p>Prochain renouvellement après extension : '+money(q.renewCost)+' / 30 j.</p>':'')+
  gasCmd("extend","Voir le devis · "+money(q.cost),{id:a.id},true,g.cash<q.cost)+
  (g.cash<q.cost?'<p class=meta>Trésorerie insuffisante pour cette extension.</p>':'')+'</div>';
 if(a.extensionTier>=2)return advice+'<p class=meta>Capacité maximale atteinte dans ce secteur.</p>';
 if(a.kind==="leased"&&a.at<=g.t)return '<p class=meta>Renouvelle le bail si sa durée restante ne couvre pas les travaux d’extension.</p>';
 return advice;
}
const gasSurplusModes={off:"Minage uniquement",sell:"Vente si rentable",store:"Charge si rentable",auto:"Meilleur prix automatique"};
function gasSurplusPanel(g,group){
 const x=group.surplus;if(!x)return "";
 const price=n=>Number.isFinite(n)?unit(n,"€/MWh",2):"—", wired=x.wireAt!=null&&x.wireAt<=g.t;
 return `<section class=gas-surplus aria-labelledby="gas-surplus-${group.id}"><p class=label>ÉLECTRICITÉ APRÈS LES LOTS DE MINAGE</p><h5 id="gas-surplus-${group.id}">Vendre ou stocker la capacité disponible</h5>
 <p>Le groupe ne fabrique pas d’électricité inutilisée. Le minage garde la priorité, puis la capacité restante peut être appelée si les conditions sont réunies.</p>
 ${row("Mode",e(gasSurplusModes[x.mode]??gasSurplusModes.off))}${row("Capacité libre après le minage",gasPower(x.spareMW??0))}
 ${row("Vers le marché à ce pas",gasPower(x.soldMW??0))}${row("Vers la batterie à ce pas",gasPower(x.storedMW??0))}
 ${row("Spot de campagne",price(x.spotPrice))}${row("Coût variable gaz + CO₂ + entretien",price(x.marginal))}
 ${row("Prix minimal de vente",price(x.sellFloor))}${row("Valeur de sortie nécessaire pour stocker",price(x.storeFloor))}
 ${row("Valeur estimée du stockage après pertes",price(x.storageValue))}
 ${x.reason?`<p class=meta>${e(x.reason)}</p>`:""}
 ${!wired?x.wireAt!=null?`<p>Raccordement électrique en essais · ${e(remain(x.wireAt,g.t))}</p>`:
  gasCmd("surpluswire","Raccorder la sortie du groupe · "+money(x.wireCost),{id:group.id},true,!x.canWire||g.cash<x.wireCost):gasCmd("surplus-settings","Régler la vente et le stockage",{id:group.id},true)}
 <details class=gas-surplus-method><summary>Repères de marché</summary><p>La charge n’est pas une recette. Une batterie rend moins d’énergie qu’elle en reçoit. Dans la partie, l’arbitrage compare la vente au spot à une valorisation recentrée sur le prix observé, sans promesse de rachat. Les marchés français utilisent aussi des règles d’injection et d’équilibrage qui ne sont pas toutes simulées ici.</p>
 <a href="https://analysesetdonnees.rte-france.com/bilan-electrique-2025/production" target="_blank" rel="noreferrer">RTE · valorisation des batteries et marché infrajournalier</a></details></section>`;
}
function openGasSurplusSettings(group){
 const x=group?.surplus;if(!x)return;
 const batteries=(x.batteries??[]).filter(b=>b.available||b.id===x.battery);
 const selection=batteries.map(b=>`<option value="${b.id}" ${b.id===x.battery?"selected":""}>${e(b.name)} · ${unit(b.stored,"MWh",2)} / ${unit(b.capacity,"MWh",2)}${b.available?"":" · indisponible"}</option>`).join("");
 modal(`<p class=label>GROUPE AUTONOME · CONSIGNE D’EXPLOITATION</p><h2>Vente ou stockage</h2><p>Les lots de minage passent d’abord. Le groupe reste en attente si ni la vente ni la charge ne couvrent son coût variable.</p>
 <form data-gas-surplus-form data-gas-id="${group.id}">
 <div class=gas-surplus-field><label for=gas-surplus-mode>Consigne</label><select name=mode id=gas-surplus-mode>${Object.entries(gasSurplusModes).map(([key,label])=>`<option value="${key}" ${x.mode===key?"selected":""}>${label}</option>`).join("")}</select></div>
 <div class=gas-surplus-field><label for=gas-surplus-battery>Batterie du secteur</label><select id=gas-surplus-battery name=battery><option value=0 ${x.battery?"":"selected"}>Aucune</option>${selection}</select></div>
 <p class=meta>En automatique, le groupe compare le prix de vente immédiat à la valeur estimée du stockage après pertes. Si la batterie est pleine, il vend seulement si c’est rentable. Si les deux options sont mauvaises, il n’utilise pas de gaz pour le surplus.</p>
 <details class=gas-surplus-floor ${x.threshold>0?"open":""}><summary>Fixer un prix minimum (facultatif)</summary>
 <div class=gas-surplus-field><label for=gas-surplus-floor>Prix minimum (€/MWh)</label><input type=number name=threshold id=gas-surplus-floor min=0 max=5000 step=1 placeholder="Calculé automatiquement" value="${x.threshold||""}"></div>
 <p class=meta>Laisse vide pour suivre le coût réel d’exploitation. Pour revenir au prix automatique, efface le montant.</p></details>
 <p class=meta>Le prix futur n’est pas garanti. La décharge de la batterie reste une commande distincte dans Installations.</p>
 <div class=group><button class="btn primary" type=submit>Enregistrer la consigne</button>${button("close","Annuler",'type="button"',"ghost")}</div></form>`);
}
function gasSiteDesk(g,infra,s,fuel){
 const c=gasFuels[fuel], d=s[c.depot], dNew=infra.design[c.depot], p=c.group?s[c.group]:null, pNew=c.group?infra.design[c.group]:null, custody=gasVolume(infra,"custody",fuel)??0, price=gasVolume(infra,"price",fuel);
 let depotUI="";
 if(!d&&dNew){
  depotUI=row("Capacité prévue",gasAmount(dNew.capacity,c.unit))+row("Chantier",unit(dNew.hours,"h",1))+
    `<div class=group>${gasCmd("build","Acheter · "+money(dNew.cost),{k:c.depot,z:s.z},true,g.cash<dNew.cost)}${Number.isFinite(dNew.rent)?gasCmd("rent","Louer · "+money(dNew.rent)+" / 30 j",{k:c.depot,z:s.z},false,g.cash<dNew.rent):""}</div>`;
 }else if(d){
  const busy=gasIncoming(d), free=gasFree(d), can=gasLive(d,g);
  const incoming=(d.incoming??[]).map(x=>`<li>${gasAmount(x.amount,c.unit)} · ${x.at>g.t?"arrivée dans "+e(remain(x.at,g.t)):"livraison en attente"}${Number.isFinite(x.freight)?" · fret payé "+gasMoney(x.freight):""}${x.commodity>0?" · achat payé "+gasMoney(x.commodity):""}</li>`).join("");
  const availablePrice=Number.isFinite(price)&&price>=0;
  const lease=d.kind==="leased"||Number.isFinite(d.leaseEnd), rent=d.renewCost??dNew?.rent;
  const limits=gasQuantityLimits(g,infra,s,c,d,price,custody);
  const orderSets=can?gasQuantityForm(c,d,"fill","stock","Transférer depuis la garde","Tu paies le transport, pas le combustible.",limits.stock)+
   (fuel!=="h2"?gasQuantityForm(c,d,"fill","market","Acheter et faire livrer",availablePrice?"Prix au dernier relevé : "+unit(price*1.05,c.priceUnit,2)+", hors fret.":"Prix indisponible.",limits.market):"")+
   gasQuantityForm(c,d,"sell",null,"Vendre depuis ce dépôt","Le stock en route n’est pas cessible. La vente est encaissée à la livraison.",limits.sell):"";
  depotUI=`<div class=gas-store><strong>${gasAmount(d.stock,c.unit)}</strong><span>sur ${gasAmount(d.capacity,c.unit)}</span>${d.capacity>0?`<meter min="0" max="${d.capacity}" value="${Math.min(d.capacity,d.stock)}" aria-label="Stock réellement livré"></meter>`:""}</div>`+
  row("En route",gasAmount(busy,c.unit))+row("Place libre après livraisons",gasAmount(free,c.unit))+
  (d.telemetry?row("Consommation du dépôt · tous usages",e(gasRate(d.telemetry.outPerHour,c.unit)))+(fuel==="h2"?row("Production reçue au dépôt",e(gasRate(d.telemetry.inPerHour,c.unit))):""):"")+
  (incoming?`<ul class=gas-incoming>${incoming}</ul>`:"")+
  (lease?row("Contrat de dépôt",d.expired?"Location échue · stock conservé":Number.isFinite(d.leaseEnd)?"Échéance dans "+e(remain(d.leaseEnd,g.t)):"Location"):"")+
  (lease&&Number.isFinite(rent)?`<div class=group>${gasCmd("renew","Renouveler 30 j · "+money(rent),{id:d.id},d.expired,g.cash<rent||d.leaseEnd>g.t+7*288)}</div>${d.leaseEnd>g.t+7*288?"<p class=meta>Renouvellement ouvert dans les 7 derniers jours du bail.</p>":""}`:"")+
  (gasReady(d,g)?`<div class=group>${gasCmd("toggle",d.on?"Suspendre le dépôt":"Activer le dépôt",{k:c.depot,id:d.id},!d.on)}</div>`:"")+
  (d.expired?"<p class=meta>À échéance, le stock reste immobilisé. Renouvelle la location pour reprendre les livraisons et les sorties.</p>":!can&&d.at<=g.t?"<p class=meta>Dépôt à l’arrêt : active-le pour recevoir, transférer ou expédier du combustible.</p>":"")+(fuel==="gas"?gasExtensionPanel(g,d):"")+orderSets+
   (infra.marketReceipts??[]).filter(q=>q.assetId===d.id).slice(0,6).map(q=>gasCmd("market-status",q.family==="gas-extend"?"Voir le reçu de l’extension":q.family==="gas-renew"?"Voir le reçu du loyer":(q.family==="gas-sale"?"Voir le reçu de vente · ":q.family==="gas-stock"?"Voir le reçu de transfert · ":"Voir le reçu · ")+gasAmount(q.quantity,c.unit),{id:q.id})).join("");
 }
 let groupUI="";
 if(c.group){
  if(!p&&pNew)groupUI=row("Puissance électrique nominale",unit(pNew.power,"MW",2))+row("Chantier",unit(pNew.hours,"h",1))+
    gasCmd("build","Construire le groupe · "+money(pNew.cost),{k:c.group,z:s.z},true,g.cash<pNew.cost);
  else if(p){
   const canFeed=gasLive(d,g)&&p.at<=g.t, quote=gasFeedSpec(infra.design,fuel);
   const feed=p.feedAt==null?"À commander":p.feedAt>g.t?"Essais · "+remain(p.feedAt,g.t):"Prête";
   groupUI=row("Puissance nominale du groupe",unit(p.power,"MW",2))+row("Liaison au dépôt",e(feed))+
    row("Combustible disponible",p.fuelReady?"Oui":"Non")+
    (p.at<=g.t&&p.feedAt==null?(canFeed?gasCmd("feed","Créer la liaison "+(fuel==="gas"?"gaz":"combustible")+" · "+money(quote.cost),{id:p.id},true,g.cash<quote.cost):'<p class=meta>Le groupe doit être livré et le dépôt en service avant de commander la liaison.</p>'):"")+
    (p.at<=g.t&&(p.on||gasLive(d,g)&&p.feedAt!=null&&p.feedAt<=g.t)?`<div class=group>${gasCmd("toggle",p.on?"Arrêter le groupe":"Démarrer le groupe",{k:c.group,id:p.id},!p.on)}</div>`:"");
   groupUI+=(fuel==="gas"?gasExtensionPanel(g,p)+(infra.marketReceipts??[]).filter(q=>q.assetId===p.id&&q.family==="gas-extend").slice(0,2).map(q=>gasCmd("market-status","Voir le reçu de l’extension",{id:q.id})).join(""):"")+gasLivePanel(g,c,p,d)+(fuel==="gas"?gasSurplusPanel(g,p):"");
  }
 }else groupUI="<p>L’électrolyseur produit vers un dépôt d’hydrogène qui lui est raccordé. Une livraison au dépôt est nécessaire avant la vente.</p>"+gasCmd("electrolysis","Voir les électrolyseurs");
 const next=!d?"Achète ou loue un dépôt dans le secteur.":d.expired?"Renouvelle le contrat pour libérer le stock.":d.at>g.t?"Attends la livraison du dépôt.":!d.on?"Active le dépôt pour préparer les livraisons.":!p&&c.group?"Installe le groupe ou raccorde une centrale compatible.":p?.at>g.t?"Attends la livraison du groupe.":p&&p.feedAt==null?"Relie le groupe à son dépôt pour acheminer le combustible.":p?.feedAt>g.t?"Attends la fin des essais de la liaison combustible.":d.stock===0?"Fais livrer du combustible : une commande en route ne permet pas de produire.":p&&!p.on?"Démarre le groupe une fois le combustible disponible.":c.group?p?.telemetry?.reason??"Vérifie le raccordement électrique et l’état des lots de minage.":"Relie l’électrolyseur au dépôt pour qu’il y verse sa production.";
 return `<section class=gas-site><div class=gas-site-head><div><span class=label>IMPLANTATION</span><h4>${e(s.label)}</h4></div><span class=gas-chain>${e(c.chain)}</span></div>
  <p class=gas-next><strong>Prochaine étape.</strong> ${e(next)}</p>
  <div class=gas-site-grid><article class=gas-card>${gasStatus(d?.name??dNew?.name??"Dépôt",d,g)}${voltModelAction(fuel==="h2"?"hydrogen":"depot","Voir le dépôt en 3D",d?.name??"")}${d?button("workspace-inspect","Inspecter le dépôt",`type="button" data-k="depot" data-id="${e(d.id)}" aria-label="Inspecter ${e(d.name??dNew?.name??"le dépôt")} à ${e(s.label)}"`,"ghost"):""}${gasAgendaNotice(infra,d??{id:null})}${depotUI}</article><article class=gas-card>
  ${c.group?gasStatus(p?.name??pNew?.name??"Groupe",p,g,p?.telemetry&&gasLive(p,g)?p.telemetry.outputMW>0?"En production":"Démarré · sans charge":null):'<h4>Réception de l’hydrogène</h4>'}${gasAgendaNotice(infra,p??{id:null})}${groupUI}</article></div></section>`;
}
function gasInfrastructureDesk(g,infra){
 const os=typeof scadaBrief==="function"&&uiVisibleShell();
 if(!infra?.design||!Array.isArray(infra.sites))return "";
 const c=gasFuels[gasFocus], found=infra.sites.find(x=>x.z===gasTerritory);
 const target=gasAgendaContext?.target, site=target?found:found??infra.sites[0];
 const missing=target&&(!site||![site[c.depot]?.id,site[c.group]?.id].includes(target.id));
 const selectors=Object.entries(gasFuels).map(([k,v])=>gasCmd("fuel",v.name,{k},k===gasFocus)).join("");
 const places=infra.sites.map(s=>gasCmd("territory",s.label,{z:s.z},site?.z===s.z)).join("");
 const custody=gasVolume(infra,"custody",gasFocus), price=gasVolume(infra,"price",gasFocus);
 const depots=os?site?.[c.depot]?.stock:infra.sites.reduce((n,s)=>n+(s[c.depot]?.stock??0),0);
 const dispatches=(infra.sales??[]).filter(x=>x.key===gasFocus);
 const sales=dispatches.length?`<div class=gas-order><h4>Ventes en cours de transport</h4><ul class=gas-incoming>${dispatches.map(x=>`<li>${gasAmount(x.amount,c.unit)} · ${gasMoney(x.proceeds)} à recevoir ${x.at>g.t?"dans "+e(remain(x.at,g.t)):"à la prochaine relève"}</li>`).join("")}</ul></div>`:"";
 return (typeof lot4AvalLink==="function"?lot4AvalLink():"")+`<section class="gas-hub" id="physical-fuels"><header><div class=label>APPROVISIONNEMENT / INSTALLATIONS PHYSIQUES</div><h3>Dépôts et livraisons</h3><p>Le combustible en garde n’est pas encore sur site. Pour qu’il soit utilisé ou vendu, il doit arriver dans un dépôt du secteur. Chaque liaison et mise en service se commande séparément.</p></header>
 <div class="gas-select group" aria-label="Combustible">${selectors}</div>
 <div class=gas-summary><div><small>Garde de marché · non utilisable sur site</small><strong>${gasAmount(custody,c.unit)}</strong></div><div><small>Stock physique livré · ${os?e(site?.label??"secteur non sélectionné"):"tous secteurs"}</small><strong>${Number.isFinite(depots)?gasAmount(depots,c.unit):"Non disponible"}</strong></div><div><small>Dernier prix de référence</small><strong>${unit(price,c.priceUnit,2)}</strong></div></div>
 <div class="gas-select group" aria-label="Secteur de construction">${places}</div>
 ${gasPending()?`<p role=status>Une opération de combustible est en attente de vérification. ${gasCmd("market-status","Vérifier le même reçu",{id:gasPending()},true)}</p>`:""}
 ${missing?gasAgendaNotice(infra,null):site?gasSiteDesk(g,infra,site,gasFocus):"<p>Aucun secteur détenu.</p>"}${sales}
 <p class=meta>Les centrales et les groupes raccordés peuvent puiser dans le même dépôt. Mets à l’arrêt les usages que tu ne souhaites pas alimenter. Les délais sont exprimés en temps simulé.</p></section>`;
}
function gasH2DepotLink(z=0){return gasCmd("h2-depot","Ouvrir le dépôt d’hydrogène du secteur",{z},true);}
function gasH2PlantControls(g,u,x){
 if(!u.gasInfra||x.at>g.t||x.wireAt===null||x.wireAt>g.t)return "";
 if(x.depotAt!=null&&x.depotAt>g.t)return '<p class=meta>Liaison de sortie · essais pendant '+e(remain(x.depotAt,g.t))+'</p>';
 const site=u.gasInfra.sites?.find(s=>s.z===(x.z??0)),d=site?.h2Depot;
 if(x.depotReady)return '<p class=meta>Sortie vers le dépôt d’hydrogène opérationnelle.</p>';
 if(!d)return '<p class=meta>Construis ou loue le dépôt d’hydrogène du secteur avant de relier cet électrolyseur.</p>'+gasH2DepotLink(x.z??0);
 if(!gasLive(d,g))return '<p class=meta>Active le dépôt d’hydrogène du secteur pour raccorder ou reprendre la production.</p>'+gasH2DepotLink(x.z??0);
 if(x.canConnectDepot===false)return '<p class=meta>La liaison au dépôt est indisponible.</p>';
 const fee=x.feedCost??gasFeedSpec(u.gasInfra.design,"h2").cost;
 return '<p>'+gasCmd("h2feed","Raccorder le dépôt d’hydrogène · "+money(fee),{id:x.id},true,g.cash<fee)+'</p>';
}

function gasResolve(g,infra,d,units=[]){
 const tag=d.gasName??d.gasAct, k=d.gasK, id=Number(d.gasId), z=Number(d.gasZ), amount=Number(d.gasAmount),des=infra?.design;
 if(!des)return null;
 const keys=Object.values(gasFuels).flatMap(x=>[x.depot,x.group]).filter(Boolean);
 if(tag==="build"||tag==="rent"){
  const s=infra.sites.find(x=>x.z===z),spec=keys.includes(k)?des[k]:null;
  const rent=tag==="rent", price=rent?spec?.rent:spec?.cost;
  if(!s||!spec||s[k]||!Number.isFinite(price)||g.cash<price||rent&&!Object.values(gasFuels).some(c=>c.depot===k))return null;
  return {action:{type:rent?"gasRent":"gasBuild",k,z},title:(rent?"Location · ":"")+spec.name+" · "+s.label,
   when:rent?"Mise à disposition immédiate · Bail de 30 jours simulés":unit(spec.hours,"h simulées",1),amount:money(price),
   note:rent?"Le loyer est débité à l’ordre. À l’échéance, le dépôt bloque les mouvements jusqu’au renouvellement. Le stock reste en garde.":"Le montant est débité à la commande. L’ouvrage livré devra être activé manuellement."};
 }
 if(tag==="surpluswire"&&Number.isSafeInteger(id)){
  const s=gasSiteMatch(infra,id,["group"]), group=s?.group, x=group?.surplus;
  if(!x?.canWire||g.cash<x.wireCost)return null;
  return {action:{type:"gasSurplusWire",id},title:"Sortie électrique du groupe · "+s.label,when:unit(x.wireHours,"h simulées",0),amount:money(x.wireCost),
   note:"Cette branche ne remplace ni la conduite du gaz ni le câble de minage. Après les essais, sélectionne une consigne. Le jeu ne vend ni ne stocke automatiquement sans cette consigne."};
 }
 if(tag==="extend"&&Number.isSafeInteger(id)){
  const site=gasSiteMatch(infra,id,["depot","group"]);
  const item=[site?.depot,site?.group].find(x=>x?.id===id),q=item?.extensionQuote;
  if(!q||g.cash<q.cost)return null;
  const fmt=n=>item.key==="group"?gasPower(n):gasAmount(n,"MWh PCI");
  return {action:{type:"gasExtend",id,tier:q.tier},title:"Extension · "+item.name+" · "+site.label,when:unit(q.hours,"h simulées",0),amount:money(q.cost),
   parts:[["Capacité actuelle",fmt(item.power??item.capacity)],["Capacité à la livraison",fmt(q.target)],...(q.renewCost!=null?[["Prochain renouvellement",money(q.renewCost)+" / 30 j"]]:[])],
   note:"Le montant est débité à la commande. La capacité actuelle reste disponible pendant le chantier, selon ta consigne. Les raccordements, le stock et la date de fin du bail ne changent pas."};
 }
 if(tag==="renew"&&Number.isSafeInteger(id)){
  const c=Object.values(gasFuels).find(x=>gasSiteMatch(infra,id,[x.depot]));
  const site=c&&gasSiteMatch(infra,id,[c.depot]),o=site?.[c.depot],rent=o?.renewCost??des[c?.depot]?.rent;
  if(!o||o.kind!=="leased"||o.leaseEnd>g.t+7*288||!Number.isFinite(rent)||g.cash<rent)return null;
  return {action:{type:"gasRenew",id},title:"Renouveler le dépôt · "+site.label,when:"30 jours simulés de plus",amount:money(rent),
   note:"Le loyer est débité à la confirmation. Vérifie ensuite que l’ouvrage est activé avant de commander de nouvelles livraisons."};
 }
 if(tag==="toggle"&&keys.includes(k)&&Number.isSafeInteger(id)){
  const o=gasSiteMatch(infra,id,[k])?.[k];if(!gasReady(o,g))return null;
  return {action:{type:"gasToggle",k,id},immediate:true};
 }
 if(tag==="h2feed"&&Number.isSafeInteger(id)){
  const o=units.find(x=>x.id===id),site=infra.sites.find(x=>x.z===(o?.z??0)), spec=gasFeedSpec(des,"h2"),cost=o?.feedCost??spec.cost;
  if(!o||o.at>g.t||o.wireAt===null||o.wireAt>g.t||o.depotAt>g.t||o.depotReady||o.canConnectDepot===false||!gasLive(site?.h2Depot,g)||g.cash<cost)return null;
  return {action:{type:"gasH2Feed",id},title:"Relier l’électrolyseur au dépôt",when:unit(o.feedHours??spec.hours,"h simulées",1),amount:money(cost),
   note:"La production rejoindra le dépôt de ce secteur après la fin des essais, si le dépôt est disponible. Ce chantier ne commande pas le démarrage."};
 }
 if(tag==="feed"&&Number.isSafeInteger(id)){
  const entry=Object.entries(gasFuels).find(([,x])=>gasSiteMatch(infra,id,[x.group]));
  if(!entry)return null;
  const [fuel,c]=entry,s=gasSiteMatch(infra,id,[c.group]),group=s?.[c.group],depot=s?.[c.depot],spec=gasFeedSpec(des,fuel);
  if(!gasLive(depot,g)||!group||group.at>g.t||group.feedAt!=null||g.cash<spec.cost)return null;
  return {action:{type:"gasFeed",id},title:"Raccordement combustible · "+s.label,when:unit(spec.hours,"h simulées",1),amount:money(spec.cost),note:"Relie le groupe au dépôt du secteur. N’inclut ni la livraison du combustible ni le raccordement électrique au projet."};
 }
 if((tag==="fill"||tag==="sell")&&Number.isSafeInteger(id)){
  const entry=Object.entries(gasFuels).find(([,c])=>gasSiteMatch(infra,id,[c.depot]));
  if(!entry)return null;
  const [fuel,c]=entry,s=gasSiteMatch(infra,id,[c.depot]), depot=s[c.depot], price=gasVolume(infra,"price",fuel);
  if(!gasLive(depot,g)||!Number.isSafeInteger(amount)||amount<1||amount>depot.capacity)return null;
  const freight=gasFreight(infra,s,c.depot,amount), distance=Number.isFinite(freight.km)?" · "+unit(freight.km,"km",1):"";
  if(tag==="sell"){
   const gross=gasRevenue(amount,price),net=gross-freight.total;
   if(amount>depot.stock||!Number.isFinite(price)||price<0||net<=0||g.cash<freight.total)return null;
   return {action:{type:"gasSell",id,amount},maxCost:gasCeil(freight.total),title:"Vente · "+s.label+" · "+gasAmount(amount,c.unit),when:unit(freight.hours,"h simulées",1)+distance,amount:gasMoney(net)+" net estimé",
   parts:[["Montant à recevoir à la livraison",gasMoney(gross)],["Fret à payer maintenant",gasMoney(freight.total)]],
   note:"Le fret est débité immédiatement ; la vente n’est encaissée qu’à la livraison. Le prix obtenu est arrêté à la confirmation."};
  }
  const commodity=k==="market"?gasCargo(amount,price):0, total=commodity+freight.total;
  if(!["market","stock"].includes(k)||g.cash<total||amount>gasFree(depot)||k==="market"&&(fuel==="h2"||!Number.isFinite(price)||price<0)||k==="stock"&&amount>(gasVolume(infra,"custody",fuel)??0))return null;
  const maxCost=gasCeil(total);
  return {action:{type:"gasFill",k,id,amount},maxCost,title:"Livraison · "+s.label+" · "+gasAmount(amount,c.unit),when:unit(freight.hours,"h simulées",1)+distance,amount:gasMoney(maxCost)+" maximum à l’ordre",
   parts:[["Combustible",k==="stock"?"Déjà en garde":gasMoney(commodity)+" frais de marché inclus"],["Fret et manutention",gasMoney(freight.total)]],
   note:k==="stock"?"Le volume quitte la garde à l’ordre. Il ne pourra être utilisé qu’à la livraison.":"Le marché débite à l’ordre. La quantité ne pourra être utilisée qu’à la livraison."};
 }
 return null;
}
function openGasOrder(q,d){
 gasReviewKey=JSON.stringify(q.action);gasReviewCap=q.maxCost??null;
 modal('<div class=label>INSTALLATIONS / AVANT COMMANDE</div><h2>'+e(q.title)+'</h2>'+row("Délai",q.when)+(q.parts??[]).map(([label,value])=>row(label,value)).join("")+row("Montant",q.amount)+'<p>'+e(q.note)+'</p><div class=group>'+
  gasCmd("confirm","Confirmer la commande",{name:d.gasName??d.gasAct,k:d.gasK,id:d.gasId,amount:d.gasAmount,z:d.gasZ},true)+button("close","Annuler","","ghost")+'</div>');
}
document.addEventListener("input",ev=>{
 const input=ev.target, f=input.closest?.("[data-gas-quantity-form]");
 if(f&&input.name==="quantity"){
  const d=f.dataset;gasDrafts.set(gasDraftKey(d.gasName,d.gasK,d.gasId),input.value);
 }
});
document.addEventListener("submit",async ev=>{
 const form=ev.target;
 if(form.matches("[data-gas-surplus-form]")){
  ev.preventDefault();if(!form.reportValidity()||busy)return;
  const f=new FormData(form), k=String(f.get("mode")), battery=Number(f.get("battery")), threshold=Number(f.get("threshold"));
  if(k==="store"&&!battery){toast("Choisis d’abord une batterie opérationnelle dans ce secteur.");return;}
  const btn=form.querySelector('button[type="submit"]');if(btn)btn.disabled=true;
  const intent=voltBeginDialogIntent(btn);
  try{const r=await command({op:"action",action:{type:"gasSurplusPolicy",id:Number(form.dataset.gasId),k,battery,threshold}},true);
   if(r?.ok&&!r.rejected&&voltDialogIsCurrent(intent)&&$("modal")?.open)$("modal").close();
  }finally{if(btn)btn.disabled=false;}
  return;
 }
 if(!form.matches("[data-gas-quantity-form]"))return;
 ev.preventDefault();
 const infra=snapshot?.ui?.gasInfra, input=form.elements.namedItem("quantity");
 if(!infra||!input)return;
 const d={...form.dataset,gasAmount:input.value}, q=gasResolve(snapshot.game,infra,d,snapshot.ui.h2Units??[]);
 if(!q){toast("Devis indisponible : revérifie la quantité autorisée, le stock et les prix du dépôt.");return;}
 if(["gasFill","gasSell"].includes(q.action.type)&&gasSiteMatch(infra,q.action.id,Object.values(gasFuels).map(c=>c.depot))){await gasIssueMarket(q.action.id,q.action.amount,q.action.type==="gasSell"?"sale":q.action.k,ev.submitter??input);return;}
 openGasOrder(q,d);
});
document.addEventListener("click",async ev=>{
 const b=ev.target.closest("[data-gas-act]");if(!b||b.disabled||!snapshot?.ui?.gasInfra)return;
 const d=b.dataset, {game:g,ui:{gasInfra:infra}}=snapshot;
 if(d.gasAct==="agenda-close"){gasAgendaContext=null;show(snapshot,true);return;}
 if(d.gasAct==="market-status"||d.gasAct==="market-confirm"){await gasResolveReceipt(d.gasId,d.gasAct==="market-confirm",b);return;}
 if(d.gasAct==="surplus-settings"){openGasSurplusSettings(gasSiteMatch(infra,Number(d.gasId),["group"])?.group);return;}
 if(d.gasAct==="maximum"){
  const input=$(d.gasFor);if(!input)return;
  const fd=input.form?.dataset;if(!fd)return;
  input.value=input.max;gasDrafts.set(gasDraftKey(fd.gasName,fd.gasK,fd.gasId),input.value);input.focus();return;
 }
 if(d.gasAct==="h2-depot"){const z=Number(d.gasZ??0);if(!infra.sites.some(x=>x.z===z))return;voltInvalidateDialogRoute();gasAgendaContext=null;gasFocus="h2";gasTerritory=z;pcGoPart("fuels","depot");return;}
 if(d.gasAct==="electrolysis"){const panel=$("gas-electrolysers");if(panel){panel.scrollIntoView({block:"start"});panel.focus({preventScroll:true});}else pcGoPart("fuels","h2");return;}
 if(d.gasAct==="fuel"){if(!Object.hasOwn(gasFuels,d.gasK))return;voltInvalidateDialogRoute();gasAgendaContext=null;gasFocus=d.gasK;show(snapshot,true);return;}
 if(d.gasAct==="territory"){const z=Number(d.gasZ);if(!infra.sites.some(x=>x.z===z))return;voltInvalidateDialogRoute();gasAgendaContext=null;gasTerritory=z;show(snapshot,true);return;}
 const q=gasResolve(g,infra,d,snapshot.ui.h2Units??[]);
 if(!q){toast("Ce projet ou ce volume n’est plus disponible. Vérifie le dépôt, la capacité et la trésorerie.");return;}
 if(q.action.type==="gasExtend"){await gasIssueMarket(q.action.id,q.action.tier,"extend",b);return;}
 if(q.action.type==="gasRenew"){await gasIssueMarket(q.action.id,null,"renew",b);return;}
 if(q.immediate){await command({op:"action",action:q.action},true);return;}
 const key=JSON.stringify(q.action);
 if(d.gasAct==="confirm"){
  if(gasReviewKey!==key)return;
  const cap=gasReviewCap;
  if(Number.isFinite(q.maxCost)&&q.maxCost>cap){toast("Le prix a augmenté. Rouvre le récapitulatif avant de confirmer.");return;}
  gasReviewKey="";gasReviewCap=null;
  const action=Number.isFinite(cap)?{...q.action,maxCost:cap}:q.action;
  const intent=voltBeginDialogIntent(b);
  const r=await command({op:"action",action},true);
  if(r?.ok&&!r.rejected&&voltDialogIsCurrent(intent)&&$("modal")?.open)$("modal").close();
  return;
 }
 openGasOrder(q,d);
});
