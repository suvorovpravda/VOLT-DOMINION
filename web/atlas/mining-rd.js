const mineRdStages={
 prototype:"Prototype en fabrication",ready:"Prototype livré",testing:"Essais en cours",passed:"Essais concluants",optimizing:"Optimisation en cours",optimizationFailed:"Prototype perdu",failed:"Essais non concluants",installed:"Adaptation installée"
};
const mineRdStepIndex={prototype:1,ready:2,testing:2,passed:3,optimizing:3,optimizationFailed:3,failed:3,installed:5};
const mineRdCanClose=p=>p?.canClose??["failed","passed"].includes(p?.stage);
const mineRdFee=n=>Number.isFinite(n)?money(n):"—";
const mineRdHours=n=>Number.isFinite(n)?unit(n,"h simulées",1):"—";
const mineRdId=n=>/^[1-9]\d{0,14}$/.test(String(n??""))&&Number.isSafeInteger(Number(n))?Number(n):null;
const mineRdModel=(w,l)=>w.machines?.find(m=>m.id===l.machine)?.label??l.machine??"Modèle non renseigné";
function mineRdArt(){
 return '<svg class=mine-rd-silicon viewBox="0 0 270 175" aria-hidden=true fill=none stroke=currentColor stroke-width="2" stroke-linecap=round stroke-linejoin=round><path d="m90 25 95 0 44 62-44 62H90L46 87z"/><path opacity=".55" d="m109 50 58 0 27 37-27 37h-58L82 87zM46 87H20m209 0h23M90 25 73 8m112 17 17-17M90 149l-16 17m111-17 16 17"/><path d="M111 76h52v25h-52zM124 61v15m24-15v15m-24 25v14m24-14v14"/><circle cx="46" cy="87" r="4"/><circle cx="229" cy="87" r="4"/></svg>';
}
function mineRdTrack(stage){
 const idx=mineRdStepIndex[stage]??0;
 return `<ol class=mine-rd-steps aria-label="Étapes du développement">${["Partenariat","Prototype","Essais","Validation","Installation"].map((name,i)=>`<li${i<idx?' class="is-past"':i===idx?' aria-current="step"':""}><b>0${i+1}</b> ${name}</li>`).join("")}</ol>`;
}
function mineRdButton(kind,id,k,label,disabled=false,style="ghost"){
 return button("mine-rd-review",e(label),`type="button" data-kind="${kind}" data-id="${id}"${k?` data-k="${e(k)}"`:""}${disabled?" disabled":""}`,style);
}
function mineRdFacts(items){
 return `<dl class=mine-rd-facts>${items.map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join("")}</dl>`;
}
function mineRdOffer(l,o,busy){
 return `<article class=mine-rd-offer><p class=mine-rd-kicker>${o.replacement?"NOUVELLE ÉTUDE · REMPLACEMENT":"DEVIS CONSTRUCTEUR"}</p><h4>${e(o.label)}</h4>
 <div><strong class=mine-rd-offer-price>${e(mineRdFee(o.cost))}</strong>${mineRdFacts([["Fabrication du prototype",mineRdHours(o.hours)],["Portée","Ce lot uniquement"]])}<p>Le prix des essais et de l’installation n’est pas compris. Après validation et pose : gain durable, avec 60 jours d’exclusivité à la première production réussie.</p></div>
 ${mineRdButton("fleetRdStart",l.id,o.key,o.replacement?"Examiner la nouvelle étude":"Examiner le partenariat",Boolean(busy||l.reason||!o.affordable),"primary")}
 </article>`;
}
function mineRdTest(l,q){
 return `<article class=mine-rd-offer><p class=mine-rd-kicker>BANC D’ESSAI / DEVIS</p><h4>${e(q.label)}</h4><div><strong class=mine-rd-offer-price>${e(mineRdFee(q.cost))}</strong>${mineRdFacts([["Durée du banc",mineRdHours(q.hours)],["Risque d’échec",unit(q.risk,"%",1)]])}<p>Les frais engagés ne sont pas remboursés si les essais échouent.</p></div>
 ${mineRdButton("fleetRdTest",l.id,q.key,"Examiner l’essai",!q.affordable,"primary")}</article>`;
}
function mineRdPerformance(result){
 if(!result)return "";
 const fmt=x=>!Number.isFinite(x)?"—":`${x>=1?"+":"−"}${unit(Math.abs(x-1)*100,"%",1)}`;
 return `<div class=mine-rd-stats>${[["Puissance absorbée",result.powerFactor],["Débit de calcul",result.hashFactor],["Sensibilité à la chaleur",result.heatFactor]].map(([label,n])=>`<div><span>${e(label)}</span><strong>${e(fmt(n))}</strong></div>`).join("")}</div>`;
}
function mineRdAdvantage(g,a,compact=false){
 if(!a)return "";
 const status={planned:"Si tu installes puis redémarres le lot",pending:"Commence quand le lot produit après le démarrage manuel",active:"Exclusivité active · reste "+(a.until>g.t?remain(a.until,g.t):"—"),expired:"Exclusivité terminée · le gain permanent reste actif"}[a.state];
 const pct=n=>!Number.isFinite(n)?"—":`${n>=1?"+":"−"}${unit(Math.abs(n-1)*100,"%",1)}`;
 const facts=(x)=>[["Puissance nécessaire",pct(x.power)],["Débit de calcul",pct(x.hash)],["Énergie par unité de calcul",pct(x.efficiency)],["Puissance économisée",unit(x.kwSaved,"kW",1)]];
 return `<section class="mine-rd-result" aria-label="Avantage constructeur"><strong>${a.days} jours d’exclusivité constructeur</strong><p>${e(status??"")}</p>
 <p class=meta>Comparaison avec le même lot sans prototype, au même profil et à ${a.temp} °C. Ce n’est pas une marge garantie.</p>
 ${a.state!=="expired"?`<h4>Pendant l’exclusivité</h4>${mineRdFacts(facts(a.exclusive))}`:""}
 ${!compact||a.state==="expired"?`<h4>Après l’exclusivité</h4>${mineRdFacts(facts(a.permanent))}`:""}</section>`;
}
function mineRdOptimizationDeltas(result,target){
 if(!result||!target)return [];
 const fmt=x=>`${x>1?"+":"−"}${unit(Math.abs(x-1)*100,"%",1)}`;
 return [["powerFactor","Puissance absorbée"],["hashFactor","Débit de calcul"],["heatFactor","Sensibilité à la chaleur"]]
  .filter(([k])=>result[k]>0&&Math.abs(target[k]-result[k])>1e-6).map(([k,label])=>[label,fmt(target[k]/result[k])]);
}
const mineRdObjective=(p,q)=>q?.label??(q?.custom||/^t[0-3]{3}$/.test(q?.key??"")?"Réglage personnalisé":Number.isFinite(q?.percent)?("−"+q.percent+" % "+(p.mode==="cooling"?"de sensibilité à la chaleur":"de puissance absorbée")):"");
const mineRdBreakdown=q=>(q?.lines??[]).map(x=>[x.label,mineRdFee(x.cost)]);
function mineRdServiceCatalog(l,p){
 const rows=p.optimization?.services??[];if(!rows.length)return "";
 return '<h4>Catalogue des services constructeur</h4><p>Choisis une prestation, pas un cumul. Le prix de la pose reste séparé.</p><div class=mine-rd-offers>'+
 rows.map(q=>`<article class=mine-rd-offer><h4>${e(q.label)}</h4><p>${e(q.description)}</p>
 ${mineRdFacts([["Prix du service",mineRdFee(q.cost)],...mineRdBreakdown(q),["Installation non comprise",mineRdFee(p.installCost)],["Délai",mineRdHours(q.hours)],["Risque d’échec",unit(q.risk,"%",1)],...mineRdOptimizationDeltas(p.result,q.target)])}
 ${mineRdButton("fleetRdOptimize",l.id,q.key,"Examiner ce service",!q.affordable||q.fits===false,"ghost")}
 ${q.fits===false?'<p class=mine-rd-locked>Capacité du site insuffisante.</p>':q.affordable?"":'<p class=mine-rd-locked>Trésorerie insuffisante.</p>'}</article>`).join("")+'</div>';
}
const mineRdBenchAxes=[["Débit de calcul","Pousser le débit tend à augmenter les watts et la chaleur."],["Économie d’électricité","Réduire les watts peut ralentir le calcul."],["Tenue à chaud","Améliorer le refroidissement peut demander davantage de puissance aux auxiliaires."]];
function mineRdBenchOpen(w,id,k="t000"){
 const l=w?.research?.lots?.find(x=>x.id===mineRdId(id)), p=l?.project;
 if(!p?.optimization?.bench||p.stage!=="passed"){toast("Le banc s’ouvre après des essais concluants.");return;}
 const values=/^t[0-3]{3}$/.test(k)?k.slice(1):"000";
 modal(`<section id=mine-rd-bench data-id="${l.id}"><p class=label>LABORATOIRE / BANC D’ESSAI</p><h2>Réglage constructeur · Lot ${l.id}</h2>
 <p>${e(l.vendor)} · ${e(mineRdModel(w,l))}. Les pourcentages des curseurs sont des objectifs d’effort. Le tableau donne l’effet combiné estimé par rapport au prototype validé, si l’essai réussit.</p>
 <div class=mine-rd-sliders>${mineRdBenchAxes.map(([label,desc],i)=>`<label><b>${e(label)}</b><output id="mine-rd-level-${i}">${values[i]*5} %</output><input data-rd-axis="${i}" type=range value="${values[i]}" min=0 max=3 step=1 aria-label="${e(label)}" aria-valuetext="${values[i]*5} %"><small>${e(desc)}</small></label>`).join("")}</div>
 <div id="mine-rd-bench-results" class=mine-rd-result aria-live="polite"></div>
 <div class=group>${mineRdButton("fleetRdOptimize",l.id,null,"Examiner ce devis",true,"primary")}${button("close","Quitter sans commander",'type="button"',"ghost")}</div></section>`);
 mineRdBenchUpdate(w);
}
function mineRdBenchUpdate(w){
 const host=$("mine-rd-bench");if(!host)return;
 const p=w?.research?.lots?.find(x=>x.id===mineRdId(host.dataset.id))?.project;
 const inputs=Array.from(host.querySelectorAll("[data-rd-axis]")),k="t"+inputs.map(input=>input.value).join("");
 for(const input of inputs){const val=Number(input.value)*5+" %";$("mine-rd-level-"+input.dataset.rdAxis).textContent=val;input.setAttribute("aria-valuetext",val);}
 const q=p?.optimization?.bench?.[k], next=host.querySelector('[data-kind="fleetRdOptimize"]');
 next.disabled=!q?.affordable||q.fits===false;next.dataset.k=k;
 $("mine-rd-bench-results").innerHTML=q?mineRdFacts([["Prix de l’essai",mineRdFee(q.cost)],...mineRdBreakdown(q),["Installation non comprise",mineRdFee(p.installCost)],["Délai",mineRdHours(q.hours)],["Risque d’échec",unit(q.risk,"%",1)],...mineRdOptimizationDeltas(p.result,q.target)])+(q.fits===false?"<p class=mine-rd-locked>Ce réglage dépasserait la puissance autorisée du site.</p>":q.affordable?"":"<p class=mine-rd-locked>Trésorerie insuffisante pour cet essai.</p>"):'<p>'+e(p?.stage==="passed"?"Bouge un curseur pour obtenir une estimation. Aucun débit.":"Ce dossier a changé. Rouvre le banc depuis le laboratoire.")+'</p>';
}
function mineRdOptimizationChoices(l,p){
 const q=p.optimization;
 return `<div class=mine-rd-result><strong>Pousser l’optimisation</strong><p>Les effets sont comparés au prototype validé. Un seul essai supplémentaire par dossier. Une option protégée conserve le prototype en cas d’échec ; les autres l’engagent. Les machines en service ne changent pas.</p>
 ${q.bench?button("mine-rd-bench-open","Ouvrir le banc à curseurs",`type="button" data-id="${l.id}"`,"primary"):""}
 ${mineRdServiceCatalog(l,p)}<details class=mine-rd-result data-live-details="mine-rd-legacy-${l.id}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("mine-rd-legacy-"+l.id)?" open":""}><summary>Réglages classiques · 3 niveaux</summary>
 <div class=mine-rd-offers>${(q.options??[q]).map(x=>`<article class=mine-rd-offer><h4>${e(mineRdObjective(p,x))}</h4>
 ${mineRdFacts([["Coût supplémentaire",mineRdFee(x.cost)],["Délai",mineRdHours(x.hours)],["Risque de perdre le prototype",unit(x.risk,"%",1)],...mineRdOptimizationDeltas(p.result,x.target).filter(([label])=>label!==(p.mode==="cooling"?"Sensibilité à la chaleur":"Puissance absorbée")).map(([label,value])=>[label+" si réussite",value])])}
 ${mineRdButton("fleetRdOptimize",l.id,x.key,"Examiner l’optimisation",!x.affordable,"ghost")}${x.affordable?"":"<p class=mine-rd-locked>Trésorerie insuffisante.</p>"}</article>`).join("")}</div></details></div>`;
}
function mineRdLot(g,w,l,busy){
 const p=l.project, title=`Lot ${l.id} · ${mineRdModel(w,l)}`;
 const metadata=`${e(l.vendor??"Constructeur")} · ${unit(l.rigs,"machines",0)} · ${l.paused?"Lot à l’arrêt":"Lot en exploitation"}`;
 const inactive=l.reason?`<p class=mine-rd-locked>${e(l.reason)}</p>`:"";
 const history=l.last?`<p class=meta>Dernier dossier clôturé : ${e(l.last.label)} · ${e(mineRdFee(l.last.spent))} engagés sans installation.</p>`:"";
 if(!p){
  const offers=l.offers??[], content=offers.length?`<div class=mine-rd-offers>${offers.map(o=>mineRdOffer(l,o,busy)).join("")}</div>`:"<p>Aucun devis n’est disponible pour ce lot.</p>";
  return `<details class=mine-rd-project data-live-details="mine-rd-${l.id}"${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("mine-rd-"+l.id)?" open":""}><summary><strong>${e(title)}</strong></summary><p>${metadata}</p>${inactive}${history}${l.marketUse?`<p>${l.marketUse.expired?"Licence concurrente expirée.":l.marketUse.until!=null?"Licence constructeur active · reste "+e(remain(l.marketUse.until,g.t)):"Adaptation achetée au rival, en service sur ce lot."}</p>`:""}${busy&&offers.length?"<p>Un dossier est déjà en cours. Termine-le avant d’en ouvrir un autre.</p>":""}${content}</details>`;
 }
 const stage=p.stage, spending=mineRdFee(p.spent??p.cost);
 const target=p.optimizationChoice?["Objectif d’optimisation",mineRdObjective(p,p.optimizationChoice)]:null;
 let controls="", block="";
 if(stage==="prototype"||stage==="testing"||stage==="optimizing"){
  block=`<p>${stage==="prototype"?"Le constructeur fabrique le prototype. Les machines du lot ne sont pas modifiées.":stage==="optimizing"?"Le constructeur retravaille le prototype validé. Le matériel de base reste inchangé ; l’installation n’est pas disponible pendant l’essai.":"Les données du banc sont en cours de vérification. Aucun gain de production n’est appliqué au lot."}</p>${stage==="prototype"?"<p>Après des essais réussis, la pose et la remise en route, le lot pourra profiter de 60 jours d’exclusivité. Les gains seront chiffrés après les essais.</p>":""}${p.at>g.t?mineRdFacts([["Temps restant",remain(p.at,g.t)]]):"<p>Échéance atteinte. Le résultat sera disponible à la prochaine relève du serveur.</p>"}`;
 }else if(stage==="ready"){
  block=`<p>Le prototype est livré. Sélectionne un protocole d’essai avant de pouvoir valider l’adaptation.</p>${inactive}<div class=mine-rd-offers>${(p.tests??[]).map(x=>mineRdTest(l,x)).join("")}</div>`;
 }else if(stage==="passed"){
  block=`<div class=mine-rd-result><strong>${p.protectedFallback?"Prototype conservé par la copie de secours":p.optimized?"Optimisation validée":"Prototype validé"}</strong><p>${p.protectedFallback?"Le nouvel essai a échoué et n’a apporté aucun gain. Les frais restent engagés. ":""}Les réglages du lot ne changent pas tant que tu n’as pas commandé l’installation.</p>${mineRdPerformance(p.result)}</div>${mineRdAdvantage(g,p.advantage)}<p>Installation : ${e(mineRdFee(p.installCost))}. Elle s’effectue uniquement sur un lot à l’arrêt.${p.replacement?" Elle remplace l’adaptation actuelle, sans cumul.":""}</p>`;
  if(!p.installable)block+=inactive||(p.installFits===false?"<p class=mine-rd-locked>Le site n’a plus la capacité électrique nécessaire pour cette adaptation.</p>":!l.paused?"<p class=mine-rd-locked>Mets le lot à l’arrêt dans l’atelier pour installer l’adaptation.</p>":"<p class=mine-rd-locked>Vérifie la trésorerie disponible avant d’engager l’installation.</p>");
  controls=mineRdButton("fleetRdInstall",l.id,null,"Examiner l’installation",!p.installable,"primary");
  if(!l.paused&&!inactive)controls+=button("mine-open-room","Ouvrir le lot nº "+l.id+" pour le mettre en pause",`type="button" data-id="${l.id}"`,"ghost");
  if(p.optimization)block+=mineRdOptimizationChoices(l,p);
 }else if(stage==="optimizationFailed"){
  block=`<div class="mine-rd-result is-inconclusive"><strong>Optimisation échouée</strong><p>Le prototype validé est perdu. Les dépenses ne sont pas remboursées, mais le lot conserve ${p.replacement?"l’adaptation actuellement installée":"ses performances de départ"}. Aucune nouvelle tentative n’est disponible pour ce dossier.</p></div>`;
 }else if(stage==="failed"){
  block=`<div class="mine-rd-result is-inconclusive"><strong>Prototype non validé</strong><p>Le lot garde ses réglages actuels. Les sommes déjà engagées ne sont pas restituées.</p></div>`;
  if(p.retry){
   block+=mineRdFacts([["Reprise proposée",mineRdFee(p.retry.cost)],["Délai",mineRdHours(p.retry.hours)],...(Number.isFinite(p.retry.risk)?[["Risque d’échec de la reprise",unit(p.retry.risk,"%",1)]]:[])]);
   controls+=mineRdButton("fleetRdRetry",l.id,null,"Examiner le devis de reprise",!p.retry.affordable,"primary");
  }
 }else if(stage==="installed"){
  block=`<div class=mine-rd-result><strong>Adaptation installée sur ce lot</strong><p>Les effets restent attachés aux machines testées. Si tu changes de modèle, compare un nouveau lot : l’adaptation ne se transfère pas.</p>${mineRdPerformance(p.result)}</div>${mineRdAdvantage(g,l.advantage)}`;
  controls=(l.paused?button("mine-rd-resume","Reprendre le lot nº "+l.id,`type="button" data-id="${l.id}"`,"primary"):"")
   +button("mine-open-room","Ouvrir la salle du lot",`type="button" data-id="${l.id}"`,"ghost")
   +button("mine-rd-replacement","Comparer d’autres modèles",`type="button" data-id="${l.id}"`,"ghost");
  if(l.offers?.length)block+=`<h4>Commander une nouvelle étude</h4><p>Une seule nouvelle étude est possible sur ce lot. Ton adaptation reste en service pendant l’étude. Si tu installes le nouveau résultat, il remplace l’ancien sans cumuler les effets.</p><div class=mine-rd-offers>${l.offers.map(q=>mineRdOffer(l,q,busy)).join("")}</div>`;
  else if(l.replacementUsed)block+='<p class=meta>L’unique étude de remplacement de ce lot a déjà été engagée.</p>';
  else if(l.reason)block+=inactive;
  block+=history;
 }
 if(p.replacement&&stage!=="installed"&&l.installed)block+=`<div class=mine-rd-result><strong>Adaptation actuelle conservée</strong>${mineRdPerformance(l.installed)}<p>Clôturer ou échouer n’enlève pas ce réglage.</p></div>`;
 if(mineRdCanClose(p))controls+=mineRdButton("fleetRdClose",l.id,null,stage==="passed"?"Clôturer sans installer":"Clôturer ce dossier");
 return `<article class=mine-rd-project><div class=mine-rd-project-head><div><p class=mine-rd-kicker>${e(p.label??"Accord constructeur")}</p><h3>${e(title)}</h3></div><span class=mine-rd-stage>${e(mineRdStages[stage]??"Dossier enregistré")}</span></div><p>${metadata}</p>${mineRdTrack(stage)}${mineRdFacts([["Dépenses engagées",spending],...(target?[target]:[])])}${block}${controls?`<div class=group>${controls}</div>`:""}</article>`;
}
function mineRivalResearchPanel(g,r){
 if(!r.market)return "";
 const stage={testing:"Prototype en développement",failed:"Essais non concluants",commissioning:"Essais réussis · mise en service à venir",exclusive:"Exclusivité du rival",public:"Adaptation disponible",withdrawn:"Offres retirées"};
 return `<section class=mine-rd-result aria-label="Prototypes des concurrents"><h3>Prototypes des concurrents</h3><p>Le fabricant ne peut proposer le résultat qu’après 60 jours simulés de protection à compter de la mise en service réussie.</p>
 ${r.market.programs.length?"":"<p>Aucun projet constructeur concurrent annoncé pour l’instant.</p>"}
 ${r.market.programs.map(p=>`<article class=mine-rd-offer><h4>${e(p.name)} · ${e(p.machine)}</h4><p>${e(p.vendor+" · "+p.mode)}</p><strong>${e(stage[p.stage]??"")}</strong>
 ${p.stage==="exclusive"?`<p>Ouverture des offres dans ${e(remain(p.releaseAt,g.t))}.</p>`:""}
 ${p.stage==="public"?`<p>L’entreprise qui a développé le prototype peut continuer à l’utiliser. Il faut un lot acheté, du même modèle et à l’arrêt pour l’adapter.</p>
 ${p.offers.map(q=>button("mine-market-rd-review",(q.key==="purchase"?"Acheter au rival":"Licence constructeur 30 j")+" · Lot "+q.lot+" · "+money(q.cost),`type="button" data-id="${q.lot}" data-k="${q.key}" data-q="${e(q.token)}" ${q.affordable?"":"disabled"}`,"ghost")).join("")}
 ${!p.offers.length&&p.compatible.length?p.compatible.filter(l=>!l.paused).map(l=>button("mine-open-room","Ouvrir le lot "+l.id+" pour l’arrêter",`type="button" data-id="${l.id}"`,"ghost")).join(""):""}
 ${!p.compatible.length?"<p>Aucun lot compatible dans ton parc.</p>":""}`:""}</article>`).join("")}</section>`;
}
function mineMarketRdReview(g,w,a){
 const q=w?.research?.market?.programs.flatMap(p=>p.offers).find(x=>x.token===a.q&&x.key===a.k&&x.lot===Number(a.id));
 if(!q?.affordable){toast("Offre d’adaptation indisponible.");return;}
 modal(`<p class=label>ACCORD FABRICANT / LOT ${q.lot}</p><h2>${q.key==="purchase"?"Acheter l’adaptation au rival":"Prendre une licence de 30 jours"}</h2>${mineRdFacts([["À payer maintenant",money(q.cost)],["Droit d’utilisation",q.days?unit(q.days,"jours simulés",0):"Permanent pour ce lot"]])}
 <p>Remplace l’adaptation éventuellement installée. Pas de cumul ni de bonus d’exclusivité. Redémarrage manuel. ${q.days?"Le gain disparaît à l’expiration de la licence.":""}</p>
 ${button("mine-market-rd-confirm","Confirmer · "+money(q.cost),`type="button" data-id="${q.lot}" data-k="${q.key}" data-q="${e(q.token)}"`,"primary")}${button("close","Annuler",'type="button"',"ghost")}`);
}
function mineResearchPanel(g,w){
 const r=w?.research;
 if(!r)return "";
 const rows=(r.lots??[]).filter(l=>mineRdId(l.id)!==null), active=rows.filter(l=>l.project), available=rows.filter(l=>!l.project);
 return `<section class=mine-rd id=mine-research aria-labelledby=mine-research-title><header class=mine-rd-hero><div><p class=mine-rd-kicker>ATELIER / PARTENARIATS CONSTRUCTEURS</p><h2 id=mine-research-title>Laboratoire matériel</h2><p>Développe une adaptation pour un lot précis. Chaque fabricant gère ses propres dossiers. Le prototype, les essais et l’installation sont facturés séparément ; aucun gain n’est garanti avant validation.</p></div>${mineRdArt()}</header>
 ${active.length?"":mineRdTrack(null)}${mineRivalResearchPanel(g,r)}
 <div class=mine-rd-layout><section><h3>Dossiers et lots</h3>${active.map(l=>mineRdLot(g,w,l,false)).join("")}${available.map(l=>mineRdLot(g,w,l,false)).join("")}${!rows.length?"<p>Aucun lot ne figure dans le registre. Consulte ton parc et le marché du matériel pour lancer un premier lot.</p>":""}</section>
 <section class=mine-rd-aside><p class=mine-rd-kicker>AVANT DE SIGNER</p><h3>Trois dépenses distinctes</h3><p><b>Prototype :</b> le fabricant développe l’adaptation pour un lot identifié.</p><p><b>Essais :</b> compare le coût, le délai et le risque d’échec de chaque protocole.</p><p><b>Option après validation :</b> un essai supplémentaire peut améliorer le prototype ou le rendre inutilisable.</p><p><b>Installation :</b> après validation, arrête le lot et confirme séparément la mise en place. Les autres lots ne changent pas.</p></section></div></section>`;
}
function mineRdTerms(w,a){
 const id=mineRdId(a?.id), r=w?.research, lot=r?.lots?.find(x=>x.id===id), p=lot?.project, type=a?.kind;
 if(!lot)return null;
 if(type==="fleetRdStart"){
  const q=lot.offers?.find(x=>x.key===a.k);
  if(p&&p.stage!=="installed"||lot.reason||!q?.affordable||!q.token)return null;
  return {lot,type,option:q.key,token:q.token,title:q.label,cost:q.cost,hours:q.hours,body:q.replacement?"L’adaptation actuellement en service est conservée pendant la nouvelle étude et si celle-ci échoue. En cas d’installation, le prototype remplace l’ancien réglage ; les gains ne se cumulent pas. Essais et installation facturés séparément.":"Le prototype ne modifie pas encore les machines. Les essais et l’installation sont facturés séparément."};
 }
 if(type==="fleetRdTest"){
  const q=p?.tests?.find(x=>x.key===a.k);
  if(p?.stage!=="ready"||!q?.affordable||!q.token)return null;
  return {lot,type,option:q.key,token:q.token,title:q.label,cost:q.cost,hours:q.hours,risk:q.risk,body:"Le résultat n’est pas garanti. En cas d’échec, les frais engagés ne sont pas restitués."};
 }
 if(type==="fleetRdOptimize"&&p?.stage==="passed"){
  const q=a.k?(Object.hasOwn(p.optimization?.bench??{},a.k)?p.optimization.bench[a.k]:[...(p.optimization?.options??[]),...(p.optimization?.services??[])].find(x=>x.key===a.k)):p.optimization;
  if(!q?.affordable||q.fits===false||!q.token)return null;
  return {lot,type,option:a.k?q.key:undefined,token:q.token,title:q.label??"Pousser l’optimisation du prototype",cost:q.cost,hours:q.hours,risk:q.risk,lines:q.lines,installCost:p.installCost,objective:mineRdObjective(p,q),gains:mineRdOptimizationDeltas(p.result,q.target),body:q.protected?"Si l’essai échoue, tu gardes le prototype déjà validé, sans gain supplémentaire. Les frais restent engagés. Aucun redémarrage ni installation automatique.":"Cette tentative est unique. Si elle échoue, le prototype déjà validé est perdu, les frais restent engagés et tes machines actuelles ne changent pas. Même en cas de réussite, l’installation reste manuelle et facturée séparément."};
 }
 if(type==="fleetRdInstall"&&p?.stage==="passed"&&p.installable&&p.installToken){
  return {lot,type,token:p.installToken,title:"Installation de l’adaptation",cost:p.installCost,body:p.replacement?"La nouvelle adaptation remplace l’ancienne : les effets ne se cumulent pas. L’installation ne redémarre pas les machines.":"La modification validée sera appliquée à ce lot seulement. L’installation ne redémarre pas les machines."};
 }
 if(type==="fleetRdRetry"&&p?.stage==="failed"&&p.retry?.affordable&&p.retry.token){
  return {lot,type,token:p.retry.token,title:"Reprise du développement",cost:p.retry.cost,hours:p.retry.hours,risk:p.retry.risk,body:"Un nouveau prototype sera préparé. Les dépenses précédentes restent acquises au constructeur."};
 }
 if(type==="fleetRdClose"&&mineRdCanClose(p)){
  return {lot,type,title:"Clôturer le dossier",body:"Les réglages du lot restent inchangés. Les frais déjà payés ne sont pas restitués."};
 }
 return null;
}
function mineResearchAction(g,w,a){
 const q=mineRdTerms(w,a);
 if(!q||q.token!==(a.quote||undefined)){
  if(typeof toast==="function")toast("Ce devis ou ce dossier a changé. Ouvre-le de nouveau.");
  return null;
 }
 return {type:q.type,id:q.lot.id,...(q.option?{k:q.option}:{}),...(q.token?{quote:q.token}:{})};
}
function mineResearchReview(g,w,a){
 const q=mineRdTerms(w,a);
 if(!q){if(typeof toast==="function")toast("Cette option n’est pas disponible pour ce lot.");return false;}
 const data=`type="button" data-kind="${q.type}" data-id="${q.lot.id}"${q.option?` data-k="${e(q.option)}"`:""}${q.token?` data-quote="${e(q.token)}"`:""}`;
 const facts=[["Lot concerné",String(q.lot.id)]];
 if(q.objective)facts.push(["Objectif supplémentaire",q.objective]);
 if(q.cost!=null)facts.push(["Débit immédiat",mineRdFee(q.cost)]);
 facts.push(...mineRdBreakdown(q));
 if(q.installCost!=null)facts.push(["Installation non comprise",mineRdFee(q.installCost)]);
 if(q.hours!=null)facts.push(["Délai annoncé",mineRdHours(q.hours)]);
 if(q.risk!=null)facts.push(["Risque d’échec",unit(q.risk,"%",1)]);
 for(const [label,value] of q.gains??[])facts.push([label+" · cible si réussite",value]);
 modal(`<p class=label>LABORATOIRE / CONFIRMATION</p><h2>${e(q.title)}</h2>${mineRdFacts(facts)}<p>${e(q.body)}</p><div class=group>${button("mine-rd-confirm",q.cost!=null?"Confirmer · "+e(mineRdFee(q.cost)):"Confirmer la clôture",data,"primary")}${button("close","Annuler",'type="button"',"ghost")}</div>`);
 return true;
}
