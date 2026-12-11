// Read-only procurement desk. A catalogue selection only opens the existing lot quote.
const mineMarketFilterPick={asset:"",algo:"",vendor:""};
const mineMarketCoolingLabels={air:"Ventilation",water:"Boucle liquide",immersion:"Immersion"};
const mineMarketUnit=(v,s,d)=>Number.isFinite(v)?unit(v,s,d):"Non publié";
const mineMarketFee=v=>Number.isFinite(v)?money(v):"Non publié";
function mineMarketFilter(key,value,workshop){
 if(!Object.hasOwn(mineMarketFilterPick,key)||typeof value!=="string")return false;
 if(value&&!(key==="asset"?workshop?.assets??[]:workshop?.machines??[]).some(m=>m[key==="asset"?"id":key]===value))return false;
 mineMarketFilterPick[key]=value;return true;
}
function mineMarketCooling(keys){
 return Array.isArray(keys)&&keys.length?keys.map(k=>mineMarketCoolingLabels[k]??k).join(" / "):"Non publié";
}
function mineHardwareType(m){return m.architecture??(m.algo==="RandomX"?"CPU":"ASIC");}
function mineHardwareProfile(m,cooling=null,hostCooling=null){
 const declared=Array.isArray(m.overclockCooling)?m.overclockCooling:["pro","xp","l9"].includes(m.id)?["water","immersion"]:[];
 if(!declared.length)return "Plafond : Haute cadence. Un meilleur refroidissement ne déverrouille pas la surcadence.";
 const possible=Array.isArray(hostCooling)?declared.filter(c=>hostCooling.includes(c)):declared;
 if(!possible.length)return "Ce modèle permet la surcadence, mais pas avec les refroidissements proposés par l’hébergeur.";
 if(cooling==null)return "Surcadence : "+mineMarketCooling(possible)+".";
 if(!possible.includes(cooling))return "Pour débloquer la surcadence, choisis "+mineMarketCooling(possible)+".";
 return "Surcadence autorisée avec "+mineMarketCooling([cooling])+". Elle demande +29 % de puissance pour +13 % de débit théorique. Vérifie la marge électrique du site.";
}
function mineHardwareFacts(m){
 const nominal=typeof mineNominal==="function"?mineNominal(m):null;
 const price=Number.isFinite(m.cost)&&m.n>0?mineMarketUnit(m.cost*1000/m.n,"€",0):"Non publié";
 return [price,m.spec??mineMarketUnit(m.kw*1000,"W",0),nominal?mineMarketUnit(nominal.efficiency,"J/"+nominal.scale,2):""];
}
function mineHardwareRoom(w,l){
 const coin=w.assets?.find(a=>a.id===l.asset), model=w.machines?.find(m=>m.id===l.machine);
 if(!coin||!model)return "";
 const variants=w.machines.filter(m=>m.algo===coin.algo&&m.id!==model.id), host=w.hosts?.find(h=>h.id===l.host), key="mine-hardware-room-"+l.id;
 const mode=mineHardwareProfile(model,l.cooling,host?.cooling);
 return `<p class=meta><b>${e(mineHardwareType(model))} · ${e(model.algo)}</b> · ${e(mode)}</p><details class=mine-hardware-room data-live-details="${key}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has(key)?" open":""}><summary>Comparer le matériel pour ${e(coin.label??coin.id)} (${variants.length})</summary><p class=meta>Prix fictifs du matériel seul. Préparer un autre modèle ouvre un devis de nouveau lot ; le lot actuel n’est pas remplacé.</p>
 <div class=mine-hardware-room-list>${variants.map(m=>{
  const [price,spec,efficiency]=mineHardwareFacts(m), compatible=(m.cooling??[]).some(c=>host?.cooling?.includes(c));
  return `<article><span class=label>${e(m.vendor??"Constructeur")} · ${e(mineHardwareType(m))}</span><h5>${e(m.label)}</h5><strong>${e(price)} / machine</strong><p class=meta>${e(spec)}${efficiency?" · "+e(efficiency):""}</p><p class=meta>${e(mineHardwareProfile(m,null,host?.cooling))}</p><p>${e(m.plus)} ${e(m.minus)}</p>${host&&Array.isArray(host.cooling)&&!compatible?"<p class=warn>Un autre site sera nécessaire pour ce refroidissement.</p>":""}${button("mine-market-model","Préparer un nouveau lot",`type=button data-k="${e(m.id)}" data-asset="${e(coin.id)}" data-id="${l.id}"`,"ghost")}</article>`;
 }).join("")||"<p>Aucun autre modèle compatible.</p>"}</div></details>`;
}
function mineHardwareBenchmarks(){
 return '<details class="mm-panel mine-hardware-bench" data-live-details="mine-hardware-bench"'+(typeof liveDisclosures!=="undefined"&&liveDisclosures.has("mine-hardware-bench")?" open":"")+'><summary>Repères techniques réels · distincts des machines du jeu</summary><ul><li><a href="https://support.bitmain.com/hc/en-us/articles/31321354157593-S21-Pro-Specification" target="_blank" rel=noopener>BITMAIN S21 Pro</a> : 234 TH/s, 3 510 W et 15 J/TH à 25 °C. Repère du Foudre F234 Pro.</li><li><a href="https://shop.bitmain.com/zh/product/detail?pid=00020250525151230946ki4IicUp06D6" target="_blank" rel=noopener>BITMAIN S23 Hyd.</a> : 580 TH/s, 5 510 W et 9,5 J/TH. Repère du Foudre H580 à boucle liquide.</li><li><a href="https://web.getmonero.org/resources/moneropedia/randomx.html" target="_blank" rel=noopener>Monero — RandomX</a> est conçu pour les CPU. Le débit dépend notamment du processeur, de la mémoire et du réglage.</li><li><a href="https://docs.amd.com/v/u/en-US/58467_amd-epyc-9005-tg-bios-and-workload" target="_blank" rel=noopener>AMD — guide EPYC 9005</a> documente les réglages de puissance du CPU. Le TDP ne mesure ni la consommation du serveur entier ni son rendement de minage ; le guide ne donne pas de débit RandomX certifié.</li><li><a href="https://support.bitmain.com/hc/en-us/articles/34523540504857-S21-XP-Hyd-Specification" target="_blank" rel=noopener>BITMAIN S21 XP Hyd</a>, ASIC SHA-256 : 473 TH/s et 5 676 W à la prise avec une eau à 35 °C, valeurs typiques annoncées.</li><li><a href="https://support.bitmain.com/hc/en-us/articles/33850555425305-L9-Specifications" target="_blank" rel=noopener>BITMAIN L9</a>, ASIC Scrypt : 16 GH/s et 3 360 W à la prise à 25 °C, valeurs typiques annoncées.</li></ul><p class=meta>Ces fiches ne sont ni des devis ni des mesures live. Les modèles, prix et gains de surcadence du jeu sont simulés. Ne compare pas les unités de débit de deux algorithmes différents.</p></details>';
}
function mineMarketModels(w){
 const models=w.machines??[];
 const values=key=>[...new Set(models.map(m=>m[key]).filter(v=>typeof v==="string"&&v.trim()))].sort((a,b)=>a.localeCompare(b,"fr"));
 const coin=(w.assets??[]).find(a=>a.id===mineMarketFilterPick.asset);
 const current=Object.fromEntries(["algo","vendor"].map(k=>[k,values(k).includes(mineMarketFilterPick[k])?mineMarketFilterPick[k]:""]));
 if(coin)current.algo=coin.algo;
 const filters=[["algo","Algorithme","Tous les algorithmes"],["vendor","Constructeur","Tous les constructeurs"]].map(([key,title,all])=>{
  const opts=values(key), selected=current[key];
  return `<label>${title}<select data-mine-market-filter="${key}"${key==="algo"&&coin?" disabled":""}><option value="">${all}</option>${opts.map(x=>`<option value="${e(x)}"${selected===x?" selected":""}>${e(x)}</option>`).join("")}</select></label>`;
 }).join("");
 const assets=`<label>Crypto<select data-mine-market-filter=asset><option value="">Toutes les cryptos</option>${(w.assets??[]).map(x=>`<option value="${e(x.id)}"${coin?.id===x.id?" selected":""}>${e(x.label??x.id)} · ${e(x.id)}</option>`).join("")}</select></label>`;
 const displayed=models.filter(m=>Object.entries(current).every(([key,value])=>!value||m[key]===value));
 return `<section class=mm-panel aria-labelledby=mm-models-heading><header><div class=label>ACHAT DIRECT / HORS INSTALLATION</div><h3 id=mm-models-heading tabindex=-1>Catalogue de matériel</h3><p>Choisis un modèle, puis chiffre un lot avec la quantité, la source d’énergie et le refroidissement adaptés. Aucun achat n’est effectué ici.</p></header>
 <div class=mm-filters>${assets}${filters}<span>${displayed.length} / ${models.length} modèles</span></div>
 <div class=mm-models>${displayed.map(m=>{
  const compatible=(w.assets??[]).filter(a=>a.algo===m.algo).map(a=>a.label??a.id).join(" · ");
  const perf=typeof mineNominal==="function"?mineNominal(m):null;
  const tick=Number.isFinite(m.cost)&&m.n>0?mineMarketUnit(m.cost*1000/m.n,"€",0):"Non publié";
  const hints=[m.plus,m.minus].filter(Boolean);
  return `<article class=mm-model><div class=label>${e(m.vendor??"Catalogue usine")} · ${e(mineHardwareType(m))} · ${e(m.algo??"Algorithme non publié")}</div><h4>${e(m.label)}</h4>${m.category?`<p class=mm-subtle>${e(m.category)}</p>`:""}
   <div class=mm-model-price><strong>${e(tick)}</strong><small>Prix usine indicatif / machine</small></div>
   <dl class=mm-facts><div><dt>Caractéristiques nominales</dt><dd>${e(m.spec??mineMarketUnit(m.kw,"kW",2))}</dd></div>
   ${perf?`<div><dt>Rendement nominal</dt><dd>${e(mineMarketUnit(perf.efficiency,"J/"+perf.scale,2))}</dd></div>`:""}
   <div><dt>Référence d’achat</dt><dd>${e(mineMarketFee(m.cost))} / ${e(mineMarketUnit(m.n,"machines",0))}</dd></div>
   ${m.cooling?.length?`<div><dt>Refroidissement compatible</dt><dd>${e(mineMarketCooling(m.cooling))}</dd></div>`:""}
   ${compatible?`<div><dt>Réseaux compatibles</dt><dd>${e(compatible)}</dd></div>`:""}</dl>
   <p class=meta>${e(mineHardwareProfile(m))}</p>
   ${hints.length?`<details class=mm-model-details data-live-details="mine-market-model-${e(m.id)}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("mine-market-model-"+m.id)?" open":""}><summary>Atouts et limites</summary>${hints.map(h=>`<p>${e(h)}</p>`).join("")}</details>`:""}
   ${button("mine-market-model","Chiffrer ce modèle",`data-k="${e(m.id)}" data-deal="buy"${coin?` data-asset="${e(coin.id)}"`:""}`,"primary")}</article>`;
 }).join("")||"<p class=mm-empty>Aucun modèle pour cette combinaison. Change un filtre.</p>"}</div></section>`;
}
function mineMarketProviders(w){
 const providers=(w.hosts??[]).filter(h=>h.id!=="local");
 const facts=providers.map(h=>{
  const minimum=[Number.isFinite(h.min)?mineMarketUnit(h.min,"machine(s)",0):null,Number.isFinite(h.minDays)&&h.minDays>0?mineMarketUnit(h.minDays,"jours",0):null].filter(Boolean).join(" · ");
  return `<tr><th scope=row><strong>${e(h.label)}</strong><small>${e(h.place??"")}</small></th>
   <td><b>${e(mineMarketUnit(h.rate,"€/MWh",2))}</b><small>${Number.isFinite(h.pue)?"PUE de référence "+e(mineMarketUnit(h.pue,"",3)):"PUE non publié"}</small></td>
   <td>${e(mineMarketFee(h.install))}<small>${e(minimum||"Conditions dans le devis")}</small></td>
   <td>${e(mineMarketUnit(Number.isFinite(h.lead)?h.lead/12:null,"h",0))}<small>${e(mineMarketCooling(h.cooling))}</small></td>
   <td>${e(mineMarketUnit(Number.isFinite(h.down)?h.down*100:null,"%",2))}</td>
   <td>${button("mine-market-host","Chiffrer l’hébergement",`data-k="${e(h.id)}" aria-label="Chiffrer l’hébergement chez ${e(h.label)}"`,"ghost")}</td></tr>`;
 }).join("");
 const risks=providers.filter(h=>h.risk).map(h=>`<li><b>${e(h.label)}</b> · ${e(h.risk)}</li>`).join("");
 return `<section class=mm-panel aria-labelledby=mm-providers-heading><header><div class=label>CONTRATS / CAPACITÉ ET ÉNERGIE</div><h3 id=mm-providers-heading tabindex=-1>Comparer les hébergeurs</h3><p>Le moins cher au MWh n’est pas toujours le moins cher à exploiter. Le PUE indique les besoins du site autour des machines et le risque d’interruption est indicatif au profil nominal, pas une garantie.</p></header>
 ${facts?`<div class=mm-scroll tabindex=0 role=region aria-label="Tableau comparatif des hébergeurs"><table class=mm-providers><thead><tr><th scope=col>Prestataire</th><th scope=col>Courant / PUE</th><th scope=col>Mise en place / minimum</th><th scope=col>Délai propre à l’hôte / froid</th><th scope=col>Risque horaire simulé</th><th scope=col>Devis</th></tr></thead><tbody>${facts}</tbody></table></div>`:"<p class=mm-empty>Aucun hébergeur externe publié.</p>"}
 ${risks?`<details class=mm-risk data-live-details=mine-market-risk${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("mine-market-risk")?" open":""}><summary>Lire les conditions des prestataires</summary><ul>${risks}</ul></details>`:""}
 <p class=meta>Le délai propre à l’hôte s’ajoute à l’achat ou à la location des machines et à l’installation du refroidissement. Pour tes propres bâtiments, les coûts de réseau et de hangar sont chiffrés à part.</p>
 ${(w.hosts??[]).some(h=>h.id==="local")?button("mine-market-host","Chiffrer un site à toi",'data-k="local"',"ghost"):""}</section>`;
}
function mineMarketRivals(w){
 const hosts=new Map((w.hosts??[]).map(h=>[h.id,h])), offers=w.rivalMiningOffers??[];
 return `<section class=mm-panel aria-labelledby=mm-rivals-heading><header><div class=label>OFFRES COMMERCIALES PUBLIÉES</div><h3 id=mm-rivals-heading tabindex=-1>Offres des concurrents</h3><p>Les offres renvoient aux contrats chiffrables du carnet. Les stocks et marges internes des concurrents ne sont pas communiqués.</p></header>
 <div class=mm-rivals>${offers.map(o=>{const h=hosts.get(o.host);
  return `<article class=mm-rival><h4>${e(o.provider)}</h4><p class=mm-subtle>${e(h?.label??"Hébergeur non référencé")}</p><p>${e(o.note)}</p>
  ${h?button("mine-market-host","Chiffrer cette offre",`data-k="${e(h.id)}"`,"ghost"):'<span class=chip>Pas de devis disponible</span>'}</article>`;
 }).join("")||"<p class=mm-empty>Aucune offre de concurrent publiée pour cet atelier.</p>"}</div></section>`;
}
function mineCoolingAlternatives(w,host,model,machines){
 const modes=mineMarketCooling(model.cooling),selectable=w.hosts.filter(h=>h.id!==host.id&&h.cooling.some(k=>model.cooling.includes(k)));
 const others=machines.filter(m=>m.id!==model.id&&m.cooling.some(k=>host.cooling.includes(k)));
 return `<section class="mm-panel mine-cooling-alternatives"><h3>Ce matériel ne peut pas fonctionner sur ce site</h3>
 <p><b>${e(model.label)}</b> : ${e(modes)}. <b>${e(host.label)}</b> : ${e(mineMarketCooling(host.cooling))}.</p>
 ${selectable.length?`<div><b>Garder ce modèle et changer de site</b><div class=group>${selectable.map(h=>button("mine-market-host",e(h.label),`type=button data-k="${e(h.id)}"`,"ghost")).join("")}</div></div>`:""}
 ${others.length?`<div><b>Garder le site et changer de modèle</b><div class=group>${others.slice(0,4).map(m=>button("mine-market-model",e(m.label),`type=button data-k="${e(m.id)}"`,"ghost")).join("")}</div></div>`:""}
 <p class=meta>La sélection adapte le devis, sans réserver ni commander.</p></section>`;
}
function mineStockDesk(g,w){
 const stock=w.stockMarket;if(!stock)return "";
 const filters=mineMarketFilterPick,coin=w.assets.find(a=>a.id===filters.asset),algo=coin?.algo??filters.algo;
 const offers=stock.offers.filter(o=>!algo||o.algo===algo);
 return `<section class="mm-panel mm-rotation" aria-labelledby=mm-stock-heading><header><div class=label>STOCK LIMITÉ · MARCHÉ SECONDAIRE</div><h3 id=mm-stock-heading tabindex=-1>Arrivages de matériel</h3><p>Renouvellement dans <b>${e(remain(stock.until,g.t))}</b> · une nouvelle sélection tous les ${stock.days} jours simulés. Les commandes passées ne changent pas.</p></header>
 <div class=mm-models>${offers.map(o=>{
  const m=w.machines.find(m=>m.id===o.machine);
  if(!m)return "";
  return `<article class=mm-model><div class=label>${e(o.label)} · ${e(o.algo)}</div><h4>${e(m.label)}</h4><p>${e(o.description)}</p>
  <p><b>${e(unit(o.price,"€",0))} / machine</b> · ${o.remaining} en stock</p>
  <p class=meta>${e(m.spec)} · ${o.wear} % d’usure à la livraison · ${e(mineMarketCooling(m.cooling))}</p>
  ${button("mine-stock-open",o.remaining?"Configurer cette offre":"Épuisé",`type=button data-k="${e(o.id)}" ${o.remaining?"":"disabled"}`,"primary")}</article>`;
 }).join("")}</div><p class=meta>Tarifs d’achat, hors installation, énergie et refroidissement. Le catalogue usine reste accessible.</p></section>`;
}
function mineMarket(g,w){
 const assets=w.assets??[], machines=w.machines??[], remote=(w.hosts??[]).filter(h=>h.id!=="local"), fleet=w.fleet??[], owned=fleet.filter(l=>l.deal==="buy");
 const resalable=owned.filter(l=>Number.isSafeInteger(l.id)&&Number.isFinite(l.resale)&&l.resale>0&&!(l.end!=null&&l.end<=g.t));
 const modelIndex=new Map(machines.map(m=>[m.id,m.label]));
 const activity=`<section class=mm-panel aria-labelledby=mm-park-heading><header><div class=label>TON MATÉRIEL / REVENTE</div><h3 id=mm-park-heading tabindex=-1>Parc et valeur de revente</h3><p>${owned.length} ${owned.length===1?"lot acheté":"lots achetés"} dans ton parc · ${resalable.length} ${resalable.length===1?"lot avec une cote disponible":"lots avec une cote disponible"}.</p></header>
 ${resalable.length?`<ul class=mm-resale>${resalable.slice(0,5).map(l=>`<li><div><strong>${e(modelIndex.get(l.machine)??"Matériel")} · Lot ${l.id}</strong><small>${e(mineMarketUnit(l.rigs,"machines",0))}</small></div><b>${e(mineMarketFee(l.resale))}</b>${button("mine-exit-review","Examiner la revente",`data-id="${l.id}"`,"ghost")}</li>`).join("")}</ul>`:"<p class=mm-empty>Un lot acheté peut avoir une cote de revente. Les machines louées ne se revendent pas.</p>"}
 <div class=group>${button("mine-tab","Ouvrir tout le parc",'data-k="fleet"',"primary")}${button("mine-tab","Portefeuille et vente d’actifs",'data-k="wallet"',"ghost")}</div></section>`;
 return `<section class=mm-desk aria-labelledby=mm-title><header class=mm-hero><div><div class=label>RÉSEAU D’APPROVISIONNEMENT / MINAGE</div><h2 id=mm-title>Marché du minage</h2><p>Compare le vrai coût du matériel, de l’électricité et de l’hébergement avant d’engager ton lot.</p></div><div class=mm-summary><strong>${machines.length} modèles</strong><span>${remote.length} hébergeurs externes · ${assets.length} actifs compatibles au catalogue</span></div></header>
 <nav class=mm-jump aria-label="Rubriques du marché">${[["stock","Arrivages"],["models","Matériel"],...(w.chia?[["chia","Matériel Chia"]]:[]),["providers","Hébergeurs"],["rivals","Concurrents"],["park","Parc et revente"]].map(([key,label])=>`<button type=button data-mine-market-jump="${key}">${label}</button>`).join("")}</nav>
 ${w.chia?`<section class=mm-panel aria-labelledby=mm-chia-heading><header><div class=label>FARMING SUR DISQUE</div><h3 id="mm-chia-heading" tabindex="-1">Matériel Chia (XCH)</h3><p>Choisis un kit et un site pour établir le devis. Le prix affiché n’est pas un débit ; un site non raccordé ne produira pas.</p></header>
 ${mineChiaOfferCards(w.chia)}${hardwareOrderPanel({...w,hardwareOrders:(w.hardwareOrders??[]).filter(o=>o.family==="chia")})}
 <div class=group>${button("mine-tab","Voir les fermes Chia",'data-k="chia" type="button"',"ghost")}${button("mine-tab","Voir les XCH dans le portefeuille",'data-k="wallet" type="button"',"ghost")}</div></section>`:""}
 ${mineStockDesk(g,w)}${mineMarketModels(w)}${mineHardwareBenchmarks()}${mineMarketProviders(w)}${mineMarketRivals(w)}${activity}</section>`;
}
if(typeof document!=="undefined"){document.addEventListener("change",ev=>{
 const target=ev.target,key=target?.dataset?.mineMarketFilter;
 if(!key||!snapshot?.ui?.workshop||!mineMarketFilter(key,target.value,snapshot.ui.workshop))return;
 show(snapshot,true);document.querySelector(`select[data-mine-market-filter="${key}"]`)?.focus({preventScroll:true});
});
document.addEventListener("click",ev=>{
 const key=ev.target.closest?.("[data-mine-market-jump]")?.dataset.mineMarketJump;
 if(!["stock","models","chia","providers","rivals","park"].includes(key))return;
 const target=document.getElementById("mm-"+key+"-heading");
 target?.scrollIntoView({block:"start"});target?.focus({preventScroll:true});
});}
