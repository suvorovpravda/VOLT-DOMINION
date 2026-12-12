// Mining is managed by lot. Physical slot assignments are retained server-side for old saves only.
let mineSelected=0,mineJump=false,mineRoomId=null;
const mineViewGuide={
 fleet:["Exploitation","Suis l’état des lots, la puissance et les interventions à partir du dernier relevé."],
 configure:["Nouveau lot","Prépare site, matériel et stratégie. Un devis n’est pas une commande."],
 sites:["Implantations","Compare les conditions du site, le bail et le raccordement avant de choisir."],
 market:["Marché du matériel","Compare les stocks et les offres sans confondre prix unitaire et coût du lot."],
 networks:["Pools et calcul","Lis la répartition du calcul, les pools et les résultats."],
 compute:["Calcul GPU","Distingue puissance disponible, devis de contrat et prestation livrée."],
 chia:["Farming Chia","Vérifie les plots, les watts et les XCH versés séparément."],
 wallet:["Portefeuille miné","Distingue solde, estimation et ventes effectivement encaissées."],
 history:["Journal","Relis les événements des lots, sans passer de nouvelle commande."],
 room:["Salle d’exploitation","Suis le lot sélectionné : matériel, pilotage et état de service."]
};
function mineOSHeading(g,part){
 const [title,help]=mineViewGuide[part]??mineViewGuide.fleet;
 return '<section class="mine-hero mine-os-page" aria-labelledby="mine-os-title"><div><p class=label>ATELIER / INFRASTRUCTURE NUMÉRIQUE</p><h2 id=mine-os-title>'+e(title)+'</h2><p>'+e(help)+'</p><p class=meta>Relevé serveur · '+e(caseMoment(g.t))+'</p></div></section>';
}
const mineMoneyHour=n=>Number.isFinite(n)?unit(n,"€/h",2):"—";
const minePower=n=>Number.isFinite(n)?unit(n*1000,"kW",1):"—";
const mineRate=(v,token)=>!Number.isFinite(v)?"—":v>0&&v<.000001?"&lt; 0,000001 "+e(token)+"/h":unit(v,e(token)+"/h",6);
const mineFind=(w,n,id)=>n==="hosts"&&id==="madridsite"?{id,label:"Site détenu · Madrid",rate:w.madrid?.rate}:(w[n]??[]).find(x=>x.id===id);
const mineEnded=(x,g)=>x.end!=null&&x.end<=g.t;
function mineMetrics(lots){
 const sums={mw:0,bought:0,value:0,cash:0,expense:0,opp:0};
 for(const x of lots){sums.mw+=x.mw??0;sums.bought+=x.bought??0;sums.value+=x.valuePerHour??0;sums.cash+=x.cashPerHour??0;sums.expense+=x.runningCostPerHour??0;sums.opp+=x.opportunityHour??0;}
 return {...sums,net:sums.value-sums.expense-sums.opp};
}
function mineStateNote(x,v,g){
 if(mineEnded(x,g))return "Le contrat est terminé. Tu peux archiver le lot ; les actifs déjà produits restent au portefeuille.";
 if(x.serviceUntil>g.t)return "Intervention en cours. Redémarrage manuel après livraison.";
 if(x.resizeUntil>g.t)return "Le parc est consigné pendant le redimensionnement. Le redémarrage restera manuel.";
 if(x.at>g.t)return "Les machines ne sont pas encore livrées. Tu ne peux ni les raccorder ni lancer le minage.";
 if(x.autonomy?.strict&&!x.autonomy.chainReady)return x.autonomy.chainReason||"Configure et mets en service le dépôt et le groupe dans Énergie.";
 if(x.wireAt>g.t)return "Les essais du raccordement sont en cours. Le démarrage est ensuite manuel.";
 if(x.needsWire)return "Le matériel est livré, mais il ne sera pas alimenté avant raccordement et fin des essais.";
 if(/bail du hangar/i.test(x.state))return "Renouvelle le bail dans Implantations avant de redémarrer.";
 if(/thermique/i.test(x.state))return "La protection thermique a arrêté le lot. La surcadence est sensible à la chaleur locale.";
 if(/stock de combustible/i.test(x.state))return "Rien n’est disponible pour ce lot après les besoins des centrales et des lots précédents. Vérifie "+(x.autonomy?.strict?"le stock du dépôt dans Énergie.":"le stock historique dans Énergie.");
 if(/groupe déjà sollicité/i.test(x.state))return "Les autres installations utilisent déjà la puissance du groupe de ce secteur. Ouvre Énergie pour vérifier la répartition.";
 if(/coût combustible/i.test(x.state))return "Le stock permet de produire, mais la valeur des récompenses ne couvre pas le coût estimé du groupe et du minage. La stratégie Marge d’abord maintient ce lot en veille.";
 if(/clients prioritaires/i.test(x.state))return "Le réseau livre d’abord les clients prioritaires. Le lot reprend quand le courant redevient disponible et que sa stratégie le permet.";
 if(/Interruption/i.test(x.state))return "Le prestataire connaît une interruption. Les heures prépayées continuent de courir.";
 if(/prix ou capacité|contrat trop cher/i.test(x.state))return "La stratégie attend un tarif plus favorable ou une puissance disponible. Compare le seuil d’équilibre au prix de ta source.";
 if(x.state==="En réserve")return "Toutes les machines sont en réserve. Aucun minage ; le contrat d’hébergement ou de location reste en vigueur.";
 if(x.paused)return "Le lot est arrêté par consigne. La location continue même à l’arrêt.";
 if(x.mw>0)return "Production au rythme actuel. La valeur des cryptoactifs n’est encaissée que si tu les vends.";
 return "Aucune production à cet instant.";
}
function mineAutonomyPanel(x,g){
 const d=x.autonomy;if(!d)return "";
 const rate=n=>Number.isFinite(n)?unit(n,"€/MWh électrique",2):"—";
 const empty=/stock de combustible/i.test(x.state), costly=/coût combustible/i.test(x.state), runningLoss=x.mw>0&&d.netMargin<0;
 const options=d.strict||empty?button("view",d.strict?"Ouvrir la chaîne de combustible":"Voir le stock historique",'data-v="fuels"',empty?"primary":"ghost"):"";
 const transition=!d.strict&&(!g||!mineEnded(x,g))?'<p>Ce lot utilise le stock historique global. Le passer sur la chaîne physique le met en pause sans frais. Le combustible historique ne suit pas automatiquement ; les nouvelles infrastructures sont à chiffrer dans Énergie.</p>'+button("gasAdopt","Passer à la chaîne physique et mettre en pause",'data-id="'+x.id+'"',"ghost"):"";
 const hardware=d.strict?row("Dépôt de cette zone",d.depotID!=null?"Dépôt #"+d.depotID:"Non disponible")+row("Groupe de cette zone",d.groupID!=null?"Groupe #"+d.groupID:"Non disponible"):"";
 return '<div class="mine-contract mine-autonomy"><h4>Diagnostic · groupe autonome</h4>'+hardware+
  row(d.strict?"Stock du dépôt":"Stock historique du groupe",unit(d.totalStock,d.fuelUnit,3))+
  row("Déjà affecté aux centrales et autres lots",unit(d.allocated??d.plantStock+d.earlierLotsStock,d.fuelUnit,3))+
  row("Stock mobilisable par ce lot",unit(d.stock,d.fuelUnit,3))+
  (d.strict&&d.groupID!=null?row("Puissance restante du groupe",minePower(d.groupCap)):"")+
  row("Puissance possible à cet instant",minePower(d.potentialMW))+
  row("Combustible",rate(d.fuelCost))+row("CO₂",rate(d.carbonCost))+
  row("Entretien du groupe et du minage",rate(d.genCosts+d.miningCosts))+
  row("Coût variable total",rate(d.totalCost))+
  row("Valeur nette des récompenses",rate(d.valuePerMWh))+
  row("Marge au MWh si le lot tourne",rate(d.netMargin))+
  (runningLoss?'<p class=warn>Le lot tourne à perte : '+(x.bridge?.active&&x.plan!=="growth"?"tolérance temporaire plafonnée.":"Production prioritaire, sans plafond.")+'</p>':"")+
  (costly?'<p class=warn>Ajouter du combustible augmente la réserve, mais ne change pas le prix de référence. Tu peux fixer une tolérance ci-dessous. Production prioritaire, elle, accepte des pertes sans plafond.</p>':"")+
  '<p class=meta>Stock après les besoins des centrales et des lots précédents pour ce pas. Combustible et CO₂ valorisés au cours de référence du jeu ; ce n’est ni le prix historique payé ni un nouveau prélèvement.</p>'+
  (options||transition?'<div class=group>'+options+transition+'</div>':"")+'</div>';
}
function mineAutoPanel(x,g){
 if(x.host!=="local"||x.source!=="grid"||mineEnded(x,g))return "";
 const d=x.auto, active=!!d?.enabled, label={idle:"Veille",eco:"Éco",normal:"Nominal"}[d?.mode]??"—";
 const allowed=active||x.plan==="margin"&&!x.bridge?.active;
 return '<section class="mine-contract" aria-label="Auto réseau"><h4>Auto réseau</h4>'+
 '<p>Choisit Éco, Nominal ou Veille selon la marge d’exploitation estimée. Ne dépasse ni la puissance réservée ni les limites du réseau. Les clients restent prioritaires.</p>'+
 (active?row("Choix au pas courant",label)+row("Motif",e(d.reason))+row("Import au comptant",unit(d.importPrice,"€/MWh",2))+
 (d.mode!=="idle"?row("Marge directe attendue",mineMoneyHour(d.margin)):""):"")+
 '<p class=meta>Pas de surcadence automatique, de vente des gains, de changement pool/solo ni de redémarrage après une mise en pause manuelle. Après un passage en veille, Auto attend 30 min de jeu avant de relancer. La marge peut inclure la valeur statistique du solo et ne garantit pas des euros encaissés.</p>'+
 (allowed?button("fleetAuto",active?"Désactiver Auto réseau":"Activer Auto réseau",'data-id="'+x.id+'" data-k="'+(active?"off":"on")+'"',active?"ghost":"primary"):
 '<p class=warn>Choisis « Marge d’abord » et arrête la tolérance de pertes pour activer Auto.</p>')+'</section>';
}
function mineHostedAutoPanel(x,g){
 const d=x.hostedAuto;if(!d||mineEnded(x,g))return "";
 const mode={eco:"Éco",normal:"Nominal",idle:"Veille"}[d.mode]??"—";
 return '<section class="mine-contract" aria-label="Auto hébergeur"><h4>Auto hébergeur</h4>'+
 '<p>Ton opérateur choisit Éco, Nominal ou Veille selon la marge après électricité, entretien et frais de pilotage.</p>'+
 row("Tarif du service",unit(d.rate,"€/MWh",2))+(d.enabled?row("Consigne supervisée",mode)+row("Motif",e(d.reason))+row("Frais de pilotage au rythme actuel",mineMoneyHour(d.feeHour))+(d.mode==="idle"?"":row("Marge attendue, pilotage déduit",mineMoneyHour(d.margin))):"")+
 '<p class=meta>Facturé sur les MWh réellement consommés en production, sans abonnement ni frais à l’activation. Les coupures, les limites du site, la pause manuelle, le partage pool/solo et la conservation des gains restent inchangés. La marge estime la valeur du minage, pas son encaissement.</p>'+
 (d.enabled?button("fleetHostedAuto","Désactiver Auto hébergeur",'data-id="'+x.id+'" data-k="off"',"ghost"):x.bridge?.active?'<p class=warn>Arrête d’abord la tolérance de pertes.</p>':button("hosted-auto-review","Voir le tarif et activer",'data-id="'+x.id+'"',"primary"))+'</section>';
}
function mineBridgePanel(x,g,w){
 if(x.auto?.enabled||x.hostedAuto?.enabled)return "";
 const choices=w.bridgeChoices??[], b=x.bridge;
 if(mineEnded(x,g)||!choices.length)return "";
 const moneyEUR=n=>unit(n,"€",2),hEUR=n=>unit(n,"€/h",2);
 let report="";
 if(b){
  const reason=b.active?"Active · "+remain(b.end,g.t):b.used>=b.maxTotal-1e-8?"Budget épuisé":"Échue";
  report='<div class=mine-bridge-status>'+row("Tolérance",e(reason))+row("Pertes cumulées",moneyEUR(b.used)+" / "+moneyEUR(b.maxTotal))+
   row("Plafond horaire",hEUR(b.maxHour))+(b.active?row("Perte au rythme actuel",hEUR(x.bridgeLoss??0)):"")+'</div>';
 }
 const max=x.autonomy&&x.autonomy.netMargin<0?-x.autonomy.netMargin*x.autonomy.potentialMW:null;
 const warning=b?.active&&Number.isFinite(max)&&max>0&&
  (max>b.maxHour+1e-8||max/12>b.maxTotal-b.used+1e-8)?
  '<p class=warn>À la puissance possible maintenant, la perte estimée ('+hEUR(max)+') dépasse le plafond horaire ou le budget encore disponible.</p>':"";
 const id='data-id="'+x.id+'"';
 const controls=b?.active?button("fleetBridge","Arrêter la tolérance",id+' data-k="off"',"ghost"):
  choices.map(p=>button("fleetBridge",unit(p.hours,"h",0)+" · "+moneyEUR(p.maxTotal)+" max · "+hEUR(p.maxHour),id+' data-k="'+e(p.key)+'"',"ghost")).join("");
 return '<div class="mine-policy mine-bridge"><h4>Accepter une perte temporaire</h4><p>Autorise le lot à tourner à perte sous les deux plafonds, même s’il est normalement en « Marge d’abord ». À la fin, seule la marge compte de nouveau.</p>'+
  report+warning+'<div class=group>'+controls+'</div><p class=meta>Pas de débit à l’activation. Les plafonds portent sur la perte d’exploitation estimée après valorisation des cryptos, même conservées. Ils ne plafonnent ni les sorties de trésorerie ni les achats. Le délai court même à l’arrêt. La consigne ne redémarre pas un lot en pause et ne contourne pas les contraintes techniques.</p></div>';
}
function mineLotTickers(l){
 return l.splitAssets?l.groupAssets.pool+" + "+l.groupAssets.solo:(l.productionTicker??l.asset);
}
function mineLotRate(l){
 return l.splitAssets?mineRate(l.poolUnitsPerHour,l.groupAssets.pool)+" · "+mineRate(l.soloUnitsPerHour,l.groupAssets.solo):mineRate(l.unitsPerHour,l.productionTicker??l.asset);
}
function mineSoloPanel(g,x){
 const c=x.blockChance;if(!c)return "";
 const mixed=x.rewardMode==="mixed", solo=x.rewardMode==="solo",allocated=x.rewardAllocation,royalty=x.host==="madridsite"?.05:0,percent=c.p30*100,
  prob=x.mw>0?(percent>0&&percent<.001?"< 0,001 %":unit(percent,"%",3)):"Lot à l’arrêt";
 const wait=c.waitHours==null?"—":c.waitHours>=8760?unit(c.waitHours/8760,"ans simulés",1):c.waitHours>=24?unit(c.waitHours/24,"jours simulés",1):unit(c.waitHours,"h simulées",1);
 const last=x.soloLast,poolAsset=x.groupAssets?.pool??x.asset,soloAsset=x.groupAssets?.solo??x.asset,label=k=>({eco:"Éco",normal:"Nominal",boost:"Haute cadence",overclock:"Surcadence contrôlée"}[k]??"Nominal");
 return `<section class="mine-contract" aria-label="Rémunération du minage"><h4>Pool ou bloc en solo</h4>
 <p>${mixed?"Tes deux groupes tournent séparément : le pool verse des fractions, le solo ne paie qu’à la découverte d’un bloc.":solo?"En solo, tu ne touches rien tant que ton lot ne trouve pas un bloc. Les frais tournent pendant la production.":"En pool, le paiement régulier se fait au prorata de ton travail. Le solo permet de toucher la récompense d’un bloc, mais sans revenu garanti."}</p>
 ${row("Mode actuel",mixed?"Pool + solo":solo?"Bloc en solo":x.rewardMode==="reserve"?"Réserve":"Pool · paiement régulier")}
 ${allocated?row("Machines",allocated.pool+" en pool · "+allocated.solo+" en solo · "+allocated.reserve+" en réserve"):""}
 ${allocated&&x.groupProfiles?["pool","solo"].filter(k=>allocated[k]>0).map(k=>row(k==="pool"?"Pool · profil et puissance réelle":"Solo · profil et puissance réelle",label(x.groupProfiles[k])+" · "+minePower(x.groupPower?.[k]??0)+(x.allocationForecast?.profiles?.[x.groupProfiles[k]]?.protected?" · coupure thermique":""))).join(""):""}
 ${allocated?.pool>0?row("Réseau pool et cadence payée",mineRate(x.poolUnitsPerHour,poolAsset)+(x.groupData?.pool===false?" · archives indisponibles":"")):""}
 ${allocated?.solo>0?row("Réseau solo et moyenne statistique",mineRate(x.soloUnitsPerHour,soloAsset)+(x.groupData?.solo===false?" · archives indisponibles":"")):""}
 ${x.soloCadenceAllowed?row("Cadence solo",x.soloCadence>1?"Aménagée · fréquence ×"+x.soloCadence+" · gain divisé d’autant":"Classique")+button("fleet-solo-cadence",x.soloCadence>1?"Revenir à la cadence classique":"Activer la cadence aménagée",'data-id="'+x.id+'" data-k="'+(x.soloCadence>1?"classic":"adapted")+'"',"ghost"):""}
 ${x.soloCadence>1?'<p class=meta>Lots de récompense fictifs : plus fréquents, plus petits, même rendement moyen. Ne change pas la difficulté du réseau affichée.</p>':""}
 ${row("Probabilité sur 30 jours à ce débit",e(prob))}
 ${row("Attente statistique moyenne",wait)}
 ${c.reward>0?row("Récompense brute indicative d’un bloc",unit(c.reward,soloAsset,6)):""}
 ${royalty&&c.reward>0?row("Redevance espagnole par bloc",unit(c.reward*royalty,soloAsset,6)+" (5 %)"):""}
 ${x.mw>0&&(solo||mixed)?row("Charges directes du groupe solo sur 30 jours sans bloc",unit((x.runningCostPerHour??0)*720*(x.groupPower?(x.groupPower.solo/(x.mw||1)):(allocated?.solo/(allocated?.active||1)||1)),"€",0)):""}
 ${solo||mixed||x.soloBlocks?row("Blocs réellement trouvés",String(x.soloBlocks??0))+row("Heures de minage solo",unit(x.soloHours??0,"h simulées",1)):""}
 ${last?row("Dernier paiement net",unit(last.net,last.asset??x.asset,6)):""}
 <p class=meta>Estimation au débit actuel et à difficulté constante. Ce n’est pas une échéance garantie. Les cours, la chaleur et les arrêts changent le résultat.</p>
 ${mineEnded(x,g)?"":mineAllocationButton(g,x)+(allocated?.custom?"":button("mine-solo-review",solo?"Repasser au pool":"Examiner le mode solo",`type="button" data-id="${x.id}" data-k="${solo?"pool":"solo"}"`,"ghost"))}</section>`;
}
function mineAllocationButton(g,l){
 return l.rewardAllocation&&l.at<=g.t&&!mineEnded(l,g)?button("mine-allocation-open","Répartir les machines",`type="button" data-id="${l.id}"`,"primary"):"";
}
function mineAllocationOpen(w,id){
 const x=w?.fleet?.find(l=>l.id===id), f=x?.rewardAllocation;
 if(!f){toast("Répartition indisponible pour ce lot.");return;}
 const locked=x.groupProfileReason,profiles=x.groupProfiles??{pool:x.profile,solo:x.profile},coins=x.groupAssets??{pool:x.asset,solo:x.asset},assets=x.allocationForecast?.assets??[];
 const field=(k,title)=>`<fieldset class=mine-group-config><legend>${title}</legend><div class=mine-allocation-fields>
 <label for=mine-allocation-${k}>Machines</label><input type=number id=mine-allocation-${k} min=0 max="${f.total}" step=1 value="${f[k]}" data-mine-assignment>
 <label for=mine-profile-${k}>Profil de puissance</label><select id=mine-profile-${k} data-mine-assignment ${locked?"disabled":""}>${w.profiles.map(({id,label})=>{
  const reason=x.allocationForecast?.profiles?.[id]?.reason;
  return `<option value="${e(id)}" ${profiles[k]===id?"selected":""} ${reason?"disabled":""}>${e(label)}${reason?" (incompatible)":""}</option>`;
 }).join("")}</select>
 <label for=mine-asset-${k}>Réseau à miner</label><select id=mine-asset-${k} data-mine-assignment ${locked||assets.length<2?"disabled":""}>${assets.map(({id,label,available})=>
  `<option value="${e(id)}" ${coins[k]===id?"selected":""} ${!available&&coins[k]!==id?"disabled":""}>${e(label)} (${e(id)})${available?"":" · archives absentes"}</option>`
 ).join("")}</select></div></fieldset>`;
 modal(`<section id="mine-allocation" data-id="${x.id}"><p class=label>AFFECTATION DU MATÉRIEL</p><h2>Répartir le lot nº ${x.id}</h2>
 <p>${f.total} machines installées. Seuls les réseaux compatibles avec ce matériel sont proposés. Les gains sont crédités séparément ; le matériel en réserve ne mine pas.</p>
 ${locked?`<p class=meta>${e(locked)}</p>`:""}
 ${locked?.startsWith("Mets le lot")?button("mine-allocation-pause","Mettre en pause pour régler les profils",`type="button" data-id="${x.id}"`,"ghost"):""}
 ${field("pool","Pool · paiements réguliers")}${field("solo","Solo · récompense par bloc")}
 ${!locked&&x.allocationForecast?.profiles?.overclock?.reason?`<p class=meta>${e(x.allocationForecast.profiles.overclock.reason)}</p>`:""}
 <div id="mine-allocation-preview" aria-live="polite"></div>
 ${x.host==="madridsite"&&!x.soloMadridTerms?`<label id="mine-allocation-terms-wrap" hidden><input type=checkbox id=mine-allocation-terms data-mine-assignment> J’accepte la retenue de 5 % sur les blocs solo trouvés à Madrid. Le pool n’est pas concerné.</label>`:""}
 <div class=group>${button("mine-allocation-confirm","Appliquer la répartition",'type="button" disabled',"primary")}${button("close","Annuler",'type="button"',"ghost")}</div></section>`);
 mineAllocationUpdate(w);
}
function mineAllocationUpdate(w){
 const host=$("mine-allocation");if(!host)return null;
 const id=Number(host.dataset.id), x=w?.fleet?.find(l=>l.id===id), a=x?.rewardAllocation, f=x?.allocationForecast;
 const p=$("mine-allocation-pool").value, s=$("mine-allocation-solo").value,pool=Number(p),solo=Number(s),terms=$("mine-allocation-terms"), need=!!terms&&solo>0;
 if(terms)$("mine-allocation-terms-wrap").hidden=!need;
 const valid=!!a&&p!==""&&s!==""&&[pool,solo].every(n=>Number.isSafeInteger(n)&&n>=0)&&pool+solo<=a.total;
 const poolProfile=$("mine-profile-pool").value,soloProfile=$("mine-profile-solo").value;
 const poolAsset=$("mine-asset-pool").value,soloAsset=$("mine-asset-solo").value;
 const changesProfile=poolProfile!==x?.groupProfiles?.pool||soloProfile!==x?.groupProfiles?.solo;
 const changesAssets=poolAsset!==x?.groupAssets?.pool||soloAsset!==x?.groupAssets?.solo;
 const changed=valid&&(pool!==a.pool||solo!==a.solo||changesProfile||changesAssets),confirm=host.querySelector('[data-a="mine-allocation-confirm"]');
 const pr=f?.profiles?.[poolProfile], so=f?.profiles?.[soloProfile], power=(pr?.perRigMW??0)*pool+(so?.perRigMW??0)*solo;
 const poolRates=pr?.networkRates?.[poolAsset],soloRates=so?.networkRates?.[soloAsset];
 confirm.disabled=!changed||(need&&!terms.checked)||!poolRates||!soloRates||!!((changesProfile||changesAssets)&&x.groupProfileReason)||!!(changesProfile&&(pr.reason||so.reason));
 $("mine-allocation-preview").innerHTML=valid&&poolRates&&soloRates?row("Machines en réserve",String(a.total-pool-solo))+
  row("Puissance pool + solo à pleine cadence",unit(power*1000,"kW",1))+
  row("Rythme du pool à pleine cadence",mineRate(pool*poolRates.poolPerRig,poolAsset))+
  row("Chance solo sur 30 jours · "+soloAsset,unit(-Math.expm1(-solo*soloRates.blockPerRig*720)*100,"%",3))+
  row("Charges directes estimées",Number.isFinite(f.costPerMWh)?mineMoneyHour(f.costPerMWh*power):"Non estimées")+
  '<p class=meta>'+e(f.costBasis)+'. Avant plafonnement ou coupure. Les frais fixes et engagements ne sont pas inclus.</p>'+
  ((pool>0&&pr.protected||solo>0&&so.protected)?'<p class=warn>À cette température, le groupe en surcadence ne peut pas tourner.</p>':""):
  '<p class=warn>Renseigne deux nombres entiers. Pool et solo ne peuvent pas dépasser les machines installées.</p>';
 return confirm.disabled?null:{type:"fleetAllocate",id,pool,solo,...(changesProfile?{poolProfile,soloProfile}:{}),...(changesAssets?{poolAsset,soloAsset}:{}),terms:need?"es-05":null};
}
function mineSoloReview(w,a){
 const l=w?.fleet.find(x=>x.id===Number(a.id)),k=a.k;
 if(!l||!["solo","pool"].includes(k))return;
 const spanish=k==="solo"&&l.host==="madridsite";
 modal(`<p class=label>MODE DE MINAGE / LOT ${l.id}</p><h2>${k==="solo"?"Passer au minage par bloc":"Revenir au pool"}</h2>
 <p>${k==="solo"?"Les petites récompenses régulières s’arrêtent. Le lot consomme toujours de l’électricité quand il tourne.":"Les versements fractionnaires du pool reprendront. Les blocs déjà trouvés restent acquis."}</p>
 ${spanish?"<p><strong>Avenant de la concession espagnole :</strong> l’État retient 5 % en jetons sur chaque bloc trouvé, y compris si tu gardes le gain. Rien n’est prélevé en l’absence de bloc, et les autres clauses restent inchangées.</p>":""}
 ${button("mine-solo-confirm",spanish?"Accepter l’avenant et activer le solo":k==="solo"?"Activer le solo":"Confirmer le retour au pool",`type="button" data-id="${l.id}" data-k="${k}" data-terms="${spanish?"es-05":""}"`,"primary")}
 ${button("close","Annuler",'type="button"',"ghost")}`);
}
function mineActions(x,g,w){
 const id='data-id="'+x.id+'"',site=mineFind(w,"sites",String(x.site)),b=mineFind(w,"buildings",x.building);
 if(mineEnded(x,g))return button("mine-exit-review","Archiver le lot",id,"ghost");
 const local=x.host==="local";
 let primary="";
 if(x.resizeUntil>g.t)return '<span class=chip>Redimensionnement · '+e(remain(x.resizeUntil,g.t))+'</span>';
 if(x.at>g.t)primary='<span class=chip>Livraison prévue dans '+e(remain(x.at,g.t))+'</span>';
 else if(x.autonomy?.strict&&!x.autonomy.chainReady)primary=button("view","Configurer le dépôt et le groupe",'data-v="fuels"',"primary")+
  (!x.paused&&!x.needsWire&&!(x.wireAt>g.t)?button("fleetPause","Mettre en pause",id,"ghost"):"");
 else if(x.needsWire)primary=x.source==="grid"&&!site?.linked?button("view","Raccorder le secteur",'data-v="connections"',"primary"):button("fleetWire","Raccorder · "+money(x.source==="grid"?42:28),id,"primary");
 else if(x.wireAt>g.t)primary='<span class=chip>Essais : '+e(remain(x.wireAt,g.t))+'</span>';
 else if(local&&b?.end!=null&&b.end<=g.t)primary=button("mine-tab","Gérer le bail",'data-k="sites"',"primary");
 else primary=button("fleetPause",x.paused?x.started?"Reprendre":"Démarrer":"Mettre en pause",id,x.paused?"primary":"");
 const sale=x.resale!=null?button("mine-exit-review","Revendre le lot",id,"ghost"):"";
 return primary+sale;
}
function mineProfitSnapshot(x,g){
 const hasCost=Number.isFinite(x.runningCostPerHour), hasOpp=Number.isFinite(x.opportunityHour);
 const cash=Number.isFinite(x.cashPerHour)&&hasCost?x.cashPerHour-x.runningCostPerHour:null;
 const valuation=Number.isFinite(x.valuePerHour)&&hasCost&&hasOpp?x.valuePerHour-x.runningCostPerHour-x.opportunityHour:null;
 const hardwareEUR=Number.isFinite(x.cost)&&x.cost>0?x.cost*1000:null;
 const hours=Math.min(720,x.end==null?720:Math.max(0,(x.end-g.t)/12));
 const eligible=x.mw>1e-8&&Number.isFinite(hours)&&hours>0&&hardwareEUR!==null;
 const roi=m=>eligible&&m!==null?(m*hours/hardwareEUR-1)*100:null;
 const pay=m=>eligible&&m>0&&(x.end==null||hardwareEUR/m<=(x.end-g.t)/12)?hardwareEUR/m:null;
 return {cashMargin:cash,valueMargin:valuation,hardwareEUR,hours,cashRoi:roi(cash),valueRoi:roi(valuation),cashPayback:pay(cash),valuePayback:pay(valuation)};
}
function mineProfitPanel(x,g,w){
 const d=mineProfitSnapshot(x,g),m=mineFind(w,"machines",x.machine),site=mineFind(w,"hosts",x.host);
 const fmt=(n,u,p=2)=>Number.isFinite(n)?unit(n,u,p):"Non disponible";
 const roi=n=>fmt(n,"%",1), horizon=fmt(d.hours,"h simulées",1);
 const live=x.mw>1e-8, mark=x.rewardMode==="mixed"||x.rewardMode==="solo";
 const direct=Number.isFinite(x.mw)&&x.mw>1e-8&&Number.isFinite(x.runningCostPerHour)?x.runningCostPerHour/x.mw:null;
 const limited=live&&x.nominalMW>x.mw+1e-6;
 const hashrate=n=>!Number.isFinite(n)?"Non disponible":m?.algo==="RandomX"?fmt(n/1000,"kH/s",2):m?.algo==="Scrypt"?fmt(n*1000,"GH/s",2):m?.algo==="SHA-256"?fmt(n,"TH/s",2):"Non disponible";
 const capacity=Number.isFinite(x.nominalMW)&&x.nominalMW>0?fmt(x.mw/x.nominalMW*100,"%",1):"Non disponible";
 const advice=[
  !live?mineStateNote(x,w,g):null,
  limited?"Le lot appelle moins que sa puissance de référence au profil actuel. Regarde les limites d’alimentation et le refroidissement du site.":null,
  x.settle==="store"?"Conservation active : les jetons produits ne créditent pas la caisse tant qu’ils ne sont pas vendus.":null,
  mark?"Le solo ne paie que si un bloc est trouvé. Sa moyenne entre dans la valeur estimée, pas dans les ventes régulières.":null,
  live&&d.cashMargin!==null&&d.cashMargin<0?"Au rythme actuel, les ventes régulières ne couvrent pas les charges directes.":null,
  live&&d.valueMargin!==null&&d.valueMargin<0?"Même en valorisant les jetons produits, les charges et les ventes d’électricité sacrifiées dépassent cette valeur.":null
 ].filter(Boolean);
 const market=x.host==="local"&&x.source==="grid"?row("Spot à l’achat actuellement",fmt(w.spotBuy,"€/MWh")):
  x.autonomy?row("Coût indicatif de la chaîne autonome",fmt(x.autonomy.totalCost,"€/MWh")):x.territory?row("Contrat électrique territorial",fmt(x.territoryRate,"€/MWh")):row("Tarif de base de l’hébergeur",fmt(site?.rate,"€/MWh"));
 const payback=d.cashPayback===null?"Aucun délai de récupération calculable à ce rythme ou sur la durée du bail":fmt(d.cashPayback,"h simulées",1);
 const valuationPayback=d.valuePayback===null?"Non calculable à ce rythme ou sur la durée du bail":fmt(d.valuePayback,"h simulées",1);
 return `<section class="mine-contract mine-profit-panel" aria-label="Diagnostic et retour sur investissement du lot ${x.id}">
 <h4>Diagnostic du lot · ROI du lot nº ${x.id}</h4>
 ${advice.length?`<ul>${advice.map(t=>`<li>${e(t)}</li>`).join("")}</ul>`:"<p>Aucun écart majeur détecté sur ce pas. Ce constat ne garantit pas la rentabilité.</p>"}
 <div class=mine-work-grid>
 <section><h5>Puissance et débit utile</h5>
 ${row("Puissance appelée / référence",minePower(x.mw)+" / "+minePower(x.nominalMW))}
 ${row("Part de la puissance appelée",capacity)}
 ${row("Débit de calcul réel / théorique",hashrate(x.effectiveRate)+" / "+hashrate(x.nominalRate))}
 ${row("Machines affectées pool / solo / réserve",x.rewardAllocation?[x.rewardAllocation.pool,x.rewardAllocation.solo,x.rewardAllocation.reserve].join(" / "):"Non disponible")}
 ${row("PUE · auxiliaires",fmt(x.pue,"",2))}
 ${row("Seuil électrique estimé",fmt(x.breakeven,"€/MWh"))}${market}
 ${row("Charges directes par MWh appelé",fmt(direct,"€/MWh"))}
 ${row("Coût Auto hébergeur inclus dans les charges",mineMoneyHour(x.hostedAuto?.feeHour??0))}
 </section>
 <section><h5>De la production à la caisse</h5>
 ${row("Valeur estimée (pool + espérance solo)",mineMoneyHour(x.valuePerHour))}
 ${row("Ventes régulières au rythme actuel",mineMoneyHour(x.cashPerHour))}
 ${row("Charges directes estimées",mineMoneyHour(x.runningCostPerHour))}
 ${row("Ventes d’électricité sacrifiées",mineMoneyHour(x.opportunityHour))}
 ${row("Trésorerie au rythme actuel, estimation hors frais fixes",mineMoneyHour(d.cashMargin))}
 ${row("Marge en valeur après coût d’opportunité",mineMoneyHour(d.valueMargin))}
 </section>
 <section><h5>ROI projeté · ${e(horizon)}</h5>
 ${row("Mise initiale enregistrée",fmt(d.hardwareEUR,"€",0))}
 ${row("ROI projeté sur les ventes régulières",roi(d.cashRoi))}
 ${row("Récupération par les ventes régulières",e(payback))}
 ${row("ROI en valeur, non encaissé",roi(d.valueRoi))}
 ${row("Récupération théorique en valeur",e(valuationPayback))}
 <p class=meta>Projection à rythme, cours et coûts constants. Horizon plafonné à 30 jours et à la fin du bail. La mise initiale est déduite ; pas de revente, de dette ni de frais fixes partagés.</p>
 </section></div>
 <section class="mine-contract" aria-label="Historique par lot">
 <h5>Historique par lot · suivi réel</h5>
 ${x.observedFinance?(()=>{
  const a=x.observedFinance, elapsed=(a.through-a.from)/12;
  return row("Depuis le début du relevé",fmt(elapsed,"h simulées",1))+
   row("Ventes automatiques réellement encaissées",fmt(a.soldEUR,"€"))+
   row("Énergie consommée",fmt(a.activeMWh,"MWh",3))+
   row("Charges d’exploitation affectées",fmt(a.operatingEUR,"€"))+
   row("Solde d’exploitation suivi, avant mise et frais partagés",fmt(a.soldEUR-a.operatingEUR,"€"))+
   row("Ventes électriques sacrifiées (estimation, non débitées)",fmt(a.opportunityEUR,"€"));
 })():"<p>Série pas encore mesurée : le relevé commence au prochain pas simulé.</p>"}
 ${row("Valeur de revente indicative, non encaissée",fmt(Number.isFinite(x.resale)?x.resale*1000:null,"€",0))}
 <p class=meta>Le suivi ne reconstitue pas les périodes antérieures au relevé. Les ventes manuelles du portefeuille, les jetons conservés, la mise initiale, les hangars, la dette et les frais partagés ne sont pas inclus dans le solde d’exploitation suivi. Les charges affectées peuvent inclure une valorisation de combustible consommé, pas un débit du relevé bancaire. La revente n’est pas ajoutée au solde ou au ROI.</p>
 </section></section>`;
}
function mineProfitFleet(g,w){
 const active=w.fleet.filter(x=>!mineEnded(x,g));
 if(!active.length)return "";
 const portfolio=w.portfolio;
 return `<section class="mine-contract mine-profit-fleet" aria-label="Diagnostic du parc minier">
 <h3>Diagnostic du parc · partie en cours</h3>
 <p class=meta>Calculé sur la sauvegarde serveur au pas courant. Aucune commande ni modification.</p>
 <div class=mine-work-grid>${active.map(x=>{
  const d=mineProfitSnapshot(x,g);
  return `<section><h4>Lot ${x.id} · ${e(x.siteLabel??mineFind(w,"hosts",x.host)?.label??"En propre")}</h4>
  ${row("État",e(x.state??"Non disponible"))}${row("Puissance appelée / référence",minePower(x.mw)+" / "+minePower(x.nominalMW))}
  ${row("Marge horaire sur ventes régulières (estimation)",mineMoneyHour(d.cashMargin))}
  ${row("Marge horaire en valeur",mineMoneyHour(d.valueMargin))}
  ${row("ROI projeté sur ventes régulières · "+unit(d.hours,"h max.",0),Number.isFinite(d.cashRoi)?unit(d.cashRoi,"%",1):"Non calculable à ce pas")}
  </section>`;
 }).join("")}</div>
 ${portfolio?`<p><b>Ventes automatiques enregistrées (portefeuille) :</b> ${unit(portfolio.autoCash*1000,"€",2)} · <b>Jetons en portefeuille, valeur estimée :</b> ${unit(portfolio.value*1000,"€",2)}${portfolio.unpriced?" (certains soldes ne sont pas cotés)":""}.${portfolio.complete?"":" Historique comptable partiel."}</p>`:""}</section>`;
}

