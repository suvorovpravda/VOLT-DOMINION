let vdBankTab="overview", vdStatementKind="all", vdStatementPage=0, vdStatementDetail=null;
const vdStatementFormat=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2});
const vdStatementMoney=n=>vdStatementFormat.format((Number.isFinite(n)?n:0)*1000);
const vdStatementSigned=n=>(n<0?"−":n>0?"+":"")+vdStatementMoney(Math.abs(n));
const vdBankSections={
 overview:"Synthèse",statement:"Relevé du compte",credit:"Financements",rescue:"Redressement",collateral:"Garanties crypto",property:"Immobilier",inbox:"Messagerie",compliance:"Conformité",providers:"Autres banques",people:"RH & TVA"
};
function vdBankUnique(items,key){
 const seen=new Set();
 return (items??[]).filter(x=>{const k=key(x);if(k==null||k==="")return true;if(seen.has(k))return false;seen.add(k);return true;});
}
let vdBankPointer=null,vdBankKey=null;
const vdBankGestureActive=()=>vdBankPointer!==null||vdBankKey!==null;
function vdBankBindGestures(doc,win){
 const asic=e=>!!e.target?.closest?.(".mine-page button,.mine-page summary,.mine-page a[href]")&&!e.target?.closest?.("#gpu-compute");
 const inside=e=>asic(e)||!!e.target?.closest?.(".vd-bank .btn,.vd-bank summary,#gpu-compute button,#gpu-compute summary");
 const clear=()=>{vdBankPointer=vdBankKey=null;};
 doc.addEventListener("pointerdown",e=>{if(inside(e)&&e.button===0)vdBankPointer=e.pointerId;},true);
 doc.addEventListener("pointerup",e=>{if(e.pointerId===vdBankPointer)setTimeout(()=>{if(e.pointerId===vdBankPointer)vdBankPointer=null;},0);},true);
 doc.addEventListener("pointercancel",e=>{if(e.pointerId===vdBankPointer)vdBankPointer=null;},true);
 doc.addEventListener("keydown",e=>{if(!inside(e)||!["Space","Enter","NumpadEnter"].includes(e.code))return;if(e.repeat&&asic(e))e.preventDefault();vdBankKey=e.code;},true);
 doc.addEventListener("keyup",e=>{if(e.code===vdBankKey)setTimeout(()=>{if(e.code===vdBankKey)vdBankKey=null;},0);},true);
 doc.addEventListener("visibilitychange",()=>{if(doc.hidden)clear();});
 win.addEventListener("blur",clear);
}
function vdBankReplace(panel,html,force=false){
 if(!force&&vdBankGestureActive()&&panel.firstElementChild?.matches(".vd-bank"))return false;
 if(panel.vdBankMarkup===html&&panel.firstElementChild?.matches(".vd-bank"))return false;
 const d=panel.ownerDocument,focused=d.activeElement;
 const signature=node=>JSON.stringify([node?.tagName,node?.id,node?.dataset?.a,node?.dataset?.k,node?.dataset?.id,node?.dataset?.amount,node?.dataset?.term,node?.dataset?.creditMode,node?.dataset?.liveDetails??node?.parentElement?.dataset?.liveDetails]);
 const focus=panel.contains(focused)?signature(focused):null;
 const t=d.createElement("template");t.innerHTML=html;
 // Keep the visual header mounted when only the tab's data changes.
 const live=panel.firstElementChild,fresh=t.content.firstElementChild;
 if(live?.matches(".vd-bank")&&fresh?.matches(".vd-bank")){
  if(live.dataset.bankId===fresh.dataset.bankId){
   const content=live.querySelector(".vd-bank-content"),nextContent=fresh.querySelector(".vd-bank-content");
   const nav=live.querySelector(".vd-bank-nav"),nextNav=fresh.querySelector(".vd-bank-nav");
   if(nav?.outerHTML!==nextNav?.outerHTML)nav?.replaceWith(nextNav);
   if(content?.outerHTML!==nextContent?.outerHTML)content?.replaceWith(nextContent);
  }else panel.replaceChildren(t.content);
 }else panel.replaceChildren(t.content);
 panel.vdBankMarkup=html;
 if(focus&&!focused.isConnected)[...panel.querySelectorAll("button:not(:disabled),summary,input,select")].find(node=>signature(node)===focus)?.focus({preventScroll:true});
 return true;
}
function bankPortalSelect(key){
 if(!Object.hasOwn(vdBankSections,key))return false;
 vdBankTab=key;return true;
}
const vdBankIdentity={
 meridienne:{className:"meridienne",eyebrow:"AGENCE ENTREPRISES / RÉSEAU MÉRIDIONAL",slogan:"Votre activité a une adresse.",intro:"Solde, échéances et dossiers en cours. Un conseiller pour les décisions qui engagent votre groupe.",summary:"Le comptoir du groupe",credit:"Crédits et financements",property:"Foncier et locaux",inbox:"Échanger avec l’agence"},
 neon:{className:"neon",eyebrow:"NÉON OS / CONSOLE DE TRÉSORERIE",slogan:"Pilotez vos flux.",intro:"Liquidités, capacité de tirage et événements de compte, au même endroit.",summary:"Vue trésorerie",credit:"Crédits et financements",property:"Actifs immobiliers",inbox:"Centre de notifications"},
 boreal:{className:"neon",eyebrow:"BORÉALE / FINANCEMENT DES INFRASTRUCTURES",slogan:"Financez les actifs qui durent.",intro:"Offres longues et suivi des échéances.",summary:"Desk infrastructures",credit:"Crédits et financements",property:"Actifs et locaux",inbox:"Correspondance"},
 rhenane:{className:"sillon",eyebrow:"UNION RHÉNANE / SERVICES INDUSTRIELS",slogan:"Des engagements à long terme.",intro:"Pilotez vos comptes et la dette de vos installations.",summary:"Compte industrie",credit:"Crédits et financements",property:"Foncier et locaux",inbox:"Correspondance"},
 sillon:{className:"sillon",eyebrow:"CAISSE COOPÉRATIVE / ESPACE EXPLOITANTS",slogan:"Des projets ancrés dans le territoire.",intro:"Suivez vos engagements et apportez à votre dossier les éléments qui comptent pour la caisse locale.",summary:"Mon compte à la caisse",credit:"Crédits et financements",property:"Terres et bâtiments",inbox:"Courrier de la caisse"}
};
function vdMeridienneLynx(){
 return `<div class="vd-bank-mascot"><svg viewBox="0 0 168 164" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Éloi, lynx stylisé en corset de satin avec une veste d’agence">
  <defs><linearGradient id="vd-corset" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#b07780"/><stop offset=".53" stop-color="#7b3549"/><stop offset="1" stop-color="#482338"/></linearGradient><linearGradient id="vd-fur" x2="1" y2="1"><stop stop-color="#eac18d"/><stop offset="1" stop-color="#b87653"/></linearGradient></defs>
  <circle cx="84" cy="80" r="69" fill="#6d3c42" fill-opacity=".25" stroke="#d998776e"/><path d="M25 112h118M84 11v141" stroke="#d9987733" stroke-dasharray="2 5"/>
  <path d="M36 145q1-38 25-51l13-5h20l13 6q22 13 23 50l-23 9H59z" fill="#202c37" stroke="#15222e" stroke-width="2"/>
  <path d="M64 94q18 12 40 0l5 21-7 37H66l-8-37z" fill="url(#vd-corset)" stroke="#e19cb0" stroke-width="1.6"/>
  <path d="M69 101q7 21 6 49m24-49q-7 21-6 49M58 114q26 8 51 0" fill="none" stroke="#f7bdc2" stroke-opacity=".68"/>
  <path d="m81 113 8 7-8 6 8 6-8 7 8 7m0-33-8 7 8 6-8 6 8 7-8 7" fill="none" stroke="#f6c8c3" stroke-width="1.2"/>
  <path d="M59 100 49 114l12 10-11 12m59-36 11 14-12 10 11 12" fill="none" stroke="#3f525b" stroke-width="3"/>
  <path d="M70 80h28v21q-13 9-28 0z" fill="#d49367" stroke="#694437" stroke-width="2"/>
  <path d="M58 68 49 20q1-4 4-2l25 28m12 0 26-28q3-2 3 3l-9 48" fill="url(#vd-fur)" stroke="#462c27" stroke-width="2.5"/>
  <path d="m57 29 14 20-12 8zm54 0-14 20 12 8z" fill="#d78c89"/>
  <path d="m50 22-6-13m9 12-2-13m66 14 6-13m-9 12 2-13" stroke="#462c27" stroke-width="2" stroke-linecap="round"/>
  <path d="M51 76q1-30 33-30 32 0 33 30l8 6-11 3 5 7-14 2q-8 11-21 11-14 0-22-11l-13-2 5-7-11-3z" fill="url(#vd-fur)" stroke="#53332a" stroke-width="2.2"/>
  <path d="M50 81q9 3 20 2l14 8 13-8q12 1 21-2l-6 11-8 2q-10 10-20 10-11 0-20-10l-9-2z" fill="#f4d5a9"/>
  <path d="M61 73q7-5 13 0m20 0q7-5 13 0" fill="none" stroke="#3c2926" stroke-width="2.2" stroke-linecap="round"/>
  <path d="m79 83 5 4 6-4-6-2z" fill="#543037"/><path d="M84 87v4m-9 1q5 5 9-1 4 6 9 1m-37-8 11 4m-9 3 9 1m44-8-11 4m9 3-9 1" fill="none" stroke="#674640" stroke-width="1.2" stroke-linecap="round"/>
  <path d="m119 108 3 4-3 4-3-4z" fill="#f1bd7f"/>
 </svg><div><b>Éloi</b><span>Conseiller d’agence</span></div></div>`;
}
function vdBankTabControl(key,label,priority=false){
 return button("bank-tab",e(label),`data-k="${key}"`,priority?"primary":"");
}
function vdBankPortalProperty(g,u){
 const h=u.property,pending=u.propertyPending, options=vdBankUnique(u.propertyOptions,q=>q.id),held=u.propertyHeld??[],bill=u.propertyBill;
 const stages={permit:"Instruction du permis",approved:"Permis délivré",contract:"Préparation du contrat",work:"Chantier en cours",ready:"Prêt à emménager",active:"Siège en service"};
 const dossier=(q,term)=>row("Contrat",e(q.label))+row("Régime de propriété",e(q.own))+row("Étape",e(stages[q.stage]??q.stage))+
  row(term,money(q.rent))+(q.at?row("Échéance",remain(q.at,g.t)):"");
 const actions=q=>q.stage==="approved"?button("hqBuild","Lancer les travaux · "+money(q.work),g.cash<q.work?"disabled":"","primary")+
  (g.cash<q.work?'<p class=warn>Trésorerie insuffisante pour les travaux.</p>':""):
  q.stage==="ready"?button("hqMove","Confirmer l’emménagement","","primary"):"";
 const active=card("Siège actuel",h?dossier(h,"Charges de ce siège sur 30 jours simulés")+(pending?"":actions(h)):
  "<p>Ton siège historique reste en service. Tu peux choisir un nouveau contrat sans changer de ville.</p>");
 const setup=pending?card("Nouveau siège en préparation",dossier(pending,"Charges après emménagement · 30 jours simulés")+
  row("Coût engagé à l’ouverture",money(pending.fee))+(pending.work?row(pending.stage==="work"||pending.stage==="ready"?"Travaux engagés":"Travaux à financer séparément",money(pending.work)):"")+
  "<p>Le siège actuel reste en service jusqu’à ta confirmation. Les installations et raccordements ne bougent pas.</p>"+actions(pending)):"";
 const invoice=bill?card("Solde immobilier à régler",
  row("Solde restant, frais inclus",money(bill.total))+row("Frais du différé",money(bill.fee))+
  row("Échéance",caseMoment(bill.due))+
  (bill.overdue?'<p class=warn>Échéance impayée. Le solde sera prélevé dès que le compte sera suffisamment approvisionné.</p>':
  "<p>Le solde est prélevé à l’échéance si les fonds sont disponibles. Ce n’est pas un prêt bancaire.</p>")+
  button("hqPayBill","Régler le solde maintenant · "+money(bill.total),g.cash<bill.total?"disabled":"","ghost")):"";
 const groups=new Map();
 for(const q of held){const k=q.key??q.label, x=groups.get(k)??{label:q.label,cost:0,count:0};x.count++;x.cost+=q.rent;groups.set(k,x);}
 const heldCard=held.length?card("Anciens biens conservés",[...groups.values()].map(q=>row(e(q.label)+(q.count>1?" · "+q.count+" biens":""),money(q.cost)+" / 30 jours simulés")).join("")+
  "<p>Les biens achetés ne sont pas revendus en déménageant. Leurs charges restent dues.</p>"):"";
 const compare=options.length?card("Choisir un contrat immobilier",'<p>Options dans ta ville actuelle'+(u.propertyCity?" : "+e(u.propertyCity):"")+
  '. Le premier paiement engage le dossier. Aucun changement d’adresse ni de charges du siège actuel avant confirmation.</p>'+
  '<div class=vd-bank-property-grid>'+options.map(q=>{
   const key="hq-contract-"+q.id, current=q.active, unavailable=pending||h&&h.stage!=="active",d=q.deferred;
   return `<article class=tile><h3>${e(q.label)}</h3><p>${e(q.intro)}</p>${row("À verser à l’ouverture",money(q.fee))}
    ${row("Charges après emménagement · 30 j",money(q.rent))}
    ${q.work?row("Travaux après permis",money(q.work)):""}
    ${current?'<p class=meta>Contrat actuel</p>':unavailable?'<p class=meta>Un dossier est déjà en cours.</p>':
     `<details class=bank-refi-option data-live-details="${key}" ${typeof liveDisclosures!=="undefined"&&liveDisclosures.has(key)?"open":""}><summary>Examiner le contrat</summary>
      ${row(q.work?"Permis · délai annoncé":"Préparation du contrat",q.delay?unit(q.delay/12,"h simulées",1):"Immédiate")}
      ${q.worksDelay?row("Travaux après lancement",unit(q.worksDelay/12,"h simulées",1)):""}
      ${row("Budget total hors charges",money(q.fee+q.work))}
      <p>${hqRetainedText(h)} Aucun emménagement automatique.</p>
      <div class=group>${button("hqContract","Payer maintenant · "+money(q.fee),`type="button" data-k="${e(q.id)}" ${q.canCommit?"":"disabled"}`,"primary")}</div>
      ${d?'<h4>Paiement différé</h4>'+row("Acompte à verser aujourd’hui",money(d.deposit))+
       row("Solde et frais",money(d.total)+" · dont "+money(d.fee)+" de frais")+
       row("Date du solde si tu confirmes maintenant",caseMoment(d.due))+
       "<p>Les travaux éventuels restent à payer séparément. Régler tôt ne réduit pas les frais.</p>"+
       (d.allowed?button("hq-contract-deferred","Engager avec paiement différé",`type="button" data-k="${e(q.id)}"`,"ghost"):'<p class=meta>'+e(d.reason)+'</p>'):""}
      </details>`}
    </article>`;
  }).join("")+'</div>'):"";
 return `<section class="vd-bank-property"><div class=vd-bank-property-status>${active+setup+invoice+heldCard}</div>${compare}</section>`;
}
function hqRetainedText(h){
 return h&&["leasehold","freehold","build"].includes(h.key)?"L’ancien bien acheté et ses charges seront conservés.":"Le contrat actuel reste en place jusqu’à l’emménagement.";
}
function vdBankPortalInbox(g,u,b){
 const ev=u.bankEvent;
 if(!ev)return card("Messages",`<p>Aucun message à traiter. Le service entreprises de ${e(b.name)} vous contactera en cas d’offre ou de demande de pièces.</p>`);
 const letters={
  credit:["Autorisation complémentaire","Votre historique permet de relever votre plafond d’emprunt. L’accord n’entraîne aucun décaissement.","Accepter le nouveau plafond"],
  rebate:["Remise de frais","Votre compte bénéficie d’une remise exceptionnelle de 65 k€. Confirmez le versement sur le compte principal.","Confirmer le versement"],
  review:["Actualisation de votre dossier","Le service des risques doit réexaminer votre dossier. La décision tiendra compte de la réputation de votre groupe.","Répondre à l’agence"]
 };
 const l=letters[ev.type]??["Avis de l’agence","Votre établissement a déposé un message sécurisé.","Répondre"];
 return card(e(l[0]),`<p>${e(l[1])}</p>${row("Réponse attendue sous",remain(ev.at,g.t))}<div class="group">${button("bankReply",e(l[2]),'data-k="accept"'+(ev.type==="credit"&&u.credit?.status?.reason?" disabled":""),"primary")}${button("bankReply","Classer",'data-k="decline"')}</div>`,"COURRIER REÇU");
}
let vdBankCompareAmount=500;
const vdBankExactAmount=n=>Number.isFinite(n)?new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(n*1000):"Non proposé";
function vdBankComparison(g,u){
 const m=u.multiCredit;if(!m?.establishments?.length)return "";
 const products=m.guarantees, fmt=vdBankExactAmount, rate=n=>Number.isFinite(n)?unit(n*100,"%",2):"—";
 const buttons=[500,2000,5000,0].map(a=>button("bank-compare-amount",a?money(a):"Maximum par prêteur",
  'data-amount="'+a+'" aria-pressed="'+(a===vdBankCompareAmount)+'"',a===vdBankCompareAmount?"primary":"ghost")).join("");
 const cell=(b)=>{
  const options=m.offers.filter(x=>x.id===b.id), q=vdBankCompareAmount?options.find(x=>x.amount===vdBankCompareAmount):options.find(x=>x.isMax);
  const review=q?.ok?button("multi-credit-review","Examiner le prêt",'data-k="'+e(b.id)+'" data-amount="'+q.amount+'"',"ghost"):
    '<small>'+e(q?.reason??b.reason??"Aucune offre mobilisable.")+'</small>';
  return '<tr data-bank-compared="'+e(b.id)+'"><th scope=row>'+e(b.name)+'</th><td>'+e(rate(b.rate))+'</td><td>'+e(fmt(b.mobilisable))+
   '</td><td>'+b.term+' mois</td><td>Sans nantissement <small>Frais et capacité de remboursement</small></td><td>'+
   (q?.ok?'<strong>'+e(fmt(q.payment))+'</strong><small>sur '+e(fmt(q.amount))+'</small>':"Non proposé")+'</td><td>'+review+'</td></tr>';
 };
 const current=u.bankProfile?.name??"Banque du compte";
 const crypto=products?.crypto;
 const currentRows='<tr><th scope=row>'+e(current)+'<small>Ligne du compte</small></th><td>'+e(rate(u.loanRate))+'</td><td>'+e(fmt(u.credit?.available??0))+
  '</td><td>Pas de durée fixe</td><td>Sans nantissement</td><td>Pas de mensualité fixe</td><td>'+vdBankTabControl("credit","Voir la ligne")+'</td></tr>'+
  (crypto?'<tr><th scope=row>'+e(current)+'<small>Crédit garanti</small></th><td>'+e(rate(crypto.rate))+'</td><td>'+e(fmt(crypto.max))+
   '</td><td>'+crypto.term+' mois</td><td>Nantissement crypto<small>'+e(crypto.tickers.join(" · "))+'</small></td><td>'+
   (crypto.quoted?e(fmt(crypto.quoted.payment))+'<small>sur '+e(fmt(crypto.quoted.amount))+'</small>':'Non proposé')+
   '</td><td>'+vdBankTabControl("collateral","Voir la garantie")+'</td></tr>':"");
 return '<section class="card vd-bank-compare" id="vd-bank-compare"><header><small>FINANCEMENTS / CONDITIONS DU GROUPE</small><h3>Comparer les prêts et les garanties</h3></header>'+
  '<p>À capital égal, compare le taux fixe et la mensualité. Le plafond mobilisable est calculé sur les engagements actuels, pas sur le plafond public du produit.</p>'+
  '<div class=group role=group aria-label="Capital à comparer">'+buttons+'</div>'+
  '<div class=vd-bank-compare-scroll tabindex=0 aria-label="Tableau comparatif défilable"><table class=matrix><thead><tr><th scope=col>Établissement</th><th scope=col>Taux annuel</th>'+
  '<th scope=col>Mobilisable</th><th scope=col>Durée</th><th scope=col>Garantie</th><th scope=col>Mensualité estimée</th><th scope=col>Devis</th></tr></thead><tbody>'+
  m.establishments.map(cell).join("")+currentRows+'</tbody></table></div>'+
  (products?'<div class=vd-bank-security-notes><p><b>Trésorerie :</b> '+e(products.cash.label)+(products.cash.available?" Un dossier au comité peut demander une réserve ; elle ne vaut pas un accord.":" Le dossier avec réserve est accessible en mode réaliste.")+
  '</p><p><b>Actifs physiques :</b> '+e(products.physical.label)+(products.physical.available?" Une offre est visible en Redressement.":" Aucune offre de ce type actuellement.")+'</p></div>':"")+'</section>';
}
function vdBankPortalProviders(g,u){
 const refinance=u.refinance??{},multi=u.multiCredit??{},book=u.bankBook??[],balance=multi.breakdown??[];
 const refi=vdBankUnique(refinance.offers,q=>q.id+":"+q.term), loans=vdBankUnique(multi.offers,q=>q.id+":"+q.amount);
 const lenders=vdBankUnique([...book,...refi,...loans,...balance],x=>x.id);
 const num=n=>Number.isFinite(n)?money(n):"—", pct=n=>Number.isFinite(n)?unit(n*100,"%",2):"—";
 const detail=(key,title,body)=>body?`<details class=bank-refi-option data-live-details="${key}" ${typeof liveDisclosures!=="undefined"&&liveDisclosures.has(key)?"open":""}><summary>${title}</summary>${body}</details>`:"";
 const sheet=b=>{
  const id=b.id, active=id===u.bankActive, q=loans.filter(x=>x.id===id), r=refi.filter(x=>x.id===id), head=q[0], ref=r[0];
  const encours=balance.find(x=>x.id===id)?.amount??0;
  const hasPrivate=ref?.private===true||(!book.some(x=>x.id===id)&&!head);
  const a=u.credit??{}, offers=q.map(x=>`<section class=bank-refi-option><h4>${money(x.amount)} · ${x.term} mois${x.isMax?" · maximum actuel":""}</h4>
   ${row("Taux fixe et frais",pct(x.rate)+" · "+num(x.fee))}${row("Mensualité",num(x.payment))}${Number.isFinite(x.ratio)&&Number.isFinite(x.minimum)?row("Couverture estimée",unit(x.ratio,"×",2)+" · minimum "+unit(x.minimum,"×",2)):""}
   ${x.ok?button("multi-credit-review","Examiner le prêt",`data-k="${e(id)}" data-amount="${x.amount}"`,"ghost"):'<p class=meta>'+e(x.reason)+'</p>'}</section>`).join("");
  const refis=r.map(x=>`<section class=bank-refi-option><h4>${x.term} mois · ${pct(x.rate)} fixe</h4>${row("Frais et mensualité",num(x.fee)+" · "+num(x.payment)+"/mois")}
   ${row("Couverture requise",unit(x.neededRatio,"×",2))}${x.ok?button("bank-refi-review","Examiner le refinancement",`data-k="${e(id)}" data-term="${x.term}"`,"ghost"):'<p class=meta>'+e(x.reason)+'</p>'}</section>`).join("");
  return `<article class="tile vd-bank-offer" data-bank-offer="${e(id)}">
   <div class=label>${active?"BANQUE DU COMPTE":hasPrivate?"PRÊTEUR PRIVÉ":"BANQUE"}</div><h3>${e(b.name)}</h3>
   ${row("Encours actuel",num(encours))}
   ${active?row("Plafond de crédit du compte",num(u.limit))+row("Marge restante à la banque",num(a.limits?.bank))+row("Mobilisable maintenant",num(a.available))+row("Taux des tirages",pct(u.loanRate))+
    (a.status?.reason?'<p class=meta>'+e(a.status.label??"Financements suspendus.")+'</p>':"")+vdBankTabControl("credit","Ouvrir les tirages et dossiers",true):
    head?row("Plafond du prêteur",num(head.cap))+row("Marge restante au plafond",num(head.remaining))+row("Taux indicatif du prêt",pct(head.rate))+row("Couverture minimale exigée",unit(head.minimum,"×",2)):
    ref?row("Plafond de reprise",num(ref.cap))+row("Marge au plafond de reprise",num(Number.isFinite(ref.cap)?Math.max(0,ref.cap-ref.amount):null))+row("Taux fixe proposé",pct(ref.rate))+row("Réputation minimale",Number.isFinite(ref.minRep)?ref.minRep+"/100":"—"):
    "<p>Aucune offre chiffrée actuellement.</p>"}
   ${detail("bank-provider-loan-"+id,"Prêts : montants, frais et éligibilité",offers)}
   ${detail("bank-provider-refi-"+id,"Refinancement : taux, frais et conditions",refis)}
   ${!active&&!r.length&&book.some(x=>x.id===id)?button("bank-transfer-review","Examiner le transfert · 35 k€",`data-k="${e(id)}" ${u.bankSwitch?"":"disabled"}`,"ghost"):""}
  </article>`;
 };
 return vdBankComparison(g,u)+card("Détail des établissements et refinancements",'<p>La marge restante sous un plafond n’est pas un accord de prêt. Les frais, le taux et les conditions propres à chaque offre sont détaillés dans sa fiche.</p>'+
  (refi.length?row("Encours de la ligne à reprendre",num(refinance.amount))+row("Autres prêts conservés",num(refinance.fixed))+
   '<p>Un refinancement rembourse l’ancienne ligne ; il ne verse pas de liquidités au groupe. Une mensualité inclut aussi du capital : ne la compare pas aux seuls intérêts actuels.</p>':"")+
  (lenders.length?'<div class="vd-bank-provider-grid">'+lenders.map(sheet).join("")+'</div>':'<p>Aucun prêteur proposé.</p>'));
}
function openBankRefinance(id,term){
 const q=snapshot?.ui?.refinance?.offers.find(x=>x.id===id&&x.term===term);
 if(!q?.ok){toast(q?.reason??"Le devis n’est plus disponible.");return;}
 modal(`<p class=label>CONTRAT / REPRISE DE DETTE</p><h2>${e(q.name)} · examiner le devis</h2>
 <p>${q.transfer?"Le compte courant sera transféré. Les autorisations de tirage de l’ancienne banque ne suivent pas.":"Tu conserves la banque de ton compte courant."} Aucun versement à ton entreprise ; les autres prêts et leurs garanties restent en place.</p>
 ${row("Capital repris",money(q.amount))}${row("Taux fixe et durée",unit(q.rate*100,"%",2)+" · "+q.term+" mois")}${row("Mensualité · capital et intérêts",money(q.payment))}
 ${row("Intérêts sur toute la durée",money(q.interest))}${row("Frais débités à la signature",money(q.fee))}${row("Trésorerie minimale après frais · non bloquée",money(q.reserve))}
 ${row("Couverture estimée des échéances",unit(q.ratio,"×",2))}${row("Devis valable jusqu’à",caseMoment(q.until))}
 <p>Premier prélèvement dans 30 jours de jeu. Le refinancement ne réduit pas la dette au moment de la signature.</p><div class=group>${button("bank-refi-sign","Signer le refinancement",`data-k="${e(q.id)}" data-term="${q.term}" data-q="${e(q.quote)}"`,"primary")}${button("close","Annuler","","ghost")}</div>`);
}
function vdBankPortalHistory(u,title){
 return card(title,u.closing?.length?u.closing.slice(0,12).map(x=>row("Clôture du mois "+x.month,money(x.cash)+" disponibles · "+money(x.debt)+" à rembourser")).join(""):"<p>Le premier relevé sera disponible à la clôture du mois.</p>");
}
const termValue=v=>unit(v,"k€",3);
function vdTermBank(g,u){
 const terms=u.credit?.termBank;if(!terms)return "";
 const o=terms.offer,active=vdBankUnique(terms.loans,l=>l.id).filter(l=>l.balance>0);
 const ready=o?'<div id="vd-bank-term-offer-'+o.id+'" tabindex="-1">'+card("Offre de prêt à signer",
  row("Versement sur le compte",money(o.amount))+row("Durée et taux fixe",o.term+" mois · "+unit(o.rate*100,"%",2))+
  row("Mensualité du prêt",termValue(o.payment))+row("Offre valable jusqu’au",caseMoment(o.expires))+
  '<p>Aucune dette tant que tu n’as pas signé. Première échéance 30 jours simulés après signature.</p>'+
  (!o.canAccept?'<p class=warn>Le compte ne remplit plus les conditions de signature : vérifie la réserve, le plafond et les échéances impayées.</p>':"")+
  button("term-review","Examiner et signer",'data-id="'+o.id+'" '+(o.canAccept?"":"disabled"),"primary"))+"</div>":"";
 if(!active.length&&!ready)return "";
 const loans=active.map(l=>'<article class=tile><div class=label>PRÊT #'+l.id+'</div><h3>'+ (l.lateSince!=null?"Échéance impayée":l.refinanced?"Dette refinancée":"Prêt en cours")+'</h3>'+
  (l.lenderName?row("Prêteur",e(l.lenderName)):"")+row("Capital restant",money(l.balance))+row("Taux annuel de ce prêt",unit(l.rate*100,"%",2))+(l.refinanceFrom?row(Number.isSafeInteger(l.refinanceFrom.loanId)?"Ancien prêt nº "+l.refinanceFrom.loanId:"Ancienne ligne reprise",e(l.refinanceFrom.bank)+" · "+unit(l.refinanceFrom.annual*100,"%",2)):"")+row("Échéances réglées",l.paid+" / "+l.term)+
  row(l.lateSince!=null?"Impayé depuis":"Prochain prélèvement",caseMoment(l.lateSince??l.due))+
  row("Montant",termValue(l.next.total))+row("Part de capital",termValue(l.next.principal))+row("Part d’intérêts",termValue(l.next.interest))+
  (l.schedule?.length?button("term-schedule","Voir l’échéancier",`type="button" data-id="${e(l.id)}" aria-label="Voir l’échéancier du prêt nº ${e(l.id)}"`,"ghost"):"")+
  button("workspace-inspect","Inspecter le prêt",`type="button" data-k="loan" data-id="${e(l.id)}" aria-label="Inspecter le prêt nº ${e(l.id)}"`,"ghost")+
  (l.lateSince!=null?'<p class=warn>Approvisionne le compte : le prélèvement reprendra automatiquement. Aucun découvert forcé, pas de nouveau crédit en attendant.</p>':"")+'</article>').join("");
 return ready+(loans?card("Échéancier des prêts",'<div class=tiles>'+loans+"</div>","UN MOIS = 30 JOURS SIMULÉS"):"");
}
function termRepayLimits(g,u){
 const debt=u?.credit?.termBank?.legacy??0, cash=g?.cash??0, runway=u?.cashRunway?.horizons?.find(x=>x.days===30);
 const low=Number.isFinite(runway?.low)?Math.min(runway.low,runway.withProjects?.low??runway.low):null;
 const max=Math.max(0,Math.floor(Math.min(cash,debt)));
 return {debt,cash,low,max,prudent:low==null?0:Math.max(0,Math.min(max,Math.floor(low)))};
}
function openTermRepay(){
 const {game:g,ui:u}=snapshot??{},d=termRepayLimits(g,u);
 if(d.max<1){toast("Aucun remboursement de 1 k€ n’est possible avec cette caisse.");return;}
 modal(`<p class=label>FINANCEMENTS / TIRAGES HORS ÉCHÉANCIER</p><h2>Remboursement partiel</h2>
 <p>Ce paiement réduit le capital de tes tirages à la banque du compte. Il ne rembourse pas les prêts à mensualités.</p>
 ${row("Caisse libre",termValue(d.cash))}${row("Capital hors échéancier",termValue(d.debt))}
 ${row("Point bas prudent à J+30, avant paiement",d.low==null?"Non calculé":termValue(d.low))}
 <label for=vd-repay-amount>Montant à rembourser (k€)</label><div class=group><input type=number id=vd-repay-amount step=1 min=1 max="${d.max}" placeholder="Montant en k€">
 ${button("term-repay-max","Max sans creux négatif",'type="button"'+(d.prudent?"":" disabled"),"ghost")}</div>
 <p id=vd-repay-preview role=status>Choisis un montant. Aucun paiement maintenant.</p>
 <div class=group>${button("term-repay-confirm","Confirmer le remboursement",'type="button" disabled',"primary")}${button("close","Annuler",'type="button"',"ghost")}</div>`);
}
function updateTermRepay(){
 const input=$("vd-repay-amount");if(!input)return null;
 const {game:g,ui:u}=snapshot??{},d=termRepayLimits(g,u),n=Number(input.value), valid=Number.isSafeInteger(n)&&n>0&&n<=d.max;
 const btn=$("modal").querySelector('[data-a=term-repay-confirm]');
 if(btn)btn.disabled=!valid;
 $("vd-repay-preview").textContent=!valid?"Choisis un montant compris entre 1 et "+unit(d.max,"k€",0)+".":"Caisse juste après : "+termValue(d.cash-n)+(d.low==null?"":" · Point bas J+30 estimé après paiement : "+termValue(d.low-n))+". "+(d.low!=null&&n>d.low?"Attention : risque de manque à une échéance.":Number.isFinite(u?.loanRate)?"Intérêts mensuels évités (estimation) : "+termValue(n*u.loanRate/12)+".":"");
 return valid?n:null;
}
function openTermSchedule(id,at){
 const l=snapshot?.ui?.credit?.termBank?.loans.find(x=>x.id===id);
 if(!l?.schedule?.length){toast("Aucune échéance restante pour ce prêt.");return;}
 const total=l.schedule.reduce((sum,x)=>sum+x.total,0),interest=l.schedule.reduce((sum,x)=>sum+x.interest,0);
 modal(`<p class=label>FINANCEMENTS / PRÊT Nº ${e(id)}</p><h2>Échéancier du prêt nº ${e(id)}</h2>
 <p>${e(l.lenderName??"Établissement prêteur")} · ${e(unit(l.rate*100,"%",2))} annuel. ${l.lateSince!=null?"La première échéance est en retard. ":""}Projection à remboursement normal, sans nouvel engagement ni débit.</p>
 ${row("Capital restant",termValue(l.balance))}${row("Intérêts restants estimés",termValue(interest))}${row("Total restant à payer",termValue(total))}
 <div class=vd-term-schedule tabindex="0" aria-label="Tableau des échéances restantes"><table class=matrix>
 <thead><tr><th scope=col>Nº</th><th scope=col>Date</th><th scope=col>Capital</th><th scope=col>Intérêts</th><th scope=col>Total</th><th scope=col>Capital après paiement</th></tr></thead>
 <tbody>${l.schedule.map(x=>`<tr${x.at===at?' aria-current="date" class="vd-bank-due-highlight"':""}><th scope=row>${e(x.number)}</th><td>${e(caseMoment(x.at))}</td><td>${e(termValue(x.principal))}</td><td>${e(termValue(x.interest))}</td><td>${e(termValue(x.total))}</td><td>${e(termValue(x.remaining))}</td></tr>`).join("")}</tbody></table></div>
 <div class=group>${button("close","Fermer",'type="button"',"ghost")}</div>`);
 $("modal")?.querySelector(".vd-bank-due-highlight")?.scrollIntoView({block:"nearest"});
}
function openTermReview(id){
 const o=snapshot?.ui?.credit?.termBank?.offer;
 if(!o||o.id!==id||!o.canAccept)return;
 modal('<p class=label>CONTRAT / PRÊT À TAUX FIXE</p><h2>Signer le prêt #'+o.id+'</h2><p>Le capital est versé immédiatement sur ton compte. Il n’est pas affecté automatiquement à un chantier.</p>'+
  row("Capital du nouveau prêt",money(o.amount))+row("Mensualité",termValue(o.payment))+row("Durée",o.term+" mois simulés")+row("Taux annuel fixe",unit(o.rate*100,"%",2))+
  '<p>Les échéances sont prélevées tous les 30 jours simulés, à partir de la signature. La banque ne convertit pas tes anciens tirages en prêts à terme.</p><div class=group>'+
  button("term-sign","Signer et verser les fonds",'data-id="'+id+'"',"primary")+button("close","Annuler","","ghost")+'</div>');
}
const collateralK=n=>n==null?"—":Math.abs(n)<1?unit(n*1000,"€",2):unit(n,"k€",2);
const collateralUnits=(n,ticker)=>unit(n,ticker,8);
function vdCryptoCollateral(g,u){
 const desk=u.cryptoCollateral;if(!desk)return "";
 const issuer=desk.issuer;
 const riskLine=issuer?vdIssuerExplanation(issuer)+
  row("Plafond lié à l’entreprise",collateralK(issuer.lendingCeiling)+" · "+unit(issuer.ratio*100,"%",0)+" de sa valeur nette")+
  row("Marge restante sur ce plafond",collateralK(issuer.lendingRoom)):"";

 const activeLoans=desk.activeLoans??(desk.active?[desk.active]:[]);
 const running=activeLoans.map(active=>`<section class=vd-collateral-active><span class=label>GARANTIE ACTIVE · CONTRAT Nº ${active.id}</span>
 <h4>${collateralUnits(active.units,active.ticker)} bloqués</h4>
 <div class=vd-bank-metrics><div><span>Capital restant</span><strong>${collateralK(active.balance)}</strong></div>
 <div><span>Valeur au cours actuel</span><strong>${collateralK(active.value)}</strong></div>
 <div><span>Valeur retenue par la banque</span><strong>${collateralK(active.covered)}</strong></div></div>
 ${active.shortfall>.00001?`<p class=warn>Couverture insuffisante : écart de ${collateralK(active.shortfall)}. Les unités restent bloquées, sans vente automatique.</p>`:""}
 <p>Les échéances figurent dans l’échéancier bancaire. Le solde intégral libère la garantie.</p>
 ${button("crypto-collateral-pay-review","Solder et libérer la garantie",`type="button" data-id="${active.id}" ${g.cash<active.payoff?"disabled":""}`,"ghost")}
 ${g.cash<active.payoff?'<p class=meta>Trésorerie insuffisante pour solder maintenant.</p>':""}</section>`).join("");
 const items=vdBankUnique(desk.options,o=>o.ticker).map(o=>`<article><div class=vd-collateral-asset><strong>${e(o.label)}</strong><span class=chip>${e(o.ticker)}</span></div>
 ${row("Solde libre",collateralUnits(o.free,o.ticker))}
 ${row("Valeur de marché du solde libre",collateralK(o.grossFree))}
 ${o.bankReserved>0?row("Déposé à la banque · encore libre",collateralUnits(o.bankReserved,o.ticker))+row("Valeur de marché du dépôt",collateralK(o.bankMarket))+row("Base de crédit sur ce dépôt",collateralK(o.bankCovered)):""}
 ${o.pledged>0?row("Bloqué pour un prêt signé",collateralUnits(o.pledged,o.ticker)):""}
 ${row("Cours",o.price==null?"—":unit(o.price,"€",o.price<1?6:2))}
 ${row("Taux d’avance hors dépôt",o.share?unit(o.share*100,"%",0):"Non accepté")}
 ${o.bankReserved>0?row("Part valorisée des jetons déposés",unit(o.custodyShare*100,"%",0)):""}
 ${o.share?row("Crédit théorique avant plafond",collateralK(o.uncapped)):""}
 ${row("Nouveau crédit garanti",desk.blocker?"Indisponible":collateralK(o.max))}
 ${!desk.blocker&&o.max>=1?button("crypto-collateral-open","Simuler le crédit",`type="button" data-k="${e(o.ticker)}"`,"primary"):""}</article>`).join("");
 return `<section id=crypto-collateral class="card vd-collateral" aria-labelledby=crypto-collateral-title>
 <p class=label>FINANCEMENT / GARANTIE SUR PORTEFEUILLE</p><h2 id=crypto-collateral-title>Crédit garanti par tes cryptos</h2>
 <p>Emprunte sur ${desk.term} mois sans vendre tes jetons. Pour un nouveau contrat, les jetons libres sont pris au cours du jeu, sans malus de banque ni de garde. Plafond de 2 M€ pour le capital garanti restant au total. Les nouveaux crédits sont suspendus en cas d’impayé. Si le cours baisse, la couverture baisse, pas ta dette.</p>
 <section class=vd-collateral-active aria-label="Dépôt automatique des gains minés"><h3>Dépôt automatique ${desk.sweep?"activé":"désactivé"}</h3>
 <p>${desk.sweep?"Si tu gardes tes gains minés, les jetons admissibles sont déposés à la banque, au cours du jeu.":"Les prochains gains restent au portefeuille. Les dépôts déjà effectués ne changent pas."} Tu peux toujours vendre les jetons qui ne garantissent pas un prêt signé.</p>
 <p class=meta>Ni vente ni emprunt automatique. Tes anciens soldes ne sont pas déplacés ; les actifs non acceptés restent au portefeuille.</p>
 ${button("crypto-sweep-toggle",desk.sweep?"Arrêter le dépôt automatique":"Activer le dépôt automatique",`type="button" data-k="${desk.sweep?"off":"on"}"`,"ghost")}</section>
 ${riskLine}${running}${desk.blocker?`<p class=warn>${e(desk.blocker)}</p>`:""}
 <div class=vd-collateral-grid>${items}</div>
 <p class=meta>Minimum 1 k€. Le montant retenu est le plus bas entre les jetons libres, la capacité restante liée à l’entreprise et le plafond cumulé de la banque. Le cours peut baisser, la dette reste due. Le portefeuille de l’atelier est éligible ; les anciens conteneurs ne le sont pas.</p>
 ${button("pc-part","Voir mon portefeuille",'type="button" data-v="mining" data-k="wallet"',"ghost")}</section>`;
}
function openCryptoCollateral(ticker,q=null,amount=null){
 const desk=snapshot?.ui.cryptoCollateral,o=desk?.options.find(x=>x.ticker===ticker);
 if(!o||desk.blocker||o.max<1){toast("Aucun crédit garanti disponible pour ce solde.");return;}
 const priced=q?.ok?`<div class=vd-collateral-quote>${row("Capital versé",collateralK(q.amount))}
 ${row("Taux d’avance moyen du nantissement",unit(q.share*100,"%",2))}
 ${row("Unités bloquées",collateralUnits(q.units,q.ticker))}${row("Valeur au cours",collateralK(q.market))}
 ${row("Taux annuel fixe",unit(q.rate*100,"%",2))}${row("Mensualité sur "+q.term+" mois",collateralK(q.payment))}
 ${row("Intérêts totaux pour la banque",collateralK(q.interest))}
 <p>Première échéance dans 30 jours simulés. Tu ne peux pas vendre les unités bloquées avant le solde complet.</p>
 ${button("crypto-collateral-sign","Signer et recevoir les fonds",`type="button" data-k="${e(q.ticker)}" data-amount="${q.amount}" data-q="${e(q.token)}"`,"primary")}</div>`:q?`<p class=warn>${e(q.reason)}</p>`:"";
 modal(`<section class=mine-change-dialog><p class=label>NANTISSEMENT · ${e(ticker)}</p><h2>Simuler le crédit garanti</h2><p>Solde libre : ${collateralUnits(o.free,ticker)} · plafond calculé : ${collateralK(o.max)}.</p>
 <label for=crypto-collateral-amount>Montant à emprunter (k€)</label><div class=group>
 <input id=crypto-collateral-amount type=number value="${amount??q?.amount??1}" min=1 max="${o.max}" step=1 required>
 ${button("crypto-collateral-max","Max",`type="button" data-max="${o.max}"`,"ghost")}</div><div class=group>
 ${button("crypto-collateral-estimate","Obtenir le devis",`type="button" data-k="${e(ticker)}"`,"ghost")}</div>${priced}
 ${button("close","Annuler",'type="button"',"ghost")}</section>`);
}
function openCryptoCollateralPayoff(id){
 const desk=snapshot?.ui.cryptoCollateral;
 const loans=desk?.activeLoans??(desk?.active?[desk.active]:[]);
 const l=loans.find(l=>l.id===id);if(!l)return;
 modal(`<p class=label>REMBOURSEMENT ANTICIPÉ</p><h2>Solder le crédit garanti</h2><p>${collateralK(l.payoff)} seront débités, intérêts courus inclus. Tu récupéreras immédiatement l’usage de ${collateralUnits(l.units,l.ticker)}.</p><div class=group>
 ${button("crypto-collateral-pay","Confirmer le remboursement",`type="button" data-id="${l.id}" data-max="${l.payoff}"`,"primary")}${button("close","Annuler",'type="button"',"ghost")}</div>`);
}
function vdCreditStatus(g,u){
 const c=u.credit??{},w=c.status??{},m=u.multiCredit,b=c.basis;
 const overdue=(c.termBank?.loans??[]).filter(l=>l.balance>0&&l.lateSince!=null).sort((a,b)=>a.lateSince-b.lateSince);
 const hasArrears=!!c.termBank?.arrears, frozen=!!w.reason;
 const next=overdue[0], shortfall=next?Math.max(0,next.next.total-g.cash):0;
 const paused=hasArrears||frozen;
 const local=paused?"Tirage suspendu":c.available>=100?money(c.available):"Aucun tirage disponible";
 const count=m?.offers?.filter(q=>q.ok).length;
 const external=count==null?"Non évaluées":count?count+" offre"+(count>1?"s ouvertes":" ouverte"):"Aucune offre ouverte";
 const arrears=next?row("Impayé le plus ancien",e(next.lenderName??("Prêt #"+next.id))+" · "+money(next.next.total))+
  row("Échéance initiale",caseMoment(next.lateSince))+
  (shortfall>0?row("Somme à ajouter au compte pour cette échéance",money(shortfall)):"")+
  "<p>Approvisionne ton compte. L’échéance est prélevée automatiquement dès que le solde suffit.</p>":"";
 const review=frozen?'<p><strong>'+e(w.label)+'</strong></p>'+
  row("Premier réexamen",caseMoment(w.reviewAt)+(g.t>=w.reviewAt?" · délai écoulé":""))+
  (!w.cashOk?row("Trésorerie manquante pour atteindre le seuil",money(Math.max(0,w.minCash-g.cash))):"")+
  (w.minReputation&&!w.reputationOk?row("Réputation requise",w.minReputation+"/100"):"")+
  (!w.auditOk?"<p>Clôture le contrôle de conformité en cours.</p>":"")+
  '<p>Le paiement d’un impayé ne suffit pas à lever cette suspension. Les conditions doivent aussi être remplies au réexamen.</p>':"";
 return card("Disponibilité du crédit",'<div class="vd-bank-metrics"><div><span>Tranche mobilisable à la banque du compte</span><strong>'+local+
  '</strong></div><div><span>Nouveaux prêts ailleurs</span><strong>'+external+'</strong></div></div>'+
  arrears+review+(b?'<details class=bank-refi-option data-live-details="credit-basis" '+(typeof liveDisclosures!=="undefined"&&liveDisclosures.has("credit-basis")?"open":"")+'><summary>Comment la banque calcule mon plafond</summary>'+
  row("Valeur nette estimée du groupe",money(b.netValue))+
  row("Valeur des actifs et de la trésorerie avant dette",money(b.gross))+
  row("Crypto déjà bloquée · cours de campagne",money(b.pledgedMarket))+
  row("Capital déjà couvert par les garanties crypto",money(b.securedPrincipal))+
  row("Dette non couverte par ces garanties",money(b.unsecuredDebt))+
  row("Marge d’endettement du groupe · avant limites par banque",money(b.unsecuredRoom))+
  row("Intérêts estimés du prochain mois · tous prêteurs",money(b.interestPerMonth))+
  "<p>Le groupe n’a pas d’action cotée dans la campagne. La valorisation tient compte du parc, de la trésorerie et des participations aux cours de campagne. Les cryptos déjà nanties ne garantissent pas un second prêt.</p></details>":"")+"<p>Chaque banque réévalue les nouveaux prêts selon tes revenus et les mensualités de tous tes prêteurs. Une ligne disponible ne vaut pas accord ailleurs.</p>","POINT DE SITUATION");
}
function openMultiCredit(id,amount){
 const q=snapshot?.ui?.multiCredit?.offers.find(x=>x.id===id&&x.amount===amount);
 if(!q?.ok){toast(q?.reason??"Cette offre n’est plus disponible.");return;}
 const pending=marketPending();
 if(pending?.invalid){toast("Référence locale illisible. Aucun prêt signé.");return;}
 if(pending?.scope===snapshot?.game?.marketOrderScope){marketPendingModal(pending);return;}
 modal(`<p class=label>PRÊT / ÉTABLISSEMENT PARTENAIRE</p><h2>${e(q.name)} · examiner le prêt</h2><p>Ton compte courant ne change pas de banque. Tu reçois le montant du prêt après signature ; le débit des frais est enregistré séparément.</p>
 ${row("Capital versé",money(q.amount))}${row("Frais",money(q.fee))}${row("Taux annuel fixe",unit(q.rate*100,"%",2))}${row("Mensualité et durée",money(q.payment)+" · "+q.term+" mois")}${row("Intérêts totaux pour la banque",money(q.interest))}${row("Premier prélèvement","Dans 30 jours de jeu")}
 <div class=group>${button("market-order-confirm","Signer ce prêt",`data-k="externalCreditSign" data-lender="${e(q.id)}" data-amount="${q.amount}" data-q="${e(q.quote)}"`,"primary")}${button("close","Annuler","","ghost")}</div>`);
}
function atlasFinancePanel(g,u){
 const q=atlasFinanceRead(g.hq);if(!q)return "";
 const f=atlasSectorEstimate(q.point,q.k), cash=Number.isFinite(g.cash)?g.cash:null;
 const gap=cash===null?null:Math.max(0,Math.ceil(f.low-Math.max(0,cash)));
 const creditBlock=g.post?.creditBlock??u.credit?.status?.reason??null;
 return `<section class=card id="atlas-finance-study" tabindex="-1" aria-labelledby="atlas-finance-title">
 <p class=label>FINANCEMENT / PRÉ-ÉTUDE ATLAS</p><h3 id="atlas-finance-title">${e(f.title)} · ${e(q.label)}</h3>
 <p>${e(euCoordLabel(q.point.pt))} · Référence : <code>${e(q.id)}</code></p>
 ${row("Budget indicatif",money(f.low)+" à "+money(f.high))}
 ${row("Caisse du groupe",cash===null?"—":money(cash))}
 ${row("Écart au bas du budget, avant réserves",gap===null?"—":money(gap))}
 ${creditBlock?'<p role=status>'+e(creditBlock)+'</p>':""}
 <p>Pré-étude : aucun chantier, prêt, terrain ou permis n’est engagé. Les crédits ci-dessous concernent le groupe ; ils ne sont pas affectés automatiquement à ce projet.</p>
 <div class=group>${button("atlas-finance-back","Retour à l’étude",`data-study="${e(q.id)}"`,"primary")}${button("atlas-finance-close","Fermer le contexte","","ghost")}</div></section>`;
}
function vdBankCreditDeck(g,u){
 const c=u.credit??{},deposit=u.difficulty==="realistic";
 const enabled=deposit&&!u.funding&&g.t>=u.fundingAgain&&!c.status?.reason&&!c.termBank?.arrears&&!c.termBank?.offer&&c.room>=500&&g.cash>=40;
 const fileNote=!deposit?"Le dépôt d’un dossier auprès du comité est disponible en mode réaliste. Les tirages autorisés restent accessibles ci-dessous.":u.funding?"Un dossier est déjà en cours d’étude.":c.termBank?.offer?"Une offre attend ta signature.":c.status?.reason||c.termBank?.arrears?"Les nouveaux crédits sont suspendus.":g.t<u.fundingAgain?"Prochain dépôt possible dans "+remain(u.fundingAgain,g.t)+".":c.room<500?"La capacité d’emprunt est insuffisante pour un nouveau dossier.":g.cash<40?"Prévoyez 40 k€ pour les frais de dossier.":"Un accord ouvre une offre à signer. Les échéances du nouveau prêt sont ensuite prélevées automatiquement.";
 return `${atlasFinancePanel(g,u)}${vdTermDebtDesk(g,u)}${vdBankComparison(g,u)}${vdCreditStatus(g,u)}<div class="vd-bank-credit-options">
 ${card("Investissement à long terme",`<p>Crédit demandé au nom du groupe pour ses investissements. Il alimente la trésorerie après signature ; il ne valide ni ne finance automatiquement un chantier précis.</p><p class=meta>${e(fileNote)}</p><button class="btn primary" type=button data-credit-mode="file" data-credit-use="investment" data-credit-purpose="investment" ${enabled?"":"disabled"}>Demander un crédit d’investissement</button>`,"CRÉDIT DU GROUPE")}
 ${card("Financement d’un chantier",`<p>Pour financer une construction précise, ouvrez son dossier dans Projets. Le budget, les autorisations et les étapes restent rattachés à ce chantier.</p>${button("view","Ouvrir Projets",'data-v="projects"',"ghost")}`,"DOSSIER INDIVIDUEL")}
 </div>${vdBankTabControl("collateral","Explorer les garanties crypto")}${vdBankTabControl("providers","Comparer les établissements")}${vdTermBank(g,u)}${fundingCard(g,u)}`;
}
function vdRunwayChart(cash, horizons){
 if(horizons.length!==2)return "";
 const points=[cash,...horizons.flatMap(h=>[h.base,h.stress]),0],min=Math.min(...points),max=Math.max(...points);
 const y=v=>104-(v-min)/Math.max(1,max-min)*82, x=[28,120,405];
 const trace=k=>x.map((v,i)=>v+","+y(i?horizons[i-1][k]:cash).toFixed(1)).join(" ");
 return `<figure><svg viewBox="0 0 438 134" style="width:100%;max-height:175px" role="img" aria-label="Projection du solde de départ à J plus 7 et J plus 30 : scénario central et scénario prudent"><line x1="28" x2="405" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" opacity=".35"/><polyline points="${trace("base")}" fill="none" stroke="currentColor" stroke-width="3"/><polyline points="${trace("stress")}" fill="none" stroke="currentColor" opacity=".7" stroke-dasharray="6 4" stroke-width="3"/>
  <g fill="currentColor" font-size="13"><text x="22" y="125">J0</text><text x="104" y="125">J+7</text><text x="382" y="125">J+30</text></g></svg><figcaption class=meta>Trait plein : scénario central. Pointillés : scénario prudent.</figcaption></figure>`;
}
function vdOpenCompetition(g,u){
 const h=u.competitionThreat;
 return h&&Number.isFinite(h.at)&&h.at>g.t&&Number.isFinite(h.cost)&&h.cost>=0&&Number.isFinite(h.risk)&&h.risk>=0?h:null;
}
function vdCompetitionRisk(g,u,rows,clipped){
 const h=vdOpenCompetition(g,u);
 let losses=0,responses=0;
 for(const r of rows){
  if(r.at>g.t||r.flows||!Number.isFinite(r.amount)||r.amount>=0)continue;
  const label=String(r.label??"");
  if(label.startsWith("Perte après opération concurrente · "))losses-=r.amount;
  else if(/ · [\d.,]+ k€ débités\. Résultat à l’échéance\.$/.test(label))responses-=r.amount;
 }
 const active=h?'<p><strong>'+e(h.title)+' · '+e(h.name)+'</strong></p>'+
  row("Échéance",e(caseMoment(h.at)))+
  (h.defended?'<p>Réponse déjà payée. Aucun second débit n’est projeté.</p>':
   row("Coût de la réponse",money(h.cost))+row("Perte si tu ne réponds pas",money(h.risk))+
   row("Écart entre les deux",money(h.risk-h.cost))+
   (g.cash<h.cost?'<p class=warn>La caisse actuelle ne couvre pas le coût de la réponse.</p>':"")):
  '<p>Aucune offensive ouverte à cet instant.</p>';
 const overview='<p class=meta>La prévision de base couvre les engagements connus. Les prochaines offensives non annoncées et les pertes liées à une centrale laissée à l’arrêt ne sont pas chiffrées.</p>';
 const history=losses||responses?row("Pertes concurrentes débitées",money(losses))+
  row("Réponses déjà payées",money(responses))+'<p class=meta>Historique '+(clipped?'glissant du relevé':'disponible dans le relevé')+' uniquement. Ces sorties sont déjà comptées dans la caisse.</p>':"";
 return card("Risques de concurrence",active+history+overview+(h?button("view","Voir dans Conduite",'data-v="ops"',"ghost"):""),"TRÉSORERIE · ALÉAS");
}
function vdCashRunway(g,u){
 const q=u.cashRunway;if(!q)return "";
 const exact=n=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",minimumFractionDigits:0,maximumFractionDigits:2}).format(n*1000);
 const date=t=>t==null?"—":caseMoment(t);
 const route=x=>{
  if(!x)return "";
  const config={loan:["market","credit","loan"],hq:["market","property","hq"],check:["plant","","asset"],sale:["fuels","depot",""],reserve:["projects","files","project"]}[x.part];
  if(!config)return "";
  const [v,k,kind]=config;
  return button("workspace-inspector-route","Voir l’opération",`type="button" data-v="${v}" data-k="${k}" data-kind="${kind}" data-id="${e(x.id??"")}" aria-label="Voir : ${e(x.label)}"`,"ghost");
 };
 const describe=h=>h.lowCause?"Après « "+e(h.lowCause.label)+" » ("+exact(h.lowCause.amount)+").":
  h.lowAt===q.asOf?"Le point bas est le solde d’ouverture.":"Le rythme d’exploitation creuse le solde jusqu’à ce point ; aucun débit ponctuel ne le déclenche.";
 const risk=q.horizons[1],withProjects=risk?.withProjects,threat=vdOpenCompetition(g,u);
 const low=h=>h?.lowAt!=null?'<div class=tile><h3>Point bas à J+30 · '+(h===withProjects?"avec projets au comptant":"engagements fermes")+'</h4>'+
  row("Caisse projetée au point bas",exact(h.low))+row("Date simulée",date(h.lowAt))+
  '<p>'+describe(h)+'</p>'+route(h.lowCause)+
  (h.firstRisk!=null?'<p class=warn>Premier manque de liquidités : '+date(h.firstRisk)+'.</p>':"")+'</div>':"";
 const summary=q.horizons.map(h=>`<article class=tile><h3>À ${h.days} jours simulés</h3>
  ${row("À payer · engagements fermes",money(h.charges))}
  ${row("Capital et intérêts sur ces échéances",money(h.principal)+" de capital · "+money(h.interest)+" d’intérêts")}
  ${row("Créances datées en attente de règlement",money(h.receivables))}
  ${row("Solde si le rythme se maintient",money(h.base))}
  ${row("Solde prudent · engagements connus",money(h.stress))}
  ${threat&&!threat.defended&&threat.at<=g.t+h.days*288?row("Solde prudent avec réponse",money(h.stress-threat.cost))+row("Solde prudent sans réponse",money(h.stress-threat.risk)):""}
  ${h.withProjects?.countReserved||h.withProjects?.countSkipped?row("Prudent avec réservations au comptant",money(h.withProjects.stress)): ""}</article>`).join("");
 const details=q.events.map(x=>'<div class=bank-refi-option>'+
  row(e(x.label),(x.amount>0?"Sortie prévue · ":"Entrée attendue · ")+exact(Math.abs(x.amount))+" · "+(x.originalAt<g.t?"En retard depuis "+date(x.originalAt):date(x.at)))+
  (Number.isFinite(x.after)?row("Solde prudent après l’opération · sans projet",exact(x.after)):"")+
  (x.part==="loan"?'<p class=meta>'+exact(x.principal)+' de capital · '+exact(x.interest)+' d’intérêts</p>':x.part==="hq"?'<p class=meta>'+exact(x.fee??0)+' de frais de différé inclus</p>':"")+route(x)+"</div>").join("");
 const projects=q.projectTotal>0?"<h4>Projets à financer, non déduits des engagements fermes</h4>"+
  row("Montant total restant",money(q.projectTotal))+q.projects.map(x=>row(e(x.name),money(x.remaining)+(x.pendingAid?" · aide en instruction":x.automatic&&x.due!=null?" · réservation possible le "+date(x.due):" · décision à prendre"))).join("")+
  (withProjects?.countReserved||withProjects?.countSkipped?'<p class=meta>Dans la variante prudente : '+money(withProjects.reserved)+" réservés sur "+withProjects.countReserved+" dossier(s), "+withProjects.countSkipped+" sans fonds suffisants à la date prévue.</p>":"")+
  "<p class=meta>La variante ne réserve que le montant restant des dossiers au comptant datés et sans aide en instruction, si la caisse projetée le permet. Aucun nouveau crédit, aide ou prime non acquise n’est supposé.</p>"+
  button("view","Ouvrir Projets",'data-v="projects"',"ghost"):"";
 return card("Carnet d’engagements",'<div class="vd-bank-metrics"><div><span>Disponible en caisse</span><strong>'+money(g.cash)+
  '</strong></div><div><span>Déjà réservé sur les chantiers ouverts</span><strong>'+money(q.reserved)+'</strong></div><div><span>Tirage possible, hors caisse</span><strong>'+money(u.credit?.available??0)+
  '</strong></div><div><span>Valeur nette estimée</span><strong>'+(Number.isFinite(g.worth)?money(g.worth):"—")+'</strong></div></div>'+
  '<p>Les fonds déjà réservés ont quitté la trésorerie. Ils ne sont pas déduits une deuxième fois. Les encaissements et paiements effectués restent dans le relevé.</p>'+
  '<p>Flux répétés : '+money(q.daily)+' par jour'+
  (q.basis==="ledger"?" d’après "+q.hours+" heures complètes de relevé.":" au rythme du dernier relevé instantané, faute d’historique suffisant.")+
  ' Les échéances de prêt, le solde immobilier et les contrôles déjà prévus sont déduits.</p>'+
  '<div class=tiles>'+low(risk)+(withProjects?.countReserved?low(withProjects):"")+'</div>'+
  (risk?.firstRisk!=null?'<p class=warn>Scénario prudent : risque de manque de liquidités dès '+date(risk.firstRisk)+'.</p>':"")+
  vdRunwayChart(g.cash,q.horizons)+'<div class=tiles>'+summary+'</div>'+
  '<details class=bank-refi-option data-live-details="bank-runway" '+(typeof liveDisclosures!=="undefined"&&liveDisclosures.has("bank-runway")?"open":"")+'><summary>Voir les dates et les engagements</summary>'+
  (details||"<p>Aucune échéance identifiée dans les 30 prochains jours.</p>")+(q.count>q.events.length?"<p>Les totaux incluent les autres opérations non affichées.</p>":"")+projects+
  "<p>Scénario prudent : recettes nettes 25 % plus faibles ou pertes 25 % plus élevées. Hors nouveaux achats, aléas de marché et incidents imprévus. Un solde négatif indique un besoin de financement, pas un découvert autorisé.</p></details>","PRÉVISION DE TRÉSORERIE · 7 ET 30 JOURS");
}
const vdTakeoverRights={
 veto:"Tu diriges le groupe. L’État peut refuser les opérations stratégiques qui menacent la caisse.",
 direction:"L’État décide des grands projets, des cessions stratégiques et des nouveaux emprunts. Tu gères l’exploitation.",
 administration:"L’État contrôle aussi les nouveaux chantiers, même ordinaires, et bloque les distributions privées. Tu gères l’exploitation."
};
function vdRescueFollowup(g,d){
 const s=d.signed,f=d.followup;
 if(!s)return "";
 const label={public:"État · apport en capital",equity:"Investisseur privé · apport en capital",secured:"Investisseur privé · prêt garanti"}[s.kind]??"Financement";
 const authority={owner:"Tu gardes la direction.",veto:"L’État peut bloquer une opération stratégique qui met la caisse en danger.",
  direction:"L’État décide des engagements majeurs.",administration:"L’État contrôle les chantiers et les engagements majeurs."};
 const controls=f?authority[f.governance]??"":"";
 const advice=f&&f.gapK>0?"Avant de lancer un nouveau chantier, ouvre la prévision et vérifie quelle échéance fait repasser la caisse sous le coussin prévu.":f?"Ouvre le relevé pour vérifier l’apport, puis reprends le chantier ou l’exploitation à ton rythme.":"Ouvre le relevé pour vérifier l’apport.";
 const review=f?.review?.at!=null?
  row("Bilan J+7 effectué",caseMoment(f.review.at))+row("Marge manquante au moment du bilan",money(f.review.shortfallK)):
  f?.reviewAt!=null?row("Premier bilan de suivi",caseMoment(f.reviewAt)):"";
 const term=s.kind==="equity"?"Priorité sur les dividendes uniquement si l’entreprise peut en distribuer.":
  s.kind==="secured"?"L’ouvrage #"+s.securityId+" garantit le prêt jusqu’au remboursement.":"Aucun nouveau prêt : l’apport entre au capital.";
 return '<section class="tile" id="vd-rescue-followup"><p class=label>ACCORD SIGNÉ · SUIVI</p><h3>'+e(label)+'</h3>'+
   row("Apport effectivement crédité",money(s.amount/1000))+row("Capital du partenaire",unit(s.shareBps/100,"%",2))+
   (f?.governance==="owner"?row("Ton capital restant",unit((10000-s.shareBps)/100,"%",2)):"")+
   (f?.cashBeforeK!=null&&f?.cashAfterK!=null?row("Caisse avant → après le versement",money(f.cashBeforeK)+" → "+money(f.cashAfterK)):"")+
   (f?row("Caisse maintenant",money(f.cashNowK))+
      row("Effet de l’accord sur la dette",f.debtChangeK?money(f.debtChangeK)+" de dette supplémentaire":"Aucune dette effacée ni ajoutée")+
      row("Dette restant à payer",money(f.debtNowK))+
      row("Point bas prévu à J+7",money(f.lowestNext7K))+"<p>"+(f.gapK>0?"Il manque "+money(f.gapK)+" pour maintenir la réserve prévue.":"La réserve prévue est couverte.")+"</p>":"")+
   '<p>'+e(controls+" "+term)+'</p>'+review+
   (s.kind==="equity"&&f?.preferenceAt!=null?row("Prochain examen du dividende",caseMoment(f.preferenceAt)):"")+
   (s.kind==="secured"&&f?.maturityAt!=null?row("Échéance du prêt",caseMoment(f.maturityAt)):"")+
   '<p><strong>À faire ensuite :</strong> '+e(advice)+'</p><div class=group>'+
   vdBankTabControl("statement","Voir le versement et les échéances",true)+
   button("view","Revoir les chantiers",'data-v="projects"',"ghost")+'</div></section>';
}
function vdRescueLabel(q){
 if(q.shareBps===10000)return q.kind==="public"?"État · rachat intégral du capital":"Investisseur privé · rachat intégral du capital";
 return q.kind==="public"?"État · recapitalisation":q.kind==="equity"?"Investisseur privé · fonds propres":"Investisseur privé · prêt garanti";
}
function vdRescueOrderTerms(g,q){
 const transfer=q.amount/1000, retained=(10000-q.shareBps)/100;
 return row("Caisse avant",money(g.cash))+row("Apport versé",money(transfer))+row("Caisse après",money(g.cash+transfer))+
  row("Capital cédé",unit(q.shareBps/100,"%",2))+row("Capital conservé",unit(retained,"%",2))+
  (q.kind==="secured"?row("Dette supplémentaire",money(transfer))+row("Taux annuel",unit(q.annualBps/100,"%",2)):
   "<p>Aucune dette effacée par cette offre.</p>")+
  (retained===0?'<p class="warn"><strong>Tu cèdes la totalité du capital.</strong> Compare les options de redressement avant de signer.</p>':"");
}
function vdCapitalHolding(h){
 return row("Ta part",unit(h.founderBps/100,"%",2))+row("État",unit(h.stateBps/100,"%",2))+row("Autres investisseurs",unit(h.privateBps/100,"%",2));
}
function vdCapitalQuoteDialog(c){
 const d=c.draft;if(!d)return "";
 return '<p class=label>CAPITAL / DÉCOMPTE FERME</p><h2>'+e(d.label)+'</h2><p>La société rachète ces actions et les annule. Le capital restant est recalculé : aucune action ne t’est attribuée gratuitement par ce rachat.</p>'+
  row("Titres annulés (% du capital actuel)",unit(d.quantityBps/100,"%",2))+row("Prix",money(d.priceEUR/1000))+row("Frais",money(d.feeEUR/1000))+
  row("Total débité",money(d.totalEUR/1000))+row("Validité",caseMoment(d.expires))+row("Réserve à préserver après rachat",money(c.buffer/1000))+
  '<h3>Capital après annulation</h3>'+vdCapitalHolding(d.after)+'<p>La dette ne change pas. Aucun prêt n’est demandé.</p>'+
  (d.reason?'<p class=warn>'+e(d.reason)+'</p>':button("capital-sign","Confirmer le rachat · "+money(d.totalEUR/1000),`data-quote="${e(d.token)}"`,"danger"))+
  button("close","Ne pas signer","","ghost");
}
function vdCapitalRecovery(c){
 if(!c)return "";
 const h=c.holding,heading=h.full?"Capital intégralement repris":h.majority?"Majorité retrouvée":"Reprendre la main";
 const diagnosis=c.checks.map(x=>'<li><strong>'+(x.ok?"Validé : ":"À corriger : ")+e(x.label)+'</strong>'+(x.detail?' · '+e(x.detail):"")+'</li>').join("");
 const step=(key,label,why)=>why?'<p class=meta>'+e(why)+'</p>':button("capital-review",label,`data-k="${key}"`,"primary");
 const opts=c.choices.map(x=>'<article class=tile><h4>'+e(x.label)+'</h4>'+
  row("Capital fondateur après l’opération",unit(x.after.founderBps/100,"%",2))+row("Prix estimé, frais compris",money(x.totalEUR/1000))+
  (x.reason?'<p class=warn>'+e(x.reason)+'</p>':button("capital-quote","Demander un devis",`data-k="${x.id}"`,"primary"))+'</article>').join("");
 const history=c.history.length?'<details data-menu-key="capital-recovery-history"><summary>Historique des rachats</summary><ul>'+
  c.history.slice().reverse().map(x=>'<li>'+e(caseMoment(x.at))+' · '+money(x.totalEUR/1000)+' versés · part fondatrice : '+unit(x.founderBps/100,"%",2)+'</li>').join("")+'</ul></details>':"";
 return '<section class=card id=vd-capital-recovery><div class=label>REDRESSEMENT / SORTIE DU CAPITAL</div><h3>'+e(heading)+'</h3>'+
  vdCapitalHolding(h)+(h.full?'<p>Tu détiens 100 % du capital modélisé. Les dettes éventuelles restent dues.</p>':
  '<h4>Conditions pour négocier</h4><ul>'+diagnosis+'</ul>'+
  row("Jours de jeu stables consécutifs",unit(c.streak,"jours",0))+row("Réserve de continuité",money(c.buffer/1000))+
  row("Point bas à 7 jours",money(c.low7/1000))+row("Point bas à 30 jours",money(c.low30/1000))+
  (c.overdue>0?row("Impayés recensés",money(c.overdue/1000)):"")+
  '<div class=group>'+vdBankTabControl("statement","Ouvrir le relevé et la prévision",true)+vdBankTabControl("credit","Voir les échéances de prêt",false)+button("view","Vérifier l’exploitation",'data-v="ops"',"ghost")+'</div>'+
  (h.stateBps&&["direction","administration"].includes(c.rights)?'<h4>1. Retrouver la gestion courante</h4><p>Après 7 jours stables, l’État peut rendre la gestion courante sans modifier le capital. Il garde son veto stratégique.</p>'+step("restore","Demander le réexamen de la gestion",c.governanceReason):"")+
  (!h.founderBps?'<h4>Pacte de relance si tu ne détiens plus de parts</h4><p>Après 30 jours stables, ce pacte fictif peut te rendre une première tranche de 5 % pour amorcer un rachat.</p>'+step("mandate","Examiner le pacte de relance",c.mandateReason):"")+
  '<h4>Racheter le capital par étapes</h4><p>Après 14 jours stables, la société peut racheter et annuler des actions sous réserve de trésorerie. Retrouver la majorité lève la tutelle de ce plan ; ce n’est pas détenir 100 %.</p>'+
  (c.draft?button("capital-show-draft","Rouvrir le devis en cours","","primary"):"")+
  '<div class=tiles>'+opts+'</div>')+history+'</section>';
}
function vdRescuePanel(g,d){
 if(!d)return "";
 const phases={alert:"Alerte de trésorerie : délai de régularisation",workout:"Redressement : dernière période avant audience",hearing:"Audience : choisis la suite",supervision:"Exploitation sous tutelle de l’État",released:"Tutelle levée"};
 const phase=phases[d.phase];
 const notes=d.phase==="hearing"?"La campagne est en pause. Aucun actif n’est vendu et aucune dette n’est effacée automatiquement.":
  d.phase==="supervision"?"L’entretien courant et les obligations déjà signées restent possibles. Les droits de l’État dépendent de l’accord choisi.":d.signed?"L’accord est actif. Voici son effet et le prochain contrôle.":"Les propositions ne déplacent ni argent ni parts avant ta confirmation.";
 const offers=(d.offers??[]).map(q=>{
  const label=vdRescueLabel(q);
  const terms=q.kind==="public"?"Veto sur les décisions stratégiques.":q.kind==="equity"?"Priorité sur les dividendes distribuables, sans versement garanti.":"Actif #"+q.securityId+" immobilisé jusqu’au remboursement ; prêt à 180 jours.";
  return '<article class=tile><h4>'+label+'</h4>'+row("Apport proposé",money(q.amount/1000))+
   row("Participation cédée",unit(q.shareBps/100,"%",2))+
   (q.shareBps===10000?'<p class="warn">Aucune part conservée. La dette reste due.</p>':"")+'<p>'+e(terms)+'</p>'+
   button("rescue-review","Examiner l’offre",'data-k="'+e(q.id)+'"',"ghost")+'</article>';
 }).join("");
 const deadline=d.record?.reviewAt??null;
 const takes=(d.takeovers??[]).map(q=>'<article class=tile><h4>'+e(q.label)+'</h4>'+
  row("Dette effacée",money(q.waivedEUR/1000))+row("Dette restant à payer",money(q.remainingEUR/1000))+
  row("Apport en caisse, sans nouveau prêt",money(q.cashEUR/1000))+row("Capital de l’État",unit(q.shareBps/100,"%",2))+
  '<p>'+e(vdTakeoverRights[q.governance])+'</p>'+button("rescue-hearing-review","Examiner ce scénario",'data-k="rescueSupervise" data-quote="'+e(q.key)+'"',"primary")+'</article>').join("");
 const choices=(takes?'<div class=tiles>'+takes+'</div>':"")+(d.phase==="hearing"?'<div class=group>'+
  button("rescue-hearing-review","Nouvelle partie · conserver l’archive",'data-k="rescueRestart"',"ghost")+
  (d.record?.voluntary?button("rescue-request-review","Retirer ma demande",'data-k="withdraw"',"ghost"):"")+'</div>':"");
 const state=d.record?.stateControl?row("Régime signé",e(d.record.label))+
  row("Capital de l’État",unit(d.record.stateShareBps/100,"%",2))+
  row("Dette effacée au décompte",money(d.record.waivedEUR/1000))+
  '<p>'+e(vdTakeoverRights[d.record.governance]??"")+'</p>':"";
 const request=d.request?.allowed?'<section class=tile><h4>Si le crédit est bloqué</h4><p>Tu peux demander une audience sans attendre un impayé. Tu compareras les offres de l’État avant toute décision. La demande peut être retirée sans frais.</p>'+
  button("rescue-request-review","Demander une procédure de redressement",'data-k="request"',"primary")+'</section>':
  (!phase&&d.request?.reason?'<p class=meta>'+e(d.request.reason)+'</p>':"");
 const signed=vdRescueFollowup(g,d);
 const archive=(d.archives??[]).map(a=>button("rescue-archive","Télécharger la campagne archivée nº "+a.id,'data-id="'+a.id+'"',"ghost")).join("");
 return '<div id="vd-rescue-panel">'+card("Redressement et continuité",'<p><strong>'+e(phase??(d.signed?"Plan après sauvetage":"Propositions de sauvetage"))+'</strong></p><p>'+e(notes)+'</p>'+
  (deadline!==null?row("Réexamen",caseMoment(deadline)):"")+request+signed+state+vdCapitalRecovery(d.recovery)+choices+(offers?'<div class=tiles>'+offers+'</div>':"")+archive)+"</div>";
}
function vdBankPatrimony(d){
 if(!d)return `<section id="vd-bank-patrimony"><h3>Bilan patrimonial consolidé</h3><p>Valorisation serveur en cours de chargement.</p></section>`;
 const {assets:a,liabilities:l,ratios:r}=d;
 const fmt=(n,digits=2)=>Number.isFinite(n)?n.toLocaleString("fr-FR",{maximumFractionDigits:digits}):"—";
 const eur=n=>Number.isFinite(n)?vdStatementFormat.format(n):"Non disponible";
 const line=(id,title,value)=>`<div class="vd-patrimony-line" data-patrimony-line="${id}"><dt>${title}</dt><dd>${value}</dd></div>`;
 const stat=(id,title,value)=>`<div data-patrimony-line="${id}"><span>${title}</span><strong>${value}</strong></div>`;
 const fixed=a.fixedLines.map(x=>row(e(x.label)+(x.estimated?" · estimation":""),eur(x.netEUR)+" / "+eur(x.grossEUR)+(x.years?" · "+x.years+" ans":""))).join("");
 const work=a.workLines.map(x=>row(e(x.label),eur(x.amountEUR))).join("");
 const stock=a.stockLines.map(x=>row(e(x.label)+" · "+e(x.unit),eur(x.valueEUR)+" · aval "+fmt(x.downstreamQuantity,4)+", amont produit "+fmt(x.upstreamProductQuantity,4)+", brut "+fmt(x.upstreamRawQuantity,4))).join("");
 return `<section id="vd-bank-patrimony" class="vd-bank-patrimony" aria-labelledby="vd-bank-patrimony-title">
 <h3 id="vd-bank-patrimony-title">Bilan patrimonial consolidé</h3>
 <p class="meta">Valorisation de la campagne au ${e(caseMoment(d.at))}. Les crédits non tirés ne font pas partie du bilan.</p>
 <div class="vd-bank-metrics vd-patrimony-metrics">
 ${stat("netAssets","Actif net (capitaux propres)",eur(r.netAssets))}
 ${stat("netDebtToAssets","Dette nette / actif",r.netDebtToAssets==null?"Non disponible":fmt(r.netDebtToAssets)+" %")}
 ${stat("monthlyDebtService","Service de la dette · J+30",eur(r.monthlyDebtService))}
 ${stat("interestCoverage","Couverture des intérêts",r.interestCoverage==null?"Non disponible":fmt(r.interestCoverage)+" ×")}
 </div>
 <div class="vd-bank-due-grid"><article><h4>Actifs</h4><dl>
 ${line("cash","Trésorerie disponible",eur(a.cash))}
 ${line("cashRestricted","Trésorerie affectée ou bloquée",eur(a.cashRestricted))}
 ${line("wasteReserve","Dont fonds déchets cantonnés",eur(a.wasteReserve??0))}
 ${line("biomassValue","Biomasse en stock",eur(a.biomassValue??0))}
 ${line("whiteValue","H₂ natif · stock séparé",eur(a.whiteValue??0))}
 ${line("tokenValue","Jetons ZK / DePIN · valeur indicative",eur(a.tokenValue??0))}
 ${line("forwardMargin","Dont marge initiale des contrats à terme",eur(a.forwardMargin??0))}
 ${line("forwardAsset","Contrats à terme · valeur latente positive",eur(a.forwardAsset??0))}
 ${line("fixed","Ouvrages et infrastructures · VNC",eur(a.fixed))}
 ${line("work","Travaux et avances immobilisés",eur(a.work))}
 ${line("stock","Stocks valorisés · amont et aval",eur(a.stock))}
 ${line("crypto","Portefeuille crypto · cours actuel",eur(a.crypto))}
 ${line("receivables","Créances sur livraisons",eur(a.receivables))}
 ${line("totalAssets","Total des actifs","<strong>"+eur(a.total)+"</strong>")}
 </dl></article><article><h4>Passifs et garanties</h4><dl>
 ${line("bankLoans","Encours des prêts bancaires",eur(l.bankLoans))}
 ${line("drawnCredit","Ligne de crédit tirée",eur(l.drawnCredit))}
 ${line("rescueDebt","Prêts de secours / relais",eur(l.rescueDebt))}
 ${line("overdraft","Découvert de trésorerie",eur(l.overdraft))}
 ${line("otherPayables","Autres sommes dues",eur(l.hqPayable+l.hrPayable))}
 ${line("wasteProvision","Provision déchets de fission",eur(l.wasteProvision??0))}
 ${line("forwardLiability","Contrats à terme · valeur latente négative",eur(l.forwardLiability??0))}
 ${line("totalLiabilities","Total des passifs","<strong>"+eur(l.total)+"</strong>")}
 ${line("blockedCash","Cautions bloquées en numéraire",eur(l.blockedCash))}
 ${line("blockedCrypto","Garanties en crypto bloquées",eur(l.blockedCrypto))}
 </dl><p class="meta">Les garanties restent à l’actif et sont rappelées ici pour mémoire, sans les déduire deux fois.</p></article></div>
 ${d.forwards?.open||d.forwards?.realizedEUR?'<p class="meta">Marché à terme : '+e(d.forwards.open)+' position(s) ouverte(s), juste valeur nette '+eur(d.forwards.markEUR)+', résultat déjà réglé en caisse '+eur(d.forwards.realizedEUR)+'. La marge est comprise dans la trésorerie bloquée. Aucun double comptage.</p>':""}
 ${a.fission?.obligationCents?'<p class="meta">Provision déchets : charge patrimoniale non décaissée, réserve cantonnée séparée. Besoin non financé '+eur(a.fission.unfundedCents/100)+'.</p>':""}
 <details><summary>Comprendre les ratios et les valorisations</summary>
 <p class="meta">Dette nette : ${eur(r.netDebt)} (dettes financières moins trésorerie disponible). Service J+30 : prêts ${eur(r.termDue)}, secours et relais ${eur(r.otherDue)}, intérêts estimés sur ligne tirée ${eur(r.lineInterest)}.</p>
 <p class="meta">Couverture : marge d’exploitation divisée par les intérêts prélevés sur les 168 dernières heures simulées complètes. ${r.coverageComplete?`Marge ${eur(r.marginEUR)} ; intérêts ${eur(r.interestEUR)}.`:`Historique incomplet (${r.coverageHours}/168 heures), ratio non calculé.`}</p>
 <p class="meta">VNC : coût d’acquisition net d’amortissement linéaire estimé dans le jeu. Les ouvrages sans coût connu ne sont pas inventés. ${a.unpriced.length?e(a.unpriced.length+" poste(s) sans coût connu ; "):""}${a.unpricedCrypto?e(a.unpricedCrypto+" actif(s) crypto non coté(s)."):""}</p>
 ${fixed?"<h4>Ouvrages · valeur nette / valeur brute</h4>"+fixed:""}
 ${work?"<h4>Travaux et avances</h4>"+work:""}
 ${a.equityMemo?.length?'<h4>Participations · hors total consolidé</h4><p class=meta>Valeur des titres au rachat et blocs au dernier cours. Les actifs et dettes des filiales ne sont pas consolidés ici.</p>'+
 a.equityMemo.map(x=>row(e(x.name)+" · "+unit(x.share,"%"),eur(x.bookValue+x.listedBlocks))).join(""):""}
 ${stock?"<h4>Stocks par filière</h4>"+stock:""}
 </details></section>`;
}
function vdBankPortalOverview(g,u){
 const c=u.credit??{},term=c.termBank, q=u.cashRunway, seven=q?.horizons?.find(h=>h.days===7), thirty=q?.horizons?.find(h=>h.days===30);
 const val=n=>Number.isFinite(n)?money(n):"—";
 const alerts=[];
 if(term?.arrears)alerts.push(["Une échéance de prêt est impayée.","credit","Voir l’échéance"]);
 if(c.status?.reason)alerts.push([c.status.label??"Les nouveaux financements sont suspendus.","credit","Voir le motif"]);
 if(thirty?.firstRisk!=null)alerts.push(["Risque de manque de liquidités dès "+caseMoment(thirty.firstRisk)+" (scénario prudent).","statement","Voir la projection"]);
 if(u.propertyBill?.overdue)alerts.push(["Un solde immobilier est en retard.","property","Vérifier le solde"]);
 if(u.bankAudit)alerts.push(["Un dossier de conformité est à traiter.","compliance","Voir les pièces"]);
 if(term?.offer)alerts.push(["Une offre de prêt attend ta décision.","credit","Examiner l’offre"]);
 if(u.bankEvent)alerts.push(["Un courrier de l’agence attend ta réponse.","inbox","Lire le courrier"]);
 if(u.funding&&!term?.offer)alerts.push(["Un dossier de financement est en instruction.","credit","Suivre le dossier"]);
 const metrics=[["Caisse libre",val(g.cash)],["Cash réservé",val(q?.reserved)],["Créances datées · J+30",val(thirty?.receivables)],["Crédit mobilisable",val(c.available)],["Dettes à échéance · J+30",val(thirty?thirty.principal+thirty.interest:null)]];
 const due=h=>h?row("À payer · engagements fermes",val(h.charges))+row("Entrées attendues",val(h.receivables))+row("Caisse projetée · prudent",val(h.stress)):"<p>Prévision indisponible.</p>";
 return `<div class="vd-bank-overview"><div class="vd-bank-metrics vd-bank-five">${metrics.map(([label,value])=>`<div><span>${label}</span><strong>${value}</strong></div>`).join("")}</div>
 <p class=meta>Le crédit mobilisable n’est pas en caisse. Les sommes déjà réservées ne seront pas déduites deux fois.</p>
 ${vdBankPatrimony(u.patrimony)}
 ${vdCashReadout(g,u.bankStatement)}
 ${card("Dossiers et alertes",alerts.length?'<ul class=vd-bank-alerts>'+alerts.map(([note,key,label])=>'<li><span>'+e(note)+'</span>'+vdBankTabControl(key,label)+'</li>').join("")+'</ul>':"<p>Aucune action urgente signalée.</p>")}
 ${card("Échéances et liquidités",'<div class=vd-bank-due-grid><article><h3>J+7</h3>'+due(seven)+'</article><article><h3>J+30</h3>'+due(thirty)+'</article></div>'+vdBankTabControl("statement","Ouvrir le relevé et la prévision",true))}</div>`;
}
function vdCashAdvice(g,u,recent){
 const {ins,net,income,expense,outcome}=recent, suggestions=[];
 const debts=u.credit??{};
 const blocked=!!(debts.status?.reason||debts.termBank?.arrears);
 if(blocked||g.cash<0) suggestions.push({title:"Sécuriser la trésorerie",detail:blocked?"Un blocage bancaire est actif. Vérifie le motif et ce qui débloque ton dossier avant de prendre un nouvel engagement.":"Le compte est à découvert. Diffère les nouveaux achats et regarde d’abord les dépenses que tu peux réduire.",label:"Voir les financements",bank:"credit"});
 const first=outcome[0];
 if(first?.[0]==="fuel")suggestions.push({title:"Réduire la facture d’énergie",detail:"L’énergie, le combustible et les imports sont le premier poste d’exploitation visible. Compare leur coût à celui de ta production avant de modifier tes consignes.",label:"Comparer les coûts de l’énergie",view:"fuels"});
 else if(first?.[0]==="penalty")suggestions.push({title:"Corriger le manque de capacité",detail:"Les pénalités de fourniture sont le premier poste d’exploitation visible. Repère le déficit avant de signer un autre contrat.",label:"Ouvrir la conduite",view:"ops"});
 else if(first?.[0]==="carbon")suggestions.push({title:"Vérifier le coût du CO₂",detail:"Les achats automatiques de quotas sont le premier poste d’exploitation visible. Compare leur coût avec la marge des unités qui émettent.",label:"Ouvrir le registre CO₂",view:"carbon"});
 else if(first?.[0]==="interest")suggestions.push({title:"Réexaminer la dette",detail:"Les intérêts de la ligne sont le premier poste d’exploitation visible. Compare le coût restant et les frais avant de refinancer.",label:"Comparer les prêteurs",bank:"providers"});
 else if(first)suggestions.push({title:"Vérifier les charges d’exploitation",detail:"Les principaux postes sont affichés ci-dessus. Identifie d’abord les dépenses récurrentes ; un gros débit isolé n’est pas forcément une charge permanente.",label:"Ouvrir les installations",view:"plant"});
 if(!blocked&&g.cash>0){
  const q=(u.financeGuide?.projects??[]).find(x=>x.gap>0);
  if(q)suggestions.push({title:"Revoir un chantier en attente",detail:q.name+" : "+vdStatementMoney(q.gap)+" de financement manquant. Vérifie le devis et les aides avant d’engager la trésorerie.",label:"Ouvrir Projets",view:"projects"});
  else if(net>0&&income>expense&&ins>0)suggestions.push({title:"Chiffrer un investissement",detail:"Les entrées dépassent les sorties sur la période et les flux récurrents visibles sont positifs. Compare les projets après avoir réservé de quoi couvrir les prochaines échéances. Ce n’est pas une autorisation de crédit.",label:"Comparer les projets",view:"projects"});
  else suggestions.push({title:"Reporter les nouveaux engagements",detail:"Le relevé récent ne suffit pas à dégager un budget d’investissement fiable. Vérifie les échéances et les dossiers déjà engagés.",label:"Voir les échéances",bank:"credit"});
 }
 if(!suggestions.length)suggestions.push({title:"Suivre la trésorerie",detail:"Attends les premiers mouvements pour distinguer les recettes régulières des dépenses ponctuelles.",label:"Voir les financements",bank:"credit"});
 return `<section><h4>Ce que tu peux améliorer ou investir</h4><div class=tiles>${suggestions.map(x=>`<article class=tile><h5>${e(x.title)}</h5><p>${e(x.detail)}</p>${x.bank?vdBankTabControl(x.bank,x.label):button("view",x.label,`data-v="${x.view}"`,"ghost")}</article>`).join("")}</div></section>`;
}
function vdCashBreakdown(entries){
 const credits=new Map(),debits=new Map();
 let ins=0,out=0,net=0,recurrent=0,isolated=0,unexplained=0,offsets=0;
 const add=(target,key,label,amount)=>{if(amount>1e-10){const o=target.get(key)??{key,label,amount:0};o.amount+=amount;target.set(key,o);}};
 const category=l=>{
  if(/prêt|emprunt|capital remboursé|refinanc|crédit garanti|tirage/i.test(l))return ["debt","Prêts, tirages et remboursements"];
  if(/salaire|cotisation|paie|embauche/i.test(l))return ["people","Salaires et cotisations"];
  if(/TVA|facture fiscale/i.test(l))return ["tax","TVA et fiscalité"];
  if(/crypto|jetons|Bitcon|Monéra|Litecon/i.test(l))return ["crypto","Achats et ventes de cryptoactifs"];
  if(/GPU|contrat calcul/i.test(l))return ["gpu","Calcul GPU"];
  if(/pénalité|sanction|amende|perte après/i.test(l))return ["incidents","Pénalités et incidents"];
  if(/aide|subvention|garantie de fourniture|tranche.*(état|programme)/i.test(l))return ["support","Aides et primes"];
  if(/siège|immobilier|hangar|loyer/i.test(l))return ["property","Siège, terrains et locaux"];
  if(/centrale|chantier|projet|raccord|dépôt|ouvrage|matériel|équipement/i.test(l))return ["invest","Projets et matériel"];
  return ["other","Autres mouvements · détail dans le relevé"];
 };
 for(const r of entries){
  if(!Number.isFinite(r.amount))continue;
  const income=Number.isFinite(r.income)?r.income:Math.max(0,r.amount),expense=Number.isFinite(r.expense)?r.expense:Math.max(0,-r.amount);
  ins+=income;out+=expense;net+=r.amount;unexplained+=r.amount-(income-expense);
  if(r.flows){
   recurrent+=r.amount;
   for(const [k,v] of Object.entries(r.flows))if(Number.isFinite(v)){if(v>0)add(credits,k,k,v);else add(debits,k,k,-v);}
   const assigned=Object.values(r.flows).filter(Number.isFinite);
   offsets+=Math.min(Math.max(0,income-assigned.reduce((a,v)=>a+Math.max(0,v),0)),Math.max(0,expense-assigned.reduce((a,v)=>a+Math.max(0,-v),0)));
  }else{
   isolated+=r.amount;
   const [key,label]=category(r.label??"");
   add(credits,key,label,income);add(debits,key,label,expense);
  }
 }
 if(offsets>1e-9){add(credits,"offsets","Flux compensés dans une même heure",offsets);add(debits,"offsets","Flux compensés dans une même heure",offsets);}
 if(unexplained>1e-9)add(credits,"rounding","Écart comptable non ventilé",unexplained);
 if(unexplained< -1e-9)add(debits,"rounding","Écart comptable non ventilé",-unexplained);
 const ordered=m=>[...m.values()].sort((a,b)=>b.amount-a.amount);
 return {ins,out,net,recurrent,isolated,unexplained,incomes:ordered(credits),expenses:ordered(debits)};
}
function vdCashReadout(g,statement){
 if(!statement?.rows?.length)return "";
 const lower=Math.max(0,g.t-24*12,statement.since??0,statement.clipped?statement.rows.at(-1)?.at??g.t:0);
 const b=vdCashBreakdown(vdBankUnique(statement.rows,r=>r.id).filter(r=>r.at>=lower&&r.at<=g.t));
 const breakdown=(title,rows)=>`<section class=tile><h5>${title}</h5>${rows.length?rows.map(r=>row(e(statement.labels?.[r.key]??r.label),e(vdStatementMoney(r.amount)))).join(""):"<p>Aucun mouvement enregistré.</p>"}</section>`;
 return `<section class="vd-bank-statement" aria-label="Origine et destination des mouvements"><h4>D’où vient l’argent et où il part</h4>
 <p class=meta>Débits et crédits réellement comptabilisés depuis ${e(caseMoment(lower))} (au plus 24 h de jeu). Un emprunt est une entrée de caisse, pas un bénéfice.</p>
 <div class=vd-bank-metrics><div><span>Entré</span><strong>${e(vdStatementMoney(b.ins))}</strong></div><div><span>Sorti</span><strong>${e(vdStatementMoney(b.out))}</strong></div><div><span>Variation de caisse comptabilisée</span><strong>${e(vdStatementSigned(b.net))}</strong></div></div>
 ${row("Solde des flux d’exploitation",e(vdStatementSigned(b.recurrent)))}${row("Solde des opérations ponctuelles",e(vdStatementSigned(b.isolated)))}
 <div class=vd-bank-due-grid>${breakdown("Origines des entrées",b.incomes)}${breakdown("Destinations des sorties",b.expenses)}</div>
 ${Math.abs(b.unexplained)>.00001?"<p class=meta>Un écart entre le détail des flux et la caisse est affiché séparément, sans lui inventer une origine.</p>":""}</section>`;
}
function vdPayrollSplit(list){
 return list.filter(x=>x.active).reduce((a,x)=>{
  const net=x.net??0,contributions=(x.withholding??0)+(x.employerCharges??0);
  return {net:a.net+net,contributions:a.contributions+contributions,total:a.total+net+contributions};
 },{net:0,contributions:0,total:0});
}

