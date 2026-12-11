// Read-only briefing and routes. Checked commands remain on their owning desks.
const voltPostRegistry={
 overview:["direction","Cap et décisions","Sachant ce qui arrive, choisis où agir en premier.","Caisse libre, engagements à court terme et décisions ouvertes viennent du même état de campagne.",[["Échéances","agenda"],["Comptes","market","statement"],["Dossiers","projects","files"]]],
 map:["terrain","Atlas européen","Choisis un secteur pour voir les installations, les dossiers et les options d’implantation.","Un point de prospection ne réserve ni terrain ni réseau. Une concession et une liaison active sont deux états distincts.",[["Raccordements","connections"],["Dossiers","projects","files"],["Veille concurrentielle","arena","intelligence"]]],
 ops:["reseau","Conduite du réseau","Compare la demande réellement couverte, les incidents et le parc disponible.","La puissance injectée n’est pas l’énergie facturée. Le déficit peut venir d’un manque de production ou d’une limite de transit.",[["Parc et incidents d’installation","plant"],["Lignes actives","connections"],["Agenda","agenda"]]],
 plant:["parc","Parc de production","Retrouve tes équipements et la prochaine action possible sur chacun.","Livré ne veut pas dire raccordé ; raccordé ne veut pas dire démarré. Une inspection ou une réparation peut retirer une unité du service.",[["Raccordements","connections"],["Pilotage électrique","ops"],["Projets en cours","projects","files"]]],
 connections:["reseau","Raccordements et interconnexions","Sépare les liaisons de secteur, les câbles d’installation et les réseaux de chaleur.","Le câble d’une machine ne débloque pas un secteur. Une liaison à l’étranger ne transfère pas sa puissance au siège.",[["Secteurs et concessions","map","local"],["Parc à raccorder","plant"],["Chantiers et réceptions","agenda"]]],
 projects:["chantier","Dossiers et chantiers","Sépare la prochaine décision du calendrier prévisionnel.","Le financement, le permis, la construction et la mise en service peuvent avancer séparément. Un permis ne lance pas de chantier.",[["Financer un dossier","market","credit"],["Choisir un site","map"],["Dates de décision","agenda"]]],
 market:["finance","Banque et trésorerie","Lis d’abord ce qui est disponible, puis ce qui est déjà engagé.","La caisse est encaissée. Le cash réservé est déjà affecté ; le crédit mobilisable est une capacité, pas une recette garantie.",[["Dossiers financés","projects","files"],["Calendrier des comptes","agenda"],["Historique","log"]]],
 fuels:["energie","Approvisionnement et prix","Sépare le prix coté du combustible physiquement disponible.","Une livraison annoncée ne peut pas alimenter une centrale avant sa réception. Le prix à la cotation n’est pas le coût final rendu sur site.",[["Dépôts et livraisons","fuels","depot"],["Installations utilisatrices","plant"],["Flux bancaires","market","statement"]]],
 arena:["marche","Arène européenne","Compare les zones de marché et les décisions publiques des opérateurs.","Un mouvement annoncé par un rival n’est pas encore une capacité en production. La veille distingue les deux.",[["Carte des implantations","map"],["Titres des opérateurs","rivals"],["Contrats publics","tenders"]]],
 mining:["parc","Atelier de minage et calcul","Retrouve les lots, la puissance appelée et les dossiers qui bloquent.","Une machine peut être installée sans tourner. La puissance consommée, les jetons produits et les euros encaissés sont des chiffres différents.",[["Prix et portefeuille crypto","cryptomarket"],["Lignes et alimentation","connections"],["Échéances des lots","agenda"]]],
 cryptomarket:["marche","Marché des actifs numériques","Vérifie le prix, les frais et le montant effectivement encaissable.","La valeur du portefeuille varie sans mouvement de caisse. Seule une vente exécutée alimente la trésorerie.",[["Lots et jetons produits","mining","fleet"],["Garanties bancaires","market","collateral"],["Vérifier un encaissement","market","statement"]]],
 rivals:["marche","Actions et prises de contrôle","Distingue la cotation, le coût d’un bloc et le coût d’une acquisition.","Acheter des titres ne donne pas nécessairement le contrôle. Les frais, le financement et les conditions de gouvernance restent distincts.",[["Implantations des concurrents","map"],["Veille concurrentielle","arena","intelligence"],["Financement","market","credit"]]],
 carbon:["energie","Registre carbone","Suis les émissions, les quotas détenus et leur coût de couverture.","Les émissions physiques et les quotas achetés se suivent séparément. Un quota détenu n’est pas encore utilisé.",[["Performance du parc","plant"],["Prix et combustibles","fuels"],["Mouvements de caisse","market","statement"]]],
 marketref:["marche","Repères économiques","Compare les archives de référence et les conditions du jeu.","Une référence historique ou extérieure n’est ni un prix garanti ni une offre de la campagne.",[["Prix de la campagne","fuels"],["Opérateurs et zones","arena"],["Origine des données","sources"]]],
 powerdesk:["energie","Contrats et garanties","Compare ce que tu promets de livrer et ce que le réseau permet vraiment.","Le volume sous contrat et la livraison mesurée sont distincts. Le règlement dépend des conditions et de l’échéance.",[["Conduite du réseau","ops"],["Échéances de contrats","agenda"],["Compte courant","market","statement"]]],
 tenders:["chantier","Marchés publics","Examine les conditions, l’échéance et les étapes d’un engagement.","Une opportunité publiée n’est pas attribuée. Une prime éventuelle n’est pas une recette tant que ses conditions ne sont pas remplies.",[["Dates et urgences","agenda"],["Chantiers","projects","files"],["Financement","market","credit"]]],
 advisory:["direction","Audit et conseil","Pars d’un problème et retrouve le poste qui peut le résoudre.","Un avis indique les hypothèses et les actions possibles ; il ne commande pas de travaux et n’accorde pas de prêt.",[["Décisions du groupe","overview"],["Prévision bancaire","market","statement"],["Échéances","agenda"]]],
 archive:["administration","Sauvegardes et archives","Distingue les points de reprise, les copies et le journal historique.","Télécharger une copie ne change pas la partie. Un point de reprise ne remonte pas l’horloge.",[["Console opérateur","operator"],["Journal","log"],["Retour au tableau de bord","overview"]]],
 log:["administration","Journal de campagne","Retrouve une décision passée et poursuis dans le poste concerné.","Le journal décrit ce qui s’est passé. L’Agenda indique ce qui reste à faire ou ce qui est attendu.",[["Agenda","agenda"],["Vérifier un débit","market","statement"],["Incidents et conduite","ops"]]],
 guide:["documentation","Tutoriel et pratique","Apprends une mécanique sans la confondre avec un ordre réel de la partie.","Une fiche donne les étapes et leurs effets. Rejouer une action de campagne reste un choix distinct.",[["Wiki","wiki"],["Poste central","overview"],["Sources","sources"]]],
 wiki:["documentation","Wiki opérationnel","Cherche une notion puis ouvre le poste où elle s’applique.","Les règles de jeu peuvent être des simplifications. Consulte les sources pour distinguer une référence extérieure d’un chiffre simulé.",[["Tutoriel","guide"],["Sources","sources"],["Agenda","agenda"]]],
 sources:["documentation","Sources et hypothèses","Vérifie ce qui vient d’observations, d’archives ou du modèle.","Une donnée extérieure et une décision de campagne n’ont ni la même provenance ni la même horloge.",[["Repères économiques","marketref"],["Wiki","wiki"],["Atlas","map"]]],
 agenda:["administration","Agenda de campagne","Repère les décisions, les échéances et les retards avant d’ouvrir le dossier.","Les jours sont ceux du jeu. Marquer un rappel comme lu ne paie pas une échéance et ne ferme pas le dossier.",[["Chantiers","projects","files"],["Prévision des comptes","market","statement"],["Console opérateur","operator"]]],
 settings:["administration","Réglages du jeu","Choisis l’apparence, le sommaire, les animations et les rappels.","Ces choix s’appliquent à ce navigateur et ne changent pas les données de la campagne.",[["Console opérateur","operator"],["Agenda","agenda"]]],
 operator:["administration","Console opérateur","Contrôle la session, l’état du jeu et les outils de sauvegarde depuis un poste fixe.","Les contrôles de lecture ne changent ni la caisse ni l’horloge. Une action de sécurité demande ses propres vérifications.",[["Sauvegardes","archive","saves"],["Rappels","agenda"],["Conduite","ops"]]]
};
const voltPostSub={
 "map:local":["Atlas · Mes secteurs","Lis les concessions et les installations de ton réseau avant de commander une liaison."],
 "map:france":["Atlas · France","Compare les pôles français et leur proximité avec le réseau du groupe."],
 "market:credit":["Banque · Financements","Compare capacité annoncée et décision réelle, puis ouvre le dossier concerné."],
 "market:statement":["Banque · Relevé et prévision","Vérifie le dernier mouvement, les échéances projetées et les opérations à expliquer."],
 "market:rescue":["Banque · Redressement","Vérifie quelles décisions sont soumises à l’État et lesquelles restent à ta main."],
 "market:property":["Banque · Foncier et locaux","Distingue siège, locaux et concessions électriques : ils ne débloquent pas les mêmes droits."],
 "mining:room":["Minage · Salle du lot","Suis l’énergie, les jetons, le refroidissement et le rendement du lot sélectionné."],
 "mining:compute":["Minage · Calcul GPU","Compare les baies, la puissance consommée et les contrats effectivement livrables."],
 "mining:sites":["Minage · Implantations","Vérifie les droits, les travaux, le raccordement et la capacité électrique du site."],
 "projects:municipal":["Projets · Collectivités","Retrouve les avis et conditions des collectivités, séparément de la trésorerie."],
 "projects:opportunities":["Projets · Opportunités","Compare les mises de départ et les conditions avant de déposer un dossier."]
};
const voltPostGlyph={direction:"M4 14l5-5 4 4 6-8 M14 5h5v5 M4 19h16",terrain:"M3 17l5-8 4 5 4-8 5 11 M4 20h16",reseau:"M13 2L5 13h6l-1 9 9-12h-6l1-8",parc:"M4 20V8l5 3V5l6 4V3h5v17H4 M8 16h1m4 0h1m4 0h1",chantier:"M4 20h16m-13-5h10V5H7v10m3-10v10m4-10v10",finance:"M3 7h18v12H3z M3 10h18 M7 16h5",energie:"M12 2v20M7 6h10m-12 6h14m-12 6h10",marche:"M3 19h18 M5 16l5-6 4 2 5-7",administration:"M5 5h14v15H5z M8 9h8m-8 4h8m-8 4h5",documentation:"M4 5h7v15H4z M13 5h7v15h-7z"};
let voltPostReturn=null;
const voltPostNumber=x=>Number.isFinite(x)?String(x):"—";
const voltPostMoney=x=>Number.isFinite(x)?money(x):"—";
const voltPostUnit=(x,u)=>Number.isFinite(x)?unit(x,u):"—";
function voltPostFacts(view,g,u){
 const v=g.post??{}, b=g.commandBar??{}, alerts=g.agenda?.unread;
 const mw=(x,k,h)=>[k,voltPostUnit(x,"MW"),h];
 const count=(x,k,h)=>[k,voltPostNumber(x),h];
 const euro=(x,k,h)=>[k,voltPostMoney(x),h];
 switch(view){
 case "overview":return [euro(g.cash,"Caisse libre","Montant actuellement disponible."),euro(b.due7,"À payer sous 7 jours","Engagements connus sur l’horloge du jeu."),count(alerts,"Rappels","Événements à consulter ou imminents.")];
 case "market":return [euro(g.cash,"Caisse libre","Solde utilisable maintenant."),euro(b.reserved,"Affecté aux dossiers","Sommes déjà affectées, à ne pas déduire une seconde fois du solde."),euro(b.credit,"Capacité de crédit","Estimation sans acceptation ni versement.")];
 case "map":return [count(v.linked,"Secteurs raccordés","Liaisons propres en service."),count(v.rivals,"Opérateurs suivis","Acteurs suivis par la campagne ; pas tous présents ici."),count(v.heat,"Dossiers chaleur","Négociations et travaux thermiques en cours.")];
 case "ops":return [mw(g.output??g.production,"Production","Puissance injectée à cet instant."),mw(g.demand,"Demande","Besoin instantané du réseau."),["Demande couverte",voltPostUnit(g.coverage,"%"),"Part effectivement servie à ce pas."]];
 case "plant":return [count(v.plants,"Installations","Toutes, y compris livrées à l’arrêt."),count(v.online,"En production","Installations en service dans le parc."),count(b.alerts?.parc,"À vérifier","Ouvrages signalés par le diagnostic.")];
 case "connections":return [count(v.linked,"Secteurs raccordés","Liaisons intersectorielles actives."),count(v.lines,"Liaisons en chantier","Ne contribuent pas encore à la capacité."),count(g.inbox?.wire,"Installations à vérifier","Raccordement ou démarrage requis.")];
 case "projects":return [count(v.projects,"Dossiers ouverts","Ne compte pas les dossiers clôturés."),count(v.works,"Chantiers engagés","Le permis seul ne compte pas."),count(g.inbox?.projects,"Décisions attendues","Dossiers approuvés ou blocages de financement.")];
 case "mining":return [count(v.lots,"Lots suivis","Inclus les lots arrêtés ou récemment montés."),count(v.miningActive,"Lots en régime actif","Lots signalés en production dans ce pas."),count(g.inbox?.city,"Dossiers locaux à suivre","Autorisations et demandes en attente.")];
 case "agenda":return [count(alerts,"Rappels visibles","Retards, urgences et décisions à ouvrir."),count(v.late,"Événements en retard","Délai dépassé dans la simulation."),count(v.due24,"Sous 24 h de jeu","Événements datés avant le prochain jour simulé.")];
 case "operator":return [count(v.plants,"Ouvrages suivis","Parc enregistré dans la campagne."),count(v.projects,"Dossiers actifs","Travaux, permis et financements ouverts."),count(alerts,"Rappels","Sans effet à l’ouverture de la console.")];
 case "arena":case "rivals":return [count(v.rivals,"Opérateurs suivis","Ensemble recensé par la partie."),count(v.listed,"Titres au portefeuille","Nombre de lignes, pas un pourcentage de contrôle.")];
 case "fuels":case "powerdesk":return [["Prix électrique appliqué",voltPostUnit(g.price,"€/MWh"),"Ne correspond pas à un devis de combustible."],mw(g.demand,"Demande du réseau","Puissance appelée à ce pas.")];
 case "carbon":return [["Intensité du parc",voltPostUnit(g.carbon,"gCO₂/kWh"),"Émissions rapportées à la production cumulée."],count(alerts,"Rappels de campagne","Ouvre l’Agenda pour les échéances.")];
 case "tenders":return [count(v.publicContracts,"Marchés publics actifs","Compteur des engagements signés, hors opportunités."),count(alerts,"Rappels de campagne","Tous types confondus.")];
 default:return [];
 }
}
function voltPostRoom(view,part,g,u){
 const p=voltPostRegistry[view];if(!p)return "";
 const [style,title,intro,why,links]=p, [shown,help]=voltPostSub[view+":"+part]??[title,intro];
 const facts=voltPostFacts(view,g,u), path=voltPostReturn?.to===view?voltPostReturn:null;
 const idx=g.commandBar?.index??[];
 const relevant=part==="credit"||view==="projects"?idx.find(x=>x.kind==="project"&&!/annulé|refusé|livré/i.test(x.detail??"")):
  view==="mining"&&part!=="room"?idx.find(x=>x.kind==="lot"):null;
 const route=(label,to,k="",kind="",id="")=>button("post-room-route",label,`data-v="${e(to)}" data-k="${e(k??"")}" data-kind="${e(kind)}" data-id="${e(id)}" data-gpu-key="bridge:${e(to)}:${e(k)}:${e(id)}"`,"ghost");
 return '<section class="volt-post-room" data-tone="'+style+'" aria-labelledby=volt-post-title><div class=volt-post-heading><div class=volt-post-icon aria-hidden=true><svg viewBox="0 0 24 24"><path d="'+voltPostGlyph[style]+'"/></svg></div><div>'+
  '<p class=label>VOLT DOMINION / '+e(style.toUpperCase())+'</p><h1 id=volt-post-title>'+e(shown)+'</h1><p>'+e(help)+'</p></div>'+
  (path?button("post-room-back","Revenir à "+path.label,"","ghost"):"")+'</div>'+
  (facts.length?'<dl class=volt-post-facts>'+facts.map(([name,value,note])=>'<div><dt>'+e(name)+'</dt><dd>'+e(value)+'</dd><small>'+e(note)+'</small></div>').join("")+'</dl>':"")+
  (view==="market"&&part==="credit"&&g.post?.creditBlock?'<p class="volt-post-warning"><strong>Pourquoi le crédit peut être bloqué :</strong> '+e(g.post.creditBlock)+'</p>':"")+
  (relevant?'<div class=volt-post-case><div><strong>'+e(relevant.kind==="project"?"Dossier à reprendre":"Lot à retrouver")+'</strong><span>'+e(relevant.label)+' · '+e(relevant.detail)+'</span></div>'+
    route(relevant.kind==="project"?"Ouvrir ce dossier":"Voir la salle du lot",relevant.view,relevant.part,relevant.kind,relevant.id)+'</div>':"")+
  '<div class=volt-post-links><span>Postes liés</span>'+links.map(([l,v,k])=>route(e(l),v,k)).join("")+'</div>'+
  '<details class=volt-post-explain data-menu-key="poste-explication-'+view+'"><summary>Comprendre ce poste</summary><p>'+e(why)+'</p><p class=meta>Les chiffres affichés sont ceux de la campagne. Les options qui engagent des fonds restent dans le dossier correspondant.</p></details></section>';
}
function voltMountPostRoom(x,view,part){
 const root=$("post-room"), game=$("game");if(!root||!game)return;
 const html=x.view===view&&!pcDirectory?voltPostRoom(view,part,x.game,x.ui):"";
 game.classList.toggle("volt-rooms-ready",!!html);
 if(root.voltRoom===html)return;
 if(root.firstElementChild&&html&&root.voltScope===view+":"+part){
  const t=document.createElement("template");t.innerHTML=html;
  gpuPatchDom(root.firstElementChild,t.content.firstElementChild);
 }else root.innerHTML=html;
 root.voltRoom=html;root.voltScope=view+":"+part;
}

