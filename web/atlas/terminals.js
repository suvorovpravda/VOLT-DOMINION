// Dedicated in-world terminals, all using the same campaign ledger.
let arenaZone="FR", carbonTab="register";
const exchangeNames={FR:"France",BE:"Belgique","DE-LU":"Allemagne–Luxembourg",ES:"Espagne"};
function marketCurve(raw){
 const points=raw.filter(Number.isFinite);if(points.length<2)return "";
 const lo=Math.min(...points),hi=Math.max(...points), span=Math.max(.01,hi-lo);
 const coords=points.map((n,i)=>[8+i*284/(points.length-1),69-(n-lo)*56/span]);
 const line=coords.map(([x,y])=>x.toFixed(1)+","+y.toFixed(1)).join(" ");
 return `<svg viewBox="0 0 300 82" class=arena-trend aria-label="Courbe des prix précédents" role=img><path d="M8 13H292 M8 40H292 M8 69H292" class=arena-grid/><polygon points="8,72 ${line} 292,72" class=arena-fill/><polyline points="${line}" class=arena-path/><circle class=arena-last cx="292" cy="${coords.at(-1)[1]}" r="3"><title>${e(unit(points.at(-1),"€/MWh",2))}</title></circle></svg>`;
}
function arenaScreen(g,u){
 const book=u.markets??[], focus=book.find(b=>b.id===arenaZone)??book[0], home=book.find(b=>b.home);
 if(!focus)return card("Arène énergétique","<p>Cotation indisponible.</p>");
 const t=book.map(m=>`<tr class="${m.id===focus.id?"arena-active":""}"><th scope=row>${button("arena-zone",e(exchangeNames[m.id]??m.id),`data-k="${e(m.id)}" aria-pressed="${m.id===focus.id}"`,"ghost")}${m.home?'<span class=arena-home>Raccordé</span>':""}</th><td>${unit(m.price,"€/MWh",2)}</td><td class="${m.price-m.before>0?"quote-up":"quote-down"}">${unit(m.before==null?null:m.price-m.before,"€/MWh",2)}</td><td>${unit(home?m.price-home.price:null,"€/MWh",2)}</td></tr>`).join("");
 const rivals=(u.opponents??[]).map(r=>`<li><strong>${e(r.name)}</strong><span>${e(r.last)}</span></li>`).join("");
 return `<div class=arena-portal>
  <header class=arena-banner><div><div class=label>PLACE DE NÉGOCIATION / INTERCONNEXIONS</div><h2>Arène européenne</h2><p>Cotation de campagne par zone. Compare ton prix de livraison, les écarts régionaux et la capacité réelle de tes lignes.</p></div><div class=arena-tag><span>ZONE RACCORDÉE</span><strong>${e(exchangeNames[home?.id]??"—")}</strong></div></header>
  <div class=arena-columns><section class=card><div class=label>ÉLECTRICITÉ / MARCHÉ SPOT</div><h3>Cotation par zone</h3><div class=arena-tablewrap><table class=arena-table><thead><tr><th>Zone</th><th>Dernier prix</th><th>Variation sur 1 h</th><th>Écart à ta zone</th></tr></thead><tbody>${t}</tbody></table></div>
  <p class=meta>Archive de départ : ${e(g.archiveDate)} · Cotations simulées hors frais de ligne. Pour les publications externes, ouvre les Références réelles.</p></section>
  <section class=card><div class=label>${e(focus.id)} / 12 DERNIÈRES HEURES</div><h3>${e(exchangeNames[focus.id]??focus.id)}</h3><div class=arena-price>${unit(focus.price,"€/MWh",2)}</div>${marketCurve(focus.history??[])||"<p class=meta>Historique en cours de constitution.</p>"}<p class=meta>${focus.home?"Tu négocies sur cette zone. Les achats restent limités par ton interconnexion.":"Cette cotation sert de repère. Tu n’as pas accès à cette zone depuis tes installations actuelles."}</p>${button("view","Ouvrir les contrats",'data-v="powerdesk"',"primary")}</section></div>
  <div class=arena-columns><section class=card><div class=label>ACTIVITÉ DES OPÉRATEURS</div><h3>Concurrence</h3><ul class=arena-feed>${rivals||"<li>Aucun concurrent indépendant sur le marché régional.</li>"}</ul>${button("view","Voir les participations et OPA",'data-v="rivals"')}</section><section class=card><div class=label>EXPLOITATION</div><h3>Situation du réseau</h3>${row("Capacité d’import disponible",unit(u.interchange,"MW",1))}${row("Achat avec frais",unit(u.importPrice,"€/MWh",2))}${row("Vente régionale",unit(g.price,"€/MWh",2))}${button("view","Localiser les concurrents",'data-v="map"')}</section></div>
 </div>`;
}
function carbonRegistry(g,u){
 const c=u.carbon,next=30-Math.floor(g.t/288)%30;let body;
 if(carbonTab==="orders"){
  body=`<section class=carbon-sheet><h3>Ordres de transfert</h3><p>Un bloc de 500 quotas couvre 500 tonnes de CO₂. Les ordres concernent exclusivement le compte de l’exploitant.</p>${row("Cours de référence",unit(u.prices.co2,"€/t",2))}${row("Quotas cessibles",unit(Math.max(0,c.bank),"t",0))}<div class=group>${button("carbonBuy","Acheter 500 quotas","","primary")}${button("carbonSell","Céder 500 quotas",c.bank>=500?"":"disabled")}</div></section>`;
 }else if(carbonTab==="returns"){
  body=`<section class=carbon-sheet><h3>Déclaration et restitution</h3>${row("Solde à régulariser",unit(Math.max(0,-c.bank),"t",1))}${row("Émissions directes cumulées",unit(c.direct,"t",1))}${row("Émissions au rythme actuel",unit(u.directHourly,"t/h",2))}${row("Prochaine clôture",unit(next,"j",0))}${row("Dernière pénalité",money(c.lastPenalty))}<p>Les volumes non couverts à la clôture restent dus.</p></section>`;
 }else body=`<section class=carbon-sheet><h3>Compte de conformité</h3>${row("Couverture automatique",c.auto?"Active":"Inactive")}${row("Cours du quota",unit(u.prices.co2,"€/t",2))}${row("Achats automatiques au rythme actuel",money(u.allowanceHourly)+"/h")}${row("Dépense cumulée en quotas",money(c.expense))}<p>Les installations thermiques et les groupes des fermes autonomes entrent dans la déclaration.</p>${button("carbonAuto",c.auto?"Désactiver la couverture automatique":"Activer la couverture automatique","","primary")}</section>`;
 return marketOperatorNav("carbon")+geoBulletin(u)+(typeof vdMarketReadBrief==="function"?vdMarketReadBrief("carbon",2):"")+`<div class=carbon-portal><header class=carbon-head><div class=carbon-emblem aria-hidden=true>CO₂</div><div><div class=label>CHAMBRE DE COMPENSATION</div><h2>Autorité des émissions</h2><p>Suivi des émissions de campagne, achats de quotas et clôtures réglementaires.</p></div><div class=carbon-account><span>COMPTE EXPLOITANT</span><strong>${e(g.listing?.ticker??"GROUPE")}</strong></div></header>
 <nav class=carbon-nav aria-label="Sections du registre">${[["register","Registre"],["orders","Ordres de transfert"],["returns","Déclarations"]].map(([k,n])=>button("carbon-tab",n,`data-k="${k}" aria-pressed="${carbonTab===k}"`,carbonTab===k?"primary":"ghost")).join("")}</nav>
 <div class=carbon-metrics><div><span>Solde disponible</span><b>${unit(c.bank,"t",0)}</b></div><div><span>Prochaine clôture</span><b>${unit(next,"j",0)}</b></div><div><span>Statut</span><b>${c.bank<0?"Déficit à régulariser":"Compte à jour"}</b></div></div>${body}</div>`;
}
function consultBanner(q){
 return `<aside class=consult-rail><div><span class=label>AVIS INDÉPENDANT</span><b>${e(q.title)}</b></div>${button("consult","Commander un audit · "+money(q.fee),`data-k="${q.key}"`,"ghost")}</aside>`;
}
const vdAuditMandates={
 atlas:"Demande, accès au chantier et coût de raccordement.",project:"Budget des travaux, autorisations et réserve de trésorerie.",
 energy:"Prix d’import, couverture et capacité de ligne.",mining:"Coût du courant, disponibilité de la ferme et exposition au cours.",
 bank:"Liquidité, service de la dette et capacité à financer les projets.",equities:"Participations, valorisation et risques de rachat.",
 crypto:"Valeur réalisable, frais et exposition du portefeuille.",carbon:"Émissions, solde de quotas et engagement avant clôture.",
 tender:"Coût de livraison, continuité et capacité à tenir les contrats."
};
const vdAuditDate=t=>Number.isInteger(t)?"J"+(Math.floor((t+96)/288)+1)+" · "+String(Math.floor((t+96)%288/12)).padStart(2,"0")+":"+String(t%12*5).padStart(2,"0"):"Date non consignée";
const vdAuditPrice=n=>Number.isFinite(n)?unit(Math.round(n*1000),"€",0):"Non chiffré";
const vdAuditOptionEnabled=(r,o)=>Number.isSafeInteger(r.id)&&r.id>0&&o.enabled!==false&&!r.done?.some(x=>x.key===o.key)&&Number.isFinite(o.price)&&o.price>=0&&typeof o.token==="string"&&o.token.length>0;
function openAuditFix(report,key){
 const q=report?.options?.find(x=>x.key===key);
 if(!q||!vdAuditOptionEnabled(report,q))return;
 modal(`<section class=advisory-modal><div class=label>CABINET / AVANT MANDAT</div><h2>${e(q.label)}</h2>
 <p>${e(report.title)} · ${e(report.scope)}</p><div class=advisory-effect><b>Effet prévu</b><p>${e(q.description)}</p></div>
 <div class=advisory-cost><span>Montant débité à la confirmation</span><strong>${e(vdAuditPrice(q.price))}</strong></div>
 <p class=meta>Les honoraires du rapport restent distincts. Le prix et les conditions sont vérifiés de nouveau au moment de confirmer.</p>
 <div class=group>${button("audit-fix-confirm","Confirmer · "+e(vdAuditPrice(q.price)),`data-id="${report.id}" data-k="${e(q.key)}" data-token="${e(q.token)}"`,"primary")}${button("close","Ne rien engager","","ghost")}</div></section>`);
}
function vdAuditReport(r){
 const options=r.options??[], completed=r.done??[];
 const applied=key=>completed.some(x=>x.key===key);
 const optionCards=options.map(o=>{
  const link=o.price==null&&typeof o.view==="string"&&/^[a-zA-Z0-9-]+$/.test(o.view)&&o.enabled!==false&&!applied(o.key);
  const status=applied(o.key)?"Déjà appliquée":o.enabled===false?o.reason??"Indisponible":"";
  const action=link?button("view","Ouvrir le poste",`data-v="${e(o.view)}"`,"ghost"):
   vdAuditOptionEnabled(r,o)?button("audit-fix-review","Examiner et confirmer",`data-id="${r.id}" data-k="${e(o.key)}"`,"primary"):"";
  return `<article class=advisory-option><header><strong>${e(o.label)}</strong><span class=advisory-option-price>${e(link?"Sans débit":vdAuditPrice(o.price))}</span></header><p>${e(o.description??"")}</p>${status?`<small>${e(status)}</small>`:""}${action}</article>`;
 }).join("");
 const facts=(r.facts??[]).map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join("");
 const work=completed.length?`<section class=advisory-work><h4>Corrections appliquées</h4><ul>${completed.map(x=>`<li><strong>${e(x.label??options.find(o=>o.key===x.key)?.label??"Correctif exécuté")}</strong> · ${e(vdAuditDate(x.at))} · ${e(vdAuditPrice(x.price))}</li>`).join("")}</ul></section>`:"";
 return `<article class=advisory-report><header class=advisory-report-head><div><div class=label>RAPPORT ${Number.isSafeInteger(r.id)?"N° "+r.id:"D’ARCHIVE"} · ${e(vdAuditDate(r.at))}</div><h3>${e(r.title)}</h3><p>${e(r.scope??"Périmètre non consigné")}</p></div><div class=advisory-cost><span>Honoraires facturés</span><strong>${e(vdAuditPrice(r.fee))}</strong></div></header>
 ${facts?`<section><h4>Constats au moment de l’audit</h4><dl class=advisory-facts>${facts}</dl></section>`:""}
 <div class=advisory-reading><section><h4>Diagnostic</h4><p>${e(r.reading??"Diagnostic non consigné.")}</p></section><section><h4>Limites du rapport</h4><p>${e(r.limit??"Limites non consignées.")}</p></section></div>
 ${optionCards?`<section class=advisory-choices><h4>Mesures à examiner</h4><p class=meta>Les recommandations reposent sur les constats du rapport. Les prix et la disponibilité des mesures reflètent la situation actuelle.</p><div class=advisory-options>${optionCards}</div></section>`:""}${work}</article>`;
}
function advisoryScreen(g,u){
 const consulting=u.consulting??{}, reports=consulting.reports??[];
 const offers=(u.offers??[]).map(o=>{
  const short=Number.isFinite(g.cash)&&g.cash<o.fee;
  return `<article class=advisory-offer><div><h3>${e(o.label)}</h3><p>${e(vdAuditMandates[o.key]??"Analyse ciblée de la situation de ton groupe.")}</p></div><strong>${e(vdAuditPrice(o.fee))}</strong>${button("consult",short?"Trésorerie insuffisante":"Commander l’audit · "+e(vdAuditPrice(o.fee)),`data-k="${e(o.key)}"${short?" disabled":""}`,"ghost")}</article>`;
 }).join("");
 return `<section class=advisory-desk aria-labelledby=advisory-heading><header class=advisory-hero><div><div class=label>CABINET INDÉPENDANT / DOSSIERS DE CAMPAGNE</div><h2 id=advisory-heading>Conseil et audit</h2><p>Un diagnostic chiffré, puis des mesures à décider une par une. Commander un rapport n’engage aucune correction.</p></div><div class=advisory-cost><span>Honoraires d’audit cumulés</span><strong>${e(vdAuditPrice(consulting.total??0))}</strong></div></header>
 <div class=advisory-layout><section class=advisory-register aria-label="Rapports reçus"><h3>Rapports reçus</h3>${reports.length?reports.map(vdAuditReport).join(""):"<p class=advisory-empty>Aucun rapport. Choisis le mandat qui correspond à ta décision.</p>"}</section>
 <section class=advisory-mandates><h3>Commander un audit</h3><p class=meta>Les honoraires augmentent si tu multiplies les mandats sur une même période. Les actions correctives sont chiffrées séparément.</p>${offers||"<p>Aucun mandat disponible.</p>"}
 <section class=advisory-compliance><h3>Conformité et contrôles</h3><p>Les contrôles bancaires et leurs justificatifs se traitent dans l’espace Banque, pas auprès du cabinet.</p>${button("view","Ouvrir la Banque",'data-v="market"',"ghost")}</section></section></div></section>`;
}
