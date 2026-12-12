const vdPoolPartners=[
 ["NordGrid","Finlande",26],["Atelier Lanterne","France",22],["Rhéna Calcul","Allemagne",16],
 ["Meseta Hash","Espagne",14],["Basalte Data","Islande",12],["Arc Alpin","Suisse",7],["Coopérative des petites fermes","Multi-région",3]
];
const mineCalcFmt=(n,u,p=2)=>Number.isFinite(n)?unit(n,u,p):"Non disponible";
function mineCalcHash(n,algo){
 if(!Number.isFinite(n))return "Non disponible";
 if(algo==="RandomX")return n>=1e9?unit(n/1e9,"GH/s",2):n>=1e6?unit(n/1e6,"MH/s",2):unit(n/1e3,"kH/s",2);
 return n>=1e6?unit(n/1e6,"EH/s",3):n>=1e3?unit(n/1e3,"PH/s",3):
  algo==="Scrypt"?unit(n*1e3,"GH/s",3):unit(n,"TH/s",2);
}
function mineCalcShare(n){
 if(!Number.isFinite(n))return "Non disponible";
 return n>0&&n<1e-8?"< 0,000001 %":unit(n*100,"%",6);
}
function minePoolModel(network,fleet,day=0){
 if(!(network?.network>0))return null;
 const n=network.network;
 const lots=fleet.filter(l=>l.groupAssets?.pool===network.ticker&&l.hashGroups?.pool?.rate>0);
 const player=lots.reduce((a,l)=>a+l.hashGroups.pool.rate,0),unitsHour=lots.reduce((a,l)=>a+(l.poolUnitsPerHour??0),0);
 const other=Math.min(n*.045,Math.max(0,n-player));
 const weights=vdPoolPartners.map(([, ,weight],i)=>weight*(.81+.38*((Math.imul(Math.floor(day)+193,15485863+i*293)^(i*32452843))>>>0)%97/97));
 const sumWeights=weights.reduce((a,b)=>a+b,0);
 const members=vdPoolPartners.map(([name,region],i)=>{
  const rate=other*weights[i]/sumWeights;
  return {name,region,rate,unitsDay:network.daily==null?null:rate/n*network.daily*.98};
 });
 const total=player+other;
 return {player,unitsHour,total,share:total>0?player/total:0,shareNetwork:player/n,members,
  blocksDay:network.blocksDay==null?null:total/n*network.blocksDay,lots};
}
function mineHoldScenario(asset,pledged){
 if(!Number.isFinite(asset?.balance)||!Number.isFinite(asset?.price)||asset.price<=0)return null;
 const locked=Math.min(asset.balance,Math.max(0,Number.isFinite(pledged)?pledged:0));
 const free=Math.max(0,asset.balance-locked),now=free*asset.price;
 return {free,locked,now,down:now*.5,up:now*2};
}
function mineHoldPanel(w){
 const assets=(w.portfolio?.assets??[]).filter(a=>a.balance>0);
 return `<section class="mine-contract mine-profit-panel" aria-label="Scénarios de valeur des jetons">
 <h3>Garder ou vendre · sensibilité au cours</h3>
 <p>Les jetons conservés peuvent prendre de la valeur. Ils ne paient pas les charges avant la vente, et peuvent aussi perdre la moitié de leur valeur. Le nantissement est exclu des jetons disponibles.</p>
 <div class=mine-work-grid>${assets.map(a=>{
  const t=mineHoldScenario(a,w.pledged?.[a.id]);
  return `<section><h4>${e(a.label)} · ${e(a.id)}</h4>${t?
    row("Jetons disponibles",mineCalcFmt(t.free,e(a.id),6))+row("Jetons nantis",mineCalcFmt(t.locked,e(a.id),6))+
    row("Si le cours baisse de 50 %",mineCalcFmt(t.down,"€",2))+row("Au cours affiché",mineCalcFmt(t.now,"€",2))+
    row("Si le cours double",mineCalcFmt(t.up,"€",2)): "<p>Cours indisponible : pas de valorisation.</p>"} </section>`;
 }).join("")||"<p>Aucun jeton en portefeuille.</p>"}</div><p class=meta>Valeur brute au cours du scénario, hors frais et écart de prix de la place. Pas une promesse de cours, ni un ROI réalisé. Test sans ordre de vente. <a href="#poste-market/collateral">Comparer avec la base de crédit retenue par la banque</a>.</p></section>`;
}
function mineLotNetworkPanel(x,w,g){
 if(!x.hashGroups)return "";
 const m=w.machines?.find(z=>z.id===x.machine),groups=x.groupAssets??{};
 const unitHash=n=>mineCalcHash(n,m?.algo);
 const contract=x.poolContract, points=x.telemetry??[], last=points.at(-1), power=points.map(p=>p.powerKW);
 const controls=x.poolEligible&&contract&&x.at<=g.t&&(x.end==null||x.end>g.t)?`<section class=mine-contract><h5>Contrat de pool SHA-256</h5>
 ${row("Contrat actif",e(contract.label))}
 ${row("Frais de pool",mineCalcFmt(contract.fee*100,"%",2))}
 ${row("Parts rejetées au pas courant",mineCalcFmt(contract.rejected*100,"%",2))}
 ${row("Hashrate accepté par le pool",unitHash(contract.acceptedHash))}
 <div class=group>${[["standard","FPPS standard · 1 %"],["priority","FPPS redondant · 1,8 %"],["legacy","Contrat historique · 2 %"]].filter(([k])=>k!==contract.id).map(([k,txt])=>button("fleet-pool",txt,'data-id="'+x.id+'" data-k="'+k+'"',"ghost")).join("")}</div>
 <p class=meta>Offres simulées. Les parts rejetées ne sont pas payées. Changer de contrat ne modifie ni le réglage de la machine, ni ses kW. FPPS : rémunération par part valide, frais de transactions inclus dans la récompense réseau modélisée.</p>
 ${last?row("Énergie consommée au dernier pas de 5 min",mineCalcFmt(last.energyKWh,"kWh",2))+row("Puissance minimale / maximale sur le relevé",mineCalcFmt(Math.min(...power),"kW",1)+" / "+mineCalcFmt(Math.max(...power),"kW",1)):""}
 </section>`:"";
 return `<section class="mine-contract mine-profit-panel" aria-label="Calcul du lot par réseau">
 <h4>Du matériel au réseau · lot nº ${x.id}</h4>
 ${row("Débit constructeur par machine",e(m?.spec?.split(" · ")[0]??"Non disponible"))}
 <div class=mine-work-grid>${["pool","solo"].filter(k=>(x.rewardAllocation?.[k]??0)>0).map(k=>{
  const h=x.hashGroups[k],ticker=groups[k],n=w.networks?.find(r=>r.ticker===ticker),p=k==="pool"?minePoolModel(n,w.fleet??[],Math.floor(g.t/288)):null;
  return `<section><h5>${k==="pool"?"Pool":"Solo"} · ${e(n?.label??ticker??"Réseau")}</h5>
  ${row("Débit au profil et aux conditions du lot · par machine",unitHash(h.profileRate))}
  ${row("Débit effectif · par machine alimentée",unitHash(h.perMachine))}
  ${row("Débit effectif du groupe",unitHash(h.rate))}
  ${row("Machines actives / affectées",h.running+" / "+x.rewardAllocation[k])}
  ${row("Débit total du réseau",unitHash(n?.network))}
  ${row("Part du réseau",e(mineCalcShare(n?.network>0?h.rate/n.network:null)))}
  ${row("Difficulté équivalente du réseau",n?.difficulty?mineCalcFmt(n.difficulty/1e12,"× 10¹²",2):"Non publiée pour ce réseau")}
  ${p?row("Part du lot dans la pool illustrative",e(mineCalcShare(p.total>0?h.rate/p.total:null))):""}
  ${row(k==="pool"?"Récompense estimée payée par la pool":"Espérance statistique solo",mineCalcFmt(k==="pool"?x.poolUnitsPerHour:x.soloUnitsPerHour,e(ticker??"jetons")+"/h",8))}
  </section>`;
 }).join("")||"<p>Aucune machine affectée au minage.</p>"}</div>
 <p class=meta>Le débit constructeur ne tient pas compte du profil, de l’usure ni de la puissance réellement fournie. La difficulté affichée sur Bitcon est déduite du débit réseau et de son intervalle cible ; ce n’est pas un flux direct d’une chaîne réelle.</p>
 ${controls}<a href="#poste-mining/networks">Ouvrir Pools &amp; calcul</a></section>`;
}
function mineComputeRoom(g,w){
 const gpu=w.compute, racks=gpu?.racks??[],running=(gpu?.jobs??[]).filter(j=>j.status==="running");
 const gpuNow=racks.reduce((a,r)=>a+(r.stepGPUh??0),0),asic=(w.fleet??[]).reduce((a,r)=>a+(r.mw??0),0);
 return `<section class="mine-portfolio" aria-label="Pools et calcul"><header class=mine-portfolio-hero><div><p class=label>RÉSEAUX / PUISSANCE / REVENUS</p><h2>Pools &amp; calcul</h2><p>Une même vue de la consommation du groupe, deux métiers : les ASIC gagnent des jetons ; les GPU livrent du calcul et sont payés en euros.</p></div></header>
 <section class="mine-contract mine-profit-panel"><h3>ASIC et GPU · bilan commun du courant</h3><div class=mine-work-grid>
 <section><h4>Minage ASIC et CPU</h4>${row("Puissance appelée par les lots",mineCalcFmt(asic*1000,"kW",1))}
 ${row("Puissance importée pour le minage",mineCalcFmt(Number.isFinite(w.imports)?w.imports*1000:null,"kW",1))}<a href="#poste-mining">Voir les lots et leur ROI</a></section>
 <section><h4>Calcul vendu à des clients</h4>${row("Puissance appelée par les baies",mineCalcFmt(Number.isFinite(gpu?.power)?gpu.power*1000:null,"kW",1))}
 ${row("Calcul livré au pas courant",mineCalcFmt(gpuNow,"GPU·h",2))}${row("Baies installées / contrats actifs",racks.length+" / "+running.length)}
 ${row("Règlements GPU enregistrés",mineCalcFmt(Number.isFinite(gpu?.totals?.receipts)?gpu.totals.receipts*1000:null,"€",2))}
 <a href="#poste-mining/compute">Voir les commandes et règlements GPU</a></section>
 <section><h4>Électricité au pas courant</h4>${row("ASIC, CPU et GPU : puissance appelée cumulée",mineCalcFmt((asic+(gpu?.power??0))*1000,"kW",1))}
 <p class=meta>Périmètre : lots et baies de cet atelier, tous sites confondus. On additionne les kW, jamais les TH/s et les GPU·h. Les clients électriques restent prioritaires.</p></section>
 </div>${running.length?`<ul>${running.map(j=>`<li>${e(j.client)} · baie nº ${j.rack} · ${mineCalcFmt(j.progress,"GPU·h",1)} livrées sur ${mineCalcFmt(j.volume,"GPU·h",0)} · ${mineCalcFmt((j.total??0)*1000,"€",2)} au règlement complet</li>`).join("")}</ul>`:"<p>Aucun contrat GPU en cours.</p>"}</section>
 <section class="mine-contract mine-profit-panel"><h3>Registre des pools</h3><p>Les membres fictifs illustrent une pool partagée. Leur part et leur production sont des estimations : ils ne modifient ni la difficulté ni tes paiements. La production de tes lots vient du moteur au pas affiché. Le débit solo n’entre pas dans la pool.</p>
 ${(w.networks??[]).map((n,i)=>{
  const p=minePoolModel(n,w.fleet??[],Math.floor(g.t/288));
  return `<details data-live-details="vd-pool-${e(n.ticker)}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("vd-pool-"+n.ticker)?" open":i===0&&(typeof mineFirstPoolClosed==="undefined"||!mineFirstPoolClosed)?" open":""}><summary>${e(n.label)} · ${e(n.algo)}</summary>
  ${p?row("Réseau entier",mineCalcHash(n.network,n.algo))+row("Difficulté équivalente",n.difficulty?mineCalcFmt(n.difficulty/1e12,"× 10¹²",2):"Non publiée")+
    row("Débit de cette pool et blocs attendus par jour",mineCalcHash(p.total,n.algo)+" · "+mineCalcFmt(p.blocksDay,"blocs/j",2))+
    row("Tes lots · débit / part de la pool",mineCalcHash(p.player,n.algo)+" · "+e(mineCalcShare(p.share)))+
    row("Tes estimations de récompense en pool",mineCalcFmt(p.unitsHour,e(n.ticker)+"/h",8))+
    `<ul>${p.members.map(o=>`<li><b>${e(o.name)}</b> · ${e(o.region)} · ${mineCalcHash(o.rate,n.algo)} · ${mineCalcFmt(o.unitsDay,e(n.ticker)+"/j",6)} estimés</li>`).join("")}</ul>`:"<p>Archives de ce réseau indisponibles pour ce relevé.</p>"} </details>`;
 }).join("")}</section>${mineHoldPanel(w)}</section>`;
}
let mineFirstPoolClosed=false;
if(typeof document!=="undefined")document.addEventListener("toggle",ev=>{
 if(ev.target?.isConnected&&ev.target.dataset?.liveDetails==="vd-pool-ORV")mineFirstPoolClosed=!ev.target.open;
},true);

