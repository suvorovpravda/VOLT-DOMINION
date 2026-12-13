// Marchés: the server owns eligibility, quotes, amounts and receipts.
const fwLabels={"electricity-buy":"Électricité · achat","electricity-sell":"Électricité · vente","gas-buy":"Gaz · achat"};
const fwStorage="volt.forwards.pending.v1";
const fwDraft={product:"electricity",side:"buy",powerMW:2,delayDays:1,durationDays:7};
const fwPanel={quote:null,close:null,pending:null,receipt:null,busy:false,message:""};
const fwLabel=q=>fwLabels[q.product+"-"+q.side]??"Contrat à terme";
const fwDate=t=>Number.isSafeInteger(t)?(typeof caseMoment==="function"?caseMoment(t):"Pas "+t):"—";
const fwPrice=(n,x)=>Number.isFinite(n)?unit(n/100,x?.product==="gas"?"€/MWh PCI":"€/MWh",2):"—";
const fwMoney=n=>Number.isFinite(n)?unit(n/100,"€",2):"—";
const fwMW=n=>Number.isFinite(n)?unit(n/1000,"MW",3):"—";
const fwEsc=v=>e(String(v??""));
const fwRow=(label,val)=>'<div class=vd-fw-row><dt>'+fwEsc(label)+'</dt><dd>'+fwEsc(val)+'</dd></div>';
const fwButton=(key,label,attrs="",style="ghost")=>'<button type="button" class="btn '+style+'" data-a="'+key+'" '+attrs+'>'+fwEsc(label)+'</button>';
const fwDisabled=when=>when?"disabled":"";
const fwRef=x=>x?.requestRef??x?.requestId??x?.receiptId??x?.ref??null;
const fwStatus={open:"Ouvert",expired:"Échu",closed:"Clôturé"};
const fwIntent=q=>JSON.stringify([q.product,q.side,q.powerMW,q.delayDays,q.durationDays]);
function fwPending(){
 try{return JSON.parse(localStorage.getItem(fwStorage)??"null")??fwPanel.pending;}catch{return fwPanel.pending;}
}
function fwRemember(p){
 fwPanel.pending=p;
 try{if(p)localStorage.setItem(fwStorage,JSON.stringify(p));else localStorage.removeItem(fwStorage);}catch{}
}
function fwReceiptMarkup(r){
 if(!r)return "";
 const end=r.status==="closed"||r.action==="close", result=r.result??r;
 const ref=fwRef(r)??fwRef(result)??result.id;
 return '<section class="card vd-fw-receipt" data-forward-receipt aria-label="Reçu serveur"><h3>'+
  (end?"Reçu de clôture":"Reçu d’ouverture")+'</h3><dl>'+fwRow("Référence",ref??"—")+
  (end?fwRow("Règlement restant",fwMoney(result.settlementCents))+fwRow("Marge restituée",fwMoney(result.marginCents))+fwRow("Trésorerie nette",fwMoney(result.cashDeltaCents)):
   fwRow("Prix ferme",fwPrice(result.fixedPriceCents,result))+fwRow("Marge immobilisée",fwMoney(result.marginCents)))+'</dl>'+
  (r.replayed||result.replayed?"<p>Reçu récupéré. Aucun second mouvement.</p>":"")+'</section>';
}
function forwardsDesk(g,u){
 const d=u?.forwards??{contracts:[],marginBlockedCents:0}, contracts=d.contracts??[];
 const scope=g?.marketOrderScope??d.scope??"legacy", pending=fwPending(), busy=fwPanel.busy||!!pending;
 const q=fwPanel.quote?.scope===scope?fwPanel.quote.quote:null;
 const close=fwPanel.close?.scope===scope?fwPanel.close:null;
 const pendingRelevant=pending?.scope===scope;
 const receipts=(d.receipts??[]).slice(0,6),latest=fwPanel.receipt?.scope===scope?fwPanel.receipt.receipt:null;
 const positions=contracts.filter(c=>c.status==="open").concat(contracts.filter(c=>c.status!=="open").slice(-24).reverse());
 const cap=d.capacityKW,prices=d.prices??d.markCents;
 const limits=cap?[
  ["Achat électricité",cap.electricityBuy,prices?.electricityBuy,"electricity"],
  ["Vente électricité",cap.electricitySell,prices?.electricitySell,"electricity"],
  ["Achat gaz",cap.gasBuy,prices?.gas??prices?.gasBuy,"gas"]
 ].filter(([,w])=>Number.isFinite(w)):[];
 const choice=fwDraft.product==="gas"?"buy":fwDraft.side;
 return `<section class="mkt-terminal vd-forwards" id="vd-forwards-desk">
 <p class=label>Marchés / Couvertures à terme</p><h2>Contrats à terme énergétiques</h2>
 <p><strong>Aucun flux physique.</strong> Un contrat à terme règle une différence de prix. Il ne réserve ni courant, ni gaz, ni transport. Pour une livraison industrielle, utilise les PPA.</p>
 <p class=meta>La marge initiale immobilise des liquidités ; elle ne limite pas la perte. Le plafond proposé se fonde sur les flux physiques au dernier relevé. Les gains et pertes sont réglés pendant la période, la marge restituée à la clôture. Le plafond de puissance s’applique aux couvertures qui se chevauchent.</p>
 <p id="vd-forwards-status" role=status>${fwEsc(fwPanel.message)}</p>
 ${pending?`<section class="card warn"><h3>Réponse non confirmée</h3><p>Référence : ${fwEsc(pending.requestRef)}. Ne crée pas un deuxième ordre.</p>
 ${pendingRelevant?fwButton("forward-resume","Rejouer la même référence et récupérer le reçu",fwDisabled(fwPanel.busy),"primary"):fwButton("forward-discard","Écarter la référence de l’ancienne campagne",fwDisabled(fwPanel.busy))}</section>`:""}
 <div class=tiles><article class=tile><h3>Préparer une couverture</h3>
 <p class=meta>Électricité · achat ou vente ; Gaz · achat. De 0,001 à 1 000 MW sous réserve du plafond et des fonds disponibles. Délai et durée : 1 à 30 jours simulés.</p>
 <form id="vd-forwards-form" class=vd-fw-form>
 <label>Produit<select name="product"><option value="electricity" ${fwDraft.product==="electricity"?"selected":""}>Électricité</option><option value="gas" ${fwDraft.product==="gas"?"selected":""}>Gaz · achat</option></select></label>
 <label>Sens<select name="side"><option value="buy" ${choice==="buy"?"selected":""}>Achat</option><option value="sell" ${choice==="sell"?"selected":""} ${fwDisabled(fwDraft.product==="gas")}>Vente</option></select></label>
 <label>Puissance (<span data-forward-unit>${fwDraft.product==="gas"?"MW PCI":"MW"}</span>)<input name="powerMW" type="number" min="0.001" max="1000" step="0.001" required value="${fwEsc(fwDraft.powerMW)}"></label>
 <label>Début dans (jours)<input name="delayDays" type="number" min="1" max="30" step="1" required value="${fwEsc(fwDraft.delayDays)}"></label>
 <label>Durée (jours)<input name="durationDays" type="number" min="1" max="30" step="1" required value="${fwEsc(fwDraft.durationDays)}"></label>
 <button type="submit" class="btn primary" ${fwDisabled(busy)}>Calculer le devis</button>
 </form>
 ${q?.ok===false?`<p class=warn>${fwEsc(q.reason)}</p>`:q?.ok?`<section class="card" data-forward-quote><h4>${fwEsc(fwLabel(q))}</h4><dl>
 ${fwRow("Puissance",fwMW(q.powerKW))}${fwRow("Volume notionnel",unit(q.totalMWh,q.product==="gas"?"MWh PCI":"MWh",3))}
 ${fwRow("Début et échéance",fwDate(q.startTick)+" → "+fwDate(q.endTick))}
 ${fwRow("Prix ferme proposé",fwPrice(q.fixedPriceCents,q))}${fwRow("Cours de référence",fwPrice(q.markPriceCents,q))}
 ${fwRow("Plafond du produit",fwMW(q.capacityKW))}${fwRow("Marge initiale à immobiliser",fwMoney(q.marginCents))}</dl>
 <p>Aucun mouvement tant que tu n’as pas confirmé. Si la cotation change, recalcule le devis.</p>
 ${fwButton("forward-open","Confirmer l’ouverture",fwDisabled(busy),"primary")}</section>`:""}</article>
 <article class=tile><h3>Exposition</h3><dl>${fwRow("Marge totale immobilisée",fwMoney(d.marginBlockedCents??0))}
 ${fwRow("Positions ouvertes",contracts.filter(x=>x.status==="open").length)}
 ${limits.map(([label,w,price,product])=>fwRow(label,fwMW(w)+(Number.isFinite(price)?" · "+fwPrice(price,{product}):""))).join("")}</dl>
 ${fwButton("forward-refresh","Actualiser les positions",fwDisabled(fwPanel.busy))}
 <p class=meta>Le résultat latent est une estimation au cours actuel sur les pas restants. Il n’est pas encore encaissé.</p></article></div>
 ${fwReceiptMarkup(latest)}
 <h3>Registre des positions</h3>
 ${positions.length?`<div class=tiles>${positions.map(c=>{
  const opened=c.status==="open", mark=c.closeQuote?.ok?c.closeQuote:null;
  const reviewing=close?.id===c.id?close.quote:null;
  return `<article class=tile data-forward-contract="${fwEsc(c.id)}">
  <h4>${fwEsc(fwLabel(c))} · ${fwEsc(opened&&g?.t<c.startTick?"Programmé":fwStatus[c.status]??c.status)}</h4><dl>
  ${fwRow("Puissance / prix ferme",fwMW(c.powerKW)+" · "+fwPrice(c.fixedPriceCents,c))}
  ${fwRow("Période",fwDate(c.startTick)+" → "+fwDate(c.endTick))}
  ${fwRow("Règlements cumulés",fwMoney(c.settledCents))}
  ${opened?fwRow("Marge immobilisée",fwMoney(c.marginBlockedCents??c.marginCents))+
  fwRow("Cours actuel",fwPrice(mark?.markPriceCents,c))+fwRow("Résultat latent restant",fwMoney(mark?.settlementCents)):
  fwRow("Clôture / libération de marge",fwDate(c.closedTick)+" · "+fwMoney(c.marginReleased?c.marginCents:0))}</dl>
  <p class=meta>Référence d’ouverture : ${fwEsc(c.id)}</p>
  ${opened?fwButton("forward-review-close","Chiffrer la clôture anticipée",'data-id="'+fwEsc(c.id)+'" '+fwDisabled(busy)):""}
  ${reviewing?.ok?`<section class="card" data-forward-close-quote><p>Clôturer maintenant règle la différence sur les pas restants au cours affiché et libère la marge. La position cesse ensuite de varier.</p><dl>
  ${fwRow("Cours de clôture",fwPrice(reviewing.markPriceCents,c))}${fwRow("Règlement restant",fwMoney(reviewing.settlementCents))}
  ${fwRow("Marge restituée",fwMoney(reviewing.marginCents))}${fwRow("Trésorerie nette à la clôture",fwMoney(reviewing.cashDeltaCents))}</dl>
  ${fwButton("forward-close","Confirmer la clôture",fwDisabled(busy),"danger")}${fwButton("forward-cancel-close","Annuler")}</section>`:""}</article>`;}).join("")}</div>`:"<p>Aucune position enregistrée.</p>"}
 ${receipts.length?`<details><summary>Derniers reçus serveur</summary>${receipts.map(fwReceiptMarkup).join("")}</details>`:""}
 </section>`;
}
function fwOnDesk(){return typeof tab!=="undefined"&&tab==="arena"&&typeof vdArenaMode!=="undefined"&&vdArenaMode==="forwards"&&!!document.getElementById("vd-forwards-desk");}
function fwRedraw(){
 if(fwOnDesk()&&snapshot)show(snapshot,true);
}
function fwScope(){return snapshot?.game?.marketOrderScope??snapshot?.ui?.forwards?.scope??"legacy";}
const fwBody=(op,payload={})=>api("/api/play",{view:"arena",op,...payload});
function fwProject(response,scope){
 if(response?.ok&&response.forwards&&fwOnDesk()&&fwScope()===scope){
  show({...snapshot,ui:{...snapshot.ui,forwards:response.forwards}},true);
 }
}
async function fwRefresh(scope){
 try{
  const answer=await fwBody("forwardsRead");
  fwProject(answer,scope);
  // Refresh the separate campaign cash ribbon as well as this panel.
  if(answer.ok&&fwOnDesk()&&fwScope()===scope)await read(true);
  return answer;
 }catch{return null;}
}
function fwInputs(form){
 const d=new FormData(form);
 return {product:String(d.get("product")),side:String(d.get("product"))==="gas"?"buy":String(d.get("side")),
  powerMW:Number(d.get("powerMW")),delayDays:Number(d.get("delayDays")),durationDays:Number(d.get("durationDays"))};
}
const fwResult=x=>x?.quote?{...x.quote,token:x.quote.token??x.token}:null;
async function fwMutate(action){
 fwRemember(action);fwPanel.busy=true;fwPanel.message="Confirmation serveur en cours…";fwRedraw();
 try{
  const {op,...payload}=action;
  const answer=await fwBody(op,payload), receipt=answer?.receipt;
  if(answer?.ok&&receipt){
   fwRemember(null);fwPanel.quote=null;fwPanel.close=null;
   fwPanel.receipt={scope:action.scope,receipt:{...receipt,action:op==="forwardClose"?"close":"open"}};
   fwPanel.message="Reçu serveur confirmé.";
   fwProject(answer,action.scope);
   await fwRefresh(action.scope);
  }else if(answer?.ok===false&&(answer.definitive===true||[400,422].includes(answer.status))&&typeof answer.error==="string"){
   fwRemember(null);fwPanel.quote=null;fwPanel.close=null;fwPanel.message=answer.error;
   await fwRefresh(action.scope);
  }else fwPanel.message=answer?.error??answer?.reason??"Statut inconnu. Garde la même référence.";
 }catch{fwPanel.message="Réponse interrompue. Rejoue exactement la même référence.";}
 finally{fwPanel.busy=false;fwRedraw();}
}
if(typeof document!=="undefined"){
 document.addEventListener("input",ev=>{
  const form=ev.target?.closest?.("#vd-forwards-form");if(!form)return;
  const options=form.querySelector('[name=side]'), isGas=form.querySelector('[name=product]').value==="gas";
  if(isGas)options.value="buy";
  options.querySelector('option[value=sell]').disabled=isGas;form.querySelector("[data-forward-unit]").textContent=isGas?"MW PCI":"MW";
  Object.assign(fwDraft,fwInputs(form));
 });
 document.addEventListener("submit",async ev=>{
  if(ev.target?.id!=="vd-forwards-form")return;
  ev.preventDefault();if(fwPanel.busy||fwPending())return;
  const params=fwInputs(ev.target),scope=fwScope();
  Object.assign(fwDraft,params);fwPanel.busy=true;fwPanel.quote=null;fwPanel.message="";
  try{
   const x=await fwBody("forwardQuote",{quote:params});
   fwPanel.quote={scope,params,quote:fwResult(x)??{ok:false,reason:x.error??x.reason??"Devis indisponible."}};
  }catch{fwPanel.quote={scope,params,quote:{ok:false,reason:"Devis non reçu. Aucun mouvement."}};}
  finally{fwPanel.busy=false;fwRedraw();}
 });
 document.addEventListener("click",async ev=>{
  const b=ev.target?.closest?.('#vd-forwards-desk button[data-a^="forward-"]');
  if(!b||b.disabled||fwPanel.busy||!fwOnDesk())return;
  ev.preventDefault();ev.stopImmediatePropagation();
  const scope=fwScope(),pending=fwPending(),act=b.dataset.a;
  if(act==="forward-refresh"){fwPanel.busy=true;try{await fwRefresh(scope);}finally{fwPanel.busy=false;fwRedraw();}return;}
  if(act==="forward-discard"&&pending&&pending.scope!==scope){fwRemember(null);fwPanel.message="Référence de l’ancienne campagne écartée.";fwRedraw();return;}
  if(act==="forward-resume"&&pending?.scope===scope){void fwMutate(pending);return;}
  if(pending)return;
  if(act==="forward-open"){
   const q=fwPanel.quote,form=document.getElementById("vd-forwards-form");
   if(!q?.quote?.ok||q.scope!==scope||typeof q.quote.token!=="string")return;
   if(!form||fwIntent(fwInputs(form))!==fwIntent(q.params)){
    fwPanel.quote=null;fwPanel.message="Les paramètres ont changé. Recalcule le devis.";fwRedraw();return;
   }
   void fwMutate({op:"forwardOpen",quote:q.params,token:q.quote.token,requestRef:crypto.randomUUID(),scope});return;
  }
  if(act==="forward-review-close"){
   const id=b.dataset.id; fwPanel.busy=true;fwPanel.close=null;
   try{
    const x=await fwBody("forwardCloseQuote",{id}), quote=fwResult(x);
    if(quote?.ok)fwPanel.close={scope,id,quote};
    else fwPanel.message=quote?.reason??x.error??x.reason??"Clôture indisponible.";
   }catch{fwPanel.message="Devis de clôture non reçu. La position reste ouverte.";}
   finally{fwPanel.busy=false;fwRedraw();}
   return;
  }
  if(act==="forward-cancel-close"){fwPanel.close=null;fwRedraw();return;}
  if(act==="forward-close"){
   const draft=fwPanel.close;
   if(!draft?.quote?.ok||draft.scope!==scope||typeof draft.quote.token!=="string")return;
   void fwMutate({op:"forwardClose",id:draft.id,token:draft.quote.token,requestRef:crypto.randomUUID(),scope});
  }
 },true);
}
