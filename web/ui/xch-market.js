let xchSelectedFarm=null;
const xchEUR=c=>Number.isSafeInteger(c)?new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(c/100):"—";
const xchDisplay=a=>Number.isSafeInteger(a)?new Intl.NumberFormat("fr-FR",{maximumFractionDigits:8}).format(a/100000000)+" XCH":"—";
const xchInputDecimal=(text,decimals)=>{
 const raw=String(text??"").trim();
 if(raw===""&&decimals===2)return 0;
 if(!new RegExp("^[0-9]{1,9}(?:[.,][0-9]{1,"+decimals+"})?$").test(raw))return null;
 const [whole,part=""]=raw.split(/[.,]/);
 const result=Number(whole)*10**decimals+Number(part.padEnd(decimals,"0"));
 return Number.isSafeInteger(result)?result:null;
};
function xchMarketScreen(g,u){
 const market=u.xchMarket,book=market?.book;
 if(!book)return '<p role=status>Chargement du marché XCH…</p>';
 const farm=market.farms.find(f=>f.farmId===xchSelectedFarm)??market.farms[0], active=farm?.farmId;
 const title='<header class=vd-xch-head><div><p class=label>MARCHÉS / XCH–EUR</p><h2>Marché Chia</h2><p>Carnet simulé · seules les ventes de ta production sont exécutables.</p></div><div class=vd-xch-course><small>Cours de référence</small><strong>'+e(xchEUR(book.referencePriceCents))+'</strong><small>'+e(caseMoment(book.tick))+'</small></div></header>';
 const level=(rows,label)=>'<table class=mkt-table><caption>'+label+'</caption><thead><tr><th scope=col>Cours / XCH</th><th scope=col>Volume</th></tr></thead><tbody>'+
  (rows.length?rows.map(q=>'<tr><td>'+e(xchEUR(q.priceCents))+'</td><td>'+e(xchDisplay(q.xchAtoms))+'</td></tr>').join(""):'<tr><td colspan=2>Aucune profondeur restante à ce relevé.</td></tr>')+'</tbody></table>';
 const depth='<section class=card aria-labelledby=xch-book-title><div class=label>PROFONDEUR DU MARCHÉ</div><h3 id=xch-book-title>Carnet XCH–EUR</h3><div class=vd-xch-book>'+level(book.bids,"Achats · tu peux y vendre")+level(book.asks,"Ventes · indicatives")+'</div><p class=meta>Exécution intégrale ou refus. Frais '+e(String(book.feeBps/100))+' %, arrondis au centime supérieur.</p></section>';
 const trades=market.sales.length?'<table class=mkt-table><thead><tr><th scope=col>Ferme</th><th scope=col>Quantité</th><th scope=col>Net encaissé</th><th scope=col>Type / relevé</th><th scope=col>Reçu</th></tr></thead><tbody>'+
  market.sales.map(q=>'<tr><td>nº '+q.farmId+'</td><td>'+e(xchDisplay(q.xchAtoms))+'</td><td>'+e(xchEUR(q.amountCents))+'</td><td>'+(q.kind==="scheduled"?"Programmée":"Directe")+' · '+e(caseMoment(q.tick))+'</td><td>'+
  button("xch-receipt","Ouvrir",'data-ref="'+e(q.ref)+'"',"ghost")+'</td></tr>').join("")+'</tbody></table>':"<p>Aucune vente XCH enregistrée sur ce carnet.</p>";
 const history='<section class=card><h3>Cours simulé · dernières 24 heures</h3>'+vdMarketPlot(market.history.map(q=>q.priceCents/100),"€",n=>f(n,2))+'</section>'+
  '<section class=card><h3>Reçus XCH</h3><div class=mkt-scroll role=region tabindex=0 aria-label="Reçus XCH">'+trades+'</div></section>';
 const farmButtons=market.farms.map(q=>button("xch-farm","nº "+q.farmId+" · "+e(q.siteName),'data-id="'+q.farmId+'" aria-pressed="'+String(active===q.farmId)+'"',active===q.farmId?"primary":"ghost")).join("");
 const selected=farm?'<section class=card aria-labelledby=xch-order-title><div class=label>FERME Nº '+farm.farmId+' · '+e(farm.siteName)+'</div><h3 id=xch-order-title>Ticket de vente</h3>'+
  row("Solde disponible",e(xchDisplay(farm.balanceXchAtoms)))+row("Pool · en attente",e(xchDisplay(farm.pendingXchAtoms)))+
  '<div id=vd-xch-ticket data-farm="'+farm.farmId+'"><label>Quantité ou plafond (XCH)<input name=xch-quantity type=text inputmode=decimal autocomplete=off placeholder="Ex. 0,10"></label><label>Cours limite (€/XCH) · facultatif<input name=xch-limit type=text inputmode=decimal autocomplete=off placeholder="Au marché"></label>'+
  '<div class=group>'+button("xch-quote","Voir le devis","","primary")+button("xch-plan-review","Programmer à la clôture du pool","","ghost")+'</div></div><p class=meta>Les XCH en attente ne partent jamais dans un ordre. La quantité programmée est un plafond par clôture.</p>'+
  '<section class=vd-xch-plan><h4>Vente programmée</h4><p>'+(farm.schedule?farm.schedule.legacyAll?"Active · ancienne consigne, dans la limite du carnet.":"Active · "+e(xchDisplay(farm.schedule.xchAtoms))+(farm.schedule.limitPriceCents?" · minimum "+e(xchEUR(farm.schedule.limitPriceCents))+"/XCH":" · au marché"):"Désactivée · conservation des XCH.")+'</p>'+
  (farm.lastDaily?'<small>Dernier essai : '+e(caseMoment(farm.lastDaily.tick))+' · '+e(farm.lastDaily.status==="completed"?"encaissé":farm.lastDaily.reason??"non exécuté")+'</small>':"")+
  (farm.schedule?button("xch-plan-off","Désactiver",'data-id="'+farm.farmId+'"',"ghost"):"")+'</section></section>':
  '<section class=card><h3>Aucune ferme Chia</h3><p>Installe une ferme pour vendre ses XCH. Le carnet reste consultable.</p>'+button("pc-part","Ouvrir Farming Chia",'data-v="mining" data-k="chia"',"primary")+'</section>';
 return '<section class=vd-xch-market>'+title+(farmButtons?'<div class="group vd-xch-farms" aria-label="Choisir une ferme à négocier">'+farmButtons+'</div>':"")+'<div class=vd-xch-columns><div class=stack>'+depth+history+'</div><section class=stack>'+selected+'</section></div></section>';
}
const xchTicket=()=>{
 const el=$("vd-xch-ticket");
 if(!el)return null;
 const id=Number(el.dataset.farm),xchAtoms=xchInputDecimal(el.querySelector("[name=xch-quantity]")?.value,8),limitPriceCents=xchInputDecimal(el.querySelector("[name=xch-limit]")?.value,2);
 if(!(xchAtoms>0)||limitPriceCents===null){toast("Indique une quantité XCH positive et, si besoin, un cours limite à deux décimales.");return null;}
 return {id,xchAtoms,limitPriceCents};
};
async function xchQuoteUi(btn){
 if(busy||marketOrderBusy||btn.disabled)return;
 const p=marketPending();
 if(p?.invalid){toast("Référence locale indisponible. Aucun ordre envoyé.");return;}
 if(p&&p.scope===snapshot?.game?.marketOrderScope){marketPendingModal(p);return;}
 const ticket=xchTicket();if(!ticket)return;
 const intent=voltBeginDialogIntent(btn);
 btn.disabled=true;
 try{
  const r=await api("/api/play",{op:"xchQuote",view:"xchmarket",quote:ticket}),q=r?.ui?.xchQuote;
  if(!voltDialogIsCurrent(intent))return;
  if(!q?.ok){toast(q?.reason??r?.error??"Devis XCH indisponible.");return;}
  modal('<div class=label>MARCHÉS / DEVIS XCH</div><h2>Vendre les XCH · ferme nº '+ticket.id+'</h2>'+
   row("Quantité",e(xchDisplay(q.xchAtoms)))+row("Produit brut",e(xchEUR(q.grossCents)))+row("Frais",e(xchEUR(q.feeCents)))+row("Net à encaisser",e(xchEUR(q.amountCents)))+
   '<ul>'+q.fills.map(x=>'<li>'+e(xchDisplay(x.xchAtoms)+" à "+xchEUR(x.priceCents)+" / XCH")+'</li>').join("")+'</ul><p>Le devis est valable sur ce relevé et ce carnet. Aucun débit de XCH avant confirmation.</p>'+
   button("market-order-confirm","Confirmer la vente",'data-k="xchSell" data-id="'+ticket.id+'" data-atoms="'+q.xchAtoms+'" data-limit="'+ticket.limitPriceCents+'" data-q="'+e(q.token)+'"',"primary")+button("close","Annuler","","ghost"));
 }catch{if(voltDialogIsCurrent(intent))toast("Le carnet n’a pas répondu. Aucun ordre envoyé.");}
 finally{if(btn.isConnected)btn.disabled=false;}
}
function xchDetail(ref,u){
 const q=u?.xchMarket?.sales.find(x=>x.ref===ref);if(!q)return;
 modal('<div class=label>MARCHÉS / REÇU SERVEUR</div><h2>Vente XCH · ferme nº '+q.farmId+'</h2>'+
  row("Référence",e(q.ref))+row("Heure simulée",e(caseMoment(q.tick)))+row("Quantité vendue",e(xchDisplay(q.xchAtoms)))+
  row("Brut",e(xchEUR(q.grossCents)))+row("Frais",e(xchEUR(q.feeCents)))+row("Net encaissé",e(xchEUR(q.amountCents)))+button("close","Fermer","","ghost"));
}