function mineOperations(g,w,roomLot=null){
 const groups=new Map(), active=w.fleet.filter(x=>!mineEnded(x,g));
 const totals=mineMetrics(active), count=active.filter(x=>x.mw>0).length;
 for(const x of roomLot?[]:w.fleet){
  const local=x.host==="local",key=local?"site-"+x.building:x.territory?"territory-"+x.territory:"host-"+x.host;
  const building=mineFind(w,"buildings",x.building);
  const title=local?(building?building.label+" #"+building.id:"Ferme locale"):x.territory?"Site détenu":mineFind(w,"hosts",x.host)?.label??"Hébergement externe";
  const group=groups.get(key)??{title,kind:local||x.host==="madridsite"||x.territory?(x.siteLabel??"En propre"):"Datacenter externe",lots:[]};
  group.lots.push(x);groups.set(key,group);
 }
 const x=roomLot??w.fleet.find(l=>l.id===mineSelected)??active[0]??w.fleet[0];
 const indicators=[["Lots en production",count+" / "+active.length],["Puissance appelée",minePower(totals.mw)],["Ventes régulières au rythme actuel",mineMoneyHour(totals.cash)],["Marge d’exploitation estimée",mineMoneyHour(totals.net)]];
 const strip='<div class=mine-stat-strip>'+indicators.map(([t,n])=>'<div><small>'+t+'</small><strong>'+n+'</strong></div>').join("")+'</div>';
 if(!x)return strip+'<section class=mine-empty><h3>Aucun lot à piloter</h3><p>Compare le prix d’un premier lot hébergé, ou commence par un hangar si tu veux miner avec ta propre énergie.</p><div class=group>'+button("mine-tab","Chiffrer un lot",'data-k="configure"',"primary")+button("mine-tab","Préparer un hangar",'data-k="sites"',"ghost")+'</div></section>';
 const nav=[...groups.values()].map(b=>'<section><div class=label>'+e(b.kind)+'</div><h4>'+e(b.title)+'</h4>'+
 b.lots.map(l=>button("mine-select-lot",'<strong>Lot '+l.id+' · '+e(mineLotTickers(l))+'</strong><small>'+e(l.state)+'</small>','data-id="'+l.id+'" aria-pressed="'+(x.id===l.id)+'" ',l.id===x.id?"mine-current":"mine-option")).join("")+'</section>').join("");
 const m=mineFind(w,"machines",x.machine), local=x.host==="local", host=mineFind(w,"hosts",x.host), supply=local?mineFind(w,"power",x.source)?.label:x.territory?"Contrat électrique territorial":host?.label, plan=mineFind(w,"plans",x.plan);
 const performance=mineMetrics([x]), live=x.mw>1e-8, token=mineLotTickers(x).split(" + ").map(k=>mineFind(w,"assets",k)?.label??k).join(" + ");
 const list=(w.plans??[]).filter(p=>local&&x.source==="grid"||!["own","surplus"].includes(p.id));
 const plans=mineEnded(x,g)?"":'<div class=mine-policy><h4>Stratégie de production</h4><p>'+e(minePolicyNotes[x.plan]??"")+'</p><div class=group>'+
  list.map(p=>button("mine-policy",e(p.label),'data-id="'+x.id+'" data-k="'+e(p.id)+'" aria-pressed="'+(p.id===x.plan)+'" '+(p.id===x.plan?"disabled":""),p.id===x.plan?"mine-current":"ghost")).join("")+'</div></div>';
 let powerGrid="";
 if(local&&x.source==="grid")powerGrid=row("Depuis le réseau du groupe",minePower(Math.max(0,(x.mw??0)-(x.bought??0))))+row("Import au comptant",minePower(x.bought))+row("Coût du courant importé",mineMoneyHour(x.importCostHour));
 else powerGrid=row(local?"Appel au groupe autonome":"Appel chez l’hébergeur",minePower(x.mw));
 const result=live&&performance.net<0?"negative":live?"positive":"";
 const alert=g.miningPowerAlerts?.find(l=>l.id===x.id);
 const fix=alert?'<aside class=mine-guided-advice>'+pcMiningAdviceMarkup(alert,g,true)+button("mining-power-resolve","Résoudre ce blocage",`type="button" data-id="${x.id}"`,"primary")+'</aside>':"";
 return (roomLot?'':strip+mineProfitFleet(g,w))+'<div class="mine-console'+(roomLot?' mine-console-dedicated':'')+'">'+(roomLot?'':'<nav class=mine-lot-index aria-label="Lots par implantation">'+nav+'</nav>')+
 '<section class=mine-control id="mine-lot-detail" tabindex="-1"><header><div><div class=label>'+e(x.siteLabel??host?.label??"EXPLOITATION")+' / LOT '+x.id+'</div><h3>Lot '+x.id+' · '+e(token)+'</h3><span>'+e(m?.label??"Matériel")+' × '+x.rigs+' · '+(x.deal==="buy"?"Achat":"Location")+'</span></div><div class="mine-status '+(live?"is-working":"")+'">'+e(x.state)+'</div></header>'+
 '<div class=mine-state><p>'+e(mineStateNote(x,w,g))+'</p><div class=group>'+(roomLot?'':button("mine-open-room","Ouvrir la salle de ce projet",'data-id="'+x.id+'"',"primary"))+mineActions(x,g,w)+'</div></div>'+fix+mineProfitPanel(x,g,w)+(typeof mineLotNetworkPanel==="function"?mineLotNetworkPanel(x,w,g):"")+
 '<div class=mine-work-grid><section><div class=label>01 / ALIMENTATION</div><strong>'+minePower(x.mw)+'</strong><small>appelés sur '+minePower(x.nominalMW)+' au profil actuel</small>'+row("Source",e(supply??"—"))+powerGrid+row("PUE · auxiliaires inclus",Number.isFinite(x.pue)?f(x.pue,2):"—")+'</section>'+
 '<section><div class=label>02 / PRODUCTION</div><strong>'+e(mineLotRate(x))+'</strong><small>'+(['solo','mixed'].includes(x.rewardMode)?'moyenne estimée, bloc non garanti':'récompenses à ce rythme')+'</small>'+
 row(["solo","mixed"].includes(x.rewardMode)?"Valeur moyenne estimée":"Valeur produite",mineMoneyHour(x.valuePerHour))+(x.rewardMode==="solo"?"":row(x.rewardMode==="mixed"?"Vente régulière du pool":"Ventes au rythme du relevé",mineMoneyHour(x.cashPerHour)))+
 '<div class=group><span class=chip>'+(x.settle==="store"?"Conservation":"Vente automatique")+'</span>'+
 (mineEnded(x,g)?"":button("fleetSettle",x.settle==="store"?"Activer la vente des gains":"Conserver les gains",'data-id="'+x.id+'"',"ghost"))+'</div></section>'+
 '<section><div class=label>03 / EXPLOITATION</div><strong class="'+result+'">'+mineMoneyHour(performance.net)+'</strong><small>marge estimée, avant frais fixes</small>'+
 row("Charges directes",mineMoneyHour(x.runningCostPerHour))+row("Vente d’électricité sacrifiée",mineMoneyHour(x.opportunityHour))+
 row("Seuil électrique estimé",unit(x.breakeven,"€/MWh",2))+'</section></div>'+
 (typeof mineRdAdvantage==="function"?mineRdAdvantage(g,w.research?.lots?.find(l=>l.id===x.id)?.advantage,true):"")+
 mineSoloPanel(g,x)+mineAutonomyPanel(x,g)+mineAutoPanel(x,g)+mineHostedAutoPanel(x,g)+mineBridgePanel(x,g,w)+plans+'<div class=mine-contract><h4>Contrat et matériel</h4>'+
 (x.at>g.t?row("Livraison prévue",e(remain(x.at,g.t))):"")+
 row(x.end!=null?"Fin de location":"Horizon de réexamen",x.end!=null&&mineEnded(x,g)?"Terminé":Number.isFinite(x.end??x.review)?(x.end??x.review)>g.t?e(remain(x.end??x.review,g.t)):"Échu":"—")+
 row("Réglages",e(mineFind(w,"profiles",x.profile)?.label??"Nominal")+" · "+e(mineFind(w,"cooling",x.cooling)?.label??"Air"))+
 (Number.isFinite(x.cost)?row("Mise initiale du lot",money(x.cost)):"")+row("Consigne active",e(x.auto?.enabled?"Auto réseau":plan?.label??"—"))+'</div>'+
 '<p class=meta>Relevé à '+e(time(g.clock))+'. La marge valorise les actifs produits même s’ils sont conservés ; elle n’inclut ni le hangar, ni la dette, ni la mise initiale.</p></section></div>';
}


