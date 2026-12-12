// Presentation only: all physical values are the Worker projection for this tick.
const scadaMW=(x,n=6)=>Number.isFinite(x)?f(x,n)+" MW":"Non disponible";
const scadaLinkMW=x=>new Intl.NumberFormat("fr-FR",{minimumFractionDigits:3,maximumFractionDigits:3}).format(x)+" MW";
function scadaSectorPanel(g,u){
 const rows=(u.sectorTransport??[]).filter(q=>q.z!==0&&(q.capacityPowerMW>0||q.deficitPowerMW>0||q.curtailedPowerMW>0||q.chargePowerMW>0||q.dischargePowerMW>0));
 const zoneText=q=>q.z===0?"Siège · nœud réseau":q.capacityPowerMW===0?"Aucune capacité en service":q.netExportPowerMW>0?"Export vers le siège":q.netExportPowerMW<0?"Import depuis le siège":q.netExportPowerMW===0?"Pas de transit":"Sens non disponible";
 const limit=q=>q.z===0?"Sans liaison propre":Number.isFinite(q.capacityPowerMW)?"±"+scadaLinkMW(q.capacityPowerMW):"Non disponible";
 const flow=q=>q.z===0?"—":!Number.isFinite(q.netExportPowerMW)?"Non disponible":
  (q.netExportPowerMW>0?"+":q.netExportPowerMW<0?"−":"")+scadaLinkMW(Math.abs(q.netExportPowerMW));
 const detail=(x,field)=>'<td'+(Number.isFinite(x)?' data-mw="'+x+'"':'')+' data-scada-field="'+field+'">'+scadaMW(x)+'</td>';
 const hasHVDC=rows.some(q=>Number.isFinite(q.lossRate));
 const head=(u.sectorTransport??[]).find(q=>q.z===0);
 if(head)rows.unshift(head);
 return '<section id="vd-scada-sector" class="vd-scada-sector" data-scada-tick="'+e(g.t)+'" aria-labelledby="vd-scada-sector-title"><header><p class=label>Télémétrie · relevé serveur'+(g.clock?' · '+e(time(g.clock)):'')+'</p><h2 id="vd-scada-sector-title">Liaisons et bilan par secteur</h2><p>Le plafond s’applique dans les deux sens. Le flux net est positif vers le siège et négatif vers le secteur. Les réservations des batteries ne sont pas le flux net.</p></header>'+
 (rows.length?'<div class=vd-scada-scroll role=region tabindex="0" aria-label="Bilan électrique des secteurs"><table><thead><tr><th scope=col>Secteur</th><th scope=col>Plafond</th><th scope=col>Flux net signé</th>'+(hasHVDC?'<th scope=col>Pertes de transit</th>':'')+'<th scope=col>Déficit local</th><th scope=col>Écrêté sur place</th><th scope="col" class="vd-scada-storage-head"><span>Charge</span> <span>batterie</span></th><th scope="col" class="vd-scada-storage-head"><span>Décharge</span> <span>batterie</span></th></tr></thead><tbody>'+
 rows.map(q=>'<tr id="vd-scada-sector-'+q.z+'" data-scada-zone="'+q.z+'"><th scope=row><span class="vd-scada-zone-name">'+e(q.place??"Secteur")+'</span>'+(q.voltage==="hvdc"?'<small class="vd-scada-hvdc">Interconnexion HVDC</small>':'')+'</th><td data-scada-field="capacityPowerMW"'+(Number.isFinite(q.capacityPowerMW)?' data-mw="'+q.capacityPowerMW+'"':'')+'>'+limit(q)+'</td><td data-scada-field="netExportPowerMW"'+(q.z!==0&&Number.isFinite(q.netExportPowerMW)?' data-mw="'+q.netExportPowerMW+'"':'')+'><strong>'+flow(q)+'</strong><small>'+zoneText(q)+'</small></td>'+
 (hasHVDC?detail(Number.isFinite(q.lossRate)?q.lineLossPowerMW:null,"lineLossPowerMW"):"")+detail(q.deficitPowerMW,"deficitPowerMW")+detail(q.curtailedPowerMW,"curtailedPowerMW")+detail(q.chargePowerMW,"chargePowerMW")+detail(q.dischargePowerMW,"dischargePowerMW")+'</tr>').join("")+
 '</tbody></table></div><p class=meta>Déficit : demande non servie. Écrêtement : surplus ni évacué ni stocké. Toutes les valeurs de ce tableau sont des puissances, pas des énergies cumulées.</p>':
 '<p>Relevé sectoriel non disponible.</p>')+'</section>';
}
const scadaPanels={
 "plant/":["Parc et stockage","Sépare les ouvrages en production des batteries qui chargent, déchargent ou restent à l’arrêt.","ops","Lire le bilan par secteur"],
 "connections/":["Raccordements","Suis les chantiers de ligne et distingue leur capacité du transit réellement mesuré.","ops","Voir le synoptique"],
 "arena/market":["Interconnexions & prix","Ce poste compare des zones de marché. Le bilan des liaisons internes au groupe se lit dans le synoptique.","ops","Voir les liaisons internes"],
 "powerdesk/":["Contrats et puissance","Une puissance disponible n’est pas une livraison garantie. Vérifie les engagements et les seuils de desserte avant de signer.","ops","Vérifier la capacité et le déficit"],
 "fuels/depot":["Dépôts et livraisons","Un devis ne modifie pas le stock. Le reçu distingue le paiement, le transport et la livraison ou l’encaissement.","fuels/trace","Suivre l’énergie jusqu’à la caisse"],
 "fuels/h2":["Hydrogène","Suis le courant absorbé, les modules en service et la liaison physique vers le dépôt.","fuels/depot","Ouvrir dépôts et livraisons"],
 "fuels/trace":["Bilan énergie → caisse","Distingue le MW instantané, les MWh du pas et la variation d’exploitation en euros.","market/statement","Vérifier le relevé bancaire"]
};
function scadaBrief(v,k,g){
 const desk=scadaPanels[v+"/"+(k??"")];
 if(!desk)return "";
 const [title,note,link,label]=desk,[view,part]=link.split("/");
 return '<section class="vd-scada-brief"><div><p class=label>Conduite'+(g.clock?' · '+e(time(g.clock)):'')+'</p><h2>'+e(title)+'</h2><p>'+e(note)+'</p></div>'+
 button(part?"pc-part":"view",label,'data-v="'+view+'"'+(part?' data-k="'+part+'"':''),"ghost")+
 (v==="powerdesk"?button("pc-part","Devis de puissance des fermes",'data-v="mining" data-k="networks"',"ghost"):"")+'</section>';
}

function scadaCCGTPanel(u){
 const thermal=u.ccgtDispatch;
 return thermal?card("Cycles combinés gaz",row("Gaz · même référence",unit(thermal.gasEURPerMWhThermal,"€/MWh PCI",2))+
  row("Turbine simple · 41 %",unit(thermal.turbineEURPerMWh,"€/MWh électrique",2))+
  thermal.units.map(a=>row("CCGT #"+a.id+" · "+e(a.place),unit(a.outputMW,"MW",2)+" · "+(a.available?unit(a.costEURPerMWh,"€/MWh électrique",2)+" · 58 %":"Indisponible"))).join("")+
  (thermal.remaining?'<p class=meta>'+thermal.remaining+' autre(s) centrale(s) dans le parc.</p>':"")+
  '<p class=meta>Coût variable de production avec carbone et entretien variable ; hors budget de construction.</p>'+button("view","Voir le parc",'data-v="plant"',"ghost"),"Conduite / thermique"):"";
}