function vdStatementSummary(g,u,statement,income,expense){
 const {rows,since,clipped}=statement, cutoff=g.t-24*12;
 const start=Math.max(0,cutoff,since,clipped?(rows.at(-1)?.at??g.t):0);
 const recent=rows.filter(r=>r.at>=start&&r.at<=g.t);
 const ins=recent.reduce((a,r)=>a+income(r),0),outs=recent.reduce((a,r)=>a+expense(r),0),net=ins-outs;
 const groups={}, spend={};
 let operatingIncome=0,operatingExpense=0;
 for(const r of recent)if(r.flows){
  operatingIncome+=income(r); operatingExpense+=expense(r);
  for(const [key,val] of Object.entries(r.flows))if(val>0)groups[key]=(groups[key]??0)+val;else if(val<0)spend[key]=(spend[key]??0)-val;
 }
 const largest=groups=>Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,3), outcome=largest(spend);
 return vdCashReadout(g,statement)+vdCashAdvice(g,u,{ins,outs,net,income:operatingIncome,expense:operatingExpense,outcome});
}
function vdCashLedger(u){
 const b=u.cashLedger;if(!b)return "";
 const eur=n=>Number.isSafeInteger(n)?new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(n/100):"—";
 return `<section class=tile aria-label="Caisse et valorisation"><h4>Caisse et valeur non encaissée</h4>
 ${row("Caisse disponible",eur(b.cashCents))}${row("Variation du relevé visible",eur(b.movementsCents))}
 ${row("Écart de rapprochement",Number.isSafeInteger(b.gapCents)?unit(b.gapCents,Math.abs(b.gapCents)<=1?"centime":"centimes",0):"—")}
 ${Math.abs(b.gapCents)===1?'<p class=meta>Écart d’un centime dans la marge de conversion k€ → centimes ; il n’est pas effacé du relevé.</p>':""}

 ${row("Flux d’exploitation ventilés, hors intérêts et pénalités",eur(b.operatingCents))}
 ${row("Intérêts prélevés dans ces flux",eur(b.interestCents))}${row("Autres écritures et flux non ventilés",eur(b.otherUnclassifiedCents))}
 ${b.horizons.map(h=>row("Échéances connues à "+h.days+" jours",eur(h.chargesCents)+" à payer · "+eur(h.receivablesCents)+" à recevoir")).join("")}
 ${row("Crypto détenue valorisée, non encaissée",eur(b.valuations.heldCryptoCents))}
 <p class=meta>${b.clipped?"Fenêtre glissante du relevé. ":""}L’exploitation ventilée n’est pas un bénéfice comptable. Ne comprend pas toutes les écritures ponctuelles, la revente ou l’amortissement.${b.reconciled===false?" Écart à rapprocher : "+eur(b.gapCents)+".":""}</p></section>`;
}
const vdBankLineFamilies={cable:"Câble simple",line:"Liaison de secteur",turnkey:"Forfait clé en main"};
async function vdBankLineReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.lineReceiptRef===ref);
 if(!r||!/^ln-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/line/status",{id:ref}),q=x.order;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  const expectedAsset=r.lineReceiptFamily==="line"?r.lineReceiptZone:r.lineReceiptAssetId;
  if(q?.id!==ref||q.family!==r.lineReceiptFamily||!Object.hasOwn(vdBankLineFamilies,q.family)||q.status!=="completed"||
     q.z!==r.lineReceiptZone||q.assetId!==expectedAsset||!Number.isFinite(q.cost)||Math.round(q.cost*100000)!==Math.round(-r.amount*100000)){
   toast("Le reçu de raccordement n’est pas disponible. Le relevé n’a pas changé.");return;
  }
  voltUseDialogIntent(intent,()=>modal('<section class="tile"><p class="label">BANQUE · REÇU DE RACCORDEMENT</p><h2>'+e(vdBankLineFamilies[q.family])+'</h2>'+
   row("Référence",e(q.id))+row("Secteur",e(r.lineReceiptSector))+
   (q.family==="line"?"":row("Ouvrage",e(q.model)+" · nº "+e(q.assetId)))+
   row("Débit enregistré",e(vdStatementMoney(q.cost)))+
   (Number.isSafeInteger(q.at)?row("Fin prévue des travaux ou essais",e(caseMoment(q.at))):"")+
   '<div class="group">'+
   (q.family==="line"&&Number.isSafeInteger(q.z)&&q.z>0&&Number.isSafeInteger(q.at)&&q.at>=0?
    button("line-dossier-open","Ouvrir le dossier du chantier",`data-z="${q.z}" data-at="${q.at}" data-from="bank"`,"primary"):"")+
   button("close","Fermer","","ghost")+'</div></section>'));
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de raccordement n’a pas pu être lu. Aucun ordre envoyé.");}
}
async function vdBankSupplyReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.supplyReceiptRef===ref);
 if(!r||!/^sc-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/supply/status",{id:ref}),q=x.order,st=x.settlement;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  if(q?.id!==ref||q.family!=="supply"||q.status!=="completed"||st?.status!=="paid"||
     !Number.isSafeInteger(r.supplyReceiptCents)||r.supplyReceiptCents<=0||st.paidCents!==r.supplyReceiptCents||
     Math.round(q.reward*100000)!==r.supplyReceiptCents||Math.round(r.amount*100000)!==r.supplyReceiptCents||st.at!==r.at){
   toast("Le règlement de cette écriture n’a pas pu être confirmé. Le relevé n’a pas changé.");return;
  }
  voltUseDialogIntent(intent,()=>modal('<section class="tile"><p class="label">BANQUE · REÇU DE FOURNITURE</p><h2>'+e(q.model)+'</h2>'+
   row("Référence du contrat",e(q.id))+row("Prime encaissée",e(vdStatementMoney(st.paidCents/100000)))+
   row("Date d’encaissement",e(caseMoment(st.at)))+
   (Number.isFinite(st.cover)?row("Taux servi",e(unit(st.cover,"%",5))):'<p class=meta>Taux servi non disponible dans le registre visible.</p>')+
   '<div class="group">'+button("close","Fermer","","primary")+'</div></section>'));
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de fourniture n’a pas pu être lu. Aucun ordre envoyé.");}
}
async function vdBankDeliveryReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.deliveryReceiptRef===ref);
 if(!r||!/^gm-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/gas-market/status",{id:ref}),q=x.order;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  if(q?.id!==ref||q.status!=="completed"||q.family!==r.deliveryReceiptFamily||!["gas-market","gas-stock"].includes(q.family)||
     q.assetId!==r.deliveryReceiptAssetId||q.z!==r.deliveryReceiptZone||q.fuel!==r.deliveryReceiptFuel||q.unit!==r.deliveryReceiptUnit||
     !Number.isSafeInteger(q.chargedAt)||q.chargedAt!==r.at||
     !Number.isSafeInteger(q.totalCents)||q.totalCents<=0||q.totalCents!==r.deliveryReceiptCents||q.totalCents!==Math.round(-r.amount*100000)){
   toast("Le reçu de cette livraison n’est pas disponible. Le relevé n’a pas changé.");return;
  }
  voltUseDialogIntent(intent,()=>{
   if(x.fulfillment)gasMarketServerReceipt(q,x.fulfillment);
   else gasMarketPanel(q,null,false,{state:r.deliveryReceiptState,at:r.deliveryReceiptAt});
  });
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de cette livraison n’a pas pu être lu. Aucun ordre envoyé.");}
}
async function vdBankLeaseReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.leaseReceiptRef===ref);
 if(!r||!/^gm-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/gas-market/status",{id:ref}),q=x.order;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  if(q?.id!==ref||q.status!=="completed"||q.family!==r.leaseReceiptFamily||!["gas-renew","gas-extend"].includes(q.family)||
     q.assetId!==r.leaseReceiptAssetId||q.z!==r.leaseReceiptZone||q.unit!==r.leaseReceiptUnit||
     !Number.isSafeInteger(q.chargedAt)||q.chargedAt!==r.at||!Number.isSafeInteger(q.totalCents)||q.totalCents<=0||
     q.totalCents!==r.leaseReceiptCents||q.totalCents!==Math.round(-r.amount*100000)){
   toast("Le reçu de cette dépense n’est pas disponible. Le relevé n’a pas changé.");return;
  }
  voltUseDialogIntent(intent,()=>{
   if(q.family==="gas-renew")gasRenewPanel(q,true);
   else gasExtendReceiptPanel(q,{state:r.leaseReceiptState,at:r.leaseReceiptAt});
  });
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de cette dépense n’a pas pu être lu. Aucun ordre envoyé.");}
}
async function vdBankGpuReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.gpuReceiptRef===ref);
 if(!r||!/^gq-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/gpu/status",{id:ref}),q=x.order,st=x.settlement;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  const kind=r.amount>0?"paid":"penalty";
  if(q?.id!==ref||q.status!=="signed"||q.rack!==r.gpuReceiptRack||q.contract!==r.gpuReceiptJob||st?.status!==kind||
     kind!==r.gpuReceiptKind||st.at!==r.at||!Number.isSafeInteger(st.cents)||st.cents<=0||
     st.cents!==r.gpuReceiptCents||st.cents!==Math.round(Math.abs(r.amount)*100000)){
   toast("Le règlement de ce contrat n’a pas pu être confirmé. Le relevé n’a pas changé.");return;
  }
  voltUseDialogIntent(intent,()=>modal('<section class="tile"><p class="label">BANQUE · REÇU DE CONTRAT GPU</p><h2>'+e(q.client)+'</h2>'+
   row("Référence du contrat",e(q.id))+row("Baie GPU","Nº "+e(q.rack))+row("Prestation",e(q.task))+
   row("État",kind==="paid"?"Livré et réglé":"Échéance dépassée · pénalité appliquée")+
   row(kind==="paid"?"Montant encaissé":"Pénalité débitée",e(vdStatementMoney(st.cents/100000)))+
   row("Date d’écriture",e(caseMoment(st.at)))+
   '<div class="group">'+button("close","Fermer","","primary")+'</div></section>'));
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de contrat GPU n’a pas pu être lu. Aucun ordre envoyé.");}
}
async function vdBankHedgeReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.hedgeReceiptRef===ref);
 if(!r||!/^hg-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/hedge/status",{id:ref}),q=x.order,status=x.coverage?.status;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  if(q?.id!==ref||q.family!=="hedge"||q.status!=="completed"||!Number.isSafeInteger(q.chargedAt)||q.chargedAt!==r.at||
     q.at!==r.hedgeReceiptEnd||!Number.isSafeInteger(r.hedgeReceiptCents)||r.hedgeReceiptCents<=0||
     Math.round(q.cost*100000)!==r.hedgeReceiptCents||Math.round(-r.amount*100000)!==r.hedgeReceiptCents){
   toast("Le reçu de couverture n’est pas disponible. Le relevé n’a pas changé.");return;
  }
  const state=status==="active"?"Active":status==="ended"?"Terminée · reçu conservé":"État non confirmé";
  voltUseDialogIntent(intent,()=>modal('<section class="tile"><p class="label">BANQUE · REÇU DE COUVERTURE</p><h2>'+e(q.model)+'</h2>'+
   row("Référence du reçu",e(q.id))+row("État au dernier relevé",e(state))+
   row("Frais débités",e(vdStatementMoney(q.cost)))+row("Date du débit",e(caseMoment(q.chargedAt)))+
   row("Fin de couverture",e(caseMoment(q.at)))+row("Prix plafond",e(unit(q.rate,"€/MWh",2)))+
   row("Puissance importée couverte au maximum",e(unit(q.mw,"MW",0)))+
   '<p>Aucune capacité n’est réservée. Si le prix au comptant est inférieur, il reste appliqué.</p>'+
   '<div class="group">'+button("close","Fermer","","primary")+'</div></section>'));
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de couverture n’a pas pu être lu. Aucun ordre envoyé.");}
}
async function vdBankHardwareReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.hardwareReceiptRef===ref);
 if(!r||!/^hw-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/hardware/status",{id:ref}),q=x.order;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  if(q?.id!==ref||q.status!=="completed"||q.family!==r.hardwareReceiptFamily||!["asic","gpu","chia"].includes(q.family)||
     q.assetId!==r.hardwareReceiptAssetId||!Number.isSafeInteger(q.chargedAt)||q.chargedAt!==r.at||
     !Number.isSafeInteger(r.hardwareReceiptCents)||r.hardwareReceiptCents<=0||
     Math.round(q.cost*100000)!==r.hardwareReceiptCents||Math.round(-r.amount*100000)!==r.hardwareReceiptCents){
   toast("Le reçu de matériel n’est pas disponible. Le relevé n’a pas changé.");return;
  }
  voltUseDialogIntent(intent,()=>hardwareOrderModal(q,true));
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de matériel n’a pas pu être lu. Aucun ordre envoyé.");}
}
async function vdBankFuelSaleReceipt(id,ref,opener){
 const r=snapshot?.ui?.bankStatement?.rows?.find(x=>String(x.id)===String(id)&&x.receiptRef===ref);
 if(!r||!/^gm-[0-9a-f]{32}$/.test(ref??""))return;
 const intent=voltBeginDialogIntent(opener);
 try{
  const x=await api("/api/gas-market/status",{id:ref}),q=x.order;
  if(tab!=="market"||!voltDialogIsCurrent(intent))return;
  if(q?.id!==ref||q.family!=="gas-sale"||q.status!=="completed"||q.assetId!==r.receiptAssetId||(r.amount<0?q.freightCents:q.proceedsCents)!==Math.round(Math.abs(r.amount)*100000)){
   toast("Le reçu de cette écriture n’est pas disponible. Le relevé n’a pas changé.");return;
  }
  voltUseDialogIntent(intent,()=>{
   if(x.fulfillment)gasMarketServerReceipt(q,x.fulfillment);
   else if(r.amount>0||Number.isSafeInteger(r.receiptSettlementAt))gasMarketPanel(q,{at:r.receiptSettlementAt??r.at,amountCents:q.proceedsCents});
   else gasMarketPanel(q,null,!r.receiptInTransit);
  });
 }catch{if(voltDialogIsCurrent(intent))toast("Le reçu de cette écriture n’a pas pu être lu. Aucun ordre envoyé.");}
}
function vdBankPilotReceiptState(r){
 if(r.receiptRef){
  if(r.amount>0||Number.isSafeInteger(r.receiptSettlementAt))return "Payé · encaissement enregistré";
  return r.receiptInTransit?"Expédié · en attente de paiement":"Paiement non confirmé";
 }
 if(r.deliveryReceiptRef)return r.deliveryReceiptState==="received"?"Payé · livraison reçue":
    r.deliveryReceiptState==="pending"?"Payé · livraison en attente":"Réception non confirmée";
 if([r.lineReceiptRef,r.supplyReceiptRef,r.leaseReceiptRef,r.hardwareReceiptRef,r.hedgeReceiptRef,r.gpuReceiptRef].some(Boolean))return "Reçu lié à cette écriture";
 return "Absent · aucun reçu associé";
}
function vdBankStatement(g,u){
 const statement=u.bankStatement;
 if(!statement)return card("Relevé du compte","<p>Le relevé est momentanément indisponible.</p>");
 const {opening,since,clipped,labels}=statement, rows=vdBankUnique(statement.rows,r=>r.id);
 const income=r=>r.income??Math.max(0,r.amount),expense=r=>r.expense??Math.max(0,-r.amount);
 const filters=[["all","Tout"],["income","Encaissements"],["expense","Dépenses"]];
 const pool=rows.filter(r=>vdStatementKind==="income"?income(r)>0:vdStatementKind==="expense"?expense(r)>0:true);
 const size=25,pages=Math.max(1,Math.ceil(pool.length/size));vdStatementPage=Math.min(vdStatementPage,pages-1);
 const list=pool.slice(vdStatementPage*size,(vdStatementPage+1)*size);
 const nav=filters.map(([k,label])=>button("bank-statement-filter",label,'data-k="'+k+'" aria-pressed="'+String(vdStatementKind===k)+'"',vdStatementKind===k?"primary":"ghost")).join("");
 const saleLink=r=>r.receiptRef?'<br><small>'+e(r.receiptDepot)+" · dépôt nº "+e(r.receiptAssetId)+'</small><br>'+button("bank-fuel-sale-receipt","Voir le reçu de vente",'data-id="'+e(r.id)+'" data-ref="'+e(r.receiptRef)+'"',"ghost"):"";
 const networkLink=r=>r.lineReceiptRef?'<br><small>'+e(r.lineReceiptSector)+(r.lineReceiptAssetId===null?"":" · "+e(r.lineReceiptModel)+" nº "+e(r.lineReceiptAssetId))+'</small><br>'+button("bank-line-receipt","Voir le reçu de raccordement",'data-id="'+e(r.id)+'" data-ref="'+e(r.lineReceiptRef)+'"',"ghost"):"";
 const supplyLink=r=>r.supplyReceiptRef?'<br><small>'+e(r.supplyReceiptName)+'</small><br>'+button("bank-supply-receipt","Voir le reçu de fourniture",'data-id="'+e(r.id)+'" data-ref="'+e(r.supplyReceiptRef)+'"',"ghost"):"";
 const deliveryLink=r=>r.deliveryReceiptRef?'<br><small>'+e(r.deliveryReceiptName)+" · dépôt nº "+e(r.deliveryReceiptAssetId)+'</small><br>'+button("bank-delivery-receipt","Voir le reçu de livraison",'data-id="'+e(r.id)+'" data-ref="'+e(r.deliveryReceiptRef)+'"',"ghost"):"";
 const leaseLink=r=>r.leaseReceiptRef?'<br><small>'+e(r.leaseReceiptName)+" · ouvrage nº "+e(r.leaseReceiptAssetId)+'</small><br>'+button("bank-lease-receipt",r.leaseReceiptFamily==="gas-renew"?"Voir le reçu de renouvellement":"Voir le reçu d’extension",'data-id="'+e(r.id)+'" data-ref="'+e(r.leaseReceiptRef)+'"',"ghost"):"";
 const hardwareLink=r=>r.hardwareReceiptRef?'<br><small>'+e(r.hardwareReceiptName)+(r.hardwareReceiptAssetId===null?"":" · nº "+e(r.hardwareReceiptAssetId))+'</small><br>'+button("bank-hardware-receipt","Voir le reçu de matériel",'data-id="'+e(r.id)+'" data-ref="'+e(r.hardwareReceiptRef)+'"',"ghost"):"";
 const hedgeLink=r=>r.hedgeReceiptRef?'<br>'+button("bank-hedge-receipt","Voir le reçu de couverture",'data-id="'+e(r.id)+'" data-ref="'+e(r.hedgeReceiptRef)+'"',"ghost"):"";
 const gpuLink=r=>r.gpuReceiptRef?'<br><small>'+e(r.gpuReceiptClient)+" · baie nº "+e(r.gpuReceiptRack)+'</small><br>'+button("bank-gpu-receipt","Voir le reçu de contrat GPU",'data-id="'+e(r.id)+'" data-ref="'+e(r.gpuReceiptRef)+'"',"ghost"):"";
 const osPilot=typeof document!=="undefined"&&document.documentElement?.dataset?.uiShell==="os";
 const links=r=>saleLink(r)+networkLink(r)+supplyLink(r)+deliveryLink(r)+leaseLink(r)+hardwareLink(r)+hedgeLink(r)+gpuLink(r);
 const selected=osPilot?list.find(r=>r.id===vdStatementDetail):null;
 const breakdown=r=>r.flows?`<ul>${Object.entries(r.flows).map(([k,v])=>`<li><span>${e(labels[k]??k)}</span><strong>${e(vdStatementSigned(v))}</strong></li>`).join("")}</ul><p class=meta>Variation nette : ${e(vdStatementSigned(r.amount))}</p>`:"";
 const detail=r=>!osPilot&&r.flows&&r.id===vdStatementDetail?`<tr class=vd-bank-statement-detail><td colspan="5">${breakdown(r)}</td></tr>`:"";
 const trigger=r=>{
  const open=r.id===vdStatementDetail;
  return osPilot||r.flows?`<br>${button("bank-statement-detail",open?"Masquer le détail":"Voir le détail",`data-id="${e(r.id)}" aria-expanded="${open}"${osPilot&&open?' aria-controls="vd-bank-operation-detail"':''}`,"ghost")}`:"";
 };
 const drawer=selected?`<section class="tile vd-bank-statement-detail vd-lot2-bank-detail" id="vd-bank-operation-detail" aria-labelledby="vd-bank-operation-title">
  <h4 id="vd-bank-operation-title" tabindex="-1">${e(selected.label)}</h4>${row("Date de jeu",e(caseMoment(selected.at)))}
  ${row("Mouvement net",e(vdStatementSigned(selected.amount)))}${row("Solde après",e(vdStatementMoney(selected.balance)))}
  ${row("État du reçu",e(vdBankPilotReceiptState(selected)))}
  ${breakdown(selected)}${links(selected)}${button("bank-statement-detail","Fermer le détail",'data-id="'+e(selected.id)+'" data-close-drawer="true"',"ghost")}</section>`:"";
 return `<section class="vd-bank-statement" data-bank-layout="${osPilot?"os":"legacy"}" aria-labelledby="bank-statement-title"><p class=label>COMPTE COURANT ENTREPRISE</p><h3 id="bank-statement-title">Relevé du compte</h3>
 ${vdStatementSummary(g,u,{...statement,rows},income,expense)}
 ${vdCashLedger(u)}
 ${button("pc-part","Voir le détail du passage énergie → caisse",'data-v="fuels" data-k="trace"',"ghost")}
 ${vdCompetitionRisk(g,u,rows,clipped)}
 ${vdCashRunway(g,u)}
 <details class=bank-refi-option data-live-details="bank-statement-operations" ${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("bank-statement-operations")?"open":""}><summary>Détail des opérations</summary>
 <p>Les opérations ponctuelles restent séparées. Les flux d’exploitation sont regroupés par heure de jeu.</p>
 <p class=meta>${clipped?(osPilot?"Historique ancien incomplet · 400 dernières lignes. Solde au début du relevé visible :":"Historique glissant · 400 dernières lignes. Solde au début du relevé visible :"):"Première date suivie : "+e(caseMoment(since))+". Solde de départ :"} <strong>${e(vdStatementMoney(opening))}</strong>. Les opérations antérieures ne sont pas reconstituées.</p>
 <div class="group vd-bank-statement-filters" role="group" aria-label="Filtrer les mouvements">${nav}</div>
 ${list.length?`<div class="vd-bank-statement-scroll" tabindex="0" aria-label="Mouvements du compte"><table><thead><tr><th scope=col>Date de jeu</th><th scope=col>Opération</th><th scope=col>Entrée</th><th scope=col>Sortie</th><th scope=col>Solde après</th></tr></thead><tbody>${list.map(r=>`<tr><td>${e(caseMoment(r.at))}</td><th scope=row>${e(r.label)}${osPilot?"":links(r)}${trigger(r)}</th>
 <td class=bank-credit>${income(r)>0?e(vdStatementSigned(income(r))):"—"}</td><td class=bank-debit>${expense(r)>0?e(vdStatementSigned(-expense(r))):"—"}</td><td>${e(vdStatementMoney(r.balance))}</td></tr>${detail(r)}`).join("")}</tbody></table></div>`:"<p>Aucune opération dans cette sélection.</p>"}
 ${drawer}
 ${pages>1?`<div class="group vd-bank-statement-pages">${button("bank-statement-page","Précédent",'data-k="prev" '+(vdStatementPage===0?"disabled":""),"ghost")}<span>Page ${vdStatementPage+1} / ${pages}</span>${button("bank-statement-page","Suivant",'data-k="next" '+(vdStatementPage===pages-1?"disabled":""),"ghost")}</div>`:""}</details>${u.closing?.length?`<details class=bank-refi-option data-live-details="bank-monthly" ${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("bank-monthly")?"open":""}><summary>Clôtures mensuelles</summary>${vdBankPortalHistory({...u,closing:vdBankUnique(u.closing,r=>r.month)},"Relevés du groupe")}</details>`:""}</section>`;
}
function vdPeopleDesk(g,u){
 const a=u.hrTax;
 if(!a)return card("RH & TVA","<p>Registre administratif indisponible.</p>");
 const price=n=>vdStatementMoney(n/100000);
 const payroll=vdPayrollSplit(a.employees??[]), pending=(a.unsettled??[]).slice().sort((x,y)=>x.due-y.due);
 const status=x=>x.settledAt!==null?"Réglé":x.due<=g.t?"À régler · trésorerie insuffisante ou reprise quotidienne":"Programmé";
 return `<section class="tile"><div class="label">ADMINISTRATION DU GROUPE</div><h3>RH & TVA</h3>
  <p>Les barèmes, salaires et délais ci-dessous sont fictifs et propres au pays du lieu de travail. Un mois de jeu dure 30 jours. Suivi en euros comptables du groupe.</p>
  <div class=vd-bank-metrics><div><span>Salariés actifs</span><strong>${a.headcount}</strong></div><div><span>Net versé aux salariés · base 30 j</span><strong>${e(price(payroll.net))}</strong></div><div><span>Cotisations et retenues · base 30 j</span><strong>${e(price(payroll.contributions))}</strong></div><div><span>Coût employeur estimé · base 30 j</span><strong>${e(price(payroll.total))}</strong></div></div>
  ${pending.length?row("Prochain mouvement constaté",e(pending[0].label)+" · "+e(caseMoment(pending[0].due))+" · "+e(price(Math.abs(pending[0].amount)))+(pending[0].amount<0?" à payer":" à recevoir")):"<p>Aucune échéance RH ou TVA déjà constatée.</p>"}
  <p class=meta>Le coût mensuel est une estimation à effectif constant, pas un montant déjà débité. Le mois d’entrée ou de départ est proratisé.</p><p class="meta">Tes lots hébergés chez un prestataire n’ouvrent pas un établissement employeur. Un salarié n’est engagé qu’après validation de son devis. Cette première version simule la paie ; les postes ne modifient pas encore les performances des installations.</p>
  ${a.sites.map(s=>`<article class="card"><h4>${e(s.label)} · ${e(s.countryLabel)}</h4>
   ${row("Salariés",s.headcount)}${row("Masse salariale chargée mensuelle",price(s.payroll))}
   ${row("Charges patronales fictives",unit(s.employerPercent,"%",1))}${row("Versement social après clôture",s.payrollLag+" jours de jeu")}
   ${row("Régime TVA du site",unit(s.vatPercent,"%",2)+" · règlement "+s.vatLag+" j après clôture")}
   ${row("TVA collectée / déductible",price(s.vat.collected)+" / "+price(s.vat.deductible))}
   ${row(s.vat.balance<0?"Crédit de TVA":"Solde à reverser",price(Math.abs(s.vat.balance)))}
   <p class="meta">La TVA ne s’applique ni aux salaires, ni aux prêts, ni au solde du compte. Seules les nouvelles commandes d’audit explicitement facturées TTC ici ouvrent une déduction. Aucun flux existant ou historique n’est modifié.</p>
   ${s.audit?button("hr-audit-review","Audit de financement avec facture · "+price(s.audit.total)+" TTC",'data-site="'+e(s.id)+'"',"ghost"):""}
   ${s.vatPast.map(v=>row("Mois de jeu "+(v.period+1)+" · "+(v.balance<0?"Crédit":"TVA à reverser"),price(Math.abs(v.balance)))+
    (v.declaration?row("Déclaration",status(v.declaration)) : button("hr-vat-review","Préparer la déclaration",'data-site="'+e(s.id)+'" data-id="'+v.period+'"',"ghost"))).join("")}
   <div class="group">${s.recruit.map(q=>button("hr-review",e(q.label)+" · "+price(q.total)+"/mois",'data-site="'+e(q.site)+'" data-k="'+e(q.role)+'"',"ghost")).join("")}</div></article>`).join("")||"<p>Aucun établissement avec régime RH modélisé.</p>"}
  <h4>Registre du personnel</h4>${a.employees.map(x=>row(e(x.name)+" · "+e(x.country),price(x.gross)+" brut · "+price(x.net)+" net/mois"+(!x.active?" · parti":x.end!=null?" · fin du préavis "+caseMoment(x.end):""))+(x.departure?button("hr-departure-review","Préparer la fin du contrat",'data-id="'+x.id+'"',"ghost"):"")).join("")||"<p>Aucun contrat signé.</p>"}
  <h4>Échéances déjà constatées</h4>${pending.slice(0,30).map(x=>row(e(x.label),(x.amount<0?"À payer : ":"À recevoir : ")+price(Math.abs(x.amount))+" · "+caseMoment(x.due)+" · "+status(x))).join("")||"<p>Aucun versement exigible constaté.</p>"}
 </section>`;
}
function bankPortal(g,u){
 const id=Object.hasOwn(vdBankIdentity,u.bankActive)?u.bankActive:"meridienne",p=vdBankIdentity[id], b=u.bankProfile;
 const labels={...vdBankSections,overview:p.summary,credit:p.credit,property:p.property,inbox:p.inbox};
 const nav=Object.entries(labels).map(([k,label])=>button("bank-tab",e(label)+(k==="inbox"&&u.bankEvent?' <span class="vd-bank-unread" aria-label="Nouveau message"></span>':k==="compliance"&&(u.bankAudit||u.integrity?.player?.some(x=>["control","audit"].includes(x.status)))?' <span class="vd-bank-unread" aria-label="Dossier en attente"></span>':""),`data-k="${k}" ${k===vdBankTab?'aria-current="page"':""}`)).join("");
 const section={
  overview:()=>diagnosticEntry()+vdBankPortalOverview(g,u,id),
  statement:()=>vdBankStatement(g,u),
  credit:()=>vdBankCreditDeck(g,u),
  rescue:()=>vdRescuePanel(g,u.restructuring),
  collateral:()=>vdCryptoCollateral(g,u),
  property:()=>vdBankPortalProperty(g,u),
  inbox:()=>vdBankPortalInbox(g,u,b),
  compliance:()=>integrityBank(g,u.integrity,u.bankAudit)+(u.offshore?card("Compte auxiliaire",row("Solde issu des marchés",money(u.tenderAuxBalance??0))+"<p>Ce solde est séparé de la trésorerie du groupe. Il n’alimente ni tes achats ni ton crédit.</p>"):"")+bankRisk(u,g).replace("Vesper est une juridiction inventée. Le compte auxiliaire, les offres et les contrôles ne concernent que les fonds du jeu.","Surveillez les comptes secondaires, signalez les sollicitations douteuses et répondez aux demandes de pièces."),
  people:()=>vdPeopleDesk(g,u),
  providers:()=>vdBankPortalProviders(g,u)
 }[vdBankTab]();
 const visual=bankAgency(id);
 return `<section class="vd-bank vd-bank--${p.className}" data-bank-id="${e(id)}" aria-label="${e(b.name)}">
 <header class="vd-bank-head"><div class="vd-bank-brand"><div class="label">${e(p.eyebrow)}</div><h2>${e(b.name)}</h2><p><strong>${e(p.slogan)}</strong> ${e(p.intro)}</p></div>${visual}</header>
 <nav class="vd-bank-nav" aria-label="Services de ${e(b.name)}">${nav}</nav>
 <div class="vd-bank-content">${vdBankTab!=="rescue"&&(u.restructuring?.request?.allowed||u.restructuring?.phase==="hearing"||u.restructuring?.offers?.length)?
  '<section class="tile"><h3>Sortir de la crise de trésorerie</h3><p>Les offres privées et les procédures d’État sont distinctes du refinancement bancaire.</p>'+vdBankTabControl("rescue","Ouvrir le redressement et les offres",true)+'</section>':""}${section}</div></section>`;
}