function mineChiaInlineForm(model,draft){
 const kit=model.offers.find(q=>q.key===draft.kit)??model.offers[0],site=model.sites.find(x=>String(x.z)===draft.site)??model.sites[0];
 if(!kit||!site)return "<p>Aucun kit ou site Chia disponible.</p>";
 const select=(k,label,options,value)=>`<label>${e(label)}<select data-chia-draft="${k}">${options.map(([id,title])=>`<option value="${e(String(id))}" ${String(id)===String(value)?"selected":""}>${e(title)}</option>`).join("")}</select></label>`;
 const book=model.hardwareBook;
 const setup=book?`<fieldset><legend>Serveur et préparation des disques</legend><div class=mine-selects>
 ${select("cpu","Processeur",book.cpus.map(x=>[x.id,x.label+" · jusqu’à "+x.lanes+" plots en parallèle"]),draft.cpu)}
 ${select("ram","Mémoire RAM",book.ram.map(n=>[n,n+" Go"]),draft.ram)}
 ${select("cooling","Refroidissement",book.cooling.map(x=>[x.id,x.label]),draft.cooling)}
 ${select("media","État des disques", [["blank","Vierges · créer les plots sur place"],["ready","Préparés · surcoût et 36 h de livraison"]],draft.media)}
 </div><p class=meta>Matériel fictif. La RAM borne le nombre de plots préparés en parallèle ; le processeur fixe la cadence et la chaleur, le refroidissement évite le ralentissement aux températures élevées. Le devis calcule le coût et la puissance du choix.</p></fieldset>`:"";
 return `<section id="chia-inline-form" aria-label="Configuration Chia"><p>Le Chia se cultive sur disque. Choisis ton kit, le site et le traitement des récompenses avant d’ouvrir le devis.</p>
 <div class=mine-selects>${select("kit","Kit de stockage",model.offers.map(q=>[q.key,q.tb+" To · "+q.plots+" plots"]),kit.key)}${select("site","Site de la ferme",model.sites.map(x=>[x.z,x.name+(x.linked?"":" · non raccordé")]),site.z)}${select("settle","Récompenses", [["store","Garder les XCH en portefeuille"],["sell","Vendre automatiquement chaque jour"]],draft.settle)}</div>
 <div class=mine-estimate>${row(book?"Base stockage TTC · hors serveur": "Kit TTC",unit(kit.ttc,"€",2))}${row("Investissement","Achat du kit, garde en propriété")}${row("Alimentation",site.linked?"Réseau du site, selon la capacité disponible":"Site non raccordé : la ferme ne tourne pas avant raccordement")}</div>
 ${setup}
 ${button("chia-inline-quote","Calculer le devis Chia",'type="button"',"primary")}</section>`;
}
function mineChiaOfferCards(model){
 if(!model?.offers?.length)return "<p>Aucun kit Chia disponible pour le siège actuel.</p>";
 const fmt=mineCalcFmt;
 return `<div class=mine-work-grid>${model.offers.map(q=>`<section class=mine-contract><h3>${fmt(q.tb,"To",0)} · ${q.plots} plots</h3>
 <p>${e(q.cpu)} · ${e(q.ram)} · ${e(q.temp)}. ${fmt(q.plotHours,"h/plot",0)} simulées.</p>
 ${row("Prix HT",fmt(q.ht,"€"))}${row("TVA · "+q.country+" · "+fmt(q.vatRate,"%",1),fmt(q.vat,"€"))}
 ${row("Prix du kit",fmt(q.ttc,"€")+" TTC")}
 <div class=group>${model.sites.map(s=>button("chia-order","Devis · "+s.name+(s.linked?"":" · non raccordé"),'data-k="'+q.key+'" data-z="'+s.z+'"',"primary")).join("")}</div>
 </section>`).join("")}</div>`;
}
function mineNetworkClock(game){
 const c=game?.clock;
 return c&&[c.day,c.hourInt,c.minute].every(Number.isFinite)?
  " · J"+c.day+" · "+String(c.hourInt).padStart(2,"0")+":"+String(c.minute).padStart(2,"0"):"";
}
function mineNetworkDeficitMarkup(mw,game){
 if(!Number.isFinite(mw)||mw<=1e-8)return "";
 return '<p class="warn" role="status">Déficit après arbitrage : '+e(mineCalcFmt(mw,"MW",6)+mineNetworkClock(game))+
  '. Il manque du courant pour les clients : un abonnement de minage ne crée pas cette puissance.</p>'+
  button("view","Voir l’équilibre du réseau",'data-v="ops" type="button"',"ghost");
}
function minePowerDeficit(model,game){
 const network=model?.priorityShortageMW,local=model?.sectorPriorityShortageMW;
 if(!(network>1e-8))return "";
 const format=mw=>mineCalcFmt(mw,"MW",6)+" ("+mineCalcFmt(mw*1000,"kW",3)+")";
 const localText=Number.isFinite(local)?(local>1e-8?" Secteur choisi : "+format(local)+" non servis.":" Aucun déficit dans le secteur choisi."):"";
 return '<p class="warn">Signature indisponible : '+format(network)+' de demande prioritaire non servie sur le réseau après imports et stockage.'+localText+e(mineNetworkClock(game))+'</p>'+
  button("view","Voir la conduite du réseau",'type="button" data-v="ops"',"ghost");
}
function minePowerPanel(sites){
 if(!sites?.length)return "";
 const kw=n=>mineCalcFmt(n,"kW",3);
 return '<section class="mine-contract"><h3>Puissance des fermes · Commune ou Région</h3><p>Abonnement de 30 jours simulés, plus l’électricité importée au tarif du réseau. Ni le contrat ni le mode Auto ne créent de courant. Les clients restent prioritaires.</p><div class="mine-work-grid">'+sites.map(s=>{
  const q=s.contract;
  const links=button("view","Voir les raccordements",'type="button" data-v="connections"',"ghost");
  if(!s.limits&&!q)return '<article class="mine-contract"><h4>'+e(s.label)+'</h4><p>Site non raccordé.</p>'+links+'</article>';
  const details=q?row(q.active?"Contrat en cours":"Contrat suspendu",kw(q.kw)+" · "+(q.mode==="auto"?"Auto":"Manuel"))+
   row("Import des fermes et lots réseau",kw(s.importedKW))+row("Abonnement",mineCalcFmt(q.monthly*1000,"€ / 30 j",2))+(q.active?row("Prochain prélèvement",e(caseMoment(q.due))):"")+
   button("mine-power-cancel-review","Résilier",'type="button" data-z="'+s.z+'"',"ghost"):
   button("mine-power-open","Dimensionner un contrat",'type="button" data-z="'+s.z+'"',"primary");
  return '<article class="mine-contract"><h4>'+e(s.label)+'</h4>'+row("Puissance fournie aux fermes et lots réseau",kw(s.suppliedKW))+
   minePowerDeficit(s)+details+" "+links+'</article>';
 }).join("")+'</div></section>';
}
function mineChiaRollup(report){
 if(!report?.totals?.farms)return "";
 const fmt=(n,u,d)=>mineCalcFmt(n,u,d);
 const rows=[[{...report.totals,siteName:"Tous les sites"},true],...report.sites.map(site=>[site,false])].map(([r,total])=>
  '<tr'+(total?' class=vd-chia-total':'')+'><th scope=row>'+e(r.siteName??("Secteur "+r.site))+'</th><td>'+r.poweredFarms+' / '+r.farms+
  '</td><td>'+fmt(r.powerW,"W",2)+' · '+fmt(r.importPowerW,"W",2)+' importés</td><td>'+fmt(r.energyKWh,"kWh",5)+
  '</td><td>'+fmt(r.lifetimeKWh,"kWh",3)+'</td><td>'+r.activePlots+' / '+r.plots+'</td><td>'+r.queuedPlots+
  (r.waitingFarms?' · '+r.waitingFarms+' ferme(s) en attente':'')+'</td><td>'+fmt(r.projectedXCHPerDay,"XCH/j",8)+
  '</td><td>'+fmt(r.paidXCH,"XCH",8)+' · '+fmt(r.pendingXCH,"en attente",8)+'</td></tr>').join("");
 return '<section class="card vd-chia-site-report" aria-label="Relevé Chia par site"><h3>Chia · bilan par site</h3>'+
  '<p class=meta>Relevé simulé : '+e(caseMoment(report.atTick))+' · Pas de '+e(report.stepMinutes)+' minutes. Actifs signifie terminés et alimentés. Rendement extrapolé, pas un versement.</p>'+
  '<div class=mkt-scroll role=region tabindex=0 aria-label="Site, énergie, plots, rendement et portefeuille"><table class=mkt-table><thead><tr>'+
  '<th scope=col>Site</th><th scope=col>Fermes alimentées</th><th scope=col>Puissance fournie et importée</th><th scope=col>Énergie du pas</th><th scope=col>Énergie cumulée</th>'+
  '<th scope=col>Plots actifs / terminés</th><th scope=col>File de plots</th><th scope=col>Rendement estimé</th><th scope=col>Versés / en attente</th>'+
  '</tr></thead><tbody>'+rows+'</tbody></table></div></section>';
}
function mineChiaFarmReport(f){
 const r=f.report;if(!r)return "";
 const fmt=(n,u,d)=>mineCalcFmt(n,u,d),q=r.queue,m=r.economics;
 const states={empty:"Aucune",running:"En cours",paused:"En pause","waiting-delivery":"Disques en livraison","waiting-power":"En attente d’alimentation"};
 const kind={client:"Mission client",farm:"Pour la ferme",delivery:"Disques préparés",none:""};
 return row("Plots actifs",r.activePlots+" / "+r.plots+" terminés")+
  row("Puissance importée et énergie à ce pas",fmt(r.importPowerW,"W",2)+" · "+fmt(r.energyKWh,"kWh",5))+
  row("Dont énergie importée, déjà facturée au réseau",fmt(r.importEnergyKWh,"kWh",5)+" · "+fmt(r.importCostEUR,"€",6))+
  row("File de plots",e(states[q.status])+ (q.kind!=="none"?" · "+e(kind[q.kind])+" · "+q.remainingPlots+" restant(s)":"")+
   (q.deadlineTick!=null?" · "+e(caseMoment(q.deadlineTick)):""))+
  row("Rendement à la puissance actuelle",fmt(r.projectedXCHPerKWh,"XCH/kWh",8))+
  '<div class=mine-contract><h4>Seuil électrique de la ferme</h4>'+
  row("Coût maximal estimé de l’électricité",fmt(m.breakEvenEURPerMWh,"€/MWh",2))+
  row("Tarif spot de référence (pas courant)",fmt(m.spotEURPerMWh,"€/MWh",2))+
  row("À cette cadence, sur 24 h alimentées",fmt(m.nominalEnergyPerDayKWh,"kWh",3)+" · "+fmt(m.nominalSaleEURPerDay,"€ nets de frais",4))+
  '<p class=meta>Valeur estimée des XCH des plots déjà terminés si la ferme est alimentée en continu, après frais de pool et de vente ; hors matériel, abonnement, prestation de plotting et autres charges. Ne garantit ni la vente, ni sa marge.</p></div>';
}
function mineChiaScreen(model,workshop,game={}){
 if(!model)return "<p>Farming indisponible pour le moment.</p>";
 const fmt=(n,u,p=2)=>mineCalcFmt(n,u,p);
 const desk=typeof $==="function"&&$("main")?.dataset?.deskPilot==="mining";
 const reason={paused:"En pause",disconnected:"Site non raccordé",capacity:"Pas assez de courant disponible pour cette ferme",delivery:"Disques préparés en livraison","network-first":"Coupure réseau : clients prioritaires","spot-threshold":"Effacement : plafond d’import spot dépassé"};
 const clientMarkets=new Map((model.clientMarkets??[]).map(m=>[m.z,m]));
 const render=f=>{
  const localMarket=clientMarkets.get(f.site);
  const cashReceived=(f.receiptsEUR??0)+(f.serviceCashEUR??0);
  const margin=cashReceived-(f.gridImportEUR??0)-(f.electricityEUR??0);
  const afterEquipment=Number.isFinite(f.costEUR)?margin-f.costEUR:null;
  const stopped=game.speed===0&&!game.shift;
  const title=f.bottleneck==="line"?"Ligne du site saturée":reason[f.why]??(f.privateKW>0?"Alimentée par liaison privée":"Alimentée");
  const demand=f.plotJob?.status==="active"?f.plotJob.progress:f.progress;
  const duration=Number.isFinite(f.plotHours)&&f.plotHours>0?Math.round(f.plotHours*60):null;
  const work=duration===null?"":Math.min(duration,Math.max(0,Math.floor((demand??0)*60+1e-6)))+" min sur "+duration+" min de calcul";
  const plotting=f.why==="delivery"&&Number.isFinite(f.readyAt)?row("Livraison des disques",e(caseMoment(f.readyAt))):
   work&&(f.plots<f.target||f.plotJob?.status==="active")?row("Travail accumulé sur le prochain plot",e(work)+(stopped||f.kw<=0?" · ne progresse pas en ce moment":"")):"";
  const ctl=(k,label)=>button("chia-control",label,'data-k="'+k+'" data-id="'+f.id+'"',"ghost");
  return `<section class=mine-contract id="chia-farm-${f.id}"><h3>Ferme nº ${f.id} · ${e(f.siteName??"Siège")}</h3>
 ${row("État",e(title))}${plotting}${f.hardware?row("Serveur et mémoire",e(f.hardware.cpuName)+" · "+f.hardware.ram+" Go")+row("Refroidissement",e(f.hardware.coolingName)):""}${row("Capacité installée",fmt(f.tb,"To",0))}${row("Plots terminés",f.plots+" / "+f.target)}
 ${row("Puissance réellement fournie",fmt(f.kw*1000,"W",0)+" / "+fmt(f.requestedKW*1000,"W",0))}${f.privateKW>0?row("Dont liaison électrique privée",fmt(f.privateKW*1000,"W",2)):""}${row("Énergie consommée depuis le début",fmt(f.energyKWh,"kWh",3))}
 ${row("Part des achats d’électricité déjà incluse au relevé",fmt(f.gridImportEUR??0,"€"))}${f.electricityEUR?row("Anciennes factures hors réseau",fmt(f.electricityEUR,"€")):""}${row("Acquisitions TTC",fmt(f.costEUR,"€"))}
 ${row("Solde versé",fmt(f.xch,"XCH",8))}${row("En attente du versement",fmt(f.pendingXCH,"XCH",8))}
 ${row("Production estimée",fmt(f.projectedDaily,"XCH/j",8))}${row("Ventes encaissées",fmt(f.receiptsEUR,"€"))}
 ${mineChiaFarmReport(f)}
 <div class=mine-contract><h4>Résultat de la ferme</h4>
 ${row("Marge encaissée après électricité",fmt(margin,"€"))}${row("Solde après le matériel",afterEquipment===null?"Non disponible":fmt(afterEquipment,"€"))}
 <p class=meta>Hors XCH conservés ou en attente, électricité produite sur place et abonnements mutualisés.</p></div>
 <div class=mine-contract><h4>Atelier de plotting</h4>
 ${localMarket?row("Demande du site, partagée entre tes fermes",localMarket.remaining+" / "+localMarket.demand+" plots encore ouverts · renouvellement "+e(caseMoment(localMarket.refreshAt))):""}
 ${f.plotJob?.status==="active"?row("Travail client",f.plotJob.done+" / "+f.plotJob.plots+" plots · échéance "+e(caseMoment(f.plotJob.due))):f.plotJob?.status==="delivered"?row("Dernière mission","Livrée et réglée"):f.plotJob?.status==="expired"?row("Dernière mission","Délai dépassé, aucun règlement"):""}
 ${row("Prestations encaissées",fmt(f.serviceCashEUR??0,"€"))}
 ${f.clientOffer?row("Prochaine mission",f.clientOffer.plots+" plots · "+fmt(f.clientOffer.payEUR,"€")+" à la livraison")+" "+button("chia-service-review","Examiner l’offre client",'type="button" data-id="'+f.id+'"',"primary"):""}</div>
 <div class=group>${f.paused?ctl("resume","Reprendre"):ctl("pause","Mettre en pause")}${button("xch-open-market","Vendre ou programmer",'type="button" data-id="'+f.id+'"',"ghost")}</div></section>`;
 };
 const fleetSummary=desk?'<section class="card vd-chia-fleet" aria-label="Relevé des fermes Chia"><h3>Fermes Chia · dernier relevé</h3>'+
  '<div class=mkt-scroll role=region tabindex=0 aria-label="Plots, puissance et soldes Chia"><table class=mkt-table><thead><tr><th scope=col>Ferme</th><th scope=col>État</th><th scope=col>Plots</th><th scope=col>Puissance</th><th scope=col>XCH versés</th><th scope=col>En attente</th><th scope=col>Électricité · seuil</th></tr></thead><tbody>'+
  (model.farms.length?model.farms.map(f=>'<tr><th scope=row><button class="btn ghost" type=button data-desk-local="chia" data-id="'+f.id+'">nº '+f.id+' · '+e(f.siteName??"Siège")+'</button></th>'+
   '<td><span class="chip '+(f.kw>0?'good':'warn')+'">'+e(f.bottleneck==="line"?"Ligne saturée":reason[f.why]??(f.kw>0?"Alimentée":"Non alimentée"))+'</span></td>'+
   '<td>'+f.plots+' / '+f.target+'</td><td>'+fmt(f.kw*1000,"W",0)+'</td><td>'+fmt(f.xch,"XCH",8)+'</td><td>'+fmt(f.pendingXCH,"XCH",8)+'</td><td>'+fmt(f.report?.economics?.breakEvenEURPerMWh,"€/MWh",2)+'</td></tr>').join(""):'<tr><td colspan=7>Aucune ferme en portefeuille.</td></tr>')+'</tbody></table></div></section>':"";
 return `<section id="chia-farming-main" class=mine-contract><h2>Chia (XCH) · Farming sur disque</h2>
 ${game.speed===0&&!game.shift?'<p class="warn" role="status">Horloge en pause : ni les plots ni les livraisons n’avancent.</p>':""}
 ${mineChiaRollup(model.report)}
 ${fleetSummary}
 ${hardwareOrderPanel({...workshop,hardwareOrders:workshop?.hardwareOrders?.filter(q=>q.family==="chia")??[]})}
 <div class=group>${button("view","Vérifier l’alimentation",'data-v="ops" type="button"',"ghost")}${button("mine-tab","Revenir à Nouveau lot",'data-k="configure" type="button"',"ghost")}${button("mine-tab","Marché du matériel",'data-k="market" type="button"',"ghost")}${button("mine-tab","Voir le portefeuille",'data-k="wallet" type="button"',"ghost")}</div>
 <p>Un plot k32 non compressé occupe environ 101,4 Gio. Tu peux consulter les offres sans rien engager. Chaque ferme installée partage le réseau et la trésorerie du groupe, que cette page soit ouverte ou non. Sans raccordement ou sans puissance disponible, ses plots et son farming se mettent en attente.</p>
 <p class=meta>Prix, difficulté et rendement calibrés pour le jeu. Quand le groupe achète de l’électricité au comptant, cette charge apparaît une seule fois dans le relevé. La production sur place utilise le surplus du groupe avant son export. Les clients et les usages déjà servis restent prioritaires.</p>
 ${mineNetworkDeficitMarkup(game.shortage??workshop?.powerContracts?.[0]?.priorityShortageMW,game)}
 ${minePowerPanel(workshop?.powerContracts)}
 <div class=mine-work-grid>${model.farms.map(render).join("")}</div>
 ${mineChiaOfferCards(model)}</section>`;
}
