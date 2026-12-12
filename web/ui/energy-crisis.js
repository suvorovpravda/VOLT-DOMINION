const crisisNames={sleep:"Mettre le minage local en veille",storage:"Mobiliser les batteries",market:"Maintenir les achats au marché",
 battery:"Mobiliser les batteries",fuel:"Mobiliser les dépôts raccordés",private:"Mobiliser une liaison privée",
 moderate:"Modéré",reference:"Étalon 2022",severe:"Sévère"};
const crisisNumber=(n,digits=2)=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:digits}).format(n);
const crisisEUR=n=>crisisNumber(n/100)+" €/h";
const crisisSigned=n=>(n>0?"+":"")+crisisNumber(n);
function crisisAlert(q){
 const container=$("vd-desk-context");if(!container)return;
 let node=$("vd-crisis-alert");
 if(!q?.active){node?.remove();return;}
 if(!node){node=document.createElement("div");node.id="vd-crisis-alert";container.prepend(node);}
 const now="Choc 2022 · "+q.phase+" · gaz "+crisisNumber(q.gasEURPerMWhThermal)+" €/MWh th. · effet spot "+crisisSigned(q.spotDeltaEURPerMWh)+" €/MWh";
 if(node.dataset.reading!==now){node.dataset.reading=now;node.innerHTML="<strong>"+e(now)+"</strong><p>"+button("view","Ouvrir le comparateur",'data-v="ops"',"ghost")+"</p>";}
}
function crisisChart(history){
 if(history.length<2)return "";
 // SVG display only; all economic series and timestamps originate in the Worker.
 const from=history[0][0],to=history.at(-1)[0], max=Math.max(1,...history.flatMap((r)=>[r[1],r[2]]));
 const points=j=>history.map(r=>(8+704*(r[0]-from)/(to-from)).toFixed(1)+","+(110-96*r[j]/max).toFixed(1)).join(" ");
 return '<figure class="vd-crisis-chart"><svg viewBox="0 0 720 120" role="img" aria-label="Cours du gaz et de l’électricité par heure simulée"><path d="M8 14V110H712" fill="none" stroke="currentColor" opacity=".4"/><polyline points="'+points(1)+'" stroke="#fbbf24"/><polyline points="'+points(2)+'" stroke="#38bdf8"/></svg><figcaption><span>Gaz (ambre, €/MWh th.)</span> <span>Électricité (bleu, €/MWh)</span> <span>'+e(caseMoment(from))+' → '+e(caseMoment(to))+' · échelle '+e(crisisNumber(max))+'</span></figcaption></figure>';
}
function crisisPanel(g,u,view){
 const q=u.energyCrisis;if(!q)return "";
 const detail=view==="ops"||view==="mining";
 if(!q.active&&!q.compare&&!detail)return "";
 if(!q.active&&!q.compare&&view!=="ops")return "";
 const activeControls=detail&&q.canStart?'<div class=vd-crisis-controls>'+["moderate","reference","severe"].map(k=>button("crisis-review",crisisNames[k],'data-choice="'+k+'"',"ghost")).join("")+'</div>':"";
 const tiles=q.active||q.compare?'<div class=vd-crisis-kpis>'+
  [[crisisNumber(q.gasEURPerMWhThermal)+" €/MWh th.","Gaz · "+crisisSigned(q.gasDeltaEURPerMWhThermal)+" vs hors choc"],
   [crisisNumber(q.thermalEURPerMWh)+" €/MWh","Coût marginal gaz · "+crisisSigned(q.thermalDeltaEURPerMWh)],
   [crisisNumber(q.spotEURPerMWh)+" €/MWh","Spot siège · choc "+crisisSigned(q.spotDeltaEURPerMWh)+" · concurrence "+crisisSigned(q.competitionEURPerMWh)],
   [crisisNumber(Math.max(q.importPowerMW,q.exportPowerMW))+" / "+crisisNumber(q.interconnectPowerMW)+" MW",(q.importPowerMW>0?"Import":"Export")+" · capacité normale "+crisisNumber(q.normalInterconnectPowerMW)+" MW"]]
  .map(([a,b])=>'<div><strong>'+e(a)+'</strong><small>'+e(b)+'</small></div>').join("")+'</div>':"";
 const base=q.base, rows=base?q.scenarios.map(a=>{
  const detail=a.k==="sleep"?crisisNumber(a.freedMiningKWhPerHour,3)+" kWh/h libérés · "+crisisEUR(a.lostCryptoCentsPerHour)+" crypto non produits":
   a.target==="fuel"?crisisNumber(a.gasStockMWhThermalPerHour,2)+" MWh th./h gaz · "+crisisNumber(a.oilStockBarrelsPerHour,2)+" barils/h fioul":
   a.target==="private"?crisisNumber(a.privateReceivedPowerMW*1000,3)+" kW reçus via câbles privés":
   a.k==="storage"?crisisNumber(a.batteryDischargePowerMW,3)+" MW batterie · "+crisisEUR(a.storageCentsPerHour)+" valorisation de réserve":
   crisisEUR(a.spotImportCentsPerHour)+" spot · "+crisisEUR(a.fixedImportCentsPerHour)+" couvert";
  return '<article><div class=vd-crisis-option-head><h3>'+crisisNames[a.target??a.k]+'</h3><strong>'+e(crisisSigned(a.deltaMarginCentsPerHour/100))+' €/h</strong></div><p>'+e(detail)+'</p><small>'+
   e(crisisNumber(a.servedPowerMW,3)+" MW desservis · "+crisisNumber(a.deficitPowerMW,3)+" MW non servis")+'</small><p>'+
   (a.eligible?button("crisis-review","Examiner",'data-choice="'+(a.target??a.k)+'"',"primary"):e(a.reason??"Consigne inchangée"))+'</p></article>';
 }):[];
 const caption=q.active?"Scénario simulé · "+q.phase:q.compare?"Tension du réseau · hors scénario 2022":"Scénario facultatif · 28 jours simulés";
 return '<section class="card vd-crisis" data-crisis-panel aria-label="Crise énergétique"><header><div><small>'+e(caption)+'</small><h2>Choc énergétique 2022</h2></div>'+
 (detail?"":button("view","Arbitrer dans Conduite",'data-v="ops"',"ghost"))+'</header>'+tiles+
 (detail&&base?'<p><b>Marge horaire actuelle : '+e(crisisEUR(base.marginCentsPerHour))+'</b> · Flux de caisse '+e(crisisEUR(base.operatingCashCentsPerHour))+' · Crypto estimée '+e(crisisEUR(base.cryptoCentsPerHour))+
  (q.activePolicy?' · Consigne jusqu’à '+e(caseMoment(q.policyEndsAtTick))+(q.policyHeld?" · suspendue ce pas pour préserver la desserte":""):"")+ '</p><div class=vd-crisis-options><div>'+rows[0]+'</div><div>'+rows.slice(1,4).join('')+'</div><div>'+rows[4]+'</div></div><p>Projections sur le pas courant (5 min), ramenées à une heure. Caisse, crypto produite et coût de remplacement des réserves sont distincts. Pas de recette garantie, ni de nouveau contrat. Actions valables une heure simulée.</p>'+
  '<details><summary>Réserves, contrat et indices sectoriels</summary><p>Batterie : '+e(crisisNumber(base.batteryNetDepletionMWhPerHour,3))+' MWh/h de prélèvement net. Gaz : '+e(crisisNumber(base.gasStockMWhThermalPerHour,3))+' MWh th./h. Fioul : '+e(crisisNumber(base.oilStockBarrelsPerHour,3))+' barils/h. Liaisons privées : '+e(crisisNumber(base.privateReceivedPowerMW,4))+' MW reçus. Ces flux restent régis par leurs raccordements et capacités.</p><p>'+
  (q.hedge?'Contrat actif : '+e(crisisNumber(q.hedge.powerMW))+' MW à '+e(crisisNumber(q.hedge.priceEURPerMWh))+' €/MWh (part utilisée : '+e(crisisNumber(base.fixedImportPowerMW))+' MW).':"Aucune couverture électrique active.")+'</p><ul>'+
  q.indices.map(i=>'<li>'+e(i.name)+' : '+e(crisisNumber(i.priceEURPerMWh))+' €/MWh'+(i.z?" · indice informatif":" · prix réglé au siège")+'</li>').join("")+'</ul></details>':"")+
 crisisChart(q.history??[])+activeControls+'</section>';
}
function crisisReview(btn,a){
 const q=snapshot?.ui?.energyCrisis,k=a.choice,scenario=q?.scenarios?.find(x=>(x.target??x.k)===k);
 const pending=marketPending();
 if(pending?.invalid){toast("La référence locale est illisible. Aucun ordre envoyé.");return;}
 if(pending&&pending.scope===snapshot?.game?.marketOrderScope){marketPendingModal(pending);return;}
 const start=["moderate","reference","severe"].includes(k);
 if(!q||!(start?q.canStart:scenario?.eligible))return;
 const token=start?q.startToken:scenario.token;
 modal('<div class=label>CONDUITE / ARBITRAGE</div><h2>'+e(crisisNames[k])+'</h2><p>'+
 (start?"Déclenche 28 jours simulés de tension gazière et électrique. Pas de débit à la signature.":
  "Variation au relevé : "+e(crisisSigned(scenario.deltaMarginCentsPerHour/100))+" €/h. Consigne limitée à une heure simulée, sans achat, ni dérogation aux priorités réseau.")+
 '</p><p>La confirmation doit correspondre au même relevé. Si l’horloge tourne vite, mets la partie en pause avant de confirmer.</p><div class=group>'+
 button("market-order-confirm",start?"Confirmer le scénario":"Confirmer la consigne",'data-k="'+(start?"crisisStart":"crisisApply")+'" data-choice="'+(start?k:scenario.k)+'" data-q="'+e(token)+'"',"primary")+
 button("close","Annuler","","ghost")+'</div>');
}