// Abstract, fictional integrity events. Every consequential action opens a separate review.
const integrityValue=n=>Number.isFinite(n)?money(n):"Non communiqué";
const integrityPercent=n=>Number.isFinite(n)?unit(Math.round(Math.max(0,Math.min(1,n))*100),"%",0):"Non communiqué";
const integrityDate=t=>Number.isInteger(t)&&typeof caseMoment==="function"?caseMoment(t):"Échéance non communiquée";
const integrityStates={
 pending:"En instruction",queued:"En attente",active:"En cours",won:"Résultat favorable",success:"Résultat favorable",failed:"Échec",lost:"Mise perdue",
 control:"Contrôle ouvert",triggered:"Contrôle ouvert",filed:"Signalement déposé",closed:"Dossier clos",rejected:"Classé sans suite",dismissed:"Classé sans suite",
 cleared:"Aucune sanction",sanctioned:"Sanction prononcée",sanction:"Sanction prononcée",audit:"Contrôle ouvert"
};
const integrityState=s=>integrityStates[s]??(typeof s==="string"&&/\s/.test(s)?s:"Dossier enregistré");
const integrityText=value=>typeof value==="string"&&value.trim()?e(value):"";
function integrityMetrics(items){
 return '<dl class=integrity-metrics>'+items.map(([k,v])=>'<div><dt>'+e(k)+'</dt><dd>'+e(v)+'</dd></div>').join("")+'</dl>';
}
function integrityLeadButton(lead){
 if(!Number.isSafeInteger(lead.id)||lead.id<0||typeof lead.key!=="string"||!lead.key)return "";
 return button("rival-report-review","Examiner le signalement",'data-id="'+lead.id+'" data-k="'+e(lead.key)+'" '+(lead.canReport?"":"disabled"),lead.canReport?"primary":"ghost");
}
function integrityLeadLine(lead,at,showRival=false){
 const available=lead.canReport&&!(Number.isFinite(at)&&Number.isFinite(lead.until)&&lead.until<=at);
 return '<article class=integrity-lead><div><span class=label>INDICE NON VÉRIFIÉ</span><h5>'+integrityText(lead.title)+'</h5>'+
 (showRival&&typeof lead.rival==="string"?'<p><b>'+e(lead.rival)+'</b></p>':'')+
 '<p>'+integrityText(lead.description)+'</p>'+integrityMetrics([["Solidité indicative",integrityPercent(lead.strength)],["Frais de transmission",integrityValue(lead.fee)],["Signalement possible jusqu’au",integrityDate(lead.until)]])+
 (!available?'<p class=meta>'+e(lead.reason??(Number.isFinite(lead.until)&&lead.until<=at?"Indice expiré.":"Signalement indisponible."))+'</p>':'')+'</div>'+
 integrityLeadButton({...lead,canReport:available})+'</article>';
}
function integrityRecords(items,empty,report=false){
 if(!items?.length)return '<p class=meta>'+e(empty)+'</p>';
 return '<ol class=integrity-records>'+items.slice(0,10).map(item=>{
  const name=report?(item.rivalLabel??item.rival):(item.name??"Opération");
  return '<li><span class=integrity-time>'+e(integrityDate(item.at))+'</span><div><strong>'+e(typeof name==="string"?name:(report?"Concurrent":"Opération"))+'</strong><p>'+integrityText(report?item.summary:item.result)+'</p></div><span class=chip>'+e(integrityState(item.state??item.status))+'</span></li>';
 }).join("")+'</ol>';
}
function integrityBank(g,desk,audit){
 if(!desk)return "";
 const m=desk.mandate, waiting=!!audit;
 const flag=audit?.sourceLabel?'<p class=integrity-notice><strong>Origine du contrôle :</strong> '+e(audit.sourceLabel)+'. Réponds au dossier de conformité ci-dessous.</p>':"";
 const offer=m?'<article class=integrity-mandate><div class=label>PROPOSITION HORS PROCÉDURE</div><h4>Mandat opaque</h4>'+
  '<p>Une mise peut être perdue. Même si un versement intervient, un contrôle de la banque ou un signalement adverse peut entraîner une sanction.</p>'+
  integrityMetrics([["Mise exposée",integrityValue(m.stake)],["Versement brut potentiel",integrityValue(m.payout)],["Délai avant résultat",Number.isFinite(m.hours)?unit(m.hours,"h simulées",1):"Non communiqué"]])+
  (!m.ready?'<p class=meta>'+e(m.reason??"Mandat indisponible.")+'</p>':"")+
  button("integrity-mandate-review","Examiner le mandat",m.ready?"":"disabled","ghost")+'</article>':"";
 const leads=desk.leads?.length?'<section class=integrity-sub><h4>Indices à examiner</h4><p class=meta>Vérifie la fiche du concurrent avant toute décision. Un indice n’établit pas un manquement.</p>'+desk.leads.map(l=>integrityLeadLine(l,g.t,true)).join("")+'</section>':"";
 return '<section class=integrity-desk aria-label="Registre d’intégrité"><header><span class=label>CONFORMITÉ / REGISTRE D’INTÉGRITÉ</span><h3>Contrôles, mandats et signalements</h3>'+
  '<p>Les décisions de la banque et les suites d’un signalement restent distinctes.</p></header>'+flag+offer+
  '<div class=integrity-columns><section class=integrity-sub><h4>Historique du groupe</h4>'+
  integrityRecords(desk.player,waiting?"Un contrôle est en cours ; consulte le dossier ci-dessous.":"Aucun événement dans le registre du groupe.")+
  '</section><section class=integrity-sub><h4>Signalements transmis</h4>'+
  integrityRecords(desk.reports,"Aucun signalement transmis.",true)+'</section></div>'+leads+'</section>';
}
function openIntegrityMandate(x){
 const m=x?.ui?.integrity?.mandate;
 if(!m?.ready)return;
 modal('<section class=integrity-review><div class=label>PROPOSITION HORS PROCÉDURE / AVANT DÉCISION</div><h2>Mandat opaque</h2>'+
  '<p>Cette opération fictive n’est pas un placement garanti. Tu risques la perte intégrale de la mise et une sanction si un contrôle aboutit.</p>'+
  integrityMetrics([["Mise débitée à la confirmation",integrityValue(m.stake)],["Versement brut seulement en cas de succès",integrityValue(m.payout)],
   ["Résultat dans",Number.isFinite(m.hours)?unit(m.hours,"h simulées",1):"Non communiqué"],["Chance de versement",integrityPercent(m.success)],
   ["Risque de contrôle si le versement a lieu",integrityPercent(m.control)]])+
  '<p class=integrity-notice>Un versement ne ferme pas le dossier de conformité. Un contrôle ou une sanction peut intervenir ensuite.</p><div class=group>'+
  button("integrity-mandate-confirm","Engager la mise · "+integrityValue(m.stake),"","danger")+button("close","Refuser sans frais","","primary")+'</div></section>');
}

