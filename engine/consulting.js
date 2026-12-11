// Audits use public operating figures only: they do not inspect random outcomes or future prices.
const AUDIT_BOOK={
 atlas:{label:"Implantation et raccordement",cost:145,view:"map"},
 project:{label:"Construction et permis",cost:180,view:"projects"},
 energy:{label:"Achats d’électricité et couverture",cost:165,view:"arena"},
 mining:{label:"Rentabilité d’une ferme",cost:200,view:"mining"},
 bank:{label:"Financement et liquidité",cost:160,view:"market"},
 equities:{label:"Participations et OPA",cost:260,view:"rivals"},
 crypto:{label:"Exposition aux actifs numériques",cost:155,view:"cryptomarket"},
 carbon:{label:"Émissions et restitution",cost:125,view:"carbon"},
 tender:{label:"Engagements et contrats",cost:135,view:"tenders"}
};
const advisoryView=key=>Object.entries(AUDIT_BOOK).find(([,x])=>x.view===key)?.[0]??({powerdesk:"energy",fuels:"energy",plant:"project",ops:"energy"})[key]??null;

// The memo displays choices, but spending happens only through a separately confirmed,
// server-revalidated action. A free navigation entry never commits to a trade or a loan.
function auditOptionMenu(k,c={}){
 const validPrice=n=>Number.isFinite(n)&&n>=0;
 const nav=(key,label,description,view)=>({key,label,description,price:0,enabled:true,reason:"",view});
 const action=(key,label,description,price,blocked,command)=>{
  const stated=validPrice(price)?price:null;
  const reason=blocked||(stated===null?"Devis indisponible.":stated>0&&(!Number.isFinite(c.cash)||c.cash<stated)?"La trésorerie disponible ne couvre pas ce coût.":"");
  return {key,label,description,price:stated,enabled:!reason,reason,...(!reason&&command?{action:command}:{})};
 };
 const named=(title,x)=>x?.name?title+" · "+x.name:title;
 const idOK=id=>Number.isSafeInteger(id)&&id>0;
 const wire=c.wire, p=c.project, m=c.maintenance, f=c.fleet;
 switch(k){
  case "atlas":return [
   action("link","Commander le raccordement direct","Engage des travaux sur un tracé standard. La liaison ne sera disponible qu’à la livraison ; les installations ne démarrent pas toutes seules.",c.linkCost,
    !(c.z>0)?"Le secteur du siège n’a pas besoin de cette liaison.":!c.owns?"Il faut d’abord détenir la concession.":c.linked?"Ce secteur est déjà raccordé.":c.linkBusy?"Un chantier de raccordement est déjà en cours.":c.directLink!==true?"Ouvre le planificateur pour vérifier la distance et les postes intermédiaires.":"",{type:"link",z:c.z}),
   action("wirePlant",named("Construire le câble",wire),"L’installation reste à démarrer après la fin des essais.",wire?.fee,
    !idOK(wire?.id)?"Aucune installation livrée et éligible dans le périmètre de l’audit.":"",{type:"wirePlant",id:wire?.id}),
   nav("route","Comparer les tracés","Vérifie capacité, étapes, coût et emplacement des éventuels postes intermédiaires.","connections"),
   nav("site","Comparer les implantations","Compare la demande, la météo du rejeu et le surcoût logistique avant de choisir.","map")
  ];
  case "project":return [
   action("projectResume",named("Réserver le financement et relancer",p),"Réserve le montant restant et renvoie le dossier à l’instruction. Ne garantit ni le permis ni une aide.",p?.cost,
    !idOK(p?.id)?"Aucun dossier suspendu dans le périmètre de l’audit.":!p.eligible?"Le dossier ne peut pas encore être relancé. Vérifie les décisions et les conditions dans Projets.":"",{type:"projectResume",id:p?.id}),
   action("repair",named("Commander l’intervention d’entretien",m),"Le prix porte sur le devis retenu. L’installation arrête de produire pendant l’intervention.",m?.fee,
    !idOK(m?.id)||!["local","certified","maker"].includes(m?.key)?"Aucune intervention éligible dans le périmètre de l’audit.":"",{type:"repair",id:m?.id,k:m?.key}),
   nav("review","Revoir les étapes du dossier","Vérifie les pièces, les aides attendues et les engagements de trésorerie.","projects"),
   nav("assets","Comparer les interventions","Consulte l’usure, le temps d’arrêt et les autres devis dans Installations.","plant")
  ];
  case "energy":{
   const h=c.hedge??{fee:6,mw:18,rate:84,ticks:864},hours=Number.isFinite(h.ticks)?h.ticks/12:72;
   return [
    action("hedge","Souscrire l’option de prix",
     "La prime plafonne la part éligible des achats à "+h.rate+" €/MWh, jusqu’à "+h.mw+" MW pendant "+hours+" h simulées. Le spot reste applicable s’il est moins cher ; la ligne n’est pas réservée.",h.fee,
     c.hedgeActive?"Une option de prix est déjà en cours.":c.marketOn===false?"Les échanges sont suspendus.":Number.isFinite(c.exchange)&&c.exchange<=0?"L’interconnexion n’est pas disponible.":"",{type:"hedge"}),
    nav("contract","Comparer avant de signer","Compare les volumes, le spot et l’échéance ; une heure favorable ne suffit pas à rentabiliser la prime.","powerdesk"),
    nav("capacity","Vérifier la capacité de transport","Ouvre les interconnexions pour contrôler la puissance que tu peux importer.","arena")
   ];
  }
  case "mining":return [
   action("fleetPlan",named("Passer le lot en « Marge d’abord »",f),"Retire la production forcée ou la tolérance liée à la stratégie précédente, sans démarrer le lot et sans modifier le matériel.",0,
    !idOK(f?.id)?"Aucun lot éligible dans le périmètre de l’audit.":f.plan==="margin"?(f.bridgeActive?"La stratégie est déjà active. Désactive la tolérance temporaire dans Minage.":"Cette stratégie est déjà active."):"",{type:"fleetPlan",id:f?.id,k:"margin"}),
   nav("lot","Examiner le coût de chaque lot","Compare coûts, valeur des récompenses, trésorerie encaissée et puissance disponible.","mining"),
   nav("fuel","Vérifier le coût de la chaîne d’énergie","Compare le cours de référence au coût complet livré et contrôle le stock disponible.","fuels")
  ];
  case "bank":return [
   nav("credit","Comparer les scénarios de financement",Number.isFinite(c.credit)&&c.credit>0?"La ligne disponible n’est pas de la trésorerie. Vérifie taux, dette et trésorerie après tirage.":"Compare dette, liquidités et justificatifs à fournir. Rien ne sera signé ici.","market"),
   nav("cash","Revoir les dépenses avant d’emprunter","Compare les montants réservés et les échéances dans Projets avant de demander un financement.","projects"),
   nav("income","Contrôler le flux d’exploitation","Lis l’activité du groupe et les charges nettes avant de mobiliser une tranche.","overview")
  ];
  case "equities":return [
   nav("holding","Étudier une participation","Compare coût de revient, valeur au dernier cours et frais de cession. Aucun ordre ne sera envoyé.","rivals"),
   nav("offer","Revenir sur l’offre et sa prime","Vérifie la prime sur les titres restants, les conditions et la trésorerie après décision. Aucun dépôt automatique.","rivals"),
   nav("funds","Vérifier la capacité de financement","Consulte la trésorerie et la dette avant d’immobiliser des fonds.","market")
  ];
  case "crypto":return [
   nav("orders","Estimer le produit net d’une cession","Choisis une place et un montant pour comparer cours, frais et règlement. Aucun actif ne sera vendu ici.","cryptomarket"),
   nav("production","Revoir la conversion des récompenses","Compare ce qui est conservé à ce qui est effectivement encaissé, lot par lot.","mining"),
   nav("references","Vérifier la référence de marché","Vérifie la date et la provenance d’une cotation sans la confondre avec un prix d’exécution.","marketref")
  ];
  case "carbon":return [
   action("carbonBuy","Acheter 500 quotas","Augmente le stock de 500 quotas au cours du jeu avec les frais de 2,5 %. Ne réduit pas les émissions de l’exploitation.",
    validPrice(c.carbonPrice)?c.carbonPrice*500*1.025/1000:null,c.carbonRoom===false?"L’achat de ce lot n’est pas disponible.":"",{type:"carbonBuy"}),
   action("carbonAuto","Activer la couverture automatique du déficit","Gratuit à l’activation. Les achats futurs de quotas sont facturés quand les émissions dépassent le solde disponible.",0,
    c.carbonAuto!==false?"La couverture est déjà active ou son état n’est pas confirmé.":"",{type:"carbonAuto"}),
   nav("carbonRegister","Ouvrir le registre des quotas","Contrôle le déficit, les émissions et la prochaine clôture avant de décider.","carbon"),
   nav("thermal","Étudier les sources d’émissions","Consulte installations et coûts de production avant de modifier l’appel aux moyens thermiques.","plant")
  ];
  case "tender":return [
   nav("tenders","Comparer les appels d’offres","Vérifie l’échéance, les ressources à livrer et les conditions avant de déposer un engagement.","tenders"),
   nav("coverage","Comparer contrats et disponibilité","Vérifie les engagements en cours et le prix couvert ; une option de prix ne garantit pas la capacité.","powerdesk"),
   nav("priority","Vérifier la demande prioritaire","Contrôle l’énergie déjà engagée pour les clients avant de mobiliser de la capacité supplémentaire.","ops")
  ];
  default:return [];
 }
}
