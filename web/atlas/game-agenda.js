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
const vdAgendaQuick={bank:"Prêts & banque",work:"Chantiers & livraisons",control:"Contrôles réglementaires",market:"Concurrence & offres"};
function vdAgendaCategory(x){
 const k=x.target.kind;
 if(["loan","credit-offer","credit","rescue","statement"].includes(k))return "bank";
 if(k==="plant"&&x.target.section==="inspection")return "control";
 if(["competition-offer","map","tenders"].includes(k)||x.kind==="incident"&&k==="ops")return "market";
 if(x.kind==="travaux"||["project","fuel","upstream","territory","line"].includes(k))return "work";
 return null;
}
function vdAgendaMatches(x){
 return (vdAgendaSeen||!x.seen)&&(vdAgendaType==="all"||x.kind===vdAgendaType||vdAgendaCategory(x)===vdAgendaType)&&(vdAgendaUrgency==="all"||x.priority===vdAgendaUrgency);
}
const vdAgendaWeekStart=day=>Math.max(1,day)-((Math.max(1,day)-1)%7);
const vdAgendaDestination={upstream:"Ouvrir ce bassin ou gisement",heat:"Consulter le dossier chaleur",project:"Ouvrir ce chantier",fuel:"Ouvrir cet ouvrage",line:"Ouvrir ce tracé",
 connections:"Ouvrir Raccordements",map:"Localiser ce secteur",mining:"Voir les implantations",territory:"Ouvrir cette implantation",
 madrid:"Voir l’implantation Madrid",lot:"Ouvrir la salle du lot",compute:"Voir le contrat GPU",powerdesk:"Voir les contrats",
 ops:"Examiner le risque en Conduite",plant:"Ouvrir la fiche de contrôle",rescue:"Ouvrir Redressement",
 loan:"Voir l’échéancier de ce prêt","credit-offer":"Consulter cette offre de prêt",credit:"Suivre le dossier bancaire",
 "competition-offer":"Retrouver cette offre concurrentielle",statement:"Voir le relevé bancaire",tenders:"Ouvrir les appels d’offres"};
