let hubScreen="home",hubView="overview", hubGuide=0, journalMode="operations",journalFilter="";
const hubLessons=[
 ["L’horloge","Essaie ×1, puis mets en pause. L’horloge continue même quand tu ne prends aucune décision. Reviens à ce guide sans toucher à tes installations."],
 ["Le réseau et la météo","Produis assez pour répondre à la demande. Ouvre l’Atlas pour comparer l’interconnexion et les secteurs. Observe le vent et le soleil sur une période entière avant de dimensionner un parc."],
 ["Les chantiers","Prépare ton financement, dépose le permis puis lance les travaux. Une installation livrée doit encore être raccordée et démarrée."],
 ["Les marchés","Compare prix et frais : un export rentable peut coûter trop cher dans la zone voisine. Une couverture limite un risque de prix, pas une saturation physique."],
 ["Le minage","Compare la consommation complète de la ferme à son revenu. Prévois les arrêts, les frais d’hébergement et la conversion des recettes."],
 ["Les actions","Un bloc d’actions donne une participation, pas le contrôle. Lis le cours et ton prix d’entrée avant d’accroître ta position."],
 ["La veille","La campagne peut continuer en ton absence. Aucun nouvel ordre n’est décidé pour toi ; les consignes ouvertes et leurs risques restent actifs."]
];
function hubRefView(s){
 if(hubScreen==="credits")return `<div class=hub-library>${button("hub-home","← Accueil","","ghost")}${sourcesView()}</div>`;
 if(hubScreen==="wiki")return `<div class="hub-library">${button("hub-home","← Accueil","","ghost")}${wikiView()}</div>`;
 if(hubScreen==="guide"){
  const [name,detail]=hubLessons[hubGuide],save=Boolean(s.game.hq);
  return `<section class="hub-library hub-academy">${button("hub-home","← Accueil","","ghost")}<div class=hub-library-hero><p class=label>ACADÉMIE DE L’OPÉRATEUR</p><h1>Tutoriel</h1><p>Relis une étape sans modifier la trésorerie, le temps ni les décisions de ta campagne.</p></div><div class=hub-lesson><div class=hub-lesson-nav>${hubLessons.map(([label],i)=>button("hub-lesson",`<span>0${i+1}</span> ${e(label)}`,`data-id="${i}" aria-pressed="${i===hubGuide}"`,i===hubGuide?"primary":"ghost")).join("")}</div><article class=card><p class=label>MODULE ${hubGuide+1} / ${hubLessons.length}</p><h2>${e(name)}</h2><p>${e(detail)}</p><div class=group>${hubGuide>0?button("hub-lesson","← Module précédent",`data-id="${hubGuide-1}"`):""}${hubGuide+1<hubLessons.length?button("hub-lesson","Module suivant →",`data-id="${hubGuide+1}"`):""}${save?button("hub-replay","Rejouer ce module dans la campagne",`data-id="${hubGuide+1}"`,"primary")+button("hub-replay","Rejouer tout le tutoriel",'data-id="0"',"ghost"):""}</div></article></div></section>`;
 }
 return hubHome(s.game);
}
function hubHome(g){
 const saved=Boolean(g.hq),clock=g.clock?time(g.clock):"—";
 return `<section class=hub-home aria-label="Accueil de la campagne"><div class=hub-home-main><p class=label><span class=hub-dot></span> CENTRE DE CONDUITE / EUROPE</p><h1>VOLT<br>DOMINION</h1><p>Choisis tes implantations, pilote tes réseaux et négocie tes positions.</p><div class=hub-main-actions>${button(saved?"hub-play":"hub-config",saved?"Continuer la campagne":"Nouvelle campagne","","primary")}${saved?button("hub-load","Charger la dernière sauvegarde","","ghost"):""}</div></div><aside class=hub-home-card><p class=label>POINT DE REPRISE</p><h2>${saved?"Une campagne est disponible":"Aucune campagne ouverte"}</h2>${saved?row("Horloge",`<span id=hub-clock-val>${e(clock)}</span>`)+row("Trésorerie",`<span id=hub-cash-val>${money(g.cash)}</span>`)+row("Dernier point manuel",g.checkpointAt?when(g.checkpointAt):"Aucun")+row("Sauvegarde automatique","Active"):"<p>Choisis un siège, un niveau de difficulté et le financement de départ.</p>"}<div class=hub-home-links>${button("hub-guide","Tutoriel")}${button("hub-wiki","Wiki")}${button("hub-institution","Crédits et sources")}${button("display-settings","Paramètres d’affichage")}${button("new","Préférences et sécurité")}${button("logout","Se déconnecter")}</div></aside></section>`;
}
function updateHubValues(g){
 const clock=document.getElementById("hub-clock-val"), cash=document.getElementById("hub-cash-val");
 if(clock&&g.clock)clock.textContent=time(g.clock);
 if(cash)cash.textContent=money(g.cash);
}
function hubPause(g){
 const state=g.safety?"Arrêt de sécurité":g.speed?"En marche · ×"+g.speed:g.shift?"Veille active":"En pause";
 return `<section class=hub-pause><div class=hub-pause-head><p class=label>VOLT DOMINION / SESSION</p><h2>Menu de campagne</h2><p>${e(state)} · ${e(time(g.clock))}</p></div><div class=hub-pause-buttons>${button("close","Continuer sans changer l’horloge","","primary")}${button("display-settings","Apparence et thème")}${button("fullscreen",typeof fullDisplayLabel==="function"?fullDisplayLabel():"Plein écran",'aria-pressed="'+String(typeof fullDisplay==="function"&&fullDisplay())+'"',"ghost")}${button("hub-speed",g.speed||g.shift?"Mettre la campagne en pause":"Reprendre l’horloge",`data-k="${g.speed||g.shift?0:lastSpeed}"`)}${button("hub-save","Sauvegarder maintenant")}${button("hub-load","Charger la dernière sauvegarde")}${button("operator-open","Console opérateur")}${button("hub-home","Quitter vers l’accueil")}${button("hub-guide","Tutoriel")}${button("hub-wiki","Wiki")}${button("hub-roadmap","Feuille de route")}${button("logout","Se déconnecter")}</div><p class=meta>${g.checkpointAt?"Dernière sauvegarde manuelle : "+when(g.checkpointAt)+". ":""}Le serveur conserve automatiquement tes décisions. Charger ne remonte pas le temps et ne remplace pas ta campagne ; il récupère l’état enregistré.</p></section>`;
}
const vdRoadmap=[
  [
    "État réel des lots",
    "etat-lots",
    [
      [
        "Lot 5",
        "Concurrence IA, choc 2022, alertes, Agenda, banques et aides. Rejouer chaque parcours de bout en bout.",
        "Publié · à fiabiliser"
      ],
      [
        "Lot 6",
        "CCGT, HVDC, stockage, PPA et effacement, dette et patrimoine. Vérifier réseau, caisse et échéances ensemble.",
        "Publié · à fiabiliser"
      ],
      [
        "Lot 7",
        "Diagnostic, couvertures, H₂, nucléaire, calcul et mix avancé. Réparer les parcours bloquants et vérifier leurs effets en jeu.",
        "Publié · à fiabiliser"
      ],
      [
        "Lot 8",
        "Refonte et Marché du groupe présents sur V199 ; la recette de certains lots ne qualifie pas tout le jeu. Atlas 3D, console et lanceur restent des chantiers distincts.",
        "Partiel · non qualifié"
      ]
    ]
  ],
  [
    "Lot 7 · Parcours à revalider",
    "lot7-details",
    [
      [
        "Chantier 1 · Diagnostic réseau et financier",
        "Comparer des scénarios de seuil spot puis vérifier les conséquences en Conduite.",
        "Publié · à fiabiliser"
      ],
      [
        "Chantier 2 · Couvertures électricité et gaz",
        "Séparer prix couvert et desserte physique, contrôler marge et bilan.",
        "Publié · à fiabiliser"
      ],
      [
        "Chantier 3 · H₂ et nucléaire",
        "Rejouer production, stockage, reconversion, combustible, refroidissement et arrêts.",
        "Publié · à fiabiliser"
      ],
      [
        "Chantier 4 · Calcul et mix avancé",
        "Vérifier disponibilité, énergie, crédits, provisions et droits acquis post-quantiques.",
        "Publié · à fiabiliser"
      ]
    ]
  ],
  [
    "Lot 4 · Parcours à revalider",
    "historique-lot4",
    [
      [
        "Offshore",
        "Développe des projets en mer et suis leur avancement dans Administration.",
        "Parcours à revalider"
      ],
      [
        "Amont gaz et pétrole",
        "Suis les bassins et la production amont ; distingue le stock des dépôts du combustible réellement livré.",
        "Parcours à revalider"
      ],
      [
        "Câbles privés",
        "Crée et exploite des liaisons électriques privées avec leur capacité et leur chantier propres.",
        "Parcours à revalider"
      ]
    ]
  ],
  [
    "Lot 5 · Parcours à revalider",
    "historique-lot5",
    [
      [
        "Concurrence IA",
        "Les entreprises concurrentes prennent des décisions sur le réseau et le marché. Le journal indique les actions observables et leurs conséquences.",
        "Parcours à revalider"
      ],
      [
        "Choc énergétique 2022",
        "Scénario rejouable avec hausse des cours de l’électricité et du gaz. Conduite compare les arbitrages avant de les appliquer.",
        "Parcours à revalider"
      ],
      [
        "Ruban vital",
        "La caisse, le réseau, le marché et les alertes restent accessibles en haut de la fenêtre, avec des raccourcis directs.",
        "Parcours à revalider"
      ],
      [
        "Agenda 7 jours",
        "Le calendrier regroupe les échéances et les rappels filtrables. Une entrée ouvre le dossier concerné.",
        "Parcours à revalider"
      ],
      [
        "Multi-banques",
        "Compare les offres de quatre prêteurs à montant et durée identiques, avec échéances et frais affichés.",
        "Parcours à revalider"
      ],
      [
        "Aides avant dépôt",
        "Vérifie les conditions et l’estimation des aides sans déposer un dossier ni dépenser de trésorerie.",
        "Parcours à revalider"
      ]
    ]
  ],
  [
    "Lot 6 · Parcours à revalider",
    "historique-lot6",
    [
      [
        "Chantier 1 · Infrastructures avancées",
        "CCGT à haut rendement, interconnexions HVDC et stockage longue durée.",
        "Parcours à revalider"
      ],
      [
        "Chantier 2 · PPA industriels et préséance",
        "Contrats de fourniture B2B, préséance et seuils d’effacement dans Conduite.",
        "Parcours à revalider"
      ],
      [
        "Chantier 3 · Dette et patrimoine",
        "Remboursement anticipé, simulateur de refinancement et bilan patrimonial dans Banque.",
        "Parcours à revalider"
      ]
    ]
  ],
  [
    "Lot 8 · Chantiers à distinguer",
    "lot8-details",
    [
      [
        "Chantier 8.1 · Socle, Shell et diagnostic",
        "Les premiers harnais tournent sur SQLite jetable. La restauration conjointe de la campagne et des reçus D1 et la reprise après retour arrière restent à prouver.",
        "Partiel · non qualifié"
      ],
      [
        "Chantier 8.2 · Atlas 3D et WebGPU",
        "Les mesures RTX 3090 sur Aix–Berre et Berlin–Havelland ne couvrent ni les autres profils ni le build en ligne.",
        "Banc ciblé"
      ],
      [
        "Chantier 8.3 · Console et boucles opérationnelles",
        "Prouver les replays et les débouchés H₂ et chaleur dans une campagne complète.",
        "À recetter"
      ],
      [
        "Chantier 8.4 · Application PC/Mac",
        "Lanceur Tauri et QR officiel. Prototype distinct, aucun installateur distribué.",
        "Prototype · non publié"
      ]
    ]
  ],
  [
    "Ordre de reprise",
    "reprise",
    [
      [
        "J0 · Sauvegarde, horloge et reçus",
        "Reprendre sans perdre d’ordres ni payer deux fois. Vérifier redémarrage, deux onglets et coupure réseau sur copie.",
        "Priorité immédiate"
      ],
      [
        "J1 · Conduite et réseau",
        "Comprendre une panne, comparer les options et vérifier l’effet. Réparer lignes privées, carburant, extraction et filière H₂.",
        "À recetter"
      ],
      [
        "J2 · Économie jouable",
        "Rendre Banque, Marchés, Minage et Administration utilisables avec le même bilan. Relier dossier, financement, chantier et exploitation.",
        "À recetter"
      ],
      [
        "J3 · Expérience de jeu",
        "Appliquer la direction artistique et guider le joueur de l’Accueil à l’Agenda. Valider Atlas, thèmes, clavier et campagne longue.",
        "À recetter"
      ],
      [
        "J4 · Distribution PC/Mac",
        "Lanceur, connexion QR officielle, mises à jour signées. Solo libre et multijoueur seulement si le serveur les prend réellement en charge.",
        "À venir"
      ]
    ]
  ],
  [
    "Ambition de livraison",
    "objectif",
    [
      [
        "Objectif AA Steam · PC et Mac",
        "D’abord une campagne web lisible et jouable de bout en bout, puis un lanceur Windows et macOS connecté au service par QR officiel. Aucun portage Godot.",
        "Cible · non atteinte"
      ]
    ]
  ]
];
function hubRoadmap(){
 const build=typeof VOLT_CLIENT_VERSION==="string"?VOLT_CLIENT_VERSION.slice(0,8):"non identifiée";
 return `<section id=vd-roadmap class="hub-pause vd-roadmap" aria-labelledby="vd-roadmap-title">
  <header class=hub-pause-head><p class=label>VOLT DOMINION / SUIVI DU PROJET</p><h2 id=vd-roadmap-title tabindex="-1">Feuille de route</h2>
  <p>Version chargée : <code>${e(build)}</code> · État de reprise au 16 décembre 2026.</p><p><strong>Le jeu n’est pas validé comme jouable de bout en bout.</strong> « Publié » indique la présence de code en ligne, pas un parcours jouable ni stable. Feuille de route détaillée : <a href="https://github.com/suvorovpravda/VOLT-DOMINION/blob/main/ROADMAP.md" target="_blank" rel="noopener">GitHub · plan de reprise détaillé</a>.</p></header>
  ${vdRoadmap.map(([title,status,items])=>`<section class="vd-roadmap-lane" data-status="${status}"><h3>${e(title)}</h3><ul>${items.map(([name,detail,itemStatus])=>`<li><strong>${e(name)}</strong>${itemStatus?` <span class="vd-roadmap-status">${e(itemStatus)}</span>`:""}<p>${e(detail)}</p></li>`).join("")}</ul></section>`).join("")}
  <footer>${button("hub-roadmap-back","← Retour au menu Échap","","primary")}</footer>
 </section>`;
}
function hubSpeedPanel(g){
 return `<section class="controls hub-clock"><div class=hub-clock-head><span id=hub-led class=hub-led aria-hidden=true></span><strong id=speedlabel>Horloge</strong></div><div class="group speedgroup" aria-label="Vitesse de la campagne">${[0,1,4,16].map(n=>button("speed",n?(n===1?"Normal · ×1":"×"+n):"Ⅱ Pause",`data-k="${n}" aria-label="${n?"Vitesse "+n:"Mettre en pause"}"`)).join("")}</div><span class=meta>×1 : 1 h de jeu par minute réelle · <kbd>Espace</kbd> Horloge <span>·</span> <kbd>Échap</kbd> Menu</span></section>`;
}
const castBook={
 samira:["Samira","Louve","#f1b998"],
 sonia:["Sonia","Genette","#e0a779"],
 maia:["Maïa","Husky","#b3caff"],
 nora:["Nora","Biche","#e2a47e"],
 viola:["Viola","Loutre","#8ed7be"],
 ines:["Inès","Léoparde des neiges","#9db9f9"],
 berenice:["Bérénice","Loutre","#a5ddcb"],
 lin:["Lin","Civette","#bf9ede"],
 jade:["Jade","Panda roux","#9bd4a5"],
 nadia:["Nadia","Renarde polaire","#d1b0ff"],
 astrid:["Astrid","Renarde","#eac096"],

 renarde:["Ariane","Renarde","#db9f70"], louve:["Iris","Louve","#9cc0ff"],
 panthere:["Kira","Panthère","#de94ef"], fennec:["Éloïse","Fennec","#ffbd87"],
 martre:["Violette","Martre","#acd49a"], leoparde:["Mila","Léoparde des neiges","#e897c1"],
 biche:["Agnès","Biche","#b5d6ac"], civette:["Daria","Civette","#abaff4"],
 lynx:["Léonie","Lynx","#e3aa83"], hermine:["Yuna","Hermine","#b9d3ee"],
 zibeline:["Alma","Zibeline","#e5aa79"], chacale:["Salomé","Chacale","#e7be7f"]
};
const adviserRoster={
 overview:["astrid","Pilotage de l’entreprise","D’abord la trésorerie et les incidents. Ensuite, compare la demande à ta production."],
 map:["renarde","Cartographe","Compare le vent, l’accès et le raccordement avant de retenir un site."],
 ops:["samira","Conduite du réseau","Le stockage absorbe un écart court. Un déficit durable demande une autre source."],
 plant:["lynx","Ingénierie","Il reste à raccorder et à démarrer une installation livrée."],
 projects:["sonia","Instruction des dossiers","Un créneau accélère une étape, pas l’autorisation qui va avec."],
 mining:["leoparde","Ingénierie de calcul","Regarde le coût de l’électricité à la prise, refroidissement compris."],
 tenders:["hermine","Marchés publics","Un contrat rémunérateur peut te coûter cher à livrer."],
 arena:["maia","Marchés européens","L’écart entre deux prix ne vaut que la capacité que tu peux réellement utiliser."],
 fuels:["martre","Marché de l’énergie","Compare en MWh thermiques avant de calculer le coût de production électrique."],
 powerdesk:["nora","Contrats","Un prix fixe ne remplace pas une capacité de livraison."],
 rivals:["louve","Analyse des titres","Compare la valeur du bloc à ton prix d’entrée, pas seulement au dernier mouvement."],
 cryptomarket:["panthere","Marchés numériques","Le prix affiché ne tient pas forcément compte du coût total de l’ordre."],
 marketref:["ines","Observatoire","Les publications réelles ne déplacent pas ton portefeuille dans la partie."],
 carbon:["viola","Registre des quotas","Compare ton stock aux émissions attendues, pas uniquement au cours du jour."],
 advisory:["chacale","Audit stratégique","Un avis aide à décider. Il ne couvre ni le risque ni la perte."],
 log:["zibeline","Journal d’exploitation","Reviens aux événements précédant une perte pour comprendre sa cause."],
 archive:["berenice","Archives","Un document daté ne décrit pas les conditions d’aujourd’hui."],
 wiki:["lin","Documentation","Chaque fiche peut te ramener à l’écran où la règle s’applique."],
 guide:["jade","Formation","Tu peux rejouer n’importe quelle leçon sans recréer de campagne."],
 sources:["nadia","Traçabilité","Les relevés et les hypothèses du modèle sont indiqués séparément."]
};
let castLast=null,castSerial=0,castTimer;
function castStatus(view,out){
 const msg=typeof out?.msg==="string"?out.msg:typeof out?.error==="string"?out.error:"";
 const mood=(!out?.ok||out?.rejected||/refus|aucun créneau|non confirmé|amende|sanction/i.test(msg))?"warn":"good";
 return {view,mood,msg,key:++castSerial,at:Date.now()};
}
function castReaction(view,out){
 castLast=castStatus(view,out);clearTimeout(castTimer);
 castTimer=setTimeout(()=>{if(typeof refreshCast==="function"&&typeof tab!=="undefined")refreshCast(tab,typeof snapshot==="undefined"?undefined:snapshot?.game);},12100);
}
function castMoment(view,hint,g){
 if(castLast?.view===view&&Date.now()-castLast.at<12000)
  return {...castLast,msg:castLast.msg||hint};
 if(g?.safety?.tab===view||view==="ops"&&g?.incident)
  return {mood:"warn",key:"incident",msg:g.safety?.detail||"Un incident réseau est en cours. Vérifie la capacité disponible."};
 if(view==="projects"&&g?.inbox?.projects>0)
  return {mood:"focus",key:"pending",msg:"Un dossier attend ta décision. Ouvre sa fiche pour voir la prochaine étape."};
 return {mood:"idle",key:"idle",msg:hint};
}
const castArt=portrait=>`<div class=cast-stage aria-hidden=true><i></i><img alt="" src="/assets/cast/${portrait}.avif?v=coupe-1" decoding=async></div>`;
const castMoodName=m=>({warn:"À vérifier",good:"Action confirmée",focus:"Décision en attente",idle:"En poste"})[m];
function castDialogue(moment){return `<span class=cast-signal>${castMoodName(moment.mood)}</span><p class=cast-text>${e(moment.msg)}</p>`;}
function agencyAdviser(view,g){
 const v=adviserRoster[view];if(!v)return "";
 const [portrait,role,hint]=v,[name,species,accent]=castBook[portrait], moment=castMoment(view,hint,g);
 return `<aside class="hub-adviser cast-tile" data-cast-hint="${e(hint)}" data-cast-key="${moment.key}" data-mood="${moment.mood}" aria-label="${e(name)}, ${e(species)}" style="--adviser:${accent}">${castArt(portrait)}<div class=cast-copy><p class=label>${e(role)}</p><h3>${e(name)}</h3><div class=cast-dialogue aria-live=polite>${castDialogue(moment)}</div></div></aside>`;
}
function bankAgency(id){
 const portrait=["neon","boreal"].includes(id)?"civette":["sillon","rhenane"].includes(id)?"biche":"fennec", [name,,accent]=castBook[portrait];
 const hint="Vérifie le coût du crédit et la réserve de trésorerie avant de t’engager.",moment=castMoment("market",hint);
 return `<div class="vd-bank-mascot hub-bank-portrait cast-tile" data-cast-hint="${e(hint)}" data-cast-bank="${id}" data-cast-key="${moment.key}" data-mood="${moment.mood}" style="--adviser:${accent}">${castArt(portrait)}<div class=cast-copy><b>${e(name)}</b><div class=cast-dialogue aria-live=polite>${castDialogue(moment)}</div></div></div>`;
}
function refreshCast(view,g){
 const node=document.querySelector("#agency-panel [data-cast-hint]")??(view==="market"?document.querySelector("#viewpanel [data-cast-bank]"):null);
 if(!node)return;
 const moment=castMoment(view,node.dataset.castHint,g);
 if(String(moment.key)===node.dataset.castKey)return;
 node.dataset.mood=moment.mood;node.dataset.castKey=moment.key;
 node.querySelector(".cast-dialogue").innerHTML=castDialogue(moment);
 const art=node.querySelector("img");
 if(art?.animate&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches&&moment.mood!=="idle"){
  art.getAnimations().filter(a=>a.id==="cast-reaction").forEach(a=>a.cancel());
  const end=moment.mood==="good"?"translateY(-11px) scale(1.055) rotate(-2deg)":"translateX(-5px) scale(1.035) rotate(2deg)";
  const anim=art.animate([{transform:"none"},{transform:end,offset:.42},{transform:"none"}],{duration:820,easing:"ease-in-out"});anim.id="cast-reaction";
 }
}
function hubJournal(g,u){
 const operations=u.log??[], security=u.audit??[];
 const starts={all:"Tous les métiers",building:"Projets",finance:"Finance",energy:"Énergie",security:"Incidents"};
 const fields={building:/projet|permis|chantier|raccord|construction|hangar|mairie/i,finance:/banque|crédit|audit|vente|achat|cours|trésorerie|quota|paie|conseil|opa/i,energy:/énergie|réseau|production|minage|stockage|consommation|MW|veille/i,security:/alerte|incident|sanction|refus|suspend|coupure/i};
 const q=journalFilter.trim().toLocaleLowerCase("fr"), list=journalMode==="identity"?security.filter(x=>!q||x.event.toLocaleLowerCase("fr").includes(q)):operations.filter(x=>(journalMode==="all"||journalMode==="operations"||fields[journalMode]?.test(x.msg))&&(!q||x.msg.toLocaleLowerCase("fr").includes(q)));
 const items=list.map(x=>`<li><time>${journalMode==="identity"?when(x.at):caseMoment(x.t)}</time><span>${e(journalMode==="identity"?x.event:x.msg)}</span></li>`).join("");
 return `<div class=hub-journal><header class=hub-section-head><p class=label>CONTRÔLE INTERNE / MAIN COURANTE</p><h2>Journaux de campagne</h2><p>${list.length} entrée${list.length>1?"s":""} affichée${list.length>1?"s":""}. Aucun code d’authentification dans le journal.</p></header><div class=group>${Object.entries({...starts,identity:"Accès et sauvegarde"}).map(([k,v])=>button("hub-journal",e(v),`data-k="${k}" aria-pressed="${k===journalMode}"`,k===journalMode?"primary":"ghost")).join("")}</div><form id=hub-journal-search class=hub-search><label>Filtrer le journal <input name=q value="${e(journalFilter)}" placeholder="Ex. permis, banque…" type=search></label><button class="btn primary">Rechercher</button></form><div class=layout><section class=card><h2>${journalMode==="identity"?"Accès et sauvegarde":"Exploitation"}</h2><ol class=hub-ledger>${items||"<li>Aucune entrée pour ce filtre.</li>"}</ol></section><aside>${card("Jalons facultatifs",(u.goals??[]).map(x=>row(e(x.title),x.done?"Validé":money(x.reward))).join(""))}</aside></div></div>`;
}
function hubArchive(g,u){
 const territory=u.zones?.[zone],q=u.loc?.[zone]??{},metrics=["Consommation","Thermique","Solaire","Éolien terrestre","Hydraulique","Solde des échanges"];
 const office=(title,body)=>`<section class=hub-tax-panel><h3>${title}</h3>${body}</section>`, ledger=(k,v)=>row(k,v);
 return `<div class=hub-tax><header class=hub-tax-mast><div class=hub-tax-mark aria-hidden=true>REG<br>25</div><div><p>GUICHET DES SÉRIES PUBLIQUES</p><h2>Registre des archives</h2><p>Millésime 2025 · Références d’exploitation</p></div></header><div class=hub-tax-notice><b>Consultation et rejeu.</b> Changer de période ne modifie ni les installations ni les contrats. Les données historiques ne sont pas des observations actuelles.</div><div class=hub-tax-grid>${office("Sélection du dossier",`<div class=group>${(u.scenarios??[]).map(x=>button("archive",e(x.name),`data-k="${x.key}"`)).join("")}</div>`+ledger("Point de consultation",e(g.archiveDate))+(u.regional?metrics.map((x,i)=>ledger(x,unit(u.regional[i],"MW",0))).join(""):ledger(e(u.loadRegion??"Demande de référence"),unit(u.loadReference,"MW",0)))+(u.gap?"<p>Mesure absente : maintien de la dernière référence disponible.</p>":""))}${office(e(territory?.name??"Dépôt territorial"),`<div class=group>${(u.zones??[]).map(x=>button("zone",e(x.name),`data-z="${x.z}"`,x.z===zone?"primary":"")).join("")}</div>`+ledger("Conditions",e(q.n??"—"))+ledger("Vent à 100 m",unit(q.wind,"m/s"))+ledger("Rafales",unit(q.gust,"m/s"))+ledger("Irradiance",unit(q.ghi,"W/m²",0))+ledger("Couverture nuageuse",unit(q.cloud,"%"))+ledger("Pluie",unit(q.precipitation,"mm"))+ledger("Température",unit(q.temp,"°C"))+ledger("Indice hydro modélisé",unit(q.flow==null?null:q.flow*100,"%"))+ledger("Demande simulée du secteur",unit(territory?.localDemand,"MW")))}${office("Relevés suivants dans l’archive",(u.look??[]).map(x=>ledger("+"+x.h+" h · "+e(x.n),unit(x.price,"€/MWh",2))).join(""))}</div></div>`;
}