// Index the content already present on this post. Never clone a button or change a form.
function voltPostHeadings(panel){
 if(!panel)return [];
 const nodes=Array.from(panel.querySelectorAll("h2,h3")), rows=[], used=new Set();
 for(const heading of nodes){
  if(heading.closest("[hidden],details:not([open])"))continue;
  const label=(heading.textContent??"").replace(/\s+/g," ").trim();
  if(!label||label.length>95||used.has(label))continue;
  const major=heading.tagName==="H2", area=heading.closest("section[id],article[id]");
  const body=heading.parentElement?.parentElement;
  if(!major&&!area&&!(body?.classList.contains("card")))continue;
  used.add(label);rows.push({heading,label});
  if(rows.length>=12)break;
 }
 return rows;
}
function voltPostIndex(){
 const stage=$("post-section-index"),panel=$("viewpanel");
 if(!stage)return;
 const rows=voltPostHeadings(panel);
 const html=rows.length<3?"":'<nav class=volt-post-index aria-label="Accès aux sections de ce poste"><strong>Dans ce poste</strong><div>'+
  rows.map(({label},i)=>button("post-room-section",e(label),`data-id="${i}" data-name="${e(label)}"`,"ghost")).join("")+'</div></nav>';
 if(stage.voltRaw!==html){stage.innerHTML=html;stage.voltRaw=html;}
}
