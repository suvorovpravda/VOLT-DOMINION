// All displayed readings are Worker projections. Turning a journal entry into
// an offer or recomputing its economics here would make the views disagree.
const competitionAmount=n=>unit(Number.isSafeInteger(n)?n/100:null,"€",2);
const competitionPower=n=>unit(Number.isFinite(n)?n:null,"MW",3);
const competitionPrice=n=>unit(Number.isFinite(n)?n:null,"€/MWh",2);
const competitionDelta=n=>Number.isFinite(n)?(n>0?"+":"")+competitionPrice(n):"—";
const competitionMoment=t=>Number.isSafeInteger(t)?e(caseMoment(t)):"Non relevée";
const competitionKinds={offshore:"Offshore","marché public":"Marché public",offre:"Proposition",partenariat:"Partenariat",rachat:"Rachat",price:"Prix",arrival:"Implantation",exit:"Retrait",operation:"Exploitation",offer:"Proposition",partnership:"Partenariat",buyout:"Rachat",crisis:"Crise",capacity:"Capacité",
 concession:"Concession",rival_bid:"Offre concurrente",lost:"Perte de position",acquired:"Acquisition",takeover:"Prise de contrôle"};
const competitionPositionStates={reserved:"Option réservée",pilot:"Pilote en service",building:"En chantier",construction:"En chantier",on:"En service",active:"En service",online:"En service",off:"À l’arrêt",stopped:"À l’arrêt",closed:"Terminée",exited:"Retirée",planned:"Projet",occupied:"Occupée",claimed:"Attribuée",licensed:"Autorisation accordée",buyout:"En négociation"};
const competitionLabel=(map,key,fallback)=>typeof key==="string"&&Object.hasOwn(map,key)?map[key]:typeof key==="string"&&/^[\p{L}\p{N}\s_-]{1,64}$/u.test(key)?key.replaceAll("_"," "):fallback;
const competitionOfferKind=k=>k==="buyout"?"Rachat":k==="partnership"?"Partenariat":"Proposition";
function competitionOfferStatus(o,t){
 if(Number.isSafeInteger(o.expires)&&Number.isSafeInteger(t)&&o.expires<=t)return "Offre expirée";
 if(!o.available)return o.reason??"Offre indisponible";
 if(!Number.isSafeInteger(o.expires)||!Number.isSafeInteger(t)||!Number.isSafeInteger(o.id)||o.id<=0||!Number.isSafeInteger(o.amountCents)||o.amountCents<0||typeof o.token!=="string"||!o.token)return "Données de l’offre incomplètes";
 if(o.kind!=="partnership"&&o.kind!=="buyout")return "Opération non reconnue";
 return "";
}
function competitionTable(caption,head,rows){
 return '<div class=mkt-scroll role=region tabindex=0 aria-label="'+e(caption)+'"><table class=mkt-table><thead><tr>'+
  head.map(x=>'<th scope=col>'+e(x)+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function competitionJournal(g,u,context="markets"){
 const d=u?.competition, mode=typeof context==="string"?context:context?.view;
 const isAtlas=mode==="atlas"||mode==="map";
 const title=isAtlas?"Concurrence · par secteur":"Journal de la concurrence";
 const header='<p class=label>'+(isAtlas?"ATLAS":"MARCHÉS")+' / VEILLE CONCURRENTIELLE</p><h2>'+title+'</h2>';
 const wrap=s=>'<section class="card vd-competition-journal" data-competition-journal="'+(isAtlas?"atlas":"markets")+'" aria-label="'+title+'">'+header+s+'</section>';
 if(!d)return wrap('<p role=status>Lecture du journal de concurrence…</p>');
 if(d.enabled===false)return wrap('<p>La concurrence dynamique est désactivée dans cette campagne. Aucun mouvement ni aucune offre ne sont annoncés ici.</p>');
 const tick=d.tick??g?.t, entries=Array.isArray(d.entries)?d.entries:[], zones=Array.isArray(d.zones)?d.zones:[],
  positions=Array.isArray(d.positions)?d.positions:[], offers=Array.isArray(d.offers)?d.offers:[];
 const entryRows=entries.map(x=>'<tr data-competition-event="'+e(x.id)+'"><th scope=row>'+e(x.headline??"Mouvement concurrentiel")+'</th>'+
  '<td>'+competitionMoment(x.at)+'</td><td>'+e(competitionLabel(competitionKinds,x.kind,"Événement"))+'</td><td>'+e(x.rivalName??"—")+'</td>'+
  '<td>'+e(x.place??x.site??"—")+'</td><td>'+competitionPower(x.powerMW)+'</td><td>'+competitionAmount(x.amountCents)+'</td>'+
  '<td>'+competitionDelta(x.deltaEURPerMWh)+'</td></tr>').join("");
 const zoneRows=zones.map(x=>'<tr data-competition-zone="'+e(x.z)+'"><th scope=row>'+e(x.place??"Secteur")+(x.settled?' <small class=meta>prix réglé</small>':' <small class=meta>indice local</small>')+
  '</th><td>'+competitionPower(x.activePowerMW)+'</td><td>'+competitionDelta(x.deltaEURPerMWh)+'</td><td>'+competitionPrice(x.priceEURPerMWh)+'</td></tr>').join("");
 const positionRows=positions.map(x=>'<tr><th scope=row>'+e(x.siteName??x.site??"Site")+'</th><td>'+e(x.rivalName??"—")+
  '</td><td>'+e(competitionLabel(competitionPositionStates,x.state,"Non renseigné"))+'</td><td>'+competitionPower(x.powerMW)+'</td>'+
  '<td>'+(Number.isSafeInteger(x.until)?competitionMoment(x.until):"Sans date indiquée")+'</td></tr>').join("");
 const files=offers.map(o=>{
  const refusal=competitionOfferStatus(o,tick);
  return '<article class=card data-competition-offer="'+e(o.id)+'"><p class=label>'+competitionOfferKind(o.kind)+'</p><h4>'+e(o.title??"Offre concurrentielle")+
   '</h4>'+row("Contrepartie",e(o.rivalName??"Non indiquée"))+row("Montant indiqué",competitionAmount(o.amountCents))+
   row("Échéance simulée",competitionMoment(o.expires))+(o.detail?'<p>'+e(o.detail)+'</p>':"")+
   (refusal?'<p class=meta>'+e(refusal)+'</p>':button("competition-offer-review","Examiner l’offre",'data-id="'+e(o.id)+'"', "ghost"))+'</article>';
 }).join("");
 const market= '<h3>Effets enregistrés par secteur</h3><p class=meta>Le prix du siège est appliqué au comptant. Les secteurs affichent un indice local, pas un prix d’exécution séparé.</p>'+
  (zoneRows?competitionTable("Effets de la concurrence par secteur",["Secteur","Puissance concurrente","Effet sur le prix","Prix ou indice local"],zoneRows):'<p>Aucun relevé sectoriel disponible.</p>');
 const camps='<details data-live-details="competition-positions-'+(isAtlas?"atlas":"markets")+'"><summary>Positions et implantations ('+positions.length+')</summary>'+
  (positionRows?competitionTable("Positions concurrentes",["Site","Exploitant","État","Puissance","Jusqu’au"],positionRows):'<p>Aucune position concurrente relevée.</p>')+'</details>';
 const log='<h3>Mouvements enregistrés</h3>'+
  (entryRows?competitionTable("Journal des mouvements concurrents",["Mouvement","Date simulée","Type","Concurrent","Secteur","Puissance","Montant","Effet prix"],entryRows):'<p>Aucun mouvement concurrent enregistré.</p>');
 return wrap('<p class=meta>Dernier relevé : '+competitionMoment(tick)+'. Les valeurs proviennent de la campagne.</p>'+market+camps+
  (isAtlas?log+'<h3>Offres et négociations</h3>'+(files||'<p>Aucune proposition reçue.</p>'):'<h3>Offres et négociations</h3>'+(files||'<p>Aucune proposition reçue.</p>')+log));
}
function competitionOfferReview(btn,a){
 if(busy||marketOrderBusy||btn.disabled)return;
 const pending=marketPending();
 if(pending?.invalid){toast("Référence locale indisponible. Aucun ordre envoyé.");return;}
 if(pending&&pending.scope===snapshot?.game?.marketOrderScope){marketPendingModal(pending);return;}
 const id=Number(a?.id), data=snapshot?.ui?.competition;
 if(!Number.isSafeInteger(id)||id<=0||!data||data.enabled===false){toast("Offre indisponible. Aucun ordre envoyé.");return;}
 const o=data.offers?.find(x=>x.id===id);
 if(!o){toast("L’offre n’est plus dans le dernier relevé. Aucun ordre envoyé.");return;}
 const reason=competitionOfferStatus(o,data.tick??snapshot?.game?.t);
 if(reason){toast(reason+". Aucun ordre envoyé.");return;}
 const intent=voltBeginDialogIntent(btn);
 voltUseDialogIntent(intent,()=>modal('<div class=modal-card><p class=label>MARCHÉS / '+competitionOfferKind(o.kind)+'</p>'+
  '<h2>'+e(o.title??"Offre concurrentielle")+'</h2>'+row("Contrepartie",e(o.rivalName??"Non indiquée"))+
  row("Montant débité si l’offre est acceptée",competitionAmount(o.amountCents))+row("Échéance simulée",competitionMoment(o.expires))+
  (o.detail?'<p>'+e(o.detail)+'</p>':"")+
  '<p>Aucun engagement avant confirmation. Le serveur vérifie que l’offre est toujours valable au moment de l’ordre.</p><div class=group>'+
  button("market-order-confirm",o.kind==="buyout"?"Confirmer le rachat":"Confirmer le partenariat",
   'data-k="competitionAccept" data-id="'+e(o.id)+'" data-q="'+e(o.token)+'"', "primary")+
  button("close","Annuler","","ghost")+'</div></div>'));
}
