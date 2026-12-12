const vdAgendaTypes={dossier:"Dossiers",etude:"Études",travaux:"Travaux",reseau:"Réseaux",finance:"Banque et comptes",contrat:"Contrats",incident:"Incidents"};
const vdAgendaPriority={late:"En retard",urgent:"Urgent",ready:"À traiter",soon:"Sous 24 h",planned:"Planifié"};
let vdAgendaSelection=null;
let vdAgendaType="all",vdAgendaUrgency="all",vdAgendaWeek=0,vdAgendaDay=null,vdAgendaSeen=false,vdAgendaHeat=null;
const vdAgendaDayOf=t=>Math.floor((t+96)/288)+1;
function vdAgendaBadge(g){
 const n=g.agenda?.unread??0,item=g.agenda?.first;
 return '<section class="card vd-agenda-banner" aria-label="Rappels de campagne"><div aria-live="polite">'+(item?'<strong>'+e(vdAgendaPriority[item.priority])+': '+e(item.title)+'</strong><small>'+e(item.note)+'</small>':'<span>Aucun rappel à traiter.</span>')+'</div>'+
  '<div class=group>'+(item?button("agenda-detail","Voir le rappel",`data-key="${e(item.key)}"`,"ghost"):"")+button("view",n?"Agenda · "+n+(n===1?" rappel":" rappels"):"Agenda",'data-v="agenda"',"primary")+'</div></section>';
}
function vdAgendaMatches(x){
 return (vdAgendaSeen||!x.seen)&&(vdAgendaType==="all"||x.kind===vdAgendaType)&&(vdAgendaUrgency==="all"||x.priority===vdAgendaUrgency);
}
function vdAgendaDesk(g,u){
 const today=vdAgendaDayOf(g.t),start=today+7*vdAgendaWeek,end=start+6;
 const all=(u.agenda??[]).filter(vdAgendaMatches);
 const cal=Array.from({length:7},(_,i)=>{
  const day=start+i, items=all.filter(x=>vdAgendaDayOf(x.at)===day);
  const first=items[0],label="J"+day+(today===day?" · Aujourd’hui":"");
  return '<li>'+button("agenda-day",label+' · '+items.length,`data-id="${day}" aria-pressed="${vdAgendaDay===day}" `+(first?`data-urgency="${e(first.priority)}"`:""),vdAgendaDay===day?"primary":"ghost")+'</li>';
 }).join("");
 const inRange=all.filter(x=>{const day=vdAgendaDayOf(x.at);return vdAgendaDay!==null?day===vdAgendaDay:day>=start&&day<=end||vdAgendaWeek===0&&day<start&&(x.priority==="late"||x.priority==="urgent"||x.priority==="ready");});
 const rows=Object.entries(vdAgendaPriority).map(([k,label])=>{
  const group=inRange.filter(x=>x.priority===k);if(!group.length)return "";
  return '<section class=card><h3>'+e(label)+' · '+group.length+'</h3><ul class=vd-agenda-events>'+
   group.map(x=>'<li><div><strong>'+e(x.title)+'</strong><p>'+e(caseMoment(x.at))+' · '+e(vdAgendaTypes[x.kind])+(x.seen?" · Lu":"")+'</p><p>'+e(x.note)+(x.amount!=null?" · "+money(Math.abs(x.amount)):"")+'</p></div>'+
    button("agenda-detail","Voir le détail",`data-key="${e(x.key)}" aria-label="Voir le détail : ${e(x.title)}"`,"primary")+'</li>').join("")+'</ul></section>';
 }).join("");
 const desktop=$("main")?.dataset?.deskPilot==="agenda";
 const chips=(op,list,active)=>Object.entries({all:"Tous",...list}).map(([k,n])=>button(op,n,`data-k="${k}" aria-pressed="${active===k}"`,active===k?"primary":"ghost")).join("");
 return '<section class=card aria-labelledby=vd-agenda-title><div class=label>SUIVI DE CAMPAGNE</div><h2 id=vd-agenda-title>Agenda et calendrier</h2><p>Échéances de jeu : dossiers, chantiers, réseau et comptes. Les comptes sont projetés sur 30 jours de jeu. En pause, ces dates n’avancent pas. Aucun rappel ne lance de commande.</p>'+
  '<div class=group>'+button("agenda-week","Semaine précédente",'data-k="prev" '+(vdAgendaWeek<=-8?"disabled":""),"ghost")+button("agenda-week","Aujourd’hui",'data-k="today"',"ghost")+
   button("agenda-week","Semaine suivante",'data-k="next" '+(vdAgendaWeek>=24?"disabled":""),"ghost")+'</div><ol class=vd-agenda-calendar aria-label="Calendrier de campagne">'+cal+'</ol>'+
   '<p class=meta>J'+start+' à J'+end+(vdAgendaDay!=null?' · Affichage : J'+vdAgendaDay:' · Tous les jours affichés')+'</p>'+
   (desktop?'<details class=vd-desk-secondary data-live-details=agenda-filters><summary>Filtres des rappels</summary>':'')+'<h3>Type</h3><div class=group aria-label="Filtrer par type">'+chips("agenda-type",vdAgendaTypes,vdAgendaType)+'</div><h3>Urgence</h3><div class=group aria-label="Filtrer par urgence">'+chips("agenda-priority",vdAgendaPriority,vdAgendaUrgency)+'</div>'+
   '<div class=group>'+button("agenda-read-filter",vdAgendaSeen?"Masquer les rappels lus":"Afficher aussi les rappels lus",`aria-pressed="${vdAgendaSeen}"`,"ghost")+'</div>'+(desktop?'</details>':'')+'</section>'+
   (rows||'<section class=card><h3>Aucun événement dans cette sélection</h3><p>Change de semaine ou retire un filtre. Les retards non résolus restent visibles dans la semaine actuelle.</p></section>');
}
function vdAgendaDetail(q,now){
 const behind=q.at<now&&q.priority==="late"?" · Retard : "+remain(now,q.at):"";
 const tasks={
 heat:"Vérifie le rapport, l’offre ou le lot en cours. Les commandes se confirment dans le dossier chaleur.",
 project:"Ouvre le dossier pour consulter son état, le motif d’un blocage ou l’étape suivante. Aucun paiement n’est déclenché ici.",
 fuel:q.target.op==="sale"?"Vérifie le montant et le reçu liés à cette vente. Rien n’est encaissé ni relancé depuis l’Agenda.":q.target.stage==="completed"?"Ouvre l’ouvrage pour consulter la réception. Rien à relancer.":"Vérifie l’état de l’arrivage ou des travaux sur l’ouvrage exact. Aucun ordre depuis l’Agenda.",
 line:"Ouvre ce chantier précis pour voir son tracé, son reçu et sa réception. Aucun paiement depuis l’Agenda.",
 connections:"Vérifie l’état de la liaison. Une ligne en chantier ne peut pas être réceptionnée depuis l’Agenda.",
 map:"Consulte le secteur dans l’Atlas pour la décision de concession.",
 mining:"Ouvre les implantations de minage pour lire la décision ou suivre les travaux.",
 territory:"Ouvre le site associé et examine l’étape en cours.",
 madrid:"Ouvre le pôle de Madrid pour retrouver l’implantation historique et ses travaux.",
 lot:"Ouvre la salle du lot pour vérifier sa livraison ou sa fin de contrat.",
 compute:"Ouvre le calcul GPU pour vérifier le volume restant à livrer.",
 powerdesk:"Ouvre le registre des contrats et vérifie les engagements avant l’échéance.",
 ops:"Ouvre la conduite pour examiner le risque et décider si tu réponds à l’offensive.",
 plant:q.target.id?"Ouvre la fiche de l’installation concernée dans le parc. Aucun paiement ni arrêt n’est déclenché ici.":"Ouvre le parc pour examiner le contrôle ou l’installation concernée.",
 rescue:"Ouvre Redressement : vérifie la réserve, les droits de gestion et les conditions de rachat.",
 credit:"Ouvre les financements pour lire l’offre ou l’avancement. Rien n’est accepté depuis l’Agenda.",
 statement:"Vérifie l’échéance et la caisse dans le relevé. Marquer le rappel comme lu ne règle pas la dette.",
 tenders:"Consulte le dossier et l’échéancier dans Appels d’offres."};
 return '<p class=label>AGENDA / '+e(vdAgendaTypes[q.kind])+'</p><h2>'+e(q.title)+'</h2><p><strong>'+e(vdAgendaPriority[q.priority])+' · '+e(caseMoment(q.at))+e(behind)+'</strong></p><p>'+e(q.note)+(q.amount!=null?" : "+money(Math.abs(q.amount)):"")+'</p>'+
  '<h3>Ce que tu peux faire</h3><p>'+e(tasks[q.target.kind]??"Consulte le dossier correspondant.")+'</p><div class=group>'+
  button("agenda-follow","Ouvrir le dossier",`data-key="${e(q.key)}"`,"primary")+
  (q.markable&&!q.seen?button("agenda-seen","Marquer comme lu",`data-key="${e(q.key)}"`,"ghost"):"")+button("close","Fermer","","ghost")+'</div>';
}
function vdAgendaFind(g,u,k){
 return (u?.agenda??[]).find(q=>q.key===k)??(g?.agenda?.first?.key===k?g.agenda.first:null);
}
