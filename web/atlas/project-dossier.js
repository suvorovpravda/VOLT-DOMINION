const dossierStages={finance:"Montage financier",permit:"Permis et avis municipal",approved:"Permis accordé",build:"Chantier",done:"Livré",blocked:"Financement bloqué",refused:"Permis refusé"};
const dossierOrder=["finance","permit","approved","build","done"];
const dossierSelected=new Map(),dossierOpen=new Set();
function chooseProjectPhase(id,k){if(Number.isInteger(id)&&dossierOrder.includes(k))dossierSelected.set(id,k);}
function keepProjectDisclosures(container){
 if(!container)return;
 for(const d of container.querySelectorAll("details[data-dossier-express]")){
  const id=Number(d.dataset.dossierExpress);
  if(d.open)dossierOpen.add(id);else dossierOpen.delete(id);
 }
}
const caseMoment=t=>Number.isInteger(t)?"J"+(Math.floor((t+96)/288)+1)+" · "+String(Math.floor((t+96)%288/12)).padStart(2,"0")+":"+String((t%12)*5).padStart(2,"0"):"Non consigné";
const projectDuration=t=>{
 const min=Math.max(0,Math.round(t*5)),h=Math.floor(min/60),d=Math.floor(h/24),parts=[];
 if(d)parts.push(d+" j");if(h%24)parts.push(h%24+" h");if(min%60||!parts.length)parts.push(min%60+" min");
 return parts.join(" ");
};
const projectDeadline=(t,now)=>caseMoment(t)+" · Reste "+projectDuration(t-now)+" de jeu";
function projectReceipt(p,stage){
 const x=p.expressHistory?.[stage];if(!x)return "";
 const paid=x.paid!=null?(x.ticker?unit(x.paid,x.ticker,4)+(x.cryptoValue?" · équivalent "+money(x.cryptoValue):""):money(x.paid)):null;
 if(x.status==="failed")return `<div class="dossier-receipt warn"><strong>Délai inchangé</strong><p>L’intermédiaire n’a obtenu aucun créneau. ${paid?"Honoraires débités : "+paid+".":"Les frais restent dus."}</p></div>`;
 return `<div class=dossier-receipt><strong>Gain sur cette étape : ${projectDuration(x.from-x.to)}</strong><dl><div><dt>Ancienne échéance</dt><dd>${caseMoment(x.from)}</dd></div><div><dt>Nouvelle échéance</dt><dd>${caseMoment(x.to)}</dd></div>${paid?`<div><dt>Montant débité</dt><dd>${paid}</dd></div>`:""}</dl></div>`;
}
function dossierStatus(p){
 return p.stage==="blocked"?0:p.stage==="refused"?1:dossierOrder.indexOf(p.stage);
}
// Amounts are simulated euros; round the gap upward so the shown amount always covers it.
const financeGap=x=>unit(Math.ceil(x*1000-1e-7),"€",0);
const projectEuro=x=>unit(x*1000,"€",0);
const dossierAidLabels={municipal:"Mairie",intercommunal:"Intercommunalité",department:"Département",region:"Région",state:"État"};
const dossierAidName=(key,a)=>a?.label??dossierAidLabels[key]??"Guichet public";
function dossierAidWindow(a){
 return a.open===false&&Number.isInteger(a.reopensAt)?"Réouverture : "+caseMoment(a.reopensAt):
  Number.isInteger(a.closesAt)?"Clôture : "+caseMoment(a.closesAt):"Sans fenêtre fixe";
}
function dossierAidCards(p,g){
 const all=p.aidOptions??[], pending=Object.entries(p.aids??{}).filter(([,x])=>x.status==="pending");
 if(!all.length&&!pending.length&&!p.aidBlocker)return "";
 const available=all.filter(a=>a.eligible).sort((a,b)=>b.amount-a.amount);
 const other=all.filter(a=>!a.eligible).sort((a,b)=>(a.open===false?0:1)-(b.open===false?0:1));
 const next=other.filter(a=>a.open===false&&Number.isInteger(a.reopensAt)).sort((a,b)=>a.reopensAt-b.reopensAt)[0];
 const count=available.length, title=count?count+(count>1?" aides à demander":" aide à demander"):pending.length?"Tes demandes sont en cours":"Aucun dépôt possible maintenant";
 const nextText=p.aidBlocker??(next?dossierAidName(next.key,next)+" : rouvre dans "+projectDuration(next.reopensAt-g.t)+" de jeu. L’éligibilité sera revue à la réouverture.":"Vérifie les motifs avant de compter sur une aide pour ce chantier.");
 const draw=a=>{
  const name=dossierAidName(a.key,a);
  const state=a.eligible?"Dépôt possible":a.open===false?"Fermé":({budget:"Budget engagé",criteria:"Critères non remplis",limit:"Plafond atteint"})[a.availability]??"Non accessible";
  const timing=a.open===false&&Number.isInteger(a.reopensAt)?"Rouvre dans "+projectDuration(a.reopensAt-g.t)+" · "+caseMoment(a.reopensAt):dossierAidWindow(a);
  return '<article class="project-aid-card '+(a.eligible?"aid-open":"")+'"><header><div><strong>'+e(name)+'</strong><small>'+e(a.program??"Aide au projet")+'</small></div><span class=chip>'+e(state)+'</span></header>'+
   (a.eligible?(a.conditions?'<p>'+e(a.conditions)+'</p>':""):'<p>'+e(a.reason??"")+'</p>')+'<small>'+e(timing)+'</small>'+
   (a.eligible?row("Aide maximale",money(a.amount))+row("Réponse après dépôt",e(projectDuration(a.ticks)))+
    button("projectAidRequest","Déposer la demande",`data-id="${p.seq}" data-k="${e(a.key)}"`,"primary"):"")+'</article>';
 };
 const key="aid-dossier-"+p.seq, requests=pending.map(([k,x])=>{
  const q=p.aidPriority?.find(o=>o.key===k);
  const note=x.priority?"Créneau prioritaire réservé · "+money(x.priority.fee)+" débités.":"L’instruction ne garantit pas l’accord.";
  return `<article class="project-aid-card aid-instruction"><header><div><strong>${e(dossierAidName(k,x))}</strong><small>${e(x.program??"Demande d’aide")}</small></div><span class=chip>En instruction</span></header><p>${e(note)}</p><small>${e(projectDeadline(x.at,g.t))}</small>${q?button("project-aid-priority-review",q.affordable?"Voir le créneau prioritaire":"Créneau prioritaire · solde insuffisant",`data-id="${p.seq}" data-k="${e(k)}" ${q.affordable?"":"disabled"}`,"ghost"):""}</article>`;
 }).join("");
 return `<section class=project-aid-board id="project-aid-${p.seq}" tabindex="-1"><header class=project-aid-overview><span class=label>FINANCEMENT PUBLIC</span><h4>${e(title)}</h4><p>${e(count?"Compare les montants et les délais. Une aide accordée réduit le coût du chantier.":nextText)}</p></header>
 ${requests?'<div class=project-aid-grid>'+requests+'</div>':""}
 ${count?'<div class=project-aid-grid>'+available.map(draw).join("")+'</div>':""}
 ${other.length&&!count?'<div class=project-aid-grid>'+other.map(draw).join("")+'</div>':other.length?`<details class=project-aid-unavailable data-live-details="${key}"${liveDisclosures.has(key)?" open":""}><summary>Voir les aides non accessibles (${other.length})</summary><div class=project-aid-grid>${other.map(draw).join("")}</div></details>`:""}</section>`;
}
function openProjectAidPriority(p,key,g){
 const q=p?.aidPriority?.find(o=>o.key===key);
 if(!q?.affordable)return;
 modal('<div class=label>GUICHETS PUBLICS / INSTRUCTION PRIORITAIRE</div><h2>'+e(dossierAidName(key,p.aids[key]))+'</h2>'+
  row("Réponse sans priorité",e(projectDeadline(q.from,g.t)))+row("Réponse avec priorité",e(projectDeadline(q.at,g.t)))+
  row("Temps gagné sur cette demande",e(projectDuration(q.from-q.at)))+row("Frais non remboursés",money(q.fee))+
  '<p>Le créneau accélère la réponse, pas l’accord. Si une autre aide est encore en instruction, le dossier peut rester en attente.</p><div class=group>'+
  button("project-aid-priority-confirm","Confirmer · "+money(q.fee),`data-id="${p.seq}" data-k="${e(key)}" data-fee="${q.fee}"`,"primary")+
  button("close","Garder le délai normal","","ghost")+'</div>');
}
// Read-only before a deposit; the Worker owns all the terms and blockers.
let projectAidDeskChoice=null;
const projectAidDeskModelKey=m=>m.k+":"+(m.model??"");
// Decode a single server quote; no client-side eligibility or amount calculation.
function projectAidDeskQuote(d,k,model,z){
 const m=d?.catalog?.find(x=>catalogueKey(x,k,model)), raw=m?.quotes?.[z];
 if(!raw)return null;
 const [cost,deposit,aidCap,token,terrain,km,transport,extraHours,totalDays,loadMW,gridMW,needsHighVoltage,blockerRefs,aidRefs,lossRate]=raw;
 const blockers=blockerRefs.map(i=>d.blockerTerms[i]);
 const aids=Object.fromEntries(aidRefs.map(([i,amount],n)=>[d.aidKeys[n],{...d.aidTerms[i],amount}]));
 return {cost,deposit,aidCap,terrain:d.terrainTerms?.[terrain]??terrain,km,transport,extraHours,totalDays,loadMW,gridMW,needsHighVoltage,lossRate,
  materials:{...m.materials,token},blocked:!!blockers.length,allowed:!blockers.length,reason:blockers[0]??null,blockers,aids};
}
function projectAidDeskCandidate(d){
 if(!d?.catalog?.length||!d.sectors?.length)return null;
 const sector=d.sectors.find(s=>s.z===projectAidDeskChoice?.z)??d.sectors.find(s=>s.owned)??d.sectors[0];
 const model=d.catalog.find(m=>projectAidDeskModelKey(m)===projectAidDeskChoice?.model)??d.catalog[0];
 const quote=projectAidDeskQuote(d,model.k,model.model,sector.z);
 return quote?{sector,model,quote}:null;
}
function projectAidDeskSelect(snapshot){
 const d=snapshot?.ui?.projectAidDesk, root=document.getElementById("project-aid-desk");
 const raw=root?.querySelector('[name=aid-sector]')?.value, model=root?.querySelector('[name=aid-model]')?.value, z=Number(raw);
 if(raw==null||!d?.sectors?.some(s=>s.z===z)||!d.catalog?.some(m=>projectAidDeskModelKey(m)===model))return false;
 projectAidDeskChoice={z,model};
 return true;
}
function openProjectAidDeskBudget(snapshot){
 const d=snapshot?.ui?.projectAidDesk, c=projectAidDeskCandidate(d);
 if(!c?.quote.allowed)return;
 const model={...c.model,quotes:{[c.sector.z]:c.quote}};
 openProjectBudget(model.k,c.sector.z,snapshot.game,{...snapshot.ui,catalog:[model]},model.model);
}
function projectAidDeskPanel(d){
 const c=projectAidDeskCandidate(d);if(!c)return "";
 const {sector,model,quote}=c, spec=selected=>selected?" selected":"";
 const choices='<div class=group><label>Secteur <select id=vd-aid-sector name=aid-sector>'+d.sectors.map(s=>
  '<option value="'+s.z+'"'+spec(s.z===sector.z)+'>'+e(s.name+(s.owned?"":" · hors concession"))+'</option>').join("")+
  '</select></label><label>Installation <select id=vd-aid-model name=aid-model>'+d.catalog.map(m=>
  '<option value="'+e(projectAidDeskModelKey(m))+'"'+spec(projectAidDeskModelKey(m)===projectAidDeskModelKey(model))+'>'+e(m.name)+'</option>').join("")+
  '</select></label>'+button("project-aid-check","Vérifier l’éligibilité","","primary")+'</div>';
 const verdict=quote.allowed?'<p>Une demande est possible seulement pour les guichets indiqués « Éligible au dépôt ». Cela ne constitue pas un accord.</p>':
  '<div role=status class=warn><strong>Dépôt indisponible</strong><ul>'+(quote.blockers??[quote.reason]).filter(Boolean).map(r=>'<li>'+e(r)+'</li>').join("")+
  '</ul><p>Les aides ci-dessous restent indicatives tant que ces conditions ne sont pas remplies.</p></div>';
 const cards=Object.entries(quote.aids).map(([key,a])=>{
  const state=a.eligible?(quote.allowed?"Éligible au dépôt":"Critères du guichet satisfaits · dépôt bloqué"):
   ({closed:"Guichet fermé",budget:"Enveloppe déjà engagée",criteria:"Critères non remplis",limit:"Montant indisponible"})[a.availability]??"Non éligible";
  return '<article class="project-aid-card"><header><div><strong>'+e(dossierAidName(key,a))+'</strong><small>'+e(a.program)+'</small></div><span class=chip>'+e(state)+'</span></header>'+
   '<p>'+e(a.reason)+'</p>'+row("Conditions",e(a.conditions))+row("Aide estimée",a.eligible?money(a.amount):"Non mobilisable")+
   row("Fenêtre",e(dossierAidWindow(a)))+(a.eligible?row("Instruction",e(projectDuration(a.ticks))):"")+'</article>';
 }).join("");
 return '<section class="tile project-aid-board" id=project-aid-desk aria-labelledby=project-aid-desk-title><p class=label>ADMINISTRATION / FINANCEMENT PUBLIC</p>'+
  '<h3 id=project-aid-desk-title>Aides avant dépôt</h3><p>Vérifie un projet avant tout acompte et avant le permis. Ce diagnostic ne crée ni dossier, ni demande, ni mouvement de caisse.</p>'+
  choices+'<h4>'+e(model.name)+' · '+e(sector.name)+'</h4><p class=meta>Conditions au '+e(caseMoment(d.at))+'. Recalcul au dépôt.</p>'+verdict+
  (model.k==="hvdc"&&Number.isFinite(quote.lossRate)?row("Transit maximal",unit(quote.loadMW,"MW",0))+row("Pertes par traversée",unit(100*quote.lossRate,"%",2))+row("Corridor",unit(quote.km,"km",2))+row("Durée hors instruction",unit(quote.totalDays,"jours simulés",0)):"")+
  row("Budget estimé",money(quote.cost))+row("Acompte éventuel",money(quote.deposit))+row("Cumul maximal des aides (30 %)",money(quote.aidCap))+
  '<p>Une aide accordée est affectée au chantier et réduit le reste à financer. Une prime de mise en service est distincte.</p>'+
  (cards?'<div class=project-aid-grid>'+cards+'</div>':"")+
  (quote.allowed?'<div class=group>'+button("project-aid-budget","Ouvrir le montage financier sans déposer","","primary")+'</div>':"")+'</section>';
}
function projectAidCalendar(u){
 const rows=(u.aidCalendar??[]).map(a=>row(e(dossierAidName(a.key,a)),e(a.program)+" · "+e(dossierAidWindow(a)))).join("");
 return rows?card("Calendrier des aides","<p>Les guichets à dates fixes ferment une journée de jeu entre deux campagnes. Chaque programme a ses critères.</p>"+rows,"GUICHETS PUBLICS"):"";
}
function projectFundingRoom(p){
 const c=p.capital;
 const listed=Math.max(0,c.creditAvailable??0), usable=!c.creditPending&&!c.bankHold&&!p.credit&&listed>=100?listed:0;
 return {listed,usable,afterDraw:Math.max(0,c.gap-usable)};
}
function projectFinanceBrief(p,g){
 const c=p.capital;if(!c?.status)return "";
 const id=`data-id="${p.seq}"`;
 const cashAction=(label,style="primary")=>button("project-finance-review",label,id,style);
 const creditAction=(label="Ouvrir le tirage affecté",style="primary")=>button("project-credit-open",label,id,style);
 const bankAction=(label="Ouvrir Banque → Financements",style="primary")=>button("project-bank-open",label,id,style);
 const budget=button("project-finance-budget","Voir le budget",id,"ghost");
 const {listed,usable,afterDraw}=projectFundingRoom(p), offers=(p.aidOptions??[]).filter(x=>x.eligible).sort((a,b)=>b.amount-a.amount),best=offers[0];
 const aidAction=best?button("projectAidRequest","Solliciter : "+e(dossierAidName(best.key,best)),id+` data-k="${e(best.key)}"`,"primary"):"";
 let title,note,action="",secondary="",tone="wait";
 if(c.status==="nordhavn"){
  title="Financement Nordhavn réservé";
  note="Le fonds a financé le dépôt. Aucun autre tirage avant le permis et le lancement explicite du chantier.";
  action=budget;
 }else if(c.status==="aid-pending"){
  title="En attente des réponses aux aides";
  note="Dernière décision attendue : "+(c.aidPendingAt>g.t?projectDeadline(c.aidPendingAt,g.t):"au prochain calcul")+". Seules les aides accordées sont déduites. Pas de tirage ni de nouveau débit avant les réponses.";
 }else if(c.status==="credit-confirmation"&&c.gap===0){
  const canCash=p.stage==="blocked";
  title=usable?"Confirmer le crédit affecté":"Pas de tirage disponible pour ce dossier";
  note="Choisir le crédit n’a rien emprunté. La trésorerie suffit à couvrir le reste. "+(canCash?"Tu peux relancer sans nouvel emprunt.":"Si tu ne veux pas emprunter, attends que le dossier passe en attente au contrôle financier, puis sélectionne la trésorerie.");
  action=canCash?cashAction("Confirmer le paiement sur trésorerie"):usable?creditAction():bankAction();
  if(canCash&&usable)secondary=creditAction("Voir l’option à crédit","ghost");
 }else if(c.status==="cash-gap"||c.status==="credit-confirmation"){
  title="Il manque "+financeGap(c.gap);
  note=p.stage==="blocked"?"Le chantier reste bloqué, sans nouveau débit.":"Sans fonds suffisants au contrôle financier, le chantier restera bloqué.";
  if(usable&&afterDraw===0){
   action=creditAction("Financer l’écart avec un tirage");secondary=bankAction("Voir la ligne de crédit","ghost");
   note+=" La tranche actuelle peut couvrir le montant manquant si tu confirmes le tirage.";
  }else{
   note+=usable?" Un tirage au maximum ne débloque pas ce dossier. Vérifie comment financer le reste avant de t’endetter.":" Aucun nouveau tirage n’est affectable à ce chantier maintenant.";
   if(best){
    action=aidAction;
    note+=" "+dossierAidName(best.key,best)+" : aide possible jusqu’à "+projectEuro(best.amount)+", sans garantie d’accord.";
    if(best.amount<afterDraw)note+=" Cette aide seule ne couvre pas l’écart restant après le crédit disponible.";
   }else{
    note+=" Aucune nouvelle aide n’est actuellement accessible pour ce dossier.";
    action=bankAction("Vérifier la ligne et les possibilités de prêt");
    if(p.aidOptions?.length&&!usable){
     const pick=dossierSelected.get(p.seq)??dossierOrder[Math.max(0,dossierStatus(p))];
     secondary=button(pick==="finance"?"project-aid-jump":"dossier-phase","Voir les motifs et les dates des aides",id+' data-k="finance"',"ghost");
    }
   }
   if(usable)secondary=creditAction("Voir le tirage partiel","ghost");
   else if(best)secondary=bankAction("Vérifier le crédit","ghost");
  }
 }else if(c.status==="ready"){
  tone="ready";title="Fonds disponibles : tu peux relancer";note=c.needed>0?"Après confirmation, le solde est réservé au projet. Le dossier reprend au contrôle financier.":"Le budget est déjà couvert. Relance le dossier sans nouveau débit.";
  action=cashAction(c.needed>0?"Vérifier et réserver les fonds":"Relancer sans nouveau débit");
 }else{
  if(p.stage!=="finance")return "";
  tone="ready";title="Montage financier en cours";note=p.at>g.t?"Vérification prévue : "+projectDeadline(p.at,g.t)+".":"En attente du prochain relevé.";
 }
 if((c.status==="aid-pending"||c.status==="preparing")&&g.speed===0&&!g.shift)note+=" L’horloge est en pause.";
 const bankState=c.bankHold?"Crédit indisponible : "+c.bankHold.label+(c.bankHold.reviewAt>g.t?" Réexamen : "+caseMoment(c.bankHold.reviewAt)+".":""):
  c.bankRequest?"Une demande bancaire est déjà en cours"+(c.bankDecisionAt>g.t?" ; réponse prévue "+caseMoment(c.bankDecisionAt):"")+". Elle n’est pas encore un tirage.":
  c.lastBankDecision?.approved?"Dernière décision bancaire : "+projectEuro(c.lastBankDecision.amount)+" approuvés. Ce montant ne correspond pas forcément au plafond affectable à ce dossier.":c.lastBankDecision?.approved===false?"Dernière demande bancaire refusée. Consulte Financements pour examiner la décision.":"";
 const extra=p.credit?"Un prêt a déjà été affecté à ce dossier. Le jeu ne permet pas un second tirage direct ici.":
  !c.creditPending&&listed>0&&listed<100?"La tranche affichée est inférieure au minimum de "+projectEuro(100)+" par tirage.":"";
 const f=projectNordhavnBudget(p);
 const summary=f?[["Fonds Nordhavn · déjà tiré",projectEuro(f.paid)],["Solde prévu via Nordhavn",projectEuro(f.draw)],["Apport prévu au lancement",projectEuro(f.own)]]:
  [["Reste à réserver",projectEuro(c.needed)],["Trésorerie",projectEuro(c.balance)],["Tirage affectable maintenant",projectEuro(usable)]];
 if(!f&&c.gap>0&&!c.creditPending)summary.push(["Manque après tirage maximal",financeGap(afterDraw)]);
 return `<section class="project-finance-brief ${tone}" aria-label="État du financement"><div class=label>À FAIRE · FINANCEMENT</div><h4>${e(title)}</h4>
 <p>${e(note)}</p><dl>${summary.map(([k,val])=>`<div><dt>${e(k)}</dt><dd>${e(val)}</dd></div>`).join("")}</dl>
 ${c.aidApproved>0?`<p class=meta>Aides déjà déduites : ${e(projectEuro(c.aidApproved))}.</p>`:""}
 ${extra?`<p class=meta>${e(extra)}</p>`:""}${bankState?`<p class=meta>${e(bankState)}</p>`:""}<div class=group>${action}${secondary}${budget}</div></section>`;
}
function projectNordhavnBudget(p) {
 const f=p.nordhavnFinance,c=p.capital;
 if(!f||!c)return null;
 const total=Math.max(0,c.needed??0), own=Math.min(total,Math.max(0,f.own??0));
 return {own,draw:p.stage==="cancelled"||p.stage==="refused"?0:Math.max(0,total-own),paid:f.drawn??0};
}
function openProjectFinanceBudget(p){
 const c=p?.capital;if(!c)return;
 const f=projectNordhavnBudget(p);
 const rows=[["Budget du chantier, transport compris",p.cost],["Dépôt déjà payé",p.deposit??0],["Fonds déjà réservés",p.funded??0],["Aides confirmées",c.aidApproved],["Reste à réserver",c.needed]];
 if(f){
  rows.push(["Fonds Nordhavn · déjà tiré",f.paid]);
  if(!["cancelled","refused","done","build"].includes(p.stage))
   rows.push(["Apport prévu au lancement",f.own],["Solde prévu via Nordhavn",f.draw]);
 }else{
  rows.push(["Trésorerie",c.balance],["Écart de trésorerie",c.gap],["Tirage affectable maintenant",projectFundingRoom(p).usable]);
  if(!c.creditPending&&c.gap>0)rows.push(["Manque après tirage maximal",projectFundingRoom(p).afterDraw]);
 }
 const next=f&&!["cancelled","refused","done","build"].includes(p.stage)?
  (p.stage==="approved"?"Permis accordé : le Fonds verse le solde au chantier quand tu émets l’ordre de service.":"Le solde du Fonds est réservé au chantier : il est tiré au lancement, après accord du permis."):
  "";
 modal('<div class=label>REGISTRE / BUDGET DU DOSSIER</div><h2>'+e(p.name)+'</h2>'+
 (f?'<p>Financement affecté : Fonds Nordhavn. Ce financement ne verse rien en caisse.</p>':'')+
 rows.map(([key,val])=>row(key,key==="Écart de trésorerie"||key==="Manque après tirage maximal"?financeGap(val):projectEuro(val))).join("")+
 (next?'<p>'+e(next)+'</p>':'')+
 '<p>Les aides en instruction ne sont pas déduites. Cette consultation ne déplace aucun fonds.</p>'+button("close","Fermer","","primary"));
}
function openProjectFinanceReview(p){
 const c=p?.capital;if(!c||p.stage!=="blocked"||c.creditPending||c.gap>0)return;
 const amount=projectEuro(c.needed);
 modal('<div class=label>REGISTRE / REPRISE DU FINANCEMENT</div><h2>'+e(p.name)+'</h2>'+
 row("À prélever et réserver maintenant",amount)+row("Trésorerie après réservation",projectEuro(c.balance-c.needed))+
 '<p>'+(p.financeChoice==="credit"?"Tu remplaces le financement à crédit par la trésorerie, sans nouvel emprunt. ":"")+'Le dossier revient à l’étape de contrôle financier.</p>'+
 '<div class=group>'+button("project-finance-confirm",c.needed>0?"Confirmer · "+amount:"Confirmer sans débit",`data-id="${p.seq}"`,"primary")+button("close","Annuler","","ghost")+'</div>');
}
function dossierFields(p,stage,g){
 const i=dossierOrder.indexOf(stage), current=dossierStatus(p), record=p.caseRecord??{}, past=i<current, blocked=p.stage==="blocked", denied=p.stage==="refused";
 const unable=denied&&i>1||blocked&&i>0;
 const doc={finance:["FICHE D’ENGAGEMENT","Montage financier"],permit:["URBANISME","Permis et avis municipal"],approved:["DÉCISION ADMINISTRATIVE","Permis accordé"],build:["DOSSIER DE TRAVAUX","Chantier"],done:["RÉCEPTION","Livraison et raccordement"]}[stage];
 const d=(label,v)=>row(label,v), budget=money(p.cost), infra=p.connection, transport=p.terrain?d("Transport et accès",money(p.terrain.transport)+" · "+unit(p.terrain.km,"km",0)):"";
 let items="",actions="";
 if(stage==="finance"){
  const c=p.capital, exact=n=>unit(n,"k€",3);
  items=d("Budget prévisionnel",budget)+transport+d("Dépôt réglé",money(p.deposit??0))+d(denied?"Réserve constituée":"Financement réservé",money(p.funded??0))
  +(c?d("Solde à engager",exact(c.needed))+d("Trésorerie disponible",exact(c.balance))+d("Écart de financement",c.gap?exact(c.gap):"Aucun"):"")
  +(denied?d("Réserve restituée",money(p.released??p.funded??0)):"")
  +(p.credit?d("Prêt d’investissement affecté",money(p.credit)):"")+(p.creditReturned?d("Capital annulé ou remboursé après refus",money(p.creditReturned)):"")
  +(c?.aidApproved?d("Aides déduites du budget",money(c.aidApproved)):"")
  +(record.resumed!=null?d("Dossier relancé",caseMoment(record.resumed)):"")
  +d("Prime conditionnelle",p.reward?money(p.reward):"Aucune")+d("Décision",blocked?"Financement bloqué":(past?"Financement réservé":"Instruction en cours"));
  const states={pending:"En instruction",approved:"Accordée",refused:"Refusée",withdrawn:"Annulée"};
  items+=Object.entries(p.aids??{}).map(([key,x])=>d(e(dossierAidName(key,x))+(x.program?" · "+e(x.program):"")+" · "+states[x.status],money(x.amount)+(x.status==="pending"?" · décision dans "+remain(x.at,g.t):" · "+e(x.reason??"")))).join("");
  if(p.nordhavnFinance)items+=d("Fonds Nordhavn · tiré",money(p.nordhavnFinance.drawn))+d("Apport prévu au lancement",money(p.nordhavnFinance.own));
  if(p.financeChoice==="credit")items+=d("Mode prévu","Crédit affecté sur ton ordre uniquement");
  actions=dossierAidCards(p,g);
  if(c?.status==="preparing"&&c.creditAvailable>=100&&!p.credit)actions+=button("project-credit-open","Affecter un prêt à ce chantier",`data-id="${p.seq}"`,"ghost");

 }else if(stage==="permit"){
  items=d("Service",e("Urbanisme · "+p.place))+d("Objet","Autorisation d’implantation")+d("Date de dépôt",caseMoment(record.permit))
   +d("Avis",denied?"Défavorable":past?"Favorable":current===1?"En instruction":"Dossier pas encore transmis")
   +d("Pièces prévues","Plan d’implantation · accès · desserte électrique")
   +(p.permitDocument?d("Pièce complémentaire",e(p.permitDocument.title)+" · "+caseMoment(p.permitDocument.at))+d("Honoraires d’étude",money(p.permitDocument.fee)):"")
   +(p.permitRisk!=null?d("Risque de refus estimé",unit(p.permitRisk,"%",1)):"");
  if(p.permitExtras?.length)actions=`<p class=meta>Une seule étude complémentaire par dossier. Elle réduit le risque sans garantir l’accord ; les honoraires ne sont pas remboursés.</p><div class=dossier-priority>${p.permitExtras.map(o=>`<section class=tile><strong>${e(o.title)}</strong><div class=meta>${e(o.description)}</div><div class=meta>Risque réduit de ${unit(o.points,"points",1)}</div>${button("projectPermitDocument",o.affordable?"Déposer · "+money(o.fee):"Solde insuffisant · "+money(o.fee),`data-id="${p.seq}" data-k="${o.key}" ${o.affordable?"":"disabled"}`)}</section>`).join("")}</div>`;
 }else if(stage==="approved"){
  items=d("Décision",denied?"Refus prononcé":current>=2?"Permis accordé":"Décision non rendue")
   +d("Autorité",e(p.place))+d("Date de décision",caseMoment(record.approved??record.refused))
   +d("Suite du dossier",current===2?"Ordre de service à émettre":current>2?"Ordre de service émis":"Attendre l’avis de l’urbanisme")
   +(p.worksPlan!=null?d("Durée de chantier prévue",projectDuration(p.worksPlan))+d("Raccordement","Non compris. À commander après réception."): "");
  if(current===2)actions=button("projectStart","Émettre l’ordre de service",`data-id="${p.seq}"`,"primary");
 }else if(stage==="build"){
  const progress=record.build!=null&&p.at>record.build&&current===3?Math.min(100,Math.max(0,100*(g.t-record.build)/(p.at-record.build))):null;
  items=d("Ordre de service",caseMoment(record.build))+d("Puissance nominale",unit(p.capacity,"MW",1))+transport
   +d("Avancement",current===4?"Réception prononcée":unit(progress,"%",0))
   +d("Livraison prévisionnelle",current===3&&p.at?projectDeadline(p.at,g.t):"—")
   +(p.terrain?.extraHours?d("Temps supplémentaire d’accès",projectDuration(p.terrain.extraHours*12)):"");
 }else{
  const ready=current===4, online=ready&&infra?.on;
  items=d("Procès-verbal de réception",ready?(record.done==null?"Reçu · date non consignée":caseMoment(record.done)):"Non émis")
   +d("Raccordement",!ready?"Non ouvert":infra?.legacy?"Raccordé":infra?.wireAt==null?"À commander":infra.wireAt>g.t?"Essais · "+remain(infra.wireAt,g.t):"Raccordé")
   +d("Frais de raccordement",ready&&infra&&!infra.legacy?money(infra.price):"—")
   +d("Mise en service",online?"En service":ready?"À démarrer après le raccordement":"Non disponible")
   +(record.online!=null?d("Premier démarrage",caseMoment(record.online)):"")
   +(p.reward?d("Prime municipale",p.rewardPaid?"Versée · "+money(p.reward):"Conditionnelle · "+money(p.reward)):"")
   +(p.opportunity?d("Prime du programme",p.opportunity.paid?"Versée · "+money(p.opportunity.bonus):g.t>p.opportunity.deadline?"Échéance dépassée · prime non versée":"Conditionnelle · "+money(p.opportunity.bonus)+" avant "+caseMoment(p.opportunity.deadline)):"");
  if(ready&&infra&&!online){
   if(infra.needsHighVoltage)actions=button("view","Préparer la liaison haute tension",'data-v="connections"',"primary");
   else if(!infra.linked)actions=button("dossier-plant","Voir le raccordement du secteur",`data-z="${p.z}"`,"primary");
   else if(!infra.legacy&&infra.wireAt==null)actions=button("line-wire-review",infra.affordable?"Voir le devis de raccordement · "+money(infra.price):"Solde insuffisant · "+money(infra.price),`data-id="${infra.id}" data-cost="${infra.price}" ${infra.affordable?"":"disabled"}`,"primary");
   else if(infra.legacy||infra.wireAt<=g.t)actions=infra.repairUntil>g.t||infra.wear>=100?button("dossier-plant","Voir la maintenance",`data-z="${p.z}"`):button("plantOnline","Mettre en service",`data-id="${infra.id}"`,"primary");
  }
 }
 const stamp=unable?"Étape bloquée":current<i?"À venir":current>i?"Traitée":"Étape actuelle";
 return `<section class=dossier-sheet aria-label="${doc[1]}"><header><div><div class=label>${doc[0]}</div><h4>${doc[1]}</h4></div><span class=chip>${stamp}</span></header>${items}${projectReceipt(p,stage)}${actions?`<div class=dossier-next>${actions}</div>`:""}</section>`;
}
function projectExpressOptions(p,u){
 const offer=p.expressOffer;
 if(!offer)return `<p role=status>${p.express?.[p.stage]?"Une demande a déjà été traitée pour cette étape.":!["finance","permit","build"].includes(p.stage)?"Cette étape ne peut pas être accélérée.":"Le délai restant est trop court pour ouvrir un créneau prioritaire."}</p>`;
 const duration=projectDuration, ticker=u.fleetTicker??"BTCN";
 const methods=[
  ["cash","Créneau prioritaire",money(offer.fee),offer.saving,"Gain garanti après paiement.",offer.cashAvailable<offer.fee,"Trésorerie insuffisante"],
  ["crypto","Paiement en Bitcon",unit(offer.crypto,ticker,4),offer.saving,offer.cryptoValue?"Même créneau : équivalent "+money(offer.cryptoValue)+", contre "+money(offer.fee)+" en euros.":"Cotation de conversion indisponible.",!offer.crypto||u.orivoltTotal<offer.crypto,!offer.crypto?"Cotation indisponible":"Solde Bitcon insuffisant"],
  ["broker","Mandat à un intermédiaire",money(offer.broker),offer.brokerSaving,`${Math.round(offer.brokerRisk*100)} % de risque d’échec. Les honoraires restent dus.`,offer.cashAvailable<offer.broker,"Trésorerie insuffisante"]
 ];
 return `<p>Priorité sur l’étape actuelle uniquement. Aucun financement ni permis n’est garanti.</p><div class=dossier-priority>${methods.map(([key,title,price,saving,note,unavailable,reason])=>`<section class=tile><div class=label>${title}</div><h4>${price}</h4><div class=meta>${key==="broker"?"Gain si succès":"Temps gagné"} : <strong>${duration(saving)}</strong></div><div class=meta>${key==="broker"?"Échéance si succès":"Nouvelle échéance"} : ${caseMoment(p.at-saving)}</div><p>${note}</p>${button("projectExpress",unavailable?reason:key==="broker"?"Mandater":"Réserver le créneau",`data-id="${p.seq}" data-k="${key}" ${unavailable?"disabled":""}`)}</section>`).join("")}</div>`;
}
const canReviewProjectCancel=p=>Number.isSafeInteger(p?.seq)&&p.seq>0&&["finance","blocked","permit","approved","build"].includes(p.stage)&&typeof p.cancelOffer?.key==="string"&&p.cancelOffer.key.length>0;
function projectCancelSettlement(q,confirmed=false){
 const parts=[
  [confirmed?"Acompte récupéré":"Acompte récupérable",q.depositRefund],[confirmed?"Réserve récupérée":"Réserve récupérable",q.reserveRefund],
  ["Acompte non récupéré",q.depositLoss],["Réserve non récupérée",q.reserveLoss],
  ["Crédit remboursé par la restitution",q.repay],["Crédit restant dû",q.creditLeft]
 ];
 return parts.map(([label,n])=>row(label,projectEuro(n))).join("")+row("Trésorerie récupérée",projectEuro(q.cashBack));
}
function openProjectCancel(p){
 if(!canReviewProjectCancel(p))return;
 const q=p.cancelOffer;
 const consequences=["Cette décision est irréversible. Les aides en instruction sont annulées, les aides accordées ne sont pas versées et la prime conditionnelle est perdue."];
 if(p.stage==="build")consequences.push("L’installation non achevée est retirée du parc. Les dépenses déjà engagées ne sont pas intégralement récupérables.");
 if(q.repay>0||q.creditLeft>0)consequences.push("Le remboursement du crédit affecté passe avant le retour d’argent en trésorerie.");
 modal(`<section class=project-cancel-sheet><div class=label>REGISTRE / ARRÊT DU PROJET</div><h2>Annuler le dossier</h2><p><strong>${e(p.name)} · ${e(p.place)}</strong></p>
 ${Number.isFinite(q.progress)?row("Avancement du chantier",unit(q.progress,"%",1)):""}
 ${projectCancelSettlement(q)}
 <div class=project-cancel-warning><strong>Avant de confirmer</strong>${consequences.map(x=>`<p>${e(x)}</p>`).join("")}</div>
 <div class=group>${button("close","Garder le dossier","","primary")}${button("project-cancel-confirm","Confirmer l’annulation",`data-id="${p.seq}" data-k="${e(q.key)}"`,"danger")}</div></section>`);
}
function projectCancelledArchive(projects){
 const cancelled=projects.filter(p=>p.stage==="cancelled").slice().sort((a,b)=>(b.cancellation?.at??0)-(a.cancellation?.at??0)||b.seq-a.seq);
 if(!cancelled.length)return "";
 const key="project-cancelled-archive";
 return `<details class=project-cancel-archive data-live-details="${key}"${liveDisclosures.has(key)?" open":""}><summary>Dossiers annulés · ${cancelled.length}</summary><div class=project-list>
 ${cancelled.map(p=>{const q=p.cancellation;
  return `<article class="tile project-cancel-record" id="dossier-file-${p.seq}"><div class=label>DOSSIER / ${escapeDossier(p.seq)} · ANNULÉ</div><h3>${e(p.name)} · ${e(p.place)}</h3>${q?`<p class=meta>Annulation enregistrée : ${caseMoment(q.at)}.</p><div aria-label="Reçu d’annulation">${projectCancelSettlement(q,true)}</div>`:"<p class=meta>Annulation archivée, montant non consigné.</p>"}</article>`;
 }).join("")}</div></details>`;
}
function projectBoard(g,u){
 const admin=typeof adminCaseTimeline==="function"&&uiVisibleShell(),area=admin?pcPart("projects"):null;
 const hide=k=>area&&area!==k?" hidden":"";
 const cancelled=projectCancelledArchive(u.projects);
 const terminal=p=>["done","refused","cancelled"].includes(p.stage);
 const dossier=p=>{
  const cur=dossierStatus(p), pick=dossierSelected.get(p.seq)??dossierOrder[Math.max(0,cur)];
  const trail=`<div class=dossier-steps aria-label="Étapes du dossier">${dossierOrder.map((k,i)=>button("dossier-phase",`<span>0${i+1}</span> ${e(dossierStages[k])}`,`data-k="${k}" data-id="${p.seq}" aria-pressed="${pick===k}"`,`dossier-step ${i<cur?"is-done":i===cur?"is-active":""} ${pick===k?"primary":""}`)).join("")}</div>`;
  const canTry=!terminal(p)&&(["finance","permit","build"].includes(p.stage)||dossierOpen.has(p.seq));
  const express=canTry?`<details class="dossier-express" data-dossier-express="${p.seq}"${dossierOpen.has(p.seq)?" open":""}><summary>Réduire le délai</summary>
     ${projectExpressOptions(p,u)}</details>`:"";
  return `<article class="tile dossier-tile" id="dossier-file-${p.seq}"><header><div><div class=label>DOSSIER / ${escapeDossier(p.seq)}</div><h3>${e(p.name)} · ${e(p.place)}</h3></div><span class=chip>${e(dossierStages[p.stage])}</span></header>${button("workspace-inspect","Inspecter le dossier",`type="button" data-k="project" data-id="${p.seq}" aria-label="Inspecter le dossier nº ${p.seq}"`,"ghost")}${projectFinanceBrief(p,g)}${trail}
   ${dossierFields(p,pick,g)}${pick!=="finance"&&p.aidBlocker?`<p class=meta role=status><strong>Aides · Aucun dépôt possible.</strong> ${e(p.aidBlocker)}</p>`:""}${admin?adminCaseTimeline(p,g)+adminAidTimeline(p,g):""}${projectMaterialsDetails(p.siteInfo,true)}${p.connection&&p.k!=="battery"?row("Production mesurée de l’installation",unit(p.measuredMW,"MW",2)):p.battery?row("Énergie en réserve",unit(p.battery.stored,"MWh",2)+" / "+unit(p.battery.capacity,"MWh",2)):""}${p.connection?button("asset-live","Voir la télémétrie",`data-id="${p.connection.id}"`,"ghost"):""}<p class=meta>${e(p.detail)}${p.at?" · Prochaine échéance : "+projectDeadline(p.at,g.t)+(g.speed===0&&!g.shift?" · Horloge en pause":""):""}</p>${express}${canReviewProjectCancel(p)?`<div class=project-cancel-actions>${button("project-cancel-review","Examiner l’annulation",`data-id="${p.seq}"`,"ghost")}</div>`:""}</article>`;
 };
 const active=u.projects.filter(p=>!terminal(p)).reverse().map(dossier).join("");
 const records=u.projects.filter(p=>p.stage==="done"||p.stage==="refused").sort((a,b)=>(b.caseRecord?.[b.stage]??0)-(a.caseRecord?.[a.stage]??0)||b.seq-a.seq);
 const key="energy-project-archive", deliveredCount=records.filter(p=>p.stage==="done").length;
 const archive=records.length?`<details class="project-cancel-archive energy-project-archive" data-live-details="${key}"${liveDisclosures.has(key)?" open":""}><summary>Archives énergétiques · ${records.length}</summary><p class=meta>${deliveredCount} livré(s) · ${records.length-deliveredCount} refusé(s). Les ouvrages livrés restent dans le parc. Les pièces, le raccordement et la télémétrie restent accessibles ici.</p><div class=project-list>${records.map(dossier).join("")}</div></details>`:"";
 const lot=l=>'<article class="tile"><div class=label>PROJET MINAGE '+l.id+'</div><h3>'+e(l.machine)+'</h3><p>'+e(l.place)+' · '+e(l.state)+'</p>'+button("mine-project-nav","Ouvrir la salle de minage",'data-id="'+l.id+'"',"primary")+'</article>';
 const current=(u.mineProjects??[]).filter(l=>!l.delivered),delivered=(u.mineProjects??[]).filter(l=>l.delivered).slice().reverse();
 const mining=(current.length?'<div class=project-list>'+current.map(lot).join("")+'</div>':"")+
  (delivered.length?'<details class=mine-project-archive data-live-details="mining-archives"'+(liveDisclosures.has("mining-archives")?' open':'')+'><summary>Livrés · '+delivered.length+'</summary><p class=meta>Matériel livré. Retrouve ici un lot à consulter ou à remettre en service.</p><div class=project-list>'+delivered.map(lot).join("")+'</div></details>':"");
 return venue("Registre des projets","Consulte chaque pièce du dossier, de l’engagement à la mise en service.","training","URBANISME / TRAVAUX")
 +((!area||["files","municipal"].includes(area))?projectAidDeskPanel(u.projectAidDesk):"")
 +((!area||area==="files")?vdLot7NuclearAdmin(g,u)+vdH2Desk(g,u)+vdMix7Desk(g,u,"admin"):"")
 +`<div class="layout vd-admin-project-layout" data-admin-scope="${e(area??"")}"><div class=stack${area==="municipal"?" hidden":""}><section id="project-opportunities"${hide("opportunities")}>${typeof projectOpportunityBoard==="function"?projectOpportunityBoard(g,u):""}</section><section id="energy-project-files"${hide("files")}>${card("Dossiers énergétiques",`<div class=project-list>${active||"<p>Aucun dossier en cours. Choisis un site dans Installations pour déposer une demande.</p>"}</div>${archive}${cancelled}`)}</section><section id="mining-project-files"${hide("mining")}>${card("Projets de minage",mining?`<div class=project-list>${mining}</div>`:'<p>Aucun projet de minage enregistré.</p>'+button("view","Ouvrir l’atelier de minage",'data-v="mining"',"ghost"))}</section></div><section class=stack id="vd-admin-collectivities" aria-label="Aides et collectivités"${hide("municipal")}>${projectAidCalendar(u)}${card("Collectivités",`<div class=project-list>${u.offers.map(o=>`<article class=tile><div class=label>${e(o.status)}</div><h3>${e(o.place)}</h3>${admin&&Number.isSafeInteger(o.activityAt)?row("Dernière décision ou mouvement enregistré",e(caseMoment(o.activityAt))):""}${row("Demande de la zone",unit(o.demand,"MW"))}${row("Filière recherchée",e(({solar:"Solaire",wind:"Éolien",hydro:"Hydraulique",battery:"Stockage"})[o.priority]))}${row("Prime de mise en service",o.reward?money(o.reward):"Aucune")}</article>`).join("")}</div>`,"Portail des collectivités")}</section></div>`;
}
const escapeDossier=id=>e(String(Math.abs(id)).padStart(4,"0")+(id<0?"-R":""));
function gridTraces(u){
 const rows=(u.telemetry??[]).filter(x=>Number.isFinite(x.dem)&&Number.isFinite(x.prod)&&Number.isFinite(x.price));
 if(rows.length<2)return card("Courbes d’exploitation",'<p>L’avance de l’horloge fournit un relevé complet chaque heure d’exploitation. La demande, la production et le prix de zone seront mis à jour ici.</p>',"Télémétrie");
 const chart=(key,series,label,scale)=>{
  const values=rows.flatMap(x=>series.map(y=>x[y[0]])),min=Math.min(...values,scale?0:Infinity),max=Math.max(...values,min+1);
  const y=v=>91-(v-min)*71/(max-min), map=(v,i)=>[40+i*312/(rows.length-1),y(v)].join(",");
  const ticks=[max,(max+min)/2,min], name=key==="MW"?"power":"price";
  const shades=`<defs><linearGradient id="trace-${name}" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="currentColor" stop-opacity=".31"/><stop offset="100%" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>`;
  const channels=series.map(([id,legend,cls])=>{const shape=rows.map((r,i)=>map(r[id],i)).join(" "),last=rows.at(-1)[id];return `<g class="${cls}"><polygon points="40,91 ${shape} 352,91" style="fill:url(#trace-${name})"/><polyline points="${shape}"/><circle cx="352" cy="${y(last)}" r="2.7"><title>${legend} : ${unit(last,key,1)}</title></circle></g>`;}).join("");
  return `<figure class=ops-trace><div class=label>${label}</div><svg viewBox="0 0 363 102" role=img aria-label="${label} : historique sur ${rows.length} heures">${shades}<path d="M40 20H352 M40 55.5H352 M40 91H352" class=ops-grid />${ticks.map(v=>`<text x="35" y="${y(v)+3}" class=ops-axis>${Math.round(v)}</text>`).join("")}${channels}</svg><figcaption>${series.map(([id,name,cls])=>`<span class="${cls}">${name} : <b>${unit(rows.at(-1)[id],key,1)}</b></span>`).join("")}</figcaption></figure>`;
 };
 return card("Courbes d’exploitation",`<div class=ops-chartgrid>${chart("MW",[["dem","Demande","ops-blue"],["prod","Production","ops-green"]],"Puissances sur le réseau",true)}${chart("€/MWh",[["price","Référence","ops-gold"]],"Prix de zone rejoué",false)}</div>`,"Dernières heures · archives de conduite");
}

