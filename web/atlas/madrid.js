const madridLabels={seller:"Examen du vendeur",authority:"Autorisation de l’État espagnol",title:"Droit obtenu · permis à déposer",permit:"Instruction municipale",permitted:"Permis délivré",building:"Aménagement en cours",built:"Hangar prêt · raccordement à commander",connecting:"Raccordement en cours",ready:"Site exploitable",refused:"Dossier refusé",expired:"Droit expiré"};
function madridOfferButton(q,kind,label){
 return button("madrid-review",e(label),`type="button" data-kind="${kind}" data-k="${e(q.key)}" ${q.available?"":"disabled"}`,"primary");
}
function madridOptionsUi(g,m){
 const offers=m.quotes.map(q=>`<article class=concession-offer><p class=label>${q.key==="public"?"CONVENTION PUBLIQUE ESPAGNOLE":"CESSION PRIVÉE CONTRÔLÉE PAR L’ÉTAT"}</p><h3>${e(q.title)}</h3><p>${e(q.place)}. ${q.key==="public"?"L’autorité espagnole peut accorder directement un droit d’implantation.":"Meseta Solaire propose un droit de site pour financer son développement. Il faut l’accord du vendeur puis de l’autorité espagnole."}</p>
 ${row("Consignation",money(q.price))}${row("Frais non remboursables",money(q.fee))}${row("Délai indicatif",unit(q.hours,"h simulées",0))}${row("Travaux minimum après accord",money(q.investment)+" sous 14 jours simulés")}${madridOfferButton(q,"title","Examiner le dossier")}${q.available?"":"<p class=meta>Trésorerie insuffisante.</p>"}</article>`).join("");
 return offers+(m.quotes.some(q=>q.key==="rival")?"":'<article class=concession-offer><p class=label>CESSION PRIVÉE / PLAINE DE TOLÈDE</p><h3>Rachat d’un droit détenu par Meseta Solaire</h3><p>Aucune mise en vente ouverte. Une offre devient visible ici lorsque Meseta cherche des capitaux ; l’accord de l’État espagnol reste obligatoire.</p></article>');
}
function madridNextMove(g,m){
 const d=m.state,n=m.next,l=m.lot;
 if(!d||["refused","expired"].includes(d.stage)){
  if(m.quotes.length)return {title:"Obtenir le droit d’implanter ton hangar",why:"Ce droit permet de réserver le site, pas encore de construire ni de miner.",button:"Comparer les droits d’implantation",target:"offers"};
  return {title:"Attendre la réouverture des dossiers",why:"Aucune offre ne peut être déposée pour l’instant."};
 }
 if(d.stage==="ready"){
  if(l?.at>g.t)return {title:"Attendre la livraison",why:"Il reste "+remain(l.at,g.t)+". Tu pourras démarrer le lot depuis sa salle après la livraison."};
  if(l?.paused)return {title:"Démarrer ton lot manuellement",why:"Le matériel est livré. Dans la salle du lot, utilise le bouton de reprise de l’exploitation.",lot:l.id,button:"Ouvrir la salle pour démarrer"};
  if(l)return {title:"Parcours terminé",why:"Ton lot a été démarré. Retrouve sa production et sa consommation dans sa salle.",lot:l.id,button:"Voir le lot"};
  if(m.orders.some(o=>o.available))return {title:"Choisir le matériel",why:"Ton hangar est raccordé. Choisis un des lots proposés ici : ce site n’utilise pas le formulaire standard.",button:"Comparer les lots de Madrid",target:"orders"};
  if(m.orders.length)return {title:"Trésorerie insuffisante pour commander",why:"Regarde le prix des lots. Aucune commande ne sera lancée tant que la caisse ne couvre pas le devis.",button:"Voir les prix",target:"orders"};
  return {title:"Vérifier la capacité de ton parc",why:"Le site est raccordé, mais aucune configuration n’est commandable pour l’instant. Vérifie la limite du parc de minage."};
 }
 if(n)return {title:n.label,why:n.available?"Ouvre le devis pour voir le prix et le délai avant de décider.":"Trésorerie insuffisante. Il faut disposer de "+money(n.price)+" en caisse avant cette étape.",quote:n.available?n:null};
 const wait={seller:"Attendre la décision du vendeur",authority:"Attendre l’accord de l’État espagnol",permit:"Attendre la réponse de la mairie",building:"Attendre la livraison du hangar",connecting:"Attendre la réception du raccordement",title:"Attendre avant de redéposer le permis"};
 const due=d.at>g.t?d.at:d.retryAt>g.t?d.retryAt:null;
 return {title:wait[d.stage]??"Consulter le dossier",why:due?"Aucune action à lancer maintenant. Prochaine évolution dans "+remain(due,g.t)+".":"Le dossier n’a pas d’action disponible pour l’instant."};
}
function madridMiningEntry(g,m){
 if(!m?.state)return "";
 const next=madridNextMove(g,m);
 return `<section class="concession-offer madrid-guide" aria-label="Ton site de Madrid"><h3>Ton site de Madrid</h3><p><strong>${e(next.title)}</strong> · ${e(m.place)}</p>${button("pc-part","Ouvrir le guide de Madrid",'type="button" data-v="mining" data-k="sites"',"primary")}</section>`;
}
function madridGuide(g,m){
 const x=madridNextMove(g,m), follow=x.quote?madridOfferButton(x.quote,"step","Examiner cette étape"):x.lot?button("mine-open-room",x.button,`type="button" data-id="${x.lot}"`,"primary"):x.target?button("madrid-guide-jump",x.button,`type="button" data-k="${x.target}"`,"primary"):"";
 const task=m.lot&&!m.lot.paused?"ÉTAT DU PARCOURS":"PROCHAINE ÉTAPE";
 const key="madrid-guide-reason";
 return `<section class="concession-offer madrid-guide" aria-label="Prochaine étape à Madrid"><p class=label>${task}</p><h3>${e(x.title)}</h3><p>${e(x.why)}</p>${follow}
 <details data-live-details="${key}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has(key)?" open":""}><summary>Je ne comprends pas cette étape</summary><p>L’ordre est : droit d’implantation, permis, aménagement, raccordement, puis achat et démarrage du matériel. Le titre, le permis et le raccordement activent ensemble le droit d’alimenter le hangar ; ils ne donnent pas le droit de vendre du courant. Les boutons du guide n’engagent aucune dépense.</p></details></section>`;
}
function madridPowerCard(m){
 const p=m.powerPermit;
 if(!p)return "";
 const active=p.status==="active";
 return `<section class=concession-offer aria-label="Licence électrique interne"><h3>Licence électrique interne · ${active?"Active":"En attente du raccordement"}</h3>
 <p>${active?"Ton titre et ton permis te permettent d’alimenter les équipements de ce hangar.":"Ton titre et ton permis sont validés. Le droit d’alimenter tes équipements deviendra actif à la réception du raccordement."}</p>
 ${row("Titre de site",e(p.authority))}${row("Puissance autorisée pour le hangar",unit(p.maxMW*1000,"kW",0))}
 <p class=meta>La vente à des tiers n’est pas autorisée. La production sur place et les contrats de fourniture ne sont pas inclus.</p></section>`;
}
function madridSolarPanel(g,m){
 const d=m.solar;if(!d)return "";
 const stage={file:"Déposer le dossier local",review:"Instruction par la commune",approved:"Accord obtenu : commander les travaux",building:"Chantier en cours",commission:"Travaux livrés : mise en service à confirmer",live:"Toiture en service"}[d.stage];
 const q=d.next;
 return `<section class="concession-offer madrid-guide" aria-label="Construction solaire à Madrid"><p class=label>EXTENSION DU SITE / ESPAGNE</p><h3>Toiture solaire pour le hangar</h3>
 <p><strong>${e(stage)}</strong></p><p>${e(m.place)} : la commune examine ce chantier séparément du permis du hangar. Toiture industrielle, puissance limitée et sans injection.</p>
 ${row("Puissance installée",unit(d.cap*1000,"kWc",0))}
 ${d.at>g.t?row("Temps restant",remain(d.at,g.t)):""}
 ${d.stage==="live"?row("Production du moment",unit(d.outputMW*1000,"kW",1))+row("Utilisée par le hangar",unit(d.usedMW*1000,"kW",1))+row("Achat d’électricité évité",unit(d.savedEURh,"€/h",2))+"<p class=meta>Seule l’électricité utilisée réduit la facture. Le surplus n’est ni vendu ni stocké.</p>":""}
 ${q?row("Coût de cette étape",money(q.price))+madridOfferButton(q,"solar",q.label)+(!q.available?"<p class=warn>Trésorerie insuffisante pour cette étape.</p>":""):""}
 <details data-live-details="madrid-solar-reason"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("madrid-solar-reason")?" open":""}><summary>Pourquoi un autre dossier ?</summary><p>La licence interne couvre l’alimentation du hangar, pas les nouveaux travaux. Le dossier simulé vérifie l’usage du bâtiment, la toiture et l’absence d’injection. Aucun permis français n’est utilisé.</p></details></section>`;
}
const madridCoolingLabels={air:"Ventilation à air",water:"Boucle liquide",immersion:"Immersion"};
function madridVentOffersMarkup(offers){
 return offers.map(q=>`<article class=concession-offer><h4>${e(q.name)} · ${e(q.tech)}</h4><p>${e(madridCoolingLabels[q.mode])} · ${money(q.price)} · ${q.hours} h simulées</p>
 ${row("Chaleur admissible",unit(q.capIT*1000,"kW",0))}${row("PUE cible",unit(q.pue,"",3))}
 ${q.available?button("madrid-vent-review","Examiner les travaux",'type="button" data-site="'+e(q.site)+'" data-k="'+e(q.key)+'"',"primary"):"<p class=warn>Trésorerie insuffisante.</p>"}</article>`).join("");
}
function madridVentPanel(g,m){
 const sites=m.ventilation??[];
 if(!sites.length)return "";
 return `<section class="concession-offer madrid-guide" aria-label="Ventilation et refroidissement du bâtiment"><h3>Ventilation et refroidissement du bâtiment</h3>
 <p>Les travaux ajoutent une technologie de refroidissement ou réduisent les besoins électriques des auxiliaires. Ils n’augmentent ni la puissance autorisée ni le nombre d’emplacements.</p>
 ${sites.map(s=>`<details data-live-details="madrid-vent-${e(s.site)}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("madrid-vent-"+s.site)?" open":""}><summary>${e(s.place)} · constructeurs et équipements installés</summary>
 <p>${s.installed.map(q=>e(madridCoolingLabels[q.mode])+" : "+unit(q.capIT*1000,"kW",0)+" thermiques, PUE "+unit(q.pue,"",3)).join(" · ")}</p>
 ${s.pending?`<p><b>${e(s.pending.tech)} en chantier</b> · essais et réception dans ${remain(s.pending.at,g.t)}.</p>`:madridVentOffersMarkup(s.offers)}</details>`).join("")}</section>`;
}
let madridDraft={site:"main",machine:"pro",asset:"BTC",cooling:"air",rigs:"40"};
function madridCustomPanel(g,m){
 if(!m.custom?.length||!m.sites?.length)return "";
 const d=madridDraft,best=m.custom.find(x=>x.id===d.machine)??m.custom[0],a=best.assets;
 d.machine=best.id;if(!a.some(x=>x.id===d.asset))d.asset=a[0].id;
 const modes=best.cooling??["air"];if(!modes.includes(d.cooling))d.cooling=modes[0];
 if(!m.sites.some(x=>x.id===d.site))d.site=m.sites[0].id;
 const key="madrid-custom-options";
 const item=(id,label,items,val,attr="")=>`<label for="${id}">${label}</label><select id="${id}" ${attr}>${items.map(x=>`<option value="${e(x.id)}"${x.id===val?" selected":""}>${e(x.label)}</option>`).join("")}</select>`;
 return `<details class="concession-offer" data-live-details="${key}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has(key)?" open":""}><summary>Composer un lot espagnol sur mesure</summary>
 <p>Choisis les machines, le réseau et le refroidissement. Si le bâtiment n’est pas équipé, le devis te propose des travaux avant l’achat du lot.</p>
 <div class=mine-selects>
 <div>${item("md-custom-site","Implantation",m.sites.map(x=>({...x,label:x.label+" · "+x.count+"/"+x.limit+" lots · "+unit(x.cap,"MW",1)})),d.site,'data-md-custom="site"')}</div>
 <div>${item("md-custom-model","Machines",m.custom.map(x=>({...x,label:x.label+" · "+x.algo+" · "+unit(x.kw*1000,"W",0)})),d.machine,'data-md-custom="machine"')}</div>
 <div>${item("md-custom-coin","Réseau miné",a,d.asset,'data-md-custom="asset"')}</div>
 <div>${item("md-custom-cooling","Refroidissement",modes.map(id=>({id,label:madridCoolingLabels[id]})),d.cooling,'data-md-custom="cooling"')}</div>
 <div><label for="md-custom-rigs">Nombre de machines</label><input id="md-custom-rigs" data-md-custom="rigs" type="number" min="1" max="${best.max}" value="${e(d.rigs)}" inputmode="numeric"></div></div>
 ${button("madrid-custom-quote","Calculer le devis du lot",'type="button"',"primary")}</details>`;
}
function madridCustomReview(q){
 const facts=q.needKW!=null?row("Puissance requise",unit(q.needKW,"kW",1))+row("Puissance restante",unit(q.availableKW,"kW",1))+row("Maximum électrique",q.maxHere+" machines"):"";
 const detail=q.available?row("Achat et installation",money(q.cost))+row("Délai",unit(q.hours,"h simulées",0))+"<p>Après livraison, tu devras démarrer ce lot manuellement.</p>":`<p class=warn>${e(q.reason??"Devis indisponible.")}</p>`;
 const heat=q.thermalNeedKW!=null?row("Chaleur à évacuer / capacité restante",unit(q.thermalNeedKW,"kW",1)+" / "+unit(q.thermalFreeKW,"kW",1))+row("PUE avec l’équipement installé",unit(q.pue,"",3)):"";
 const works=q.works?.length?`<h3>Adapter le bâtiment : comparer les constructeurs</h3><p>Ce devis porte sur les travaux, pas sur l’achat du matériel minier.</p>${madridVentOffersMarkup(q.works)}`:"";
 const pending=q.pending?`<p>Chantier engagé : ${e(q.pending.tech)}. Relance le devis après les essais.</p>`:"";
 modal(`<p class=label>ESPAGNE / DEVIS PERSONNALISÉ</p><h2>${e(q.label??"Vérifier la configuration")} ${Number.isInteger(q.rigs)?"× "+q.rigs:""}</h2>${q.place?row("Implantation",e(q.place)):""}${facts}${heat}${detail}${pending}${works}
 ${q.available?button("madrid-custom-confirm","Confirmer · "+money(q.cost),`type="button" data-k="${e(q.machine)}" data-asset="${e(q.asset)}" data-site="${e(q.site)}" data-cooling="${e(q.cooling)}" data-rigs="${q.rigs}" data-q="${e(q.token)}"`,"primary"):""}
 ${button("close","Retour",'type="button"',"ghost")}`);
}
function madridUpgradePanel(g,m){
 const d=m.upgrade;if(!d)return "";
 const x=d.next,status={apply:"Choisir ce que tu proposes à l’État",review:"Le dossier est en instruction",refused:"Extension refusée sur ce site",approved:"Accord reçu : travaux à commander",building:"Poste et liaison en travaux",commission:"Poste livré : mise en service à confirmer",live:"Renforcement en service"}[d.stage];
 const proposals=d.proposals??[],other=d.alternative;
 return `<section id=madrid-power-up class="concession-offer madrid-guide" aria-label="Renforcer le raccordement de Madrid"><h3 tabindex="-1">Renforcer le raccordement</h3><p><strong>${e(status)}</strong></p>
 ${row("Plafond actuel",unit(d.current*1000,"kW",0))}${row("Palier proposé",unit(d.target*1000,"kW",0))}${row("Déjà réservé par tes lots",unit(d.reserved*1000,"kW",1))}
 <p>Le solaire réduit tes achats, mais ne relève pas le plafond. L’État peut refuser : il juge les emplois et le coût pour son réseau.</p>
 ${d.condition?`<p>${e(d.condition)}</p>`:""}
 ${d.at>g.t?row("Temps restant",remain(d.at,g.t)):""}${d.stage==="refused"&&d.retryAt>g.t?row("Nouvelle proposition possible dans",remain(d.retryAt,g.t)):""}
 ${proposals.length?`<div class=concession-catalogue>${proposals.map(q=>`<article class=concession-offer><h4>${e(q.label)}</h4>${row("Frais de dossier",money(q.price))}${row("Risque de refus",e(q.risk))}
 ${q.jobs?row("Engagement local",q.jobs+" emplois via le contrat · 840 €/jour pendant 90 j après mise en service"):""}${q.extra?row("Contribution si accord",money(q.extra)+" en plus des travaux"):""}
 ${madridOfferButton(q,"upgrade","Examiner la proposition")}</article>`).join("")}</div>`:x?row("Coût de cette étape",money(x.price))+madridOfferButton(x,"upgrade",x.label):""}
 ${other?`<article class=concession-offer><h4>Contre-proposition · Pôle industriel de Guadarrama</h4><p>Concession distincte de 1,60 MW pour créer de l’activité. Total 680 k€ : l’État prend 340 k€ à sa charge, ton groupe paie 340 k€. Les machines sont à acheter séparément.</p>
 ${other.stage==="live"?"<strong>Site ouvert, disponible dans le configurateur.</strong>":other.at>g.t?row("Travaux restants",remain(other.at,g.t)):""}
 ${other.next?madridOfferButton(other.next,"upgrade",other.next.label):""}</article>`:""}</section>`;
}
function madridPanel(g,m,atlas=false){
 if(!m)return "";
 const d=m.state,n=m.next, available=m.orders??[];
 const steps=["Titre","Permis","Aménagement","Raccordement","Lot et démarrage"], idx={seller:0,authority:0,title:1,permit:1,permitted:2,building:2,built:3,connecting:3,ready:4}[d?.stage]??0;
 const track=`<ol class=madrid-steps>${steps.map((step,i)=>`<li${i===idx?' aria-current="step"':i<idx?' class="is-done"':""}>${e(step)}</li>`).join("")}</ol>`;
 const active=d?`<section class=concession-offer><p class=label>DOSSIER ACTIF</p><h3>${e(madridLabels[d.stage]??"Dossier")}</h3><p>${e(d.last??"Les fonds sont consignés jusqu’à la décision finale.")}</p>
 ${d.at>g.t?row("Prochaine décision",remain(d.at,g.t)):""}${d.activateBy>g.t?row("Travaux à engager dans",remain(d.activateBy,g.t)):""}${d.retryAt>g.t?row("Nouveau dépôt dans",remain(d.retryAt,g.t)):""}
 ${n?row("Coût de cette étape",money(n.price))+row("Délai",unit(n.hours,"h simulées",0))+madridOfferButton(n,"step",n.label):""}</section>`:"";
 const order=available.length?`<section class=madrid-lots id=madrid-guide-orders><h3 tabindex="-1">Commander le matériel pour ton site</h3><p>${m.cap>.8?"Jusqu’à deux lots dans la puissance autorisée.":"Un lot avant le renforcement du raccordement."} Achat de matériel, ventilation et installation ; électricité facturée selon la consommation.</p>${available.map(x=>`<article class=concession-offer><h4>${e(x.label)}</h4>${row("Achat et installation",money(x.cost))}${row("Puissance réservée, auxiliaires compris",unit(x.power*1000,"kW",0))}${row("Préparation",unit(x.hours,"h simulées",0))}${madridOfferButton(x,"order","Examiner la commande")}</article>`).join("")}</section>`:"";
 const lot=(m.lots??(m.lot?[m.lot]:[])).map(l=>`<section class=concession-offer><h3>Lot ${l.id}</h3><p>${l.at>g.t?"En préparation · "+remain(l.at,g.t):l.paused?"Livré · démarrage manuel requis.":"En service sur instruction de ton groupe."}</p>${button("mine-open-room","Ouvrir la salle du lot "+l.id,`type="button" data-id="${l.id}"`,"primary")}</section>`).join("");
 return `<section class="concession-registry madrid-pilot${atlas?" is-compact":""}" id=madrid-site aria-labelledby=madrid-heading><header><p class=label>IMPLANTATION / ESPAGNE</p><h2 id=madrid-heading tabindex="-1">Implanter un site à Madrid</h2><p>${e(m.place)}. Un droit local pour construire ton propre hangar minier, sans déplacer le siège ni prendre le contrôle du réseau espagnol.</p></header>${madridGuide(g,m)}${track}
 <p class=meta>Site indépendant : plafond de ${unit(m.cap,"MW",2)} ; fourniture locale à ${unit(m.rate,"€/MWh",0)} pendant le fonctionnement. Aucun prélèvement sur la production de ton siège.</p>
 ${active}${madridPowerCard(m)}${madridUpgradePanel(g,m)}${madridSolarPanel(g,m)}${madridVentPanel(g,m)}${madridCustomPanel(g,m)}${m.quotes.length?`<div class=madrid-offers id=madrid-guide-offers>${madridOptionsUi(g,m)}</div>`:""}${!d&&!m.quotes.length?"<p>Aucun dossier d’implantation n’est ouvert aujourd’hui.</p>":""}${lot}${order}
 ${atlas?button("pc-part","Gérer les implantations de minage",'type=button data-v="mining" data-k="sites"',"ghost"):""}</section>`;
}
function madridChoice(m,a){
 if(!m)return null;
 if(a.kind==="title")return m.quotes.find(x=>x.key===a.k)??null;
 if(a.kind==="step")return m.next?.key===a.k?m.next:null;
 if(a.kind==="upgrade")return [...m.upgrade?.proposals??[],m.upgrade?.next,m.upgrade?.alternative?.next].find(x=>x?.key===a.k)??null;
 if(a.kind==="solar")return m.solar?.next?.key===a.k?m.solar.next:null;
 if(a.kind==="order")return m.orders.find(x=>x.key===a.k)??null;
 return null;
}
function madridReview(m,a){
 const q=madridChoice(m,a);
 if(!q?.available){toast("Offre expirée ou trésorerie insuffisante. Actualise le dossier.");return;}
 const cost=q.total??q.cost??q.price, note=a.kind==="upgrade"?(q.key==="start"||q.key==="open"?"La nouvelle puissance sera active. Aucun lot n’est commandé automatiquement.":q.key==="accept"?"L’État finance l’autre moitié du site. Tes 340 k€ couvrent les travaux, pas les machines.":q.key==="build"?"Commander les travaux en respectant l’accord. Le plafond ne change pas avant la mise en service.":"Le dossier peut être refusé. Aucun chantier n’est commandé par ce dépôt.") :a.kind==="solar"?
 (q.key==="file"?"Les frais couvrent le dossier local, pas les travaux. Le hangar peut continuer à miner.":q.key==="build"?"L’accord local est reçu. Le chantier sera livré sans mise en service automatique.":"L’électricité produite servira le hangar uniquement. Aucun paiement ni injection.") :a.kind==="title"?`L’État espagnol peut refuser ${q.key==="rival"?"même si le vendeur accepte":"la convention"}. La consignation de ${money(q.price)} serait rendue, mais pas les frais de ${money(q.fee)}. En cas d’accord, engage ${money(q.investment)} de travaux sous 14 jours simulés.`:
 a.kind==="order"?"Le matériel sera livré à ton hangar de Madrid. Il ne démarre pas tout seul.":a.k==="permit"?"Ce dépôt n’est pas remboursé si la mairie refuse.":"La dépense est engagée dès ta confirmation.";
 const data=`type="button" data-kind="${e(a.kind)}" data-k="${e(a.k)}" data-quote="${e(q.token)}"`;
 modal(`<p class=label>ESPAGNE / CONFIRMER LE DEVIS</p><h2>${e(q.title??q.label)}</h2>${row("Somme engagée maintenant",money(cost))}${row("Délai",unit(q.hours,"h simulées",0))}<p>${e(note)}</p><div class=group>${button("madrid-confirm","Confirmer · "+money(cost),data,"primary")}${button("close","Annuler",'type="button"',"ghost")}</div>`);
}
function madridCommand(m,a){
 const q=madridChoice(m,a);
 if(!q?.available||q.token!==a.quote){toast("Devis expiré. Rouvre le dossier.");return null;}
 return {type:({title:"madridTitle",step:"madridStep",order:"madridOrder",solar:"madridSolar",upgrade:"madridPowerUp"})[a.kind],k:a.k,quote:a.quote};
}