function mineRoomArt(active){
 const color=active?"#70e8c0":"#bea076";
 return `<svg class=mine-room-art aria-hidden=true viewBox="0 0 290 154" fill=none><path d="M0 114h266m-239 23h249M48 151h229" stroke="#6897a5" opacity=".2"/><path d="M76 34 115 9h109l-38 25z" fill="#324453" stroke="#74949e"/><path d="M186 34 224 9v91l-38 31z" fill="#15232f" stroke="#74949e"/><path d="M76 34h110v97H76z" fill="#182c38" stroke="#74949e"/><path d="M84 48h94v18H84zm0 23h94v18H84zm0 23h94v18H84z" fill="#223d49" stroke="#50828d"/><path d="M93 57h49m-49 23h49m-49 23h49" stroke="#7a9ba3" stroke-dasharray="2 4"/><path d="M156 57h14m-14 23h14m-14 23h14" stroke="${color}" stroke-width="3" stroke-dasharray="2 3"/></svg>`;
}
function mineRoomScreen(g,w,id){
 const lot=w.fleet.find(x=>x.id===id);
 const back=button("mine-tab","‹ Parc de minage",'data-k="fleet"',"ghost");
 if(!lot)return '<section class=mine-empty><h3 id=mine-room-title tabindex="-1">Salle indisponible</h3><p>Ce lot ne figure plus dans ton parc ou ce lien ne correspond à aucun de tes projets.</p>'+back+'</section>';
 const host=lot.host==="local"||lot.territory?lot.siteLabel:mineFind(w,"hosts",lot.host)?.label;
 const building=lot.host==="local"?mineFind(w,"buildings",lot.building):null;
 const machine=mineFind(w,"machines",lot.machine)?.label??"Matériel";
 const loc=lot.host==="local"?(host??"Site local")+(building?" · "+building.label:""):(host??"Hébergement externe");
 const live=lot.mw>0,status=live?"En production":lot.state??"Hors production";
 const activeGuide=pcMiningGuide?.target===id?g.miningPowerAlerts?.find(a=>a.id===pcMiningGuide.source):null;
 const focusGuide=activeGuide?.guide?.lot===id?
  '<aside class=mine-guided-advice id=mine-guided-strategy tabindex="-1"><h4>Priorité pour débloquer le lot '+activeGuide.id+'</h4>'+pcMiningAdviceMarkup(activeGuide,g,true)+
  (activeGuide.guide.kind==="reduce-loss"&&lot.plan!=="margin"?button("mine-policy","Passer en « Marge d’abord »",`type="button" data-id="${id}" data-k="margin"`,"primary"):"")+'</aside>':"";
 const recent=(w.history??[]).filter(h=>h.id===id).slice(0,4);
 const log=recent.length?'<ul>'+recent.map(h=>'<li><time>J'+(Math.floor((h.at+96)/288)+1)+'</time> '+e(h.note)+'</li>').join("")+'</ul>':'<p class=meta>Aucun événement récent pour ce projet.</p>';
 return `<section class=mine-project-room data-mine-room="${id}" aria-labelledby="mine-room-title">
 <header class=mine-room-hero><div><p class=label>${lot.host==="madridsite"?"SITE DÉTENU / ESPAGNE":lot.host==="local"||lot.territory?"EN PROPRE":"HÉBERGEMENT EXTERNE"} · PROJET ${id}</p><h3 id=mine-room-title tabindex="-1">Salle de minage · Projet ${id}</h3><p>${e(loc)} · ${e(machine)} × ${lot.rigs}</p><span class="mine-room-status ${live?"live":""}">${e(status)}</span><div class=group>${back}${button("view","Registre des projets",'data-v="projects"',"ghost")}</div></div>${mineRoomArt(live)}</header>
 <div class="mine-room-actions card"><div><h4>Équipement du projet</h4><p>Redimensionne ce lot ou prépare un lot complémentaire avec un autre matériel ou réseau.</p></div><div class=group>${button("mine-resize-open","Redimensionner",'data-id="'+id+'"',"primary")}${button("mine-diversify","Diversifier avec un nouveau lot",'data-id="'+id+'"',"ghost")}${button("mine-tab","Marché du matériel",'data-k="market"',"ghost")}</div></div>
 ${focusGuide}${mineRoomTechnical(g,w,lot)}${mineWearPanel(g,lot)}
 ${lot.host==="madridsite"?'<p class=meta>Tu exploites ce site sous titre espagnol. Le plan de déplacement des baies n’est pas disponible sur ce site pilote.</p>':typeof mineFloor==="function"?mineFloor(g,lot):""}
 ${mineOperations(g,w,lot)}
 <section class=mine-room-journal><h4>Journal de ce projet</h4>${log}</section></section>`;
}


