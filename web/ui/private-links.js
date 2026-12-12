// Read model shared by Conduite, Raccordements and the Atlas.  Energy values
// come from the same Worker projection; the map draws no estimated route.
const privateLinkMW=(n)=>unit(n,"MW",4);
const privateLinkReading=n=>n>0&&n<.001?unit(n*1e6,"W",3):privateLinkMW(n);
const privateLinkKey=(key)=>/^(?:plant|offshore|group|chia|battery|h2):[a-z0-9-]+$/.test(key??"");
const privateLinkName=(x)=>x.sourceName+" → "+x.targetName;
const privateLinkState=(x,t)=>x.readyAt>t?"En construction":!x.active?"Hors service":
 Number.isFinite(x.sentMW)?x.sentMW>0?"En transfert":"Disponible · aucun transfert":"Débit non relevé";
const privateLinkLoss=(n)=>unit(Number.isFinite(n)?n*100:null,"%",2);
const privateLinkCost=(n)=>unit(Number.isSafeInteger(n)?n/100:null,"€",2);
function privateLinkStats(x){
 return row("Distance indicative",unit(x.distanceKm,"km",2))+
  row("Plafond à l’envoi",privateLinkMW(x.capacityMW))+
  row("Pertes au barème du câble",privateLinkLoss(x.lossRate))+
  row("Montant du chantier",privateLinkCost(x.amountCents))+
  row("Disponibilité prévue",Number.isSafeInteger(x.readyAt)?e(caseMoment(x.readyAt)):"Non disponible")+
  row("Dernier relevé · envoyé",privateLinkReading(x.sentMW))+
  row("Dernier relevé · reçu",privateLinkReading(x.receivedMW))+
  row("Dernier relevé · perdu",privateLinkReading(x.lossMW));
}
function privateLinkTable(links,t){
 if(!links.length)return '<p>Aucune ligne privée commandée.</p>';
 return '<div class=mkt-scroll role=region tabindex=0 aria-label="Débits des lignes privées"><table class=mkt-table><thead><tr>'+
  '<th scope=col>Ligne privée</th><th scope=col>État</th><th scope=col>Plafond</th><th scope=col>Envoyé</th><th scope=col>Reçu</th><th scope=col>Pertes</th></tr></thead><tbody>'+
  links.map(x=>'<tr><th scope=row>'+e(privateLinkName(x))+'</th><td>'+e(privateLinkState(x,t))+'</td><td>'+privateLinkMW(x.capacityMW)+
   '</td><td>'+privateLinkReading(x.sentMW)+'</td><td>'+privateLinkReading(x.receivedMW)+'</td><td>'+privateLinkReading(x.lossMW)+'</td></tr>').join("")+'</tbody></table></div>';
}
function privateLinksDesk(g,u){
 const d=u?.privateLinks;
 if(!d)return '<p role=status>Lecture des lignes privées…</p>';
 const t=d.tick??g.t, links=d.links??[], sources=(d.sources??[]).filter(x=>privateLinkKey(x.key)), targets=(d.targets??[]).filter(x=>privateLinkKey(x.key));
 const opts=list=>list.map(x=>'<option value="'+e(x.key)+'">'+e(x.name)+'</option>').join("");
 const available=sources.length&&targets.length;
 const quote=available?'<div class=vd-lot4-form><label>Source dédiée<select id=vd-private-link-source>'+opts(sources)+'</select></label>'+
  '<label>Consommateur ou stockage<select id=vd-private-link-target>'+opts(targets)+'</select></label>'+
  '<label>Plafond à l’envoi (MW)<input id=vd-private-link-capacity type=number min=0.001 max=20 step=0.001 value=0.50 inputmode=decimal></label></div>'+
  button("private-link-quote","Calculer le devis", "", "primary"):
  '<p>Le devis demande une source et une cible éligibles. '+(!sources.length?'Aucune source sélectionnable. ':'')+(!targets.length?'Aucune ferme Chia, batterie ou installation hydrogène sélectionnable.':'')+'</p>';
 const files=links.map(x=>'<details data-live-details="private-link-'+e(x.id)+'"><summary>'+e(privateLinkName(x))+' · '+e(privateLinkState(x,t))+'</summary>'+privateLinkStats(x)+'</details>').join("");
 return '<section class="card vd-private-links" id=vd-private-links aria-labelledby=vd-private-links-title><p class=label>CONDUITE / RACCORDEMENTS</p>'+
  '<h2 id=vd-private-links-title>Lignes privées</h2><p>Une ligne dessert une cible précise. Son plafond n’est pas une puissance garantie : il faut de la production, une demande à la cible et une ligne disponible. La puissance reçue est nette des pertes. La liaison n’enlève pas d’électricité aux clients du réseau public. Une ferme déjà entièrement servie au même pas ne consomme pas une seconde fois.</p>'+
  '<p class=meta>Dernier pas simulé : '+(Number.isSafeInteger(t)?e(caseMoment(t)):"Non disponible")+'</p>'+
  privateLinkTable(links,t)+files+'<h3>Étudier une liaison</h3><p>Le devis ne débite rien. Le coût et l’échéance sont affichés avant la commande.</p>'+quote+'</section>';
}
function privateLinkGeo(value){
 return Array.isArray(value)&&value.length===2&&value.every(Number.isFinite)&&Math.abs(value[0])<=180&&Math.abs(value[1])<=90;
}
function privateLinkSchematic(links,t){
 const shown=links.filter(x=>privateLinkGeo(x.sourceGeo)&&privateLinkGeo(x.targetGeo));
 if(!shown.length)return '';
 const lons=shown.flatMap(x=>[x.sourceGeo[0],x.targetGeo[0]]),lats=shown.flatMap(x=>[x.sourceGeo[1],x.targetGeo[1]]);
 const xmin=Math.min(...lons),xmax=Math.max(...lons),ymin=Math.min(...lats),ymax=Math.max(...lats);
 const lonCenter=(xmin+xmax)/2,latCenter=(ymin+ymax)/2,cos=Math.max(.1,Math.cos(latCenter*Math.PI/180));
 const scale=Math.min(540/Math.max(.04,(xmax-xmin)*cos),155/Math.max(.04,ymax-ymin));
 const xy=p=>[320+(p[0]-lonCenter)*cos*scale,105-(p[1]-latCenter)*scale];
 const line=shown.map((x,i)=>{
  const [sx,sy]=xy(x.sourceGeo),[tx,ty]=xy(x.targetGeo),coincident=Math.hypot(tx-sx,ty-sy)<1;
  const enabled=x.readyAt<=t&&x.active, color=enabled?'#0476b1':'#855526', title=(i+1)+". "+privateLinkName(x)+" · "+privateLinkState(x,t);
  const path=coincident?'M'+sx+' '+sy+' c 28 -28 28 28 0 0':'M'+sx+' '+sy+' L'+tx+' '+ty;
  return '<g><title>'+e(title)+'</title><path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="3"'+(enabled?'':' stroke-dasharray="5 4"')+'/>'+
   '<circle cx="'+sx+'" cy="'+sy+'" r="5" fill="#fff" stroke="'+color+'" stroke-width="3"/><rect x="'+(tx-4)+'" y="'+(ty-4)+'" width="8" height="8" fill="'+color+'"/>'+
   '<text x="'+((sx+tx)/2+8)+'" y="'+((sy+ty)/2-8)+'" fill="#182332" font-size="14" font-weight="bold">'+(i+1)+'</text></g>';
 }).join("");
 return '<figure><svg role=img aria-label="Schéma géographique des lignes privées : cercle à la source, carré à la cible, pointillés pour un lien indisponible" viewBox="0 0 640 210" width="100%" style="display:block;max-height:240px"><rect width="640" height="210" rx="8" fill="#eef4f8"/>'+line+'</svg>'+
  '<figcaption>Repères schématiques, pas un trajet de chantier. Cercle : source. Carré : cible. Les numéros renvoient aux fiches.</figcaption></figure>';
}
function privateLinksAtlas(g,u){
 const d=u?.privateLinks, links=d?.links??[];
 if(!d)return "";
 const t=d.tick??g.t, shown=links.filter(x=>privateLinkGeo(x.sourceGeo)&&privateLinkGeo(x.targetGeo));
 const items=links.map(x=>{
  const index=shown.indexOf(x);
  return '<details data-live-details="atlas-private-link-'+e(x.id)+'"><summary>'+(index>=0?(index+1)+". ":"")+
   e(privateLinkName(x))+' · '+e(privateLinkState(x,t))+'</summary>'+privateLinkStats(x)+
   (index<0?'<p>Coordonnées non disponibles pour ce repère.</p>':'')+'</details>';
 }).join("");
 return '<section class=card id=vd-atlas-private-links aria-labelledby=vd-atlas-private-links-title><p class=label>ATLAS / RÉSEAU PRIVÉ</p>'+
  '<h2 id=vd-atlas-private-links-title>Liaisons privées de la campagne</h2>'+privateLinkSchematic(links,t)+
  (items||'<p>Aucune ligne privée commandée.</p>')+
  button("view","Ouvrir Raccordements",'data-v="connections"', "ghost")+'</section>';
}
async function privateLinkQuoteUi(btn,a){
 if(busy||marketOrderBusy||btn.disabled)return;
 const pending=marketPending();
 if(pending?.invalid){toast("Référence locale indisponible. Aucun ordre envoyé.");return;}
 if(pending&&pending.scope===snapshot?.game?.marketOrderScope){marketPendingModal(pending);return;}
 const get=()=>({sourceKey:$("vd-private-link-source")?.value,targetKey:$("vd-private-link-target")?.value,
  capacityMW:Number($("vd-private-link-capacity")?.value)});
 const request=get();
 if(!privateLinkKey(request.sourceKey)||!privateLinkKey(request.targetKey)||!Number.isFinite(request.capacityMW)||request.capacityMW<=0){
  toast("Choisis une source, une cible et une puissance supérieure à zéro.");return;
 }
 const intent=voltBeginDialogIntent(btn);btn.disabled=true;
 try{
  const r=await api("/api/play",{op:"privateLinkQuote",view:"connections",quote:request});
  if(!voltDialogIsCurrent(intent))return;
  const q=r?.ui?.privateLinkQuote;
  if(!q?.ok){toast(q?.reason??r?.error??"Devis indisponible. Aucun ordre envoyé.");return;}
  const now=get();
  if(now.sourceKey!==request.sourceKey||now.targetKey!==request.targetKey||now.capacityMW!==request.capacityMW){toast("La sélection a changé. Recalcule le devis.");return;}
  if(q.sourceKey!==request.sourceKey||q.targetKey!==request.targetKey||!Number.isFinite(q.capacityMW)||typeof q.token!=="string"||!q.token){
   toast("Le devis ne correspond pas à la liaison choisie. Aucun ordre envoyé.");return;
  }
  const d=snapshot?.ui?.privateLinks;
  const name=(key,list)=>list?.find(x=>x.key===key)?.name??key;
  const label=name(q.sourceKey,d?.sources)+" → "+name(q.targetKey,d?.targets);
  modal('<p class=label>RACCORDEMENTS / DEVIS DE LIGNE PRIVÉE</p><h2>'+e(label)+'</h2>'+
   row("Distance indicative",unit(q.distanceKm,"km",2))+row("Plafond à l’envoi",privateLinkMW(q.capacityMW))+
   row("Pertes de la liaison",privateLinkLoss(q.lossRate))+row("Montant débité à la confirmation",privateLinkCost(q.amountCents))+
   row("Disponibilité prévue",Number.isSafeInteger(q.readyAt)?e(caseMoment(q.readyAt)):"Non disponible")+
   '<p>La confirmation lance le chantier. Elle ne garantit ni un débit permanent ni un raccordement public.</p>'+
   button("market-order-confirm","Confirmer la construction",'data-k="privateLinkBuild" data-source-key="'+e(q.sourceKey)+
    '" data-target-key="'+e(q.targetKey)+'" data-capacity="'+e(q.capacityMW)+'" data-q="'+e(q.token)+'"', "primary")+
   button("close","Annuler","","ghost"));
 }catch{if(voltDialogIsCurrent(intent))toast("Calcul du devis interrompu. Aucun ordre envoyé.");}
 finally{if(btn.isConnected)btn.disabled=false;}
}
