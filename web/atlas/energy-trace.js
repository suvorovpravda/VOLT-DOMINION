const vdTraceFmt=(v,u,d=2)=>Number.isFinite(v)?unit(v,u,d):"Non disponible";
function energyCashTracePanel(t){
 if(!t)return '<section class=card><h3>Chaîne énergie → caisse</h3><p>Le relevé n’est pas encore disponible.</p></section>';
 const {electricity:electric,loads:l,cash:c,stocks,co2,priceImpact:price,spotUsage:spot}=t;
 const flow=x=>vdTraceFmt(x.power,"MW",2)+" · "+vdTraceFmt(x.energy,"MWh",3);
 const chiaFlow=x=>vdTraceFmt(x.power*1e6,"W",1)+" · "+vdTraceFmt(x.energy*1000,"kWh",6);
 const euro=v=>vdTraceFmt(v,"€");
 const combined=(x,u)=>vdTraceFmt(x.global,u,2)+" hors dépôts · "+vdTraceFmt(x.depots,u,2)+" en dépôts";
 const fuelLabels={gasMarket:"Coût marginal de la production gaz",oilMarket:"Coût marginal de la production fioul",importSpot:"Achats électriques au comptant",
  importFixed:"Achats électriques couverts",gasStock:"Retrait de la composante déjà fournie par le stock de gaz",oilStock:"Retrait de la composante déjà fournie par le stock de fioul",
  carbonDeducted:"CO₂ retiré du coût marginal ; quotas comptés à part"};
 const subset=t.cash.lines.filter(r=>Math.abs(r.amount)>.000005);
 const buys=[["Au comptant",electric.importSpot],["Sous couverture",electric.importFixed]];
 const notes=Math.abs(c.delta)>.01||Math.abs(c.fuelDelta)>.01;
 return `<section class="mkt-terminal mkt-energy" aria-label="Chaîne énergie vers caisse">
 <p class=label>CONDUITE / COMPTABILITÉ DU GROUPE</p><h2>Chaîne énergie → caisse</h2>
 <p>Relevé de ${e(caseMoment(t.at))} · Pas simulé de ${t.stepMinutes} minutes. La puissance en MW décrit l’instant ; les MWh et les euros décrivent ce pas, pas une journée entière.</p>
 <div class=group>${button("pc-part","Retour aux cotations",'data-v="fuels" data-k="spot"',"ghost")}${button("pc-part","Ouvrir le relevé bancaire",'data-v="market" data-k="statement"',"ghost")}${button("pc-part","Voir les lots et les GPU",'data-v="mining" data-k="networks"',"ghost")}${button("pc-part","Voir les fermes Chia",'data-v="mining" data-k="chia"',"ghost")}</div>
 <div class=tiles><article class=tile><h3>1 · Combustibles et stocks</h3>
 ${row("Gaz en stock",combined(stocks.gas,"MWh PCI"))}
 ${row("Gaz consommé · réserve / dépôts",vdTraceFmt(stocks.gas.usedGlobal,"MWh PCI",3)+" / "+vdTraceFmt(stocks.gas.usedDepots,"MWh PCI",3))}
 ${row("Fioul en stock",combined(stocks.oil,"barils"))}
 ${row("Fioul consommé · réserve / dépôts",vdTraceFmt(stocks.oil.usedGlobal,"barils",3)+" / "+vdTraceFmt(stocks.oil.usedDepots,"barils",3))}
 ${row("Hydrogène en stock",combined(stocks.h2,"kg"))}
 ${row("Hydrogène produit / envoyé aux dépôts à ce pas",vdTraceFmt(stocks.h2.produced,"kg",3)+" / "+vdTraceFmt(stocks.h2.injected,"kg",3))}
 ${row("Cotation gaz / fioul / hydrogène",vdTraceFmt(stocks.gas.price,"€/MWh PCI")+" · "+vdTraceFmt(stocks.oil.price,"€/baril")+" · "+vdTraceFmt(stocks.h2.price,"€/kg"))}
 </article><article class=tile><h3>2 · Électricité</h3>
 ${row("Production électrique",flow(electric.generation))}${row("Demande servie",flow(electric.served))}
 ${buys.map(([s,x])=>row("Import · "+s,flow(x)+(x.rate==null?"":" à "+vdTraceFmt(x.rate,"€/MWh")))).join("")}
 ${row("Export",flow(electric.export)+" à "+vdTraceFmt(electric.export.rate,"€/MWh"))}
 ${row("Charge / décharge des batteries",flow(l.batteryCharge)+" / "+flow(l.batteryDischarge))}
 ${row("Déficit",flow(electric.deficit))}
 ${l.ppa?.power>0?row("Livraison aux PPA industriels",flow(l.ppa)):""}
 ${electric.lineLoss?.power>0?row("Pertes des liaisons mesurées",flow(electric.lineLoss)):""}
 <p class=meta>Effet dans le cours spot du pas, avant arrondi : gaz ${vdTraceFmt(price.gas,"€/MWh")} ; fioul ${vdTraceFmt(price.oil,"€/MWh")}. La concurrence contribue à hauteur de ${vdTraceFmt(price.rivals,"€/MWh")}.${Number.isFinite(price.gasCrisis)?" Prime du choc 2022 (après arrondi) : "+vdTraceFmt(price.gasCrisis,"€/MWh")+".":""} Les incidents peuvent aussi jouer.</p>
 </article><article class=tile><h3>3 · Usages en aval</h3>
 ${row("Minage, tous sites",flow(l.mining))}${row("Dont réseau du groupe",flow(l.miningGrid))}
 ${l.miningChia?row("Dont farming Chia (réseau du groupe)",chiaFlow(l.miningChia)):""}
 ${row("Dont sites externes et hébergeurs",flow(l.miningHosted))}${row("Dont groupes autonomes",flow(l.miningIsolated))}
 ${row("Calcul GPU",flow(l.gpu))}${row("Électrolyse",flow(l.hydrogen))}
 ${row("CO₂ direct / quotas achetés automatiquement",vdTraceFmt(co2.emitted,"tCO₂",3)+" / "+vdTraceFmt(co2.bought,"tCO₂",3))}
 <details data-live-details="energy-trace-spot"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("energy-trace-spot")?" open":""}><summary>Où vont les imports au comptant ?</summary>
 ${row("Minage sur réseau hors Chia",flow(spot.mining))}
 ${spot.miningChia?row("Chia · import électrique et coût à ce pas",chiaFlow(spot.miningChia)+" · "+vdTraceFmt(spot.miningChia.amountEUR,"€",6)):""}${row("GPU",flow(spot.gpu))}${row("Électrolyse",flow(spot.hydrogen))}
 ${row("Batteries",flow(spot.battery))}${row("Reste du réseau",flow(spot.other))}
 <p class=meta>Ce détail ventile l’import au comptant du bloc Électricité ; il ne s’y ajoute pas.</p></details>
 <p class=meta>Le total minage additionne le réseau du groupe, les sites hébergés et les groupes autonomes. Chia est déjà inclus dans le réseau du groupe. N’additionne pas les sites hébergés à la charge du réseau local. Le règlement des commandes GPU se fait à la livraison.</p>
 </article></div>
 <section class=card aria-label="Rapprochement de trésorerie"><h3>4 · Ce qui entre et sort à ce pas</h3>
 ${row("Variation de caisse · exploitation",euro(c.expected))}${row("Total des postes explicites",euro(c.reconciled))}
 ${row("Écart non ventilé",euro(c.delta))}${notes?"<p class=warn>Un écart supérieur à un centime reste à expliquer.</p>":"<p>Le total des postes correspond à la variation d’exploitation au centime.</p>"}
 ${subset.map(r=>row(e(r.label),euro(r.amount))).join("")||"<p>Aucun flux d’exploitation à ce pas.</p>"}
 <details data-live-details="energy-trace-cost"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("energy-trace-cost")?" open":""}><summary>Détail du coût énergie, combustible et imports (non ajouté une deuxième fois)</summary>
 ${Object.entries(c.fuel).map(([k,v])=>row(e(fuelLabels[k]??k),euro(v))).join("")}
 ${row("Total du poste énergie et combustible",euro(c.fuelExpected))}
 ${row("Écart de détail du poste",euro(c.fuelDelta))}
 <p class=meta>Dans ce détail, les coûts sont positifs et les corrections sont négatives. Le retrait lié au stock n’est pas une recette ; il évite de refacturer un combustible déjà acheté.</p></details>
 <p class=meta>Valeur estimée du minage des lots à ce pas : ${euro(c.cryptoValueApart)}. Non ajoutée à ce bilan : seules les ventes automatiques figurent dans les flux d’exploitation. Achats ponctuels, prêts, ventes livrées et autres règlements sont dans le relevé bancaire.</p></section>
 <section class=card><h3>Combustibles vendus · reste à encaisser</h3>${t.waitingSales.map(s=>{
  const label={gas:"Gaz",oil:"Fioul",h2:"Hydrogène"}[s.kind]??"Combustible",u={gas:"MWh PCI",oil:"barils",h2:"kg"}[s.kind]??"unités";
  return row(label+" · "+vdTraceFmt(s.quantity,u)+" · "+e(caseMoment(s.at)),euro(s.cash)+" à encaisser");
 }).join("")||"<p>Aucune vente de combustible en attente de livraison.</p>"}</section></section>`;
}
