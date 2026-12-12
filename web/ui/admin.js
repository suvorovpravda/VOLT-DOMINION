// Administrative presentation. Absence of a date is not evidence of a payment.
const adminDesks={
 "projects/files":["Dossiers énergie","Suit le permis, le financement, les travaux et la mise en service. Une autorisation n’est pas une réception."],
 "projects/mining":["Dossiers minage","Suis les autorisations, locaux et livraisons des lots de minage. Un statut sans date ne prouve pas une échéance."],
 "projects/opportunities":["Opportunités","Compare les conditions d’accès avant le dépôt. Une prime annoncée n’est pas encore encaissée."],
 "projects/municipal":["Collectivités","Un accord peut affecter une aide au chantier sans créditer le compte. Le versement d’une prime est un mouvement distinct."],
 "tenders/":["Appels d’offres","Distingue les avis ouverts, les marchés signés et les échéances du dossier actif."],
 "market/property":["Foncier et locaux","Distingue l’occupation des locaux, le siège et les droits d’exploitation d’un secteur."],
 "market/people":["RH et TVA","Consulte les charges, échéances et registres de l’entreprise."]
};
function adminBrief(v,k){
 const desk=adminDesks[v+"/"+(k??"")];
 const steps=v==="projects"&&["files","municipal"].includes(k)?'<ol class="vd-admin-stage-guide" aria-label="Repères de lecture, pas l’état d’un dossier"><li>Instruit</li><li>Accordé</li><li>Affecté</li><li>Encaissé</li></ol>':"";
 return desk?'<header class="vd-admin-brief"><p class=label>Portail administratif · Registre de campagne</p><h2>'+e(desk[0])+'</h2><p>'+e(desk[1])+'</p>'+steps+'</header>':"";
}
const adminValidTick=(t,g)=>Number.isSafeInteger(t)&&t>=0&&t<=g.t;
const adminTick=(t,g)=>adminValidTick(t,g)?e(caseMoment(t)):"Date non consignée";
function adminAidTimeline(p,g){
 const item=(label,date="",note="")=>'<li><strong>'+label+'</strong>'+(date?' <span>'+date+'</span>':'')+(note?' <small>'+note+'</small>':'')+'</li>';
 const aids=Object.entries(p.aids??{}).map(([k,a])=>{
  const amount=Number.isFinite(a.amount)?projectEuro(a.amount):"Montant non consigné";
  const decision=adminTick(a.decided,g);
  const stages=a.status==="approved"?item("Accordée",decision)+item("Affectée au chantier",decision,"Réduction du coût, aucun versement sur le compte"):
   a.status==="pending"?item("En instruction",Number.isSafeInteger(a.at)&&a.at>=0?e(caseMoment(a.at)):"Date non consignée",a.at>g.t?"Décision prévue":"Décision non confirmée"):
   a.status==="refused"?item("Refusée",decision):a.status==="withdrawn"?item("Retirée","","Aucune preuve de versement"):item("Statut non confirmé");
  return '<li><h5>'+e(dossierAidName(k,a))+' · '+amount+'</h5><ol>'+stages+'</ol></li>';
 });
 if(Number.isFinite(p.reward)&&p.reward>0){
  const live=p.rewardPaid===true;
  aids.push('<li><h5>Prime municipale de mise en service · '+projectEuro(p.reward)+'</h5><ol>'+
   item(live?"Encaissée":"Conditionnelle · non encaissée",live?adminTick(p.rewardPaidAt,g):"")+'</ol></li>');
 }
 return aids.length?'<section class="vd-admin-timeline" aria-label="Aides et encaissements"><h4>Aides et encaissements</h4><ul>'+aids.join("")+'</ul></section>':"";
}
function adminCaseTimeline(p,g){
 const titles={finance:"Dépôt du dossier",blocked:"Financement suspendu",resumed:"Financement relancé",permit:"Dépôt du permis",approved:"Permis accordé",refused:"Permis refusé",build:"Ouverture du chantier",done:"Réception du chantier",connection:"Commande de raccordement",online:"Mise en service",cancelled:"Annulation"};
 const events=Object.entries(p.caseRecord??{}).filter(([k,t])=>Object.hasOwn(titles,k)&&adminValidTick(t,g))
  .map(([k,t])=>({t,label:p.seq<0&&k==="done"?"Échéance historique du chantier":titles[k],status:p.seq<0&&k==="done"?"historique, réception non attestée":"enregistré"}));
 if(["finance","permit","build"].includes(p.stage)&&Number.isSafeInteger(p.at)&&p.at>0)
  events.push({t:p.at,label:({finance:"Contrôle financier",permit:"Décision de permis",build:"Livraison"})[p.stage],status:p.at>g.t?"prévu":"échéance à vérifier"});
 events.sort((a,b)=>a.t-b.t);
 return '<section class="vd-admin-timeline" aria-label="Chronologie du dossier"><h4>Chronologie du dossier</h4>'+
 (events.length?'<ol>'+events.map(x=>'<li><strong>'+e(caseMoment(x.t))+'</strong> '+e(x.label)+' <small>'+e(x.status)+'</small></li>').join("")+'</ol>':'<p>Pas de date enregistrée dans le dossier.</p>')+'</section>';
}