// Remboursement et rachat : le brouillon ne touche pas la caisse.
// Une confirmation réseau incertaine verrouille un nouvel ordre jusqu’au reçu.
const vdDebtMoney=c=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",minimumFractionDigits:2}).format(c/100);
const vdDebtRate=r=>new Intl.NumberFormat("fr-FR",{style:"percent",maximumFractionDigits:2}).format(r);
let vdDebtOpenId=null,vdDebtQuoteState=null,vdDebtReceiptState=null,vdDebtInfo="",vdDebtBusy=false,vdDebtMemory=null,vdDebtRetry=false;
const vdDebtDraft={kind:"prepay",principal:"",bank:""};
function vdDebtPending(){
 try{return JSON.parse(localStorage.getItem("vd.termDebtPending.v1")??"null")??vdDebtMemory;}catch{return vdDebtMemory;}
}
function vdDebtRemember(action){
 vdDebtMemory=action;
 try{if(action)localStorage.setItem("vd.termDebtPending.v1",JSON.stringify(action));else localStorage.removeItem("vd.termDebtPending.v1");}catch{}
}
function vdDebtReceipt(r){
 if(!r)return "";
 return `<section class="tile" id="vd-debt-receipt"><h4>Reçu · prêt n°${r.loanId}${r.newLoanId?" → n°"+r.newLoanId:""}</h4>
 <p>${e(r.message)}</p>${row("Capital concerné",vdDebtMoney(r.principalCents))}${row("Indemnité (IRA)",vdDebtMoney(r.iraCents))}
 ${row("Frais de rachat",vdDebtMoney(r.feeCents))}${row("Débit net",vdDebtMoney(r.totalCents))}${row("Solde après opération",vdDebtMoney(r.balanceCents))}
 <p class=meta>Référence serveur : ${e(r.id)}</p></section>`;
}
function vdTermDebtDesk(g,u){
 const d=u.termDebtDesk;if(!d)return "";
 const pending=vdDebtPending(),scope=g.marketOrderScope??"legacy";
 const controls=pending?(pending.scope!==scope?button("debt-forget","Écarter la référence de l’ancienne campagne","","ghost"):
  button("debt-check","Vérifier le même reçu","","primary")+(vdDebtRetry?button("debt-retry","Rejouer exactement le même ordre","","ghost"):"")):"";
 return `<section id="vd-debt-desk" class="card"><p class=label>BANQUE / ENCOURS</p><h3>Remboursement anticipé et rachat de prêts</h3>
 <p>Le devis est gratuit. Il conserve la durée restante ; un remboursement partiel diminue la mensualité. Une clôture retire les échéances de l’Agenda.</p>
 ${vdDebtInfo?'<p role=status>'+e(vdDebtInfo)+'</p>':""}${controls}${vdDebtReceipt(vdDebtReceiptState??d.receipts[0])}
 ${d.loans.length?d.loans.map(l=>`<article class=tile data-debt-loan="${l.id}"><h4>Prêt n°${l.id} · ${e(l.lender)}</h4>
 ${row("Capital restant",vdDebtMoney(l.balanceCents))}${row("Mensualité",vdDebtMoney(l.paymentCents))}
 ${row("Durée restante",unit(l.term,"mois",0))}${row("Taux annuel",vdDebtRate(l.rate))}
 ${pending?"":button("debt-open","Simuler un remboursement ou un rachat",'data-id="'+l.id+'"',"primary")}</article>`).join(""):"<p>Aucun prêt amortissable actif. La ligne de crédit se gère séparément.</p>"}</section>`;
}
function vdDebtCompare(l){
 return `<section><h4>Rachats comparés · même durée restante</h4>${l.refinance.map(q=>`<article class=tile><strong>${e(q.bankName)}</strong>
 ${q.ok?row("Taux / échéance",vdDebtRate(q.rate)+" · "+vdDebtMoney(q.paymentCents))+
 row("Frais + indemnité",vdDebtMoney(q.totalCents))+row("Gain net estimé",vdDebtMoney(q.netGainCents)):""}
 ${q.reason?'<p class=meta>'+e(q.reason)+'</p>':""}</article>`).join("")}</section>`;
}
function vdDebtModal(){
 const l=snapshot?.ui?.termDebtDesk?.loans.find(x=>x.id===vdDebtOpenId);if(!l)return;
 const q=vdDebtQuoteState;
 modal(`<p class=label>BANQUE / SIMULATION</p><h2>Prêt n°${l.id} · ${e(l.lender)}</h2>
 <form id="vd-debt-form"><label>Opération <select name=kind>${[["prepay","Remboursement partiel"],["full","Remboursement total"],["refinance","Rachat du prêt"]].map(([k,v])=>'<option value="'+k+'"'+(vdDebtDraft.kind===k?' selected':'')+'>'+v+'</option>').join("")}</select></label>
 <label>Capital (en euros, remboursement partiel) <input type=number name=principal step=.01 min=.01 max="${l.balanceCents/100}" value="${e(vdDebtDraft.principal)}"></label>
 <label>Établissement de rachat <select name=bank>${l.refinance.map(v=>'<option value="'+e(v.bank)+'"'+(vdDebtDraft.bank===v.bank?' selected':'')+'>'+e(v.bankName)+'</option>').join("")}</select></label>
 <button class="btn primary" type=submit>Calculer le devis</button></form>
 ${q?.ok?`<section class=tile id="vd-debt-quote"><h4>Devis sans débit</h4>${row("Capital concerné",vdDebtMoney(q.principalCents))}
 ${row("Indemnité (IRA)",vdDebtMoney(q.iraCents))}${row("Frais du nouveau prêteur",vdDebtMoney(q.feeCents))}
 ${row("Débit net à confirmer",vdDebtMoney(q.totalCents))}${row("Économie brute d’intérêts",vdDebtMoney(q.interestSavedCents))}
 ${row("Gain net après frais",vdDebtMoney(q.netGainCents))}
 ${row("Nouvelle mensualité",q.balanceCents?vdDebtMoney(q.paymentCents):"Prêt soldé")}
 ${q.due?row("Prochaine échéance",e(caseMoment(q.due))):""}${q.reason?'<p class=warn>'+e(q.reason)+'</p>':""}
 ${q.canConfirm?button("debt-confirm","Confirmer cette opération","","primary"):""}</section>`:q?'<p role=status>'+e(q.reason)+'</p>':""}
 <p class=meta>Simulation de jeu : IRA limitée au plus petit montant entre 1 % du capital remboursé et trois mois d’intérêts sur ce capital. Le moteur ne comptabilise pas d’intérêts courus entre deux échéances ; un prêt exigible ou en retard doit d’abord être régularisé.</p>
 <details${vdDebtDraft.kind==="refinance"?" open":""}><summary>Voir le comparatif des rachats</summary>${vdDebtCompare(l)}</details>`);
}
function vdDebtRefresh(x){
 if(tab==="market"&&x?.game&&x?.ui)show(x,true);
 else if(tab==="market"&&snapshot)show(snapshot,true);
}
async function vdDebtSubmit(a){
 vdDebtBusy=true;vdDebtRetry=false;vdDebtRemember(a);vdDebtInfo="Confirmation en cours…";vdDebtRefresh();
 try{
  const x=await api("/api/play",{op:"action",view:"market",action:a});
  if(x.debtReceipt){vdDebtReceiptState=x.debtReceipt;vdDebtInfo=x.debtReceipt.message;vdDebtRemember(null);vdDebtRefresh(x);}
  else if(x.ok&&x.rejected&&x.debtDeferred===false){vdDebtInfo=x.msg??"Ordre refusé sans effet.";vdDebtRemember(null);}
  else vdDebtInfo="Réponse incertaine. Vérifie la référence avant un autre ordre.";
 }catch{vdDebtInfo="Réponse perdue. Vérifie le même reçu avant un autre ordre.";}
 finally{vdDebtBusy=false;vdDebtRefresh();}
}
async function vdDebtLookup(a){
 vdDebtBusy=true;vdDebtRetry=false;
 try{
  const x=await api("/api/debt/status",{id:a.requestRef,scope:a.scope});
  if(x.debtReceipt){vdDebtReceiptState=x.debtReceipt;vdDebtInfo=x.debtReceipt.message;vdDebtRemember(null);await read(true);}
  else if(x.ok){vdDebtInfo="Aucune exécution retrouvée. Tu peux rejouer exactement la même référence.";vdDebtRetry=true;}
  else vdDebtInfo=x.error??"Vérification indisponible. La référence reste en attente.";
 }catch{vdDebtInfo="Vérification indisponible. La référence reste en attente.";}
 finally{vdDebtBusy=false;vdDebtRefresh();}
}
if(typeof document!=="undefined"){
 document.addEventListener("input",ev=>{if(!ev.target?.closest?.("#vd-debt-form"))return;vdDebtQuoteState=null;document.querySelector("#vd-debt-quote")?.remove();});
 document.addEventListener("submit",async ev=>{
  const f=ev.target;if(f?.id!=="vd-debt-form")return;
  ev.preventDefault();if(vdDebtBusy||vdDebtPending())return;
  vdDebtBusy=true;const v=new FormData(f);vdDebtDraft.kind=String(v.get("kind"));vdDebtDraft.principal=String(v.get("principal")??"");vdDebtDraft.bank=String(v.get("bank")??"");
  const terms=vdDebtDraft.kind==="refinance"?{id:vdDebtOpenId,kind:"refinance",bank:vdDebtDraft.bank}:
   {id:vdDebtOpenId,kind:"prepay",principalCents:vdDebtDraft.kind==="full"?null:Math.round(Number(vdDebtDraft.principal)*100)};
  try{const x=await api("/api/play",{op:"debtQuote",view:"market",quote:terms});
   vdDebtQuoteState=x.ui?.debtQuote?{...x.ui.debtQuote,terms,scope:x.game?.marketOrderScope??"legacy"}:{ok:false,reason:x.error??x.msg??"Aucun devis disponible."};
  }catch{vdDebtQuoteState={ok:false,reason:"Devis indisponible. Aucun débit."};}
  finally{vdDebtBusy=false;if(document.getElementById("modal")?.open&&tab==="market")vdDebtModal();}
 });
 document.addEventListener("click",ev=>{
  const b=ev.target?.closest?.('button[data-a^="debt-"]');
  if(!b||b.disabled||vdDebtBusy||tab!=="market")return;
  ev.preventDefault();ev.stopImmediatePropagation();
  const pending=vdDebtPending(),scope=snapshot?.game?.marketOrderScope??"legacy";
  if(b.dataset.a==="debt-check"&&pending){void vdDebtLookup(pending);return;}
  if(b.dataset.a==="debt-retry"&&pending?.scope===scope&&vdDebtRetry){void vdDebtSubmit(pending);return;}
  if(b.dataset.a==="debt-forget"&&pending?.scope!==scope){vdDebtRemember(null);vdDebtInfo="Référence précédente écartée.";vdDebtRefresh();return;}
  if(pending)return;
  if(b.dataset.a==="debt-open"){vdDebtOpenId=Number(b.dataset.id);vdDebtQuoteState=null;Object.assign(vdDebtDraft,{kind:"prepay",principal:"",bank:""});vdDebtModal();}
  if(b.dataset.a==="debt-confirm"&&vdDebtQuoteState?.canConfirm&&vdDebtQuoteState.scope===scope){
   const q=vdDebtQuoteState;vdDebtQuoteState=null;document.getElementById("modal")?.close();
   void vdDebtSubmit({type:"debtConfirm",...q.terms,quote:q.token,scope,requestRef:crypto.randomUUID()});
  }
 },true);
}