const catalogueFamilies={battery:"Batteries",solar:"Solaire",wind:"Éolien",hydro:"Hydraulique",gas:"Gaz",ccgt:"Cycle combiné",hvdc:"Liaisons HVDC",oil:"Fioul",nuclear:"Nucléaire"};
const catalogueSites={coast:"Accès littoral · projet en mer",flat:"Terrain plat",urban:"Siège ou zone urbaine",rural:"Terrain non urbain, hors montagne"};
let catalogueFamily="all";
function catalogueKey(type,k,model=""){return type.k===k&&(type.model??"")===model;}
function catalogueSpecs(type){
 if(type.k!=="battery")return [["Puissance nominale",unit(type.cap,"MW",2)]];
 return [["Énergie stockable",unit(type.cap,"MWh",2)],["Puissance de transfert",unit(type.power,"MW",2)],
  ...(type.power>0?[["Autonomie nominale · hors pertes",unit(type.cap/type.power,"h",2)]]:[]),
  ...(Number.isFinite(type.rte)?[["Rendement aller-retour",unit(type.rte*100,"%",0)]]:[])];
}
function catalogueQuoteFacts(type,q){
 if(!q)return [["Chantier hors instruction",unit(type.days,"j",2)]];
 const total=q.totalDays??((type.days??0)+(q.extraHours??0)/24);
 const measures=[["Chantier et logistique",unit(total,"j",2)]];
 if(Number.isFinite(q.loadMW))measures.push(["Puissance à raccorder",unit(q.loadMW,"MW",2)]);
 if(Number.isFinite(q.gridMW))measures.push(["Capacité locale de référence",unit(q.gridMW,"MW",2)]);
 return measures;
}
function catalogueConstraint(q){
 if(!q)return null;
 if(q.reason)return q.reason;
 if(q.needsHighVoltage)return "Ce modèle exige une liaison haute tension avant le raccordement de l’ouvrage.";
 if(Number.isFinite(q.gridMW)&&q.loadMW>q.gridMW)return "La puissance nominale du modèle dépasse la capacité de la liaison actuelle.";
 return null;
}
function catalogueModelTech(type){
 const site=catalogueSites[type.site],parts=[type.chemistry,site].filter(Boolean);
 return (parts.length?'<p class=catalogue-tech>'+parts.map(x=>'<strong>'+e(x)+'</strong>').join(' · ')+'</p>':'')+
  (type.detail&&type.hint?'<p class=catalogue-tech>'+e(type.hint)+'</p>':'');
}
function catalogueStats(items,cls="catalogue-stats"){
 return '<dl class="'+cls+'">'+items.map(([n,value])=>'<div><dt>'+e(n)+'</dt><dd>'+value+'</dd></div>').join("")+'</dl>';
}
function cataloguePanel(u,z){
 const models=u.catalog??[], site=u.owned?.find(x=>x.z===z);
 const selected=catalogueFamily==="all"||models.some(x=>x.k===catalogueFamily)?catalogueFamily:"all";
 const names=new Map(models.map(x=>[x.k,catalogueFamilies[x.k]??x.k]));
 const filters=[["all","Tout le catalogue"],...names].map(([k,title])=>{
  const n=k==="all"?models.length:models.filter(x=>x.k===k).length;
  return button("project-catalogue-filter",e(title)+' <span aria-hidden="true">'+n+'</span>',`data-k="${e(k)}" aria-pressed="${k===selected}"`,k===selected?"primary":"ghost");
 }).join("");
 const picked=selected==="all"?models:models.filter(x=>x.k===selected);
 const cardFor=type=>{
  const q=type.quotes?.[z], ready=q&&q.allowed!==false, model=type.model??"";
  const colour=!ready?"unavailable":q.needsHighVoltage?"conditional":"ready";
  const status=!ready?(q?"Implantation bloquée":"Pas de devis"):(q.needsHighVoltage?"Haute tension":"Implantation possible");
  const terrain=[q?.terrain,Number.isFinite(q?.km)?unit(q.km,"km",0):null].filter(Boolean).join(" · ");
  const specs=catalogueSpecs(type);
  const meta=catalogueConstraint(q);
  return `<article class="catalogue-model ${colour}" data-catalogue-family="${e(type.k)}">
   <header><span class=label>${e(names.get(type.k)??type.k)}</span><span class=catalogue-badge>${e(status)}</span><h3>${e(type.name)}</h3></header>
   <p class=catalogue-description>${e(type.detail||type.hint||"")}</p>
   ${catalogueModelTech(type)}
   ${catalogueStats(specs)}
   <div class=catalogue-price><span>${q?"Budget sur ce site":"Prix de base"}</span><strong>${money(q?.cost??type.cost)}</strong>${terrain||Number.isFinite(q?.transport)?`<small>${e(terrain)}${terrain&&Number.isFinite(q?.transport)?" · ":""}${Number.isFinite(q?.transport)?money(q.transport)+" de transport":""}</small>`:""}</div>
   ${catalogueStats(catalogueQuoteFacts(type,q),"catalogue-stats catalogue-quote")}
   ${meta?`<p class=catalogue-constraint>${e(meta)}</p>`:""}
   <div class=catalogue-command>${q?button("project-budget",ready?"Étudier le financement":"Voir les conditions",`data-k="${e(type.k)}" data-model="${e(model)}" data-z="${z}" aria-label="${e((ready?"Étudier le financement":"Voir les conditions")+" · "+type.name)}"`,ready?"primary":"ghost"):""}</div>
  </article>`;
 };
 const sections=(selected==="all"?[...names]:[[selected,names.get(selected)]]).map(([family,name])=>`<section class=catalogue-section><h3>${e(name)}</h3><div class=catalogue-models>${picked.filter(x=>x.k===family).map(cardFor).join("")}</div></section>`).join("");
 return `<section class="card catalogue-desk" id="project-catalogue" tabindex="-1">
  <header><div class=label>INGÉNIERIE / CATALOGUE D’INVESTISSEMENT</div><h2>Comparer les installations</h2><p>Compare la puissance, le prix sur ton site et les conditions de raccordement avant de déposer un dossier.</p></header>
  <div class=group>${button("project-catalogue-jump","Revenir au parc",'data-k="park"',"ghost")}</div>
  <label for="target">Territoire de construction</label><select id="target">${(u.owned??[]).map(x=>`<option value="${x.z}" ${x.z===z?"selected":""}>${e(x.name)}</option>`).join("")}</select>
  <nav class=catalogue-filters aria-label="Filtrer par filière">${filters}</nav><p class=catalogue-count>${picked.length} modèle${picked.length===1?"":"s"} · ${e(site?.name??"Site non sélectionné")}</p>
  ${sections||'<p>Aucune installation à afficher.</p>'}<p class=meta>MW : débit électrique. MWh : énergie que la batterie peut stocker. Les durées affichées concernent le chantier, pas le permis ni le raccordement.</p>
 </section>`;
}
function projectMaterialsDetails(q,locked=false){
 const m=q?.materials;if(!m?.items?.length)return "";
 return '<section class=project-aid-card><h4>Acier et cuivre · '+(locked?"prix verrouillés au dépôt":"inclus dans le budget")+" </h4>"+
 m.items.map(x=>row(e(x.label),unit(x.tonnes,"t",2)+" × "+unit(x.price,"€/t",0)+" · "+money(x.cost))).join("")+
 row("Écart au prix de référence",money(m.delta))+row("Autres coûts constructeur",money(m.other))+
 (locked?"":'<p class=meta>Cotation fictive valable jusqu’au '+e(caseMoment(m.until))+". Le prix est figé au dépôt du dossier. Aucun achat séparé de matières.</p>")+" </section>";
}
function projectDepositIntent(quote,offer=""){
 if(!/^mat:[a-z]+:\d{1,2}:[a-z]+:[a-z0-9_]+:\d{1,10}:\d{1,6}:\d{1,6}$/.test(quote??""))return null;
 const scope=quote.split(":").slice(0,5).join(":");
 const key="volt.project.pending."+scope+"."+offer, prefix="volt.project.intent."+scope+":", suffix="."+offer;
 const validRef=ref=>typeof ref==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ref);
 try{
  const raw=localStorage.getItem(key);
  if(raw){
   const kept=JSON.parse(raw);
   if(validRef(kept?.requestRef)&&kept.quote?.startsWith(scope+":")&&Array.isArray(kept.aid)&&(["cash","credit"].includes(kept.finance)||(kept.finance==="nordhavn"&&Number.isSafeInteger(kept.nordhavnApport)&&kept.nordhavnApport>=0)))return {key,pending:kept,raw};
   return {key,unavailable:true};
  }
  const found=[];
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(k?.startsWith(prefix)&&k.endsWith(suffix)){
    const requestRef=localStorage.getItem(k);
    if(validRef(requestRef))found.push({k,requestRef});
   }
  }
  // Never choose arbitrarily among several unresolved deposits of the same proposal.
  if(found.length>1)return {key,ambiguous:true};
  const old=found[0];
  return old?{key,migratedKey:old.k,pending:{requestRef:old.requestRef,quote:old.k.slice("volt.project.intent.".length,-suffix.length)}}:{key};
 }catch{return {key,unavailable:true};}
}
function openProjectBudget(k,z,g,u,model="",opportunity=null){
 const type=u?.catalog?.find(a=>catalogueKey(a,k,model)),q=type?.quotes?.[z],site=u?.owned?.find(x=>x.z===z);
 if(!type||!q||!site)return;
 const fund=(key,a)=>{
  const name=dossierAidName(key,a);
  return '<label class="aid-choice"><input type=checkbox name="project-aid" value="'+e(key)+'" '+(a.eligible?"":"disabled")+'><span><strong>'+e(name)+'</strong> · '+(a.eligible?"Jusqu’à "+money(a.amount):a.open===false?"Guichet fermé":"Non éligible")+
   (a.program?'<small>'+e(a.program)+' · '+e(a.conditions??"")+'</small>':'')+
   '<small>'+e(a.reason)+(a.eligible?" · Réponse dans "+e(projectDuration(a.ticks)):"")+(a.open===false||a.closesAt!=null?" · "+e(dossierAidWindow(a)):"")+'</small></span></label>';
 };
 const spec='<div class=label>CATALOGUE / ÉTUDE D’IMPLANTATION</div><h2>'+e(type.name)+'</h2><p>'+e(site.name)+' · '+e(type.detail||type.hint||"")+'</p>'+
  catalogueModelTech(type)+catalogueStats([...catalogueSpecs(type),...catalogueQuoteFacts(type,q)])+
  (q.allowed!==false&&catalogueConstraint(q)?'<p class=catalogue-constraint>'+(q.needsHighVoltage?"Haute tension · ":"")+e(catalogueConstraint(q))+'</p>':'');
 const cost=row("Budget total, transport compris",money(q.cost))+(Number.isFinite(q.transport)?row("Dont transport et accès",money(q.transport)):"");
 const facility=q.nordhavn;
 const facilityMarkup=facility?'<div class=tile><h3>Premier nucléaire · Fonds Nordhavn</h3>'+
  row("Acompte pouvant être financé",money(facility.deposit))+row("Budget maximum · transport inclus",money(facility.budget))+
  row("Conditions",unit(facility.rate*100,"%")+" fixe · "+facility.term+" mois · premier prélèvement à J+90 après dépôt")+
  row("Mensualité maximale indicative",money(facility.maxPayment))+
  '<p>Le fonds paie le dépôt à la confirmation. Les aides acquises et ton apport réduisent le solde tiré seulement après le permis, lorsque tu lances le chantier. Aucun versement en caisse.</p>'+
  '<label>Apport au lancement du chantier, en k€ <input name=project-nordhavn-apport type=number min=0 max="'+facility.maxOwn+'" step=1 value=0></label></div>':"";
 const intent=projectDepositIntent(q.materials?.token,opportunity?.id??"");
 if(intent?.pending||intent?.ambiguous||intent?.unavailable){
  const data='data-k="'+e(k)+'" data-model="'+e(model)+'" data-z="'+z+'" data-quote="'+e(q.materials?.token??"")+'" '+(opportunity?'data-opportunity="'+e(opportunity.id)+'"':'');
  const hint=intent.pending?"Le précédent dépôt n’a pas été confirmé. La reprise utilise sa référence et sa cotation d’origine, pas le nouveau prix.":
   intent.ambiguous?"Plusieurs confirmations manquent pour ce projet. Consulte Projets avant tout nouveau dépôt.":"Ce navigateur ne peut pas mémoriser le dépôt. Aucun nouvel acompte ne peut être confirmé.";
  modal(spec+'<p class=warn>'+hint+'</p><div class=group>'+
   (intent.pending?button("project-budget-confirm","Reprendre le dépôt précédent",data,"primary"):"")+
   button("close","Revenir au catalogue","","ghost")+'</div>');
  return;
 }
 if(q.allowed===false){
  modal(spec+cost+'<p class=warn><strong>Implantation non admissible.</strong> '+e(q.reason??"Cette installation ne peut pas être déposée sur ce secteur.")+'</p>'+
   '<p>Choisis un autre territoire ou un modèle compatible. Aucun montant débité.</p><div class=group>'+button("close","Revenir au catalogue","","primary")+'</div>');
  return;
 }
 const aidMarkup=Object.entries(q.aids??{}).filter(([key])=>!opportunity||key!=="municipal").map(([key,a])=>fund(key,a)).join("");
 const proposalNotes=opportunity?'<p><strong>'+e(opportunity.title)+'</strong> · '+e(opportunity.brief)+'</p>'+row("Prime conditionnelle",money(opportunity.bonus))+
  row("Démarrage avant le",caseMoment(opportunity.deadline))+'<p class=meta>La prime n’est ni une avance ni une réduction du budget. Elle n’est pas cumulable avec une aide municipale sur le même projet.</p>':"";
 modal(spec+cost+projectMaterialsDetails(q)+proposalNotes+facilityMarkup+'<p>Le dépôt ouvre le dossier, pas le chantier.</p>'+
  row(facility?"Acompte du dossier":"Acompte débité maintenant",money(q.deposit))+row("Reste sans aide",money(q.cost-q.deposit))+row("Tranche bancaire aujourd’hui",money(u.projectCredit??0))+
  (aidMarkup?'<fieldset><legend>Aides publiques de campagne</legend>'+aidMarkup+'</fieldset>':"")+
  '<fieldset><legend>Mode de financement</legend><label class=aid-choice><input type=radio name=project-finance value=cash '+(facility?"":"checked")+'><span><strong>Trésorerie</strong><small>Après les réponses d’aide, le dossier vérifie le solde puis réserve les fonds.</small></span></label>'+
  '<label class=aid-choice><input type=radio name=project-finance value=credit><span><strong>Prêt d’investissement affecté</strong><small>Après les réponses d’aide, reviens confirmer le tirage dans Projets. Aucun emprunt automatique.</small></span></label>'+(facility?'<label class=aid-choice><input type=radio name=project-finance value=nordhavn checked><span><strong>Fonds Nordhavn</strong><small>Prêt affecté au premier chantier nucléaire.</small></span></label>':"")+'</fieldset>'+
  '<p class=meta>Une aide demandée n’est pas acquise. Le cumul ne dépasse pas 30 % du budget du projet : le dernier montant peut être réduit. Les aides accordées réduisent le reste à financer sans créditer ton compte courant.</p>'+
  (g.cash<q.deposit?'<p class=warn>Trésorerie insuffisante pour un dépôt sur fonds propres.</p>':'')+'<div class=group>'+
  button("project-budget-confirm",facility?"Confirmer le dépôt du dossier":"Déposer · "+money(q.deposit),'data-k="'+e(k)+'" data-model="'+e(model)+'" data-z="'+z+'" data-quote="'+e(q.materials?.token??"")+'" '+(opportunity?'data-opportunity="'+e(opportunity.id)+'" ':'')+(g.cash<q.deposit&&!facility?"disabled":""),"primary")+button("close","Annuler","","ghost")+'</div>');
}
function openProjectCredit(p){
 const c=p?.capital;if(!c||c.creditPending||c.bankHold||p.credit||c.creditAvailable<100)return;
 modal('<div class=label>PROJETS / INVESTISSEMENT AFFECTÉ</div><h2>Prêt affecté · '+e(p.name)+'</h2><p>Ce tirage augmente la dette et est réservé au chantier. Rien n’est versé sur ton compte courant. Au contrôle financier, une heure de jeu plus tard, le solde sera réservé sur ta trésorerie si elle est suffisante. Sinon, le dossier repassera en financement bloqué.</p>'+
  row("Part d’aide confirmée",money(c.aidApproved??0))+row("Reste à financer",money(c.needed))+row("Tranche mobilisable pour ce chantier",money(c.creditAvailable))+row("Taux annuel de la ligne",unit(c.creditRate*100,"%",1))+
  (projectFundingRoom(p).afterDraw>0?'<p class=warn>Même en affectant le maximum, il manquerait '+e(financeGap(projectFundingRoom(p).afterDraw))+'. Ce tirage ne suffit pas à débloquer le chantier.</p>':"")+
  '<label for=project-credit-amount>Montant à affecter (k€)</label><div class=volt-field-max><input id=project-credit-amount type=number min=100 step=1 data-project="'+p.seq+'" max="'+Math.floor(c.creditAvailable)+'" value="'+(c.suggestedCredit??Math.floor(c.creditAvailable))+'">'+voltMaxButton("project-credit-amount","project-credit")+'</div><div class=group>'+
  button("project-credit-confirm","Confirmer le tirage",'data-id="'+p.seq+'"',"primary")+button("close","Annuler","","ghost")+'</div>');
}