function vdAgendaDesk(g,u){
 if(!Array.isArray(u?.agenda))return '<section class=card aria-label="Agenda"><p role=status>Lecture de l’Agenda…</p></section>';
 const today=vdAgendaDayOf(g.t), current=vdAgendaWeekStart(today), minWeek=-Math.min(8,(current-1)/7),
  week=Math.max(minWeek,Math.min(24,vdAgendaWeek)),start=current+7*week,end=start+6;
 const single=vdAgendaDay>=start&&vdAgendaDay<=end?vdAgendaDay:null, all=u.agenda.filter(vdAgendaMatches);
 const dayEvents=new Map();
 for(const x of all){const d=vdAgendaDayOf(x.at);if(!dayEvents.has(d))dayEvents.set(d,[]);dayEvents.get(d).push(x);}
 for(const sameDay of dayEvents.values())sameDay.sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key));
 const cal=Array.from({length:7},(_,i)=>{
  const day=start+i, events=dayEvents.get(day)??[],todayClass=today===day?' data-today="true"':'';
  const urgent=events.find(x=>x.priority==="late"||x.priority==="urgent");
  const text='<strong>J'+day+'</strong><span aria-hidden=true class=vd-agenda-count>'+events.length+'</span>';
  const dayLabel="Jour simulé "+day+(today===day?", aujourd’hui":"")+", "+events.length+" "+(events.length===1?"événement":"événements");
  return '<li data-day="'+day+'"'+todayClass+'>'+button("agenda-day",text,
   'data-id="'+day+'" aria-label="'+e(dayLabel)+'" aria-pressed="'+String(single===day)+'"'+(today===day?' aria-current="date"':'')+(urgent?' data-urgency="'+e(urgent.priority)+'"':""),single===day?"primary":"ghost")+
   (events.length?'<ul aria-label="Aperçu des échéances">'+events.slice(0,1).map(x=>'<li data-priority="'+e(x.priority)+'">'+e(x.title)+'</li>').join("")+
    (events.length>1?'<li>+'+(events.length-1)+' autres</li>':"")+'</ul>':"")+'</li>';
 }).join("");
 const overdue=week===0&&single===null?all.filter(x=>vdAgendaDayOf(x.at)<start&&["late","urgent","ready"].includes(x.priority)):[];
 const range=all.filter(x=>{const day=vdAgendaDayOf(x.at);return single!==null?day===single:day>=start&&day<=end;});
 const rowFor=x=>'<li data-agenda-event="'+e(x.kind)+'" data-priority="'+e(x.priority)+'"><div><strong>'+e(x.title)+'</strong>'+
   '<p>'+e(caseMoment(x.at))+' · '+e(vdAgendaTypes[x.kind]??x.kind)+' · '+e(vdAgendaPriority[x.priority])+(x.seen?" · Lu":"")+'</p>'+
   '<p>'+e(x.note)+(Number.isFinite(x.amount)?" · "+(x.amount<0?"À recevoir : ":"À payer : ")+money(Math.abs(x.amount)):"")+'</p></div>'+
   '<div class="group vd-agenda-row-actions">'+button("agenda-detail","Détail",'data-key="'+e(x.key)+'" aria-label="Voir le détail : '+e(x.title)+'"',"ghost")+
   button("agenda-follow",e(vdAgendaDestination[x.target.kind]??"Ouvrir le dossier"),'data-key="'+e(x.key)+'"',"primary")+'</div></li>';
 const group=(k,label,items)=>items.length?'<section class=card data-agenda-list="'+k+'"><h3>'+e(label)+' · '+items.length+
   '</h3><ul class=vd-agenda-events>'+items.map(rowFor).join("")+'</ul></section>':"";
 const listed=Object.entries(vdAgendaPriority).map(([k,label])=>group(k,label,range.filter(x=>x.priority===k).sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key)))).join("");
 const chips=(op,list,active)=>Object.entries({all:"Tous",...list}).map(([k,n])=>button(op,n,'data-k="'+k+'" aria-pressed="'+String(active===k)+'"',active===k?"primary":"ghost")).join("");
 const filters='<div class=vd-agenda-filters><fieldset><legend>Catégorie</legend><div class=group>'+chips("agenda-type",vdAgendaQuick,vdAgendaType)+'</div></fieldset>'+
  '<fieldset><legend>Urgence</legend><div class=group>'+chips("agenda-priority",vdAgendaPriority,vdAgendaUrgency)+'</div></fieldset>'+
  button("agenda-read-filter",vdAgendaSeen?"Masquer les rappels lus":"Afficher aussi les rappels lus",'aria-pressed="'+String(vdAgendaSeen)+'"',"ghost")+'</div>';
 return '<section class="card vd-agenda-week" aria-labelledby=vd-agenda-title><div class=label>SUIVI DE CAMPAGNE</div><h2 id=vd-agenda-title>Agenda et calendrier</h2>'+
  '<p>Calendrier simulé. La pause fige les dates. L’Agenda consulte les dossiers, sans passer d’ordre. La projection de trésorerie couvre les 30 prochains jours simulés.</p>'+
  '<div class="group vd-agenda-week-nav">'+button("agenda-week","Semaine précédente",'data-k="prev" '+(week<=minWeek?"disabled":""),"ghost")+
  button("agenda-week","Aujourd’hui",'data-k="today"',"ghost")+button("agenda-week","Semaine suivante",'data-k="next" '+(week>=24?"disabled":""),"ghost")+'</div>'+
  '<p class=meta role=status data-agenda-range>J'+start+' à J'+end+(single!==null?' · Jour choisi : J'+single:' · Semaine entière')+' · '+range.length+' '+(range.length===1?"événement":"événements")+'</p>'+
  '<ol class=vd-agenda-calendar aria-label="Semaine simulée">'+cal+'</ol>'+filters+'</section>'+
  group("earlier","Échéances antérieures à traiter",overdue)+
  (listed||'<section class=card><h3>Aucun événement dans cette sélection</h3><p>Change de semaine ou retire un filtre.</p></section>');
}
function vdAgendaDetail(q,now){
 const behind=q.at<now&&q.priority==="late"?" · Retard : "+remain(now,q.at):"";
 const tasks={
 upstream:"Ouvre le chantier exact dans Conduite. Consulter n’engage pas la construction ni le démarrage.",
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
 credit:"Ouvre les financements pour lire l’avancement. Rien n’est accepté depuis l’Agenda.",
 loan:"Ouvre les mensualités de ce prêt. Consulter l’échéancier ne déclenche aucun remboursement.",
 "credit-offer":"Lis le montant et les conditions de cette offre. Sa signature reste une décision séparée.",
 "competition-offer":"Retrouve cette proposition dans Marchés. Rien n’est signé depuis l’Agenda.",
 statement:"Vérifie l’échéance et la caisse dans le relevé. Marquer le rappel comme lu ne règle pas la dette.",
 tenders:"Consulte le dossier et l’échéancier dans Appels d’offres."};
 return '<p class=label>AGENDA / '+e(vdAgendaTypes[q.kind])+'</p><h2>'+e(q.title)+'</h2><p><strong>'+e(vdAgendaPriority[q.priority])+' · '+e(caseMoment(q.at))+e(behind)+'</strong></p><p>'+e(q.note)+(q.amount!=null?" : "+money(Math.abs(q.amount)):"")+'</p>'+
  '<h3>Ce que tu peux faire</h3><p>'+e(tasks[q.target.kind]??"Consulte le dossier correspondant.")+'</p><div class=group>'+
  button("agenda-follow",e(vdAgendaDestination[q.target.kind]??"Ouvrir le dossier"),`data-key="${e(q.key)}"`,"primary")+
  (q.markable&&!q.seen?button("agenda-seen","Marquer comme lu",`data-key="${e(q.key)}"`,"ghost"):"")+button("close","Fermer","","ghost")+'</div>';
}
function vdAgendaFind(g,u,k){
 return (u?.agenda??[]).find(q=>q.key===k)??(g?.agenda?.first?.key===k?g.agenda.first:null);
}
let vdAgendaExactPending=null;
function vdAgendaFollowExact(t){
 if(!t)return false;
 if(t.kind==="lot7-project"){workspaceGotoExact("lot7-project",t.id);return true;}
 if(t.kind==="lot7-nuclear"){workspaceGotoExact("lot7-nuclear",t.id);return true;}
 if(t.kind==="project"&&Number.isSafeInteger(t.id)&&t.id>0){
  workspaceGoto("projects","files","project",t.id);return true;
 }
 if(t.kind==="upstream"&&Number.isSafeInteger(t.id)&&t.id>0){vdAgendaExactPending={view:"upstream",id:t.id};workspaceGoto("upstream");return true;}
 if(t.kind==="map"&&Number.isSafeInteger(t.z)&&t.z>=0){
  zone=t.z;euroGeoPicked=null;
  vdAgendaExactPending={view:"map",z:t.z};
  workspaceGoto("map","local");return true;
 }
 if(t.kind==="competition-offer"&&Number.isSafeInteger(t.id)&&t.id>0){
  vdAgendaExactPending={view:"rivals",id:t.id};
  workspaceGoto("rivals");return true;
 }
 return false;
}
function vdAgendaResolveExact(x,current){
 workspaceMoveExactTarget(current);
 const pending=vdAgendaExactPending;
 if(!pending)return;
 if(current!==pending.view){vdAgendaExactPending=null;return;}
 if(x?.view!==current)return;
 vdAgendaExactPending=null;
 const panel=$("viewpanel");
 if(!panel)return;
 let target;
 if(current==="map"){
  if(!x.ui?.zones?.some(y=>y.z===pending.z)||zone!==pending.z){toast("Le secteur de ce rappel n’est plus disponible.");return;}
  target=panel.querySelector("#euro-selection");
 }else if(current==="upstream"){
  target=panel.querySelector("#vd-upstream-"+pending.id);
  if(!target){toast("Le chantier amont n’est plus disponible.");return;}
 }else{
  target=panel.querySelector('[data-competition-offer="'+pending.id+'"]');
  if(!target){toast("Cette offre concurrentielle n’est plus disponible.");return;}
 }
 if(!target)return;
 if(target.dataset)target.dataset.agendaTargeted="yes";
 target.scrollIntoView?.({block:"nearest"});
 const focus=target.querySelector("[data-a=competition-offer-review]")??target;
 if(focus===target)target.tabIndex=-1;
 focus.focus?.({preventScroll:true});
}
