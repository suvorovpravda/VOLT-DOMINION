// Parameters and property contracts specific to the simulation.
const BANKS={
 meridienne:{name:"Caisse Méridienne",style:"Coopérative de proximité",tag:"MÉRIDIENNE",delta:0,limit:1,desc:"L’équilibre entre coût du crédit et capacité d’emprunt."},
 neon:{name:"Néon Crédit",style:"Banque numérique",tag:"NÉON",delta:.009,limit:1.2,desc:"Plafond plus haut, mais crédit plus cher."},
 sillon:{name:"Banque des Sillons",style:"Banque mutualiste",tag:"SILLONS",delta:-.004,limit:.82,desc:"Taux plus bas et plafond plus serré."},
 boreal:{name:"Banque Boréale des Infrastructures",style:"Banque de projet",tag:"BORÉALE",delta:.004,limit:1.05,desc:"Reprise d’encours élevés, avec des échéances longues."},
 rhenane:{name:"Union Rhénane",style:"Banque industrielle",tag:"RHÉNANE",delta:-.002,limit:.95,desc:"Taux compétitif si les revenus couvrent largement les échéances."}
};
const HQ_OPTIONS={
 domiciliation:{label:"Domiciliation professionnelle",intro:"Adresse et gestion du courrier. Tu ne possèdes ni local ni terrain.",fee:30,rent:8,delay:0,own:"Aucun titre immobilier"},
 lease:{label:"Location d’un bâtiment",intro:"Local existant loué. Pas d’achat du bâtiment ni du terrain.",fee:150,rent:36,delay:72,own:"Bail sur le bâtiment"},
 leasehold:{label:"Bâtiment acheté, terrain loué",intro:"Tu achètes les murs et verses une redevance pour le terrain.",fee:940,rent:20,delay:144,own:"Murs en propriété, terrain loué"},
 freehold:{label:"Achat du bâtiment et du terrain",intro:"Tu achètes les murs et la parcelle. Pas de loyer, mais un entretien.",fee:1580,rent:9,delay:144,own:"Bâtiment et terrain en propriété"},
 build:{label:"Terrain acheté, siège à construire",intro:"Tu achètes le terrain, demandes le permis et lances les travaux toi-même.",fee:690,rent:5,delay:216,work:1070,own:"Terrain en propriété · bâtiment après travaux"}
};
const TERRAIN={
 plain:{label:"Plaine",rate:.025,access:1.16,delay:0},urban:{label:"Accès urbain",rate:.045,access:1.28,delay:4},
 rolling:{label:"Terrain vallonné",rate:.065,access:1.38,delay:7},shore:{label:"Littoral / accès contraint",rate:.052,access:1.35,delay:6},
 mountain:{label:"Relief montagneux",rate:.132,access:1.68,delay:18}
};
const AREA_SITE={
 aix:["rolling","shore","plain","rolling"],lyon:["urban","plain","rolling","rolling"],bordeaux:["urban","plain","shore","rolling"],
 lille:["urban","plain","plain","plain"],strasbourg:["urban","plain","plain","mountain"],bruxelles:["urban","plain","rolling","plain"],
 berlin:["urban","plain","rolling","plain"],madrid:["urban","rolling","plain","mountain"]
};
const START_CAPITAL=[
 {id:"standard",label:"Montage standard",desc:"Prêt inclus selon la difficulté."},
 {id:"equity",label:"Fonds propres",desc:"Pas de dette initiale, moins de trésorerie."},
 {id:"leverage",label:"Crédit renforcé",desc:"Plus de liquidités dès le départ, plus d’intérêts."}
];
const START_WEATHER=[
 {id:"winter",label:"Début janvier",desc:"Conditions du début des archives 2025."},
 {id:"storm",label:"Coup de vent",desc:"Rejoue un épisode de fortes rafales."},
 {id:"cloud",label:"Ciel très couvert",desc:"La production solaire part avec une météo défavorable."},
 {id:"negative",label:"Prix négatifs",desc:"Démarre sur un épisode électrique particulièrement bas."},
 {id:"peak",label:"Pointe de demande",desc:"Ouvre en pleine période de tension sur la demande."}
];
const bankOf=s=>BANKS[s.bank]??BANKS.meridienne;
const bankList=()=>Object.entries(BANKS).map(([id,b])=>({id,...b}));
const provinceFactor={aix:1.08,lyon:1.12,bordeaux:1.02,lille:1,strasbourg:1.01,bruxelles:1.18,berlin:1.13,madrid:.92};
function hqQuote(hub,key){
 const h=HQ_OPTIONS[key],mult=provinceFactor[hub]??1;if(!h)return null;
 return {id:key,...h,fee:Math.round(h.fee*mult),rent:Math.round(h.rent*mult),work:Math.round((h.work??0)*mult)};
}
function planStart(l,key,level){
 const choice=level==="realistic"?"equity":key,added=choice==="leverage"?(level==="easy"?6000:2800):0;
 return {cash:l.cash+(choice==="equity"?-l.debt:added),debt:choice==="equity"?0:l.debt+added};
}
const localLand=(hub,z)=>TERRAIN[AREA_SITE[hub]?.[z]??"plain"];
function siteRoad(a,b,factor){
 const lat=(a[1]+b[1])*Math.PI/360,km=Math.hypot((a[0]-b[0])*111.2*Math.cos(lat),(a[1]-b[1])*111.2);
 return Math.max(12,Math.round(km*factor+8));
}
const SHADOW_DECK=[
 {title:"Mandat offshore opaque",label:"Un intermédiaire de Vesper propose un mandat sans origine des fonds attestée.",stake:150,credit:410},
 {title:"Offre de financement douteuse",label:"Un prêteur non agréé réclame une avance pour un crédit invérifiable.",stake:120,credit:340},
 {title:"Cession litigieuse",label:"Une contrepartie anonyme annonce un rachat éclair sans justificatifs.",stake:230,credit:610}
];
const AUDIT_EVIDENCE=[
 {prompt:"Justifie cette entrée d’argent : la banque demande une trace de l’origine et du versement.",docs:["Contrat commercial signé","Relevé d’encaissement correspondant","Bilan météo du secteur","Catalogue des ASIC"],right:[0,1]},
 {prompt:"Justifie cet achat : la banque veut identifier la contrepartie et expliquer la sortie de trésorerie.",docs:["Trajet du chantier","Facture fournisseur identifiée","Avis de permis","Écriture du paiement"],right:[1,3]},
 {prompt:"Vérifie une fausse offre de prêt : la banque demande les éléments liés au dossier et au mouvement d’argent.",docs:["Historique du paiement","Bon de livraison d’une turbine","Dossier de financement de l’opération","Cours du gaz de la veille"],right:[0,2]}
];