function mineResizeDialog(id,q=null,err=""){
 const w=snapshot?.ui?.workshop,lot=w?.fleet.find(l=>l.id===id);
 if(!lot)return;
 const m=mineFind(w,"machines",lot.machine),h=mineFind(w,"hosts",lot.host);
 const min=Math.max(1,h?.min??1), max=m?.n??lot.rigs;
 const fmt=x=>unit(x,"k€",2);
 const madridPlan=q?.madridSite?`<section class=mine-build-plan><h3>Raccordement de Madrid</h3>${row("Puissance demandée",unit(q.needKw,"kW",1))}${row("Disponible pour ce lot",unit(q.availableKw,"kW",1))}${row("Maximum électrique à ce profil",q.maxHere+" machines au total")}
 ${q.madridResearch?`<p class=warn>${e(q.madridResearch)}</p>`:""}
 ${q.maxHere>q.oldRigs&&q.rigs>q.maxHere&&!q.madridResearch?button("mine-resize-cap","Utiliser ce maximum",`type="button" data-id="${id}" data-max="${q.maxHere}"`,"ghost"):""}
 ${q.madridUpgrade?button("mine-madrid-expand","Voir le renforcement de Madrid",'type="button"',"primary"):q.madridResearch?button("mine-madrid-expand","Voir les lots complémentaires de Madrid",'type="button"',"primary"):""}</section>`:"";
 const resizePlan=q?.madridSite?madridPlan:q?.maxHere!=null?`<section class="mine-build-plan"><h3>Capacité du hangar</h3>
 ${row("Puissance à réserver pour le lot",unit(q.needKw,"kW",2))}
 ${row("Disponible pour ce lot (autres lots déduits)",unit(q.availableKw,"kW",2))}
 ${row("Maximum dans ce hangar",q.maxHere+" machines au total")}
 ${q.maxHere>q.oldRigs?button("mine-resize-cap","Utiliser ce maximum",`type="button" data-id="${id}" data-max="${q.maxHere}"`,"ghost"):""}
 ${q.options?.length?`<p>Pour atteindre ${q.rigs} machines au total sur deux lots, prépare un local pour ${q.extra} machine(s) supplémentaire(s)${q.maxHere>q.oldRigs?" après avoir agrandi le lot actuel jusqu’au maximum":""}. Le lot actuel ne sera pas transféré.</p>
 <div class=mine-build-plan-quotes>${q.options.map(o=>`<article><strong>${o.deal==="buy"?"Acheter":"Louer"} · ${e(o.label)}</strong>${row("Immobilier et aménagement",money(o.total))}${row("Délai indicatif",unit(o.hours,"h simulées",0))}
 ${button("mine-resize-new-hangar","Ouvrir le devis du local",`type="button" data-z="${q.site}" data-k="${e(o.kind)}" data-deal="${e(o.deal)}"`,"primary")}</article>`).join("")}</div>`:"<p>Vérifie d’abord la limite du parc ou réduis la quantité demandée.</p>"}</section>`:"";
 const quote=q?.eligible?`<div class=mine-change-facts>${row("Quantité",q.oldRigs+" → "+q.rigs+" machines")}${row("Montant à payer",fmt(q.cost))}${row("Produit de la revente",fmt(q.refund))}${row("Arrêt estimé",unit(q.hours,"h",0))}</div><p>Le projet sera mis à l’arrêt pendant l’intervention. La remise en service sera manuelle et l’échéance du bail ou du contrat ne change pas.</p>${button("mine-resize-confirm","Confirmer le redimensionnement",'type="button" data-id="'+id+'" data-rigs="'+q.rigs+'" data-q="'+e(q.token)+'"',"primary")}`:q?`<p class=warn>${e(q.reason??"Cette quantité ne peut pas être commandée.")}</p>`:"";
 modal(`<section class=mine-change-dialog><p class=label>SALLE DE MINAGE / PROJET ${id}</p><h2>Redimensionner le matériel</h2><p>${e(m?.label??"Matériel")} · ${lot.rigs} machines aujourd’hui. ${lot.deal==="lease"?"Une réduction d’une location prépayée ne donne pas de remboursement.":""}</p>${err?`<p class=warn>${e(err)}</p>`:""}<label for="mine-resize-rigs">Quantité totale souhaitée</label><input id="mine-resize-rigs" type=number min="${min}" max="${max}" step="1" value="${q?.rigs??lot.rigs}" required><div class=group>${button("mine-resize-estimate","Calculer le devis",'type="button" data-id="'+id+'"',"ghost")}</div>${quote}${resizePlan}<div class=group>${button("close","Retour à la salle",'type="button"',"ghost")}</div></section>`);
}
function mineWearPanel(g,l){
 if(!Number.isFinite(l.wear))return "";
 const q=l.maintenance??[],duration=l.serviceUntil>g.t;
 const options=q.map(o=>`<article class=concession-offer><h4>${e(o.label)}</h4><p>${o.swap?e(o.modelLabel+" · "+o.vendor):"Les machines et ton adaptation sont conservées."}</p>
 ${row("À payer",money(o.cost))}${o.swap?row("Valeur de reprise",money(o.credit)):""}${row("Arrêt prévu",unit(o.hours,"h simulées",0))}${row("Usure après intervention",unit(o.target,"%",1))}
 ${o.transfer?'<p>Transfert réservé au constructeur d’origine. Ne relance pas l’exclusivité.</p>':o.losesTune?'<p class=warn>L’adaptation sera perdue.</p>':""}
 ${button("mine-service-review","Examiner le devis",`type="button" data-id="${l.id}" data-k="${e(o.key)}" ${o.available?"":"disabled"}`,"ghost")}</article>`).join("");
 const key="mine-maintenance-"+l.id;
 return `<section class="card mine-room-technical" aria-label="Usure et entretien du lot"><h4>Usure et entretien</h4>
 ${row("Usure des machines",unit(l.wear,"%",2))}${row("Perte de débit liée à l’usure",unit(.15*l.wear,"%",2))}
 ${duration?row("Arrêt restant",remain(l.serviceUntil,g.t)):row("Usure au rythme actuel sur 24 h de marche",unit(24*l.wearRate,"point(s)",2))}
 <p class=meta>Seules les heures de marche usent les machines. La surcadence et la chaleur accélèrent l’usure ; un meilleur refroidissement la ralentit.</p>
 ${duration?"<p>Il faudra redémarrer le lot après l’intervention.</p>":options?`<details data-live-details="${key}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has(key)?" open":""}><summary>Comparer l’entretien et les reprises</summary><div class=concession-catalogue>${options}</div></details>`:l.deal==="lease"?"<p>L’entretien du matériel loué est du ressort de l’hébergeur.</p>":l.wear<1?"<p>Pas d’entretien nécessaire à ce stade.</p>":"<p>Aucun devis compatible actuellement. Les reprises s’ouvrent à 15 % d’usure, hors étude constructeur en cours et sous réserve de la puissance disponible.</p>"}</section>`;
}
function mineServiceReview(g,w,a){
 const l=w?.fleet.find(x=>x.id===Number(a.id)),q=l?.maintenance?.find(x=>x.key===a.k);
 if(!q?.available){toast("Ce devis n’est plus disponible.");return;}
 modal(`<p class=label>MAINTENANCE / LOT ${l.id}</p><h2>${e(q.label)}</h2>
 ${row("À payer maintenant",money(q.cost))}${q.swap?row("Reprise déduite",money(q.credit)):""}
 ${row("Arrêt du lot",unit(q.hours,"h simulées",0))}${row("Usure après intervention",unit(q.target,"%",1))}
 <p>La confirmation arrête le lot. Le redémarrage reste manuel. ${q.transfer?"L’adaptation suit les machines du même constructeur, sans renouveler l’exclusivité.":q.losesTune?"Tu perdras l’adaptation du prototype lors du remplacement.":"L’intervention n’est pas automatique."}</p>
 ${button("mine-service-confirm","Confirmer · "+money(q.cost),`type="button" data-id="${l.id}" data-k="${e(q.key)}" data-q="${e(q.token)}"`,"primary")}${button("close","Annuler",'type="button"',"ghost")}`);
}
function mineRoomTechnical(g,w,lot,group=null){
 const machine=mineFind(w,"machines",lot.machine)?.label??lot.machine;
 const cooling=mineFind(w,"cooling",lot.cooling)?.label??lot.cooling;
 const profile=mineFind(w,"profiles",lot.profile)?.label??lot.profile;
 const local=lot.host==="local",d=lot.autonomy;
 const source=!local?"Réseau de "+(mineFind(w,"hosts",lot.host)?.label??"l’hébergeur"):lot.source==="grid"?"Réseau du secteur":d?.strict?[d.depotID!=null?"Dépôt nº "+d.depotID:"Dépôt absent",d.groupID!=null?"Groupe nº "+d.groupID:"Groupe absent"].join(" → "):"Groupe autonome · stock historique";
 const connection=lot.host==="madridsite"||lot.territory?"Accès local sous contrat":!local?"Géré par l’hébergeur":lot.needsWire?"À raccorder":lot.wireAt>g.t?"Essais en cours":d?.strict&&!d.chainReady?"Chaîne non opérationnelle":"Câble installé";
 return `<section class="card mine-room-technical"><h4>${group?"Groupe "+group.id+" · "+group.count+" machines":"Alimentation, refroidissement et réglages"}</h4><div class=mine-slot-options>${row("Matériel",e(machine))}${row("Connexion",e(source+" · "+connection))}${row("Refroidissement",e(cooling))}${row("Profil du lot",e(profile))}</div><p class=meta>Les groupes du plan partagent la connexion, le refroidissement et le profil du lot.</p>${!group&&local?button("mine-technical","Régler la cadence des machines",`type="button" data-id="${lot.id}"`,"ghost"):""}${!group?mineHardwareRoom(w,lot):""}</section>`;
}
function mineFloorInspect(root,group){
 const selection=root.querySelector("[data-floor-message]"),w=snapshot?.ui?.workshop,lot=w?.fleet.find(x=>x.id===Number(root.dataset.mineFloor));
 const entry=lot?.floor?.units.find(x=>x.id===group);
 const panel=root.querySelector("[data-floor-inspect]");if(!panel)return;
 panel.hidden=!entry;panel.innerHTML=entry?mineRoomTechnical(snapshot.game,w,lot,entry):"";
}
function mineProfileDialog(id){
 const w=snapshot?.ui?.workshop,lot=w?.fleet.find(x=>x.id===id);
 if(!lot||lot.host!=="local")return;
 const items=(lot.profileOptions??[]).map(x=>`<article><b>${e(x.label)}</b><p>${e(x.key==="overclock"?"+13 % de débit théorique pour +29 % de puissance, hors coût du refroidissement. En propre, le jeu coupe la surcadence à partir de 43 °C ; en hébergement, le risque d’arrêt augmente de 3,5 points.":x.description)}</p><small>Puissance réservée dans le hangar : ${minePower(x.reserveMW)}</small>${x.current?"<p>Profil actif</p>":x.allowed?button("fleet-profile-apply","Appliquer",`type="button" data-id="${id}" data-k="${e(x.key)}"`,"ghost"):`<p class=meta>${e(x.reason)}</p>`}</article>`).join("");
 modal(`<section class="mine-change-dialog mine-slot-dialog"><p class=label>SALLE DE MINAGE · LOT ${id}</p><h2>Réglages des machines</h2><p>${e(mineHardwareProfile(mineFind(w,"machines",lot.machine)??{},lot.cooling))}</p><p>Le profil est commun au lot. Le changement se fait à l’arrêt et ne redémarre pas les machines.</p>${!lot.paused?button("fleet-profile-pause","Mettre le lot en pause pour le régler",`type="button" data-id="${id}"`,"primary"):""}<div class="mine-slot-options mine-profile-options">${items}</div>${button("close","Fermer",'type="button"',"ghost")}</section>`);
}
function mineFloorChoose(id,cell){
 const lot=snapshot?.ui?.workshop?.fleet.find(x=>x.id===id),fl=lot?.floor;
 const to=fl?.cells.find(x=>x.id===cell&&x.kind==="rack");
 if(!fl?.ready||!to||fl.units.some(x=>x.cell===cell))return toast("Cet emplacement n’est plus disponible.");
 const groups=fl.units.map(x=>{
  const from=fl.cells.find(c=>c.id===x.cell)?.label??"Emplacement actuel";
  return button("mine-floor-choice",'<b>Groupe '+x.id+'</b><span>'+e(from)+" · "+e(mineFloorCount(x.count))+"</span>",`type="button" data-id="${id}" data-group="${x.id}" data-cell="${cell}"`,"ghost");
 }).join("");
 modal(`<section class="mine-change-dialog mine-slot-dialog"><p class=label>PLAN DU HANGAR · LOT ${id}</p><h2>Emplacement ${e(to.label)}</h2><p>Déplace un groupe déjà installé ici. Le lot sera mis en pause 30 minutes simulées, uniquement après confirmation.</p><div class=mine-slot-options>${groups||"<p>Aucun groupe à déplacer.</p>"}</div><div class=group>${button("mine-resize-open","Ajouter des machines (devis)",`type="button" data-id="${id}"`,"ghost")}${button("close","Fermer",'type="button"',"ghost")}</div><small class=meta>Le devis augmente la quantité du lot ; il ne réserve pas cette case.</small></section>`);
}
function mineFloorReview(lotId,groupId,cellId){
 const lot=snapshot?.ui?.workshop?.fleet.find(x=>x.id===lotId),fl=lot?.floor;
 const group=fl?.units.find(x=>x.id===groupId),to=fl?.cells.find(x=>x.id===cellId&&x.kind==="rack");
 if(!fl?.ready||!group||!to||fl.units.some(x=>x.cell===cellId))return;
 modal(`<section class=mine-change-dialog><p class=label>SALLE DE MINAGE / PROJET ${lotId}</p><h2>Déplacer le groupe ${groupId}</h2><p>${group.count} machines seront transférées vers ${e(to.label)}. Le lot entier sera mis en pause pour 30 minutes simulées. Le redémarrage sera manuel.</p><div class=group>${button("mine-floor-confirm","Confirmer le déplacement",'type="button" data-id="'+lotId+'" data-group="'+groupId+'" data-from="'+group.cell+'" data-cell="'+cellId+'"',"primary")}${button("close","Annuler",'type="button"',"ghost")}</div></section>`);
}
