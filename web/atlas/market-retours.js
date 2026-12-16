let vdEquityFocus=0;
let vdCryptoFocus="";
function vdMarketsFocus(kind,key){
 if(kind==="stock"&&/^(?:0|[1-9]\d?)$/.test(key)){vdEquityFocus=Number(key);return true;}
 if(kind==="coin"&&/^[A-Z]{2,5}$/.test(key)){vdCryptoFocus=key;return true;}
 return false;
}
const vdMoveTone=value=>value>0?"quote-up":value<0?"quote-down":"mkt-flat";
const vdSigned=(value,formatter)=>value==null?"—":(value>0?"+":"")+formatter(value);
const vdStockHour=t=>"J"+(Math.floor((t+96)/288)+1)+" · "+String(Math.floor((t+96)%288/12)).padStart(2,"0")+":00";
function vdMarketPlot(points,currency,format=f){
 const values=points.map(p=>p.px??p).filter(Number.isFinite);
 if(values.length<2)return "<p class=mkt-wait>Deux cotations au minimum pour tracer la courbe.</p>";
 const bottom=Math.min(...values),top=Math.max(...values),span=Math.max(.00000001,top-bottom);
 const xy=values.map((v,i)=>[8+304*i/(values.length-1),76-58*(v-bottom)/span]);
 const path=xy.map(p=>p.map(n=>n.toFixed(2)).join(",")).join(" "), last=xy.at(-1);
 return `<div class=mkt-plot><div class=mkt-axis><span>${e(format(top))} ${e(currency)}</span><span>${e(format(bottom))} ${e(currency)}</span></div><svg viewBox="0 0 320 84" role="img" aria-label="Historique des cotations"><path d="M8 18H312 M8 47H312 M8 76H312" class="mkt-gridline"/><polygon points="8,80 ${path} 312,80" class="mkt-area"/><polyline points="${path}" class="mkt-line"/><path d="M${last[0]} 11V80" class=mkt-crosshair/><circle cx="${last[0]}" cy="${last[1]}" r="3.6" class="mkt-dot"><title>Dernier cours : ${e(format(values.at(-1)))} ${e(currency)}</title></circle></svg></div>`;
}
function vdMarketReadBrief(key,level=3){
 if(typeof uiVisibleShell!=="function"||!uiVisibleShell())return "";
 const a={
  energy:["Cotations · Énergie","Le produit coté fixe l’unité. Paiement, livraison et encaissement sont des états distincts."],
  equity:["Cotations · Actions","Les cours s’affichent en euros par action. Tes ordres directs passent au cours du moteur au moment de l’exécution."],
  crypto:["Cotations · Crypto","Le cours de référence n’est pas le cours d’exécution. Le ticket confirmé est lié au jeton du serveur."],
  carbon:["Registre · CO₂","Le cours de référence s’exprime en €/t. Tes ordres directs passent aux conditions du moteur au moment de l’exécution."]
 }[key];
 return a?'<section class="tile mkt-read-brief" aria-label="'+e(a[0])+'"><h'+level+'>'+e(a[0])+'</h'+level+'>'+'<p>'+e(a[1])+'</p></section>':"";
}
function vdMarketHeader(k,label,title,caption,chip,amount){
 return `<header class="mkt-head mkt-head--${k}"><span class=mkt-banner-id aria-hidden=true>${({equity:"01",crypto:"02",energy:"03",contracts:"04",reference:"05"})[k]??"VD"}</span><div><div class=label>${label}</div><h2>${title}</h2><p>${caption}</p></div><div class=mkt-board-chip><small>${chip}</small><strong>${amount}</strong></div></header>`+vdMarketReadBrief(k);
}
const vdValuationParts={
 cash:["Trésorerie","Ouvrir le relevé bancaire",'data-v="market" data-k="statement"'],
 debt:["Dettes et factures dues","Examiner les financements",'data-v="market" data-k="credit"'],
 installations:["Installations et immobilier","Examiner les installations",'data-v="plant"'],
 crypto:["Cryptos détenues","Ouvrir le portefeuille crypto",'data-v="mining" data-k="wallet"'],
 shares:["Participations et filiales","Ouvrir la Bourse des sociétés",'data-v="rivals"'],
 other:["Autres actifs financiers","Ouvrir le relevé bancaire",'data-v="market" data-k="statement"'],
 rounding:["Écart d’arrondi"]
};
const vdRecoveryActions={
 cash:["Compare les recettes et les frais récurrents. Réduire une dépense améliore la valeur nette quand la charge est réellement évitée.","Ouvrir le relevé bancaire",'data-v="market" data-k="statement"'],
 debt:["Vérifie les impayés et compare le coût total des prêts avant de refinancer. Rembourser du capital baisse la dette et la caisse à la fois ; l’économie vient des intérêts évités, frais déduits.","Examiner les financements",'data-v="market" data-k="credit"'],
 installations:["Compare le coût restant et les recettes attendues avant de finir un chantier. Retrouver des ventes grâce à un raccordement ou une remise en service améliore la valeur seulement si la marge couvre les coûts.","Examiner les installations",'data-v="plant"'],
 crypto:["Compare la baisse des cours au résultat du minage. Vendre rend des euros disponibles, mais remplace un actif déjà compté dans la valeur ; les frais peuvent la réduire.","Ouvrir le portefeuille crypto",'data-v="mining" data-k="wallet"'],
 shares:["Regarde quelles participations ont perdu de la valeur avant de négocier. Céder réduit ton exposition, mais ne récupère pas la perte déjà subie.","Ouvrir la Bourse des sociétés",'data-v="rivals"'],
 other:["Vérifie les placements et sommes immobilisées. Récupérer une somme déjà comptée aide la trésorerie, pas nécessairement la valeur nette.","Ouvrir le relevé bancaire",'data-v="market" data-k="statement"']
};
function vdValuationDecisions(issuer,low,amount){
 const target=issuer.recovery;
 const targetLabel=target?.referenceAt==null?"Redevenir positif":"Objectif pour sortir du blocage lié à la valorisation";
 const goal=target?row(targetLabel,amount(target.target))+row("Valeur nette à regagner",vdSigned(target.gap,amount))+
  '<p class=meta>'+(target.referenceAt!=null?'Calcul au relevé de référence affiché. La cible peut bouger quand la fenêtre de 7 jours avance. ':'')+
  'Atteindre cette cible ne garantit pas un prêt : impayés, plafond et cryptos libres restent vérifiés.</p>':"";
 const priority=low&&vdRecoveryActions[low[0]]?low[0]:null;
 const next=priority?[priority,...(priority==="cash"?["debt"]:["cash"])]:["cash","installations"];
 const actions=next.map((key,i)=>{
  const [text,action,route]=vdRecoveryActions[key];
  return '<p><strong>'+e((i===0&&priority?"À examiner en premier : ":"")+vdValuationParts[key][0])+'.</strong> '+e(text)+'<br>'+
   button("workspace-target",action,route,"ghost")+'</p>';
 }).join("");
 return '<section class=vd-valuation-decisions aria-label="Décisions pour remonter la valeur"><h4>Comment remonter la barre</h4>'+goal+
  (priority?"":'<p class=meta>Aucune baisse par poste n’est identifiée ici. Ces pistes servent à vérifier, pas à expliquer l’écart passé.</p>')+actions+
  '<p class=meta>Emprunter fait monter la caisse et la dette du même montant avant frais : ce n’est pas un gain de valeur.</p></section>';
}
function vdIssuerExplanation(issuer){
 if(!issuer)return "";
 const amount=n=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:1}).format(n)+" k€";
 const stamp=t=>Number.isSafeInteger(t)?caseMoment(t):"date non consignée";
 const ref=issuer.reference, compared=Number.isFinite(ref?.value)&&Number.isFinite(issuer.delta);
 let explanation=issuer.signal==="négative"?"Nouveau prêt bloqué : la valeur nette est nulle ou négative.":
  issuer.signal==="baisse"?"Nouveau prêt bloqué : la baisse atteint ou dépasse 10 %.":
  issuer.signal==="historique"?"Pas encore de relevé de référence. La variation ne peut pas être calculée.":
  issuer.signal==="hausse"?"Plafond entreprise relevé à 18 %. Le montant dépend aussi des cryptos libres et des autres conditions bancaires.":
  "Plafond entreprise normal (12 %). Le montant dépend aussi des cryptos libres et des autres conditions bancaires.";
 const current=row("Valeur nette actuelle · "+stamp(issuer.at),amount(issuer.value));
 const comparison=compared?row("Valeur au relevé de référence · "+stamp(ref.at),amount(ref.value))+
  row("Écart de valeur · environ 7 jours",vdSigned(issuer.delta,amount)+" · "+vdSigned(issuer.change7,n=>unit(n,"%",2))):"";
 const entries=Object.entries(issuer.changes??{}).filter(([k,n])=>Object.hasOwn(vdValuationParts,k)&&Number.isFinite(n)).sort((a,b)=>a[1]-b[1]);
 const low=entries.find(([k,n])=>k!=="rounding"&&n<0);
 const high=entries.findLast(([k,n])=>k!=="rounding"&&n>0);
 const why=(pair,title)=>{
  if(!pair)return "";
  const [key,n]=pair,[label,action,route]=vdValuationParts[key];
  return '<p><strong>'+title+' : '+e(label)+' ('+e(vdSigned(n,amount))+').</strong> '+
   button("workspace-target",action,route,"ghost")+'</p>';
 };
 const guide=why(low,"Plus forte baisse")+why(high,"Plus forte hausse");
 const changes=entries.length?'<h4>Variation par poste</h4>'+entries.map(([k,n])=>row(vdValuationParts[k][0],vdSigned(n,amount))).join("")+guide:
  compared?'<p class=meta>Cet ancien relevé ne contient que le total. Impossible de dire quels postes ont causé cet écart.</p>':"";
 const totals=Object.entries(issuer.parts??{}).filter(([k,n])=>Object.hasOwn(vdValuationParts,k)&&Number.isFinite(n));
 return current+comparison+'<p><strong>'+e(explanation)+'</strong></p>'+
  (compared?'<p class=meta>L’écart de valeur n’est pas un débit bancaire.'+(issuer.value<0?" La valeur nette est passée sous zéro.":"")+'</p>':"")+
  changes+vdValuationDecisions(issuer,low,amount)+(totals.length?'<details><summary>Voir de quoi se compose la valeur actuelle</summary>'+
   totals.map(([k,n])=>row(vdValuationParts[k][0],amount(n))).join("")+'</details>':"");
}
function vdGroupIncome(x){
 if(!x)return "Aucun dividende minoritaire dans cette version";
 if(x.kind!=="euroControl")return "Résultat intégré au groupe · pas de dividende séparé";
 if(!Number.isFinite(x.paid))return "Pas encore de clôture connue";
 const date=Number.isSafeInteger(x.lastDistribution)?" · "+caseMoment(x.lastDistribution):"";
 return x.paid>0?"Dernier versement : "+money(x.paid)+date:"Aucun versement à la dernière clôture"+date;
}
function vdGroupMarket(m,book=[]){
 if(!m?.holding)return "";
 const h=m.holding;
 const positions=[...m.filiales,...book.filter(x=>!x.acquired&&x.owned>0).map(x=>({...x,id:x.i,share:x.owned,float:null}))];
 const rows=positions.map(x=>{
  const ownership=x.kind==="euroControl"?"Filiale contrôlée":x.kind?"Société intégrée":"Participation minoritaire";
  const details=x.kind?(x.wrapperName??(x.kind==="fusion"?"Fusion intégrée":"Intégrée à la holding")):Number.isFinite(x.value)?"Valeur indicative : "+money(x.value):"Valeur non disponible";
  return '<tr><th scope=row>'+button("mkt-stock-focus",e(x.ticker),'data-k="'+x.id+'"',"ghost")+' '+e(x.name)+'</th><td>'+unit(x.share,"%")+'</td><td>'+(x.float==null?"—":unit(x.float,"%"))+'</td><td><strong>'+e(ownership)+'</strong><br>'+e(details)+'</td><td>'+e(vdGroupIncome(x.kind?x:null))+'</td><td>'+(x.fundShare==null?"—":unit(x.fundShare,"%"))+'</td></tr>';
 }).join("");
 const events=m.events.map(x=>'<li><strong>'+e(x.name)+' · '+e(vdSigned(x.pressure/100,n=>unit(n,"%")))+'</strong> : '+e(x.cause)+'. Fin au plus tard '+e(caseMoment(x.until))+'. '+e(x.exit)+'</li>').join("");
 return '<section id=vd-group-market tabindex="-1" aria-label="Marché du groupe">'+card("Marché du groupe · "+e(h.ticker),
 row("Place de la holding",e(h.place??"—"))+row("Indicateur de cours (non négociable)",h.value<=0?"Non calculé · valeur nette non positive":unit(h.price,"€/action",2))+
 row("Valeur nette de référence",money(h.value))+row("Prime / décote temporaire",vdSigned(h.pressure/100,n=>unit(n,"%")))+
 '<p>Cotation indicative sur 1 million d’actions. L’effet de marché ne verse pas d’argent et ne change ni la dette ni les garanties. Les actions de la holding ne sont pas négociables par le joueur dans cette version.</p>'+
 (events?'<h4>Pourquoi le cours réagit</h4><ul>'+events+'</ul>':'<p>Aucun effet d’opération encore actif.</p>')+
 (rows?'<div class=mkt-scroll tabindex=0 role=region aria-label="Participations du groupe"><table class=mkt-table><thead><tr><th scope=col>Société</th><th scope=col>Détention totale</th><th scope=col>Flottant</th><th scope=col>Structure</th><th scope=col>Revenus de la participation</th><th scope=col>Droits sur le Fonds Nordhavn</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>Aucune participation ni filiale acquise.</p>')+
 '<p class=meta>La quote-part Nordhavn indique les droits économiques, pas un dépôt disponible. Les distributions de la filiale, le crédit nucléaire et les primes signées sont distincts. Le dernier versement n’est pas un cumul.</p>'+button("workspace-target","Ouvrir le relevé bancaire",'data-v="market" data-k="statement"',"ghost"),"BOURSE / HOLDING ET FILIALES")+'</section>';
}
function equityRetours(g,u){
 if(!Array.isArray(u.rivals))return marketOperatorNav("rivals")+card("Bourse des sociétés",'<p role="status">Chargement des cotations…</p>');
 const book=u.rivals,r=book.find(a=>a.i===vdEquityFocus)??book[0];
 const issuer=u.issuer,desktop=$("main")?.dataset?.deskPilot==="markets";
 const group=issuer?card("DMW · valeur de ton entreprise",vdIssuerExplanation(issuer)+
   "<p class=meta>Valeur interne utilisée par la banque. Le cours indicatif de la holding est séparé de cette valeur bancaire.</p>"+
   button("pc-part","Voir les garanties crypto",'type="button" data-v="market" data-k="collateral"',"ghost")):"";
 if(!r)return group+card("Marché des valeurs","<p>Pas de valeur négociable pour le moment.</p>");
 const filiales=new Map((u.groupMarket?.filiales??[]).map(x=>[x.id,x]));
 const filiale=filiales.get(r.i), listed=!!(filiale?.kind==="euroControl"&&filiale.control<100);
 const table=book.map(q=>`<tr class="${q.i===r.i?"mkt-selected":""}"><th scope=row>${button("mkt-stock-focus",e(q.ticker),`data-k="${q.i}" aria-pressed="${q.i===r.i}"`,"ghost")} <span>${e(q.name)}</span></th><td>${q.acquired&&!(filiales.get(q.i)?.float>0)?"Intégré":unit(q.stock,"€",2)}</td><td class="${vdMoveTone(q.change)}">${q.acquired&&!(filiales.get(q.i)?.float>0)?"—":vdSigned(q.change,n=>unit(n,"%",2))}</td><td>${q.acquired?unit(filiales.get(q.i)?.share??q.subsidiary?.share??100,"%",0):unit(q.owned,"%",0)}</td></tr>`).join("");
 const points=r.prices??[], interval=points.length>1?`${vdStockHour(points[0].t)} → ${vdStockHour(points.at(-1).t)}`:"Dernier cours de référence";
 const note=r.acquired?(r.subsidiary?.kind==="euroControl"?"Filiale de "+r.subsidiary.share+" % · "+r.subsidiary.country+". Le parc reste sur place.":"Valeur retirée après intégration au groupe.") :r.units&&!Number.isFinite(r.avg)?"Prix d’achat historique incomplet : on ne peut pas calculer la plus-value. Cela n’empêche pas de céder tes blocs.":"Le gain latent ne déduit pas le courtage de vente. Le gain réalisé correspond aux cessions dont le coût est enregistré.";
 const blocks=Math.floor((r.units??0)/50000), common=u.deal?"Une opération sur le capital est déjà en instruction.":g.rule==="solo"?"Négociation désactivée en entraînement.":"";
 const buyBlock=common||(listed&&filiale.float<5?"Moins de 5 % du capital restent dans le flottant.":r.owned>=45?"Plafond de 45 % atteint.":g.cash<r.block?"Il manque "+money(r.block-g.cash)+" pour acheter un bloc.":"");
 const sellBlock=common||(!blocks?(listed?"Le bloc de contrôle ne se cède pas dans ce ticket. Aucun bloc de marché détenu.":"Tu ne détiens aucun bloc de cette société."):"");
 const international=r.scope==="europe"?"Prise de contrôle par négociation avec le vendeur, pas par OPA locale.":r.scope&&r.scope!=="local"?"Les titres sont négociables. Le rachat hors Europe reste fermé.":"";
 const opaStop=common||international||(g.cash<1350?"Il manque "+money(1350-g.cash)+" pour déposer une OPA minimale, frais inclus.":"");
 const mergeStop=common||international||(!u.canMerge?"Deux secteurs raccordés et 72 % de réputation sont nécessaires.":g.cash<2200?"Il manque "+money(2200-g.cash)+" pour déposer une demande de fusion.":"");
 const order=r.acquired&&!listed?"":`<div class=mkt-order-pair><div><strong>Achat · ${money(r.block)}</strong><p>${e(buyBlock||"Prix à payer, courtage inclus.")}</p>${button("block","Acheter un bloc",`data-id="${r.i}" ${buyBlock?"disabled":""}`,"primary")}</div><div><strong>Cession · ${money(r.blockSale)} nets</strong><p>${e(sellBlock||blocks+" bloc"+(blocks>1?"s cessibles":" cessible")+" dans ton portefeuille.")}</p>${button("blockSell","Céder un bloc",`data-id="${r.i}" ${sellBlock?"disabled":""}`)}</div></div>${r.acquired?"":`<details class=mkt-takeover><summary>Opérations sur le capital</summary><p>${e(opaStop||"OPA : offre dès 1 M€, frais de 350 k€ en plus.")}</p><p>${e(mergeStop||"Fusion : frais de 2,2 M€. L’offre peut être refusée.")}</p><div class=group>${r.european?button("euro-deal-open",r.european.progress.ready?"Négocier une prise de contrôle":"Voir les prérequis du rachat",`data-id="${r.i}"`,"primary"):button("open-opa","Déposer une OPA",`data-id="${r.i}" ${opaStop?"disabled":""}`)}${button("fusion","Proposer une fusion",`data-id="${r.i}" ${mergeStop?"disabled":""}`,"ghost")}</div></details>`}`;
 const d=u.deal, pending=d?`<p><b>${e(d.kind==="opa"?"Offre publique":"Projet de fusion")}</b> · décision dans ${remain(d.at,g.t)}</p>`:"<p>Aucune opération en instruction.</p>";
 return marketOperatorNav("rivals")+`<section class="mkt-terminal mkt-equity">${vdMarketHeader("equity","HALL DES VALEURS / MARCHÉS INTERNATIONAUX","Bourse des sociétés","Marché de campagne en équivalent euros : négocie des blocs et suis leur rendement. OPA régionales et reprises européennes négociées.","Trésorerie",money(g.cash))}
 <nav class=group aria-label="Sous-marchés des actions">${button("pc-part","Marché du groupe",'data-v="rivals" data-k="group"',"ghost")}${button("pc-part","Cotations des sociétés",'data-v="rivals" data-k="stocks"',"ghost")}</nav>
 ${vdGroupMarket(u.groupMarket,book)}
 <div class=mkt-desk><div class=stack>${desktop?"":group}${card("Liste de négociation",`<div class=mkt-scroll tabindex=0 role=region aria-label="Cotations des sociétés"><table class=mkt-table><thead><tr><th scope=col>Titre</th><th scope=col>Dernier</th><th scope=col>24 h</th><th scope=col>Participation</th></tr></thead><tbody>${table}</tbody></table></div>`,"COTATIONS")}
 ${card(e(r.name),`<div class=mkt-quote-head><b>${unit(r.stock,"€",2)}</b><span class="${vdMoveTone(r.change)}">${vdSigned(r.change,n=>unit(n,"%",2))}</span></div>${vdMarketPlot(points,"€",n=>f(n,2))}<p class=meta>${interval} · ${e(r.place)} · Capitalisation ${money(r.worth)}</p><p>${e(r.last)}</p>`,"GRAPHE / HEURES DE CAMPAGNE")}</div>
 <section class=stack>${desktop&&group?'<details class=vd-desk-secondary><summary>Valorisation de mon entreprise · DMW</summary>'+group+'</details>':""}${card("Position",row("Titres détenus",unit(r.units,"actions",0))+row("Prix de revient moyen",unit(r.avg,"€/action",2))+row("Valeur de la position",money(r.value))+row("Gain latent",`<span class=${vdMoveTone(r.unrealized)}>${vdSigned(r.unrealized,money)}</span>`)+row("Gain réalisé sur coût suivi",`<span class=${vdMoveTone(r.realized)}>${vdSigned(r.realized,money)}</span>`)+`<p class=meta>${note}</p>`)}
 ${card("Ticket de négociation · "+e(r.name),`<p>Un bloc de 50 000 actions représente 5 % du capital. Courtage de 1,2 % dans chaque sens, inclus dans les montants.</p>${order}`)}
 ${card("Opérations sur le capital",pending+row("Filiales intégrées",u.subs?.length??0)+
 (u.subs??[]).filter(q=>q.kind==="euroControl").map(q=>`<div class=tile><strong>${e(q.name)} · ${unit(q.share,"%")}</strong><p>${e(q.country)} · ${unit(q.capacity,"MW",1)} locaux</p>
 <p>${e(q.structure?.name??"Structure")} · ${e(q.structure?.regimeName??"")} · ${q.accounts?.last?.paid>0?"Dernier versement : "+money(q.accounts.last.paid):q.accounts?.last?"Aucun versement à la dernière clôture.":"Pas encore de clôture connue."}</p></div>`).join("")+`<p class=meta>Fusion : deux secteurs raccordés et une réputation d’au moins 72 %. L’offre peut être refusée.</p>`)}</section></div></section>`;
}
function vdCryptoTicket(t,ticker){
 const buy=t.side==="buy",label=buy?"Étudier l’achat · "+money(t.selection):"Étudier la vente · "+t.selection+" %";
 const amount=buy?unit(t.units,ticker,6)+" reçus":money(t.cash)+" nets";
 return `<div class=mkt-ticket><p><strong>${amount}</strong> · ${unit(t.fee*100,"%",2)} de coût d’exécution${t.capLimited?" · plafond par ordre":""}</p>
  ${button("crypto-trade-review",label,`data-k="${e(ticker)}" data-side="${t.side}" data-size="${t.selection}" ${t.blocker?"disabled":""}`,"ghost")}
  ${t.blocker?'<small>'+e(t.blocker)+'</small>':""}</div>`;
}
function vdCryptoTradeReview(ticker,side,size){
 if(busy||marketOrderBusy)return;
 const p=marketPending();
 if(p?.invalid){toast("Référence locale indisponible. Aucun ordre envoyé.");return;}
 if(p&&p.scope===snapshot?.game?.marketOrderScope){marketPendingModal(p);return;}
 const asset=snapshot?.ui?.assets?.find(x=>x.ticker===ticker),t=asset?.tickets?.find(x=>x.side===side&&x.selection===size);
 if(!t||t.blocker){toast(t?.blocker??"Devis indisponible. Actualise les cotations.");return;}
 const buy=side==="buy";
 modal(`<section class=tile><div class=label>BOURSE CRYPTO / ORDRE DE CAMPAGNE</div><h2>${buy?"Achat":"Vente"} · ${e(asset.label)}</h2>
  ${row("Place",e(t.place))}${row("Quantité",unit(t.units,ticker,6))}${row(buy?"Débit":"Net crédité",money(Math.abs(t.cash)))}
  ${row("Cours d’exécution",unit(t.execution,"€",t.execution<1?5:2))}${row("Coût d’exécution",unit(t.fee*100,"%",2))}
  ${row("Caisse estimée après ordre",money(t.cashAfter))}${row("Solde libre après ordre",unit(t.freeAfter,ticker,6))}
  ${!buy&&t.capLimited?"<p>Le plafond de la place réduit la quantité cédée. Le reste reste dans ton portefeuille.</p>":""}
  ${buy?"<p>Revendre immédiatement au même cours coûterait "+money(t.roundTrip)+". Les gains minés et la position vendable restent distincts des euros en caisse.</p>":"<p>Les unités placées en garantie ne sont pas cédées.</p>"}
  <p>Aucun mouvement avant confirmation. En cas de coupure, vérifie le reçu avec la même référence.</p>
  <div class=group>${button("crypto-trade-confirm",buy?"Confirmer l’achat":"Confirmer la vente",`data-k="${e(ticker)}" data-side="${t.side}" data-size="${t.selection}" data-q="${e(t.token)}"`,"primary")}${button("close","Annuler","","ghost")}</div></section>`);
}
function cryptoRetours(g,u){
 const venues=u.venues??[],book=u.assets??[],desk=venues.find(v=>v.id===u.venue)??venues[0],a=book.find(v=>v.ticker===vdCryptoFocus)??book[0];
 if(!desk||!a)return card("Marché des actifs numériques","<p>Cotation indisponible.</p>");
 const selector=venues.map(v=>`<article class="mkt-venue ${v.id===desk.id?"mkt-selected":""}"><div class=label>${e(v.zone)} · ${e(v.currency)}</div><h3>${e(v.name)}</h3><p>${e(v.note)}</p>${button("cryptoVenue",v.id===desk.id?"Place sélectionnée":"Négocier sur cette place",`data-k="${e(v.id)}" ${v.id===desk.id?"disabled":""}`,v.id===desk.id?"primary":"")}</article>`).join("");
 const coinRows=book.map(x=>{const chg=x.previous&&x.price?(x.price/x.previous-1)*100:null;return `<tr class="${x.ticker===a.ticker?"mkt-selected":""}"><th scope=row>${button("mkt-coin-focus",e(x.ticker),`data-k="${e(x.ticker)}" aria-pressed="${x.ticker===a.ticker}"`,"ghost")} <span>${e(x.label)}</span></th><td>${unit(x.price,"€",x.price<1?5:2)}</td><td class="${vdMoveTone(chg)}">${vdSigned(chg,n=>unit(n,"%",2))}</td><td>${unit(x.balance,x.ticker,5)}</td></tr>`;}).join("");
 const fiscal=u.fiscalHQ;
 const tickets=a.tickets??[],buys=tickets.filter(t=>t.side==="buy").map(t=>vdCryptoTicket(t,a.ticker)).join(""),sales=tickets.filter(t=>t.side==="sell"&&t.units>1e-12).map(t=>vdCryptoTicket(t,a.ticker)).join("");
 return marketOperatorNav("cryptomarket")+`<section class="mkt-terminal mkt-crypto">${vdMarketHeader("crypto","ACTIFS NUMÉRIQUES / SALLE DE NÉGOCIATION","Bourse crypto","Places et actifs de campagne. Les archives éclairent le prix de référence ; seules ces places exécutent les ordres, réglés en euros.","Place active",e(desk.name))}
 <div class=mkt-venues aria-label="Places de négociation">${selector}</div>
 <div class=mkt-desk><div class=stack>
 ${card("Table des cotations",`<div class=mkt-scroll tabindex=0 role=region aria-label="Cotations des actifs numériques"><table class=mkt-table><thead><tr><th scope=col>Actif</th><th scope=col>Référence</th><th scope=col>1 j</th><th scope=col>Solde</th></tr></thead><tbody>${coinRows}</tbody></table></div>`,"PAIRES EN EUR")}
 ${card(e(a.label),`<div class=mkt-quote-head><b>${unit(a.price,"€",a.price<1?5:2)}</b><span>${e(a.algo)}</span></div>${vdMarketPlot(a.points??[],"€",n=>f(n,n<1?5:2))}<p class=meta>Clôtures journalières · archive de référence.</p>`,"HISTORIQUE DE LA PAIRE")}</div>
 <section class=stack>${card("Ordre au marché",`<p class="${desk.live?"quote-up":"quote-down"}"><b>${desk.live?"Règlement ouvert":"Règlement suspendu"}</b> · ordre plafonné à ${money(desk.lot)}.</p>${row("Achat / vente · ticket indicatif de 50 k€",unit(a.ask,"€",a.price<1?5:2)+" / "+unit(a.bid,"€",a.price<1?5:2))}${row("Courtage / écart / change",unit(desk.fee*100,"%",2)+" / "+unit(desk.spread*100,"%",2)+" / "+unit(desk.fx*100,"%",2))}<div class=group>${buys}</div><p class=meta>Le prix net dépend aussi de la taille de l’ordre et de la profondeur du carnet.</p>`)}
 ${card("Garde et règlement",row("Solde négociable",unit(a.free??a.balance,a.ticker,6))+(a.pledged>0?row("Bloqué en garantie",unit(a.pledged,a.ticker,8)):"")+(sales||"<p>Aucune unité libre à vendre.</p>")+(a.legacyBalance>0?button("mineSell","Céder le solde historique"):""))}${fiscal?card("Repère fiscal · "+e(fiscal.country),row(e(fiscal.label),unit(fiscal.rate,"%",1))+"<p>"+e(fiscal.note)+" La place de négociation ne change pas le pays du siège dans le modèle. Ce repère ne prélève aucun impôt à la vente : le résultat fiscal de la société reste à calculer séparément.</p><a href=\""+e(fiscal.source)+"\" target=\"_blank\" rel=\"noopener noreferrer\">Source officielle</a>"):""}${button("view","Ouvrir l’atelier de minage",'data-v="mining"')}</section></div></section>`;
}
const marketOperatorNav=(active)=>`<nav class=operator-nexus aria-label="Espaces de marché"><div class=operator-id><i aria-hidden=true>V</i><span><b>Méridien Marchés</b><small>ESPACE OPÉRATEUR</small></span></div><div class=group>${[["arena","Interconnexions"],["fuels","Énergie"],["powerdesk","Contrats"],["rivals","Actions"],["cryptomarket","Crypto"],["carbon","Registre CO₂"],["marketref","Références réelles"]].map(([v,n])=>button("view",n,`data-v="${v}" ${v===active?'aria-current="page"':""}`,v===active?"primary":"ghost")).join("")}</div></nav>`;
function vdArenaBenchmark(benchmark){
 const own=benchmark?.self;
 if(!own)return "";
 const rivals=benchmark.rivals??[], companies=[own,...rivals];
 const mw=v=>unit(v,"MW",1),mwh=v=>unit(v,"MWh",1),count=v=>unit(v,"",0).trim(),text=v=>v,percent=v=>unit(v,"%",1);
 const leader=rivals.filter(r=>Number.isFinite(r.capacity)).sort((a,b)=>b.capacity-a.capacity)[0];
 const gap=leader&&Number.isFinite(own.capacity)?own.capacity-leader.capacity:null;
 const verdict=gap==null?"Aucun parc rival renseigné":Math.abs(gap)<.05?"À égalité avec "+leader.name:
  mw(Math.abs(gap))+(gap>0?" d’avance sur ":" derrière ")+leader.name;
 const stage=own.projects>0?own.projects+(own.projects===1?" dossier ouvert":" dossiers ouverts")+" : la puissance correspondante n’est pas encore livrée.":
  own.projects===0?"Aucun dossier ouvert dans ton groupe.":"Le registre de tes dossiers est indisponible.";
 const blocked=own.financingBlocked>0?own.financingBlocked+(own.financingBlocked===1?" est bloqué au financement.":" sont bloqués au financement."):"";
 const unconnected=Number.isFinite(own.capacity)&&Number.isFinite(own.connectedCapacity)?own.capacity-own.connectedCapacity:null;
 const gridGap=unconnected>.05?mw(unconnected)+" livrés ne sont pas raccordés.":
  Number.isFinite(own.connectedCapacity)&&Number.isFinite(own.output)&&own.connectedCapacity-own.output>.05?
   "Tu produis "+mw(own.output)+" sur "+mw(own.connectedCapacity)+" raccordés. La disponibilité et les conditions du moment font varier ce chiffre.":"";
 const sources={solar:"Solaire",wind:"Éolien",hydro:"Hydraulique",gas:"Gaz",oil:"Fioul / pétrole",nuclear:"Nucléaire"};
 const mix=(own.generationMix??[]).filter(d=>Number.isFinite(d.capacity)&&d.capacity>0).map(d=>(sources[d.k]??d.k)+" · "+mw(d.capacity)).join(" / ");
 const rivalsBuilding=rivals.filter(r=>r.projects>0);
 const motion=rivalsBuilding.length?rivalsBuilding.map(r=>r.name).join(", ")+(rivalsBuilding.length===1?" annonce un renfort.":" annoncent des renforts."):
  rivals.length?"Aucun chantier rival annoncé en cours ; les livraisons et annonces précédentes restent visibles.":"";
 const ids=new Set(rivals.map(r=>String(r.i))),names=new Map(rivals.map(r=>[String(r.i),r.name])),at=benchmark.at;
 const events=(benchmark.feed??[]).filter(x=>ids.has(String(x.i))&&Number.isFinite(x.at)&&x.at<=at&&x.kind!=="comptes").sort((a,b)=>b.at-a.at).slice(0,4);
 const tag='<span class=bench-missing>—<span class=bench-sr> donnée non publiée</span></span>';
 const val=(x,formatter)=>typeof x==="string"&&x.trim()||Number.isFinite(x)?e(formatter(x)):tag;
 const ledger=[
  ["Puissance de production livrée",c=>c.capacity,mw],["Projets ouverts / chantiers annoncés",c=>c.projects,count],
  ["Renfort annoncé · livraison prévue",c=>c.project&&Number.isFinite(c.project.at)?mw(c.project.mw)+" · "+vdIntelDate(c.project.at):null,text],
  ["Dernière mise en service annoncée",c=>c.delivered&&Number.isFinite(c.delivered.at)?(Number.isFinite(c.delivered.mw)?"+"+mw(c.delivered.mw)+" · ":"")+vdIntelDate(c.delivered.at):null,text],
  ["Dernière action publique",c=>c.last&&Number.isFinite(c.lastAt)?vdIntelDate(c.lastAt)+" · "+c.last:null,text],
  ["Implantation principale",c=>c.place??c.city,text],["Capitalisation de campagne",c=>c.capitalization,money],
  ["Chiffre d’affaires de campagne",c=>c.financials&&!c.financials.baseline?c.financials.revenue:null,money],
  ["Dernier cours",c=>c.stock,v=>unit(v,"€",2)],["Variation sur 24 h",c=>c.change,percent]
 ].filter(([,get])=>companies.some(c=>get(c)!=null));
 const internal=[["Puissance raccordée",own.connectedCapacity,mw],["Production instantanée",own.output,mw],
  ["Stockage · puissance",own.storageMW,mw],["Stockage · capacité",own.storageMWh,mwh],["Installations livrées",own.assets,count],
  ["Concessions en cours",own.concessions,count],["Secteurs raccordés",own.network,count],["Lots de minage",own.miningLots,count],
  ["Minage · débit",own.hashrate,v=>typeof v==="number"?unit(v,"TH/s",1):v],["Valeur nette estimée",own.netValue,money],
  ["Trésorerie",own.cash,money],["Dette",own.debt,money]].filter(([,v])=>v!=null);
 return `<section class=arena-benchmark aria-labelledby=arena-benchmark-title><header class=bench-head><div><div class=label>OBSERVATOIRE / POSITION CONCURRENTIELLE</div><h2 id=arena-benchmark-title>Comparatif des entreprises</h2><p>Compare ton groupe aux opérateurs encore indépendants. Puissance livrée et production réelle ne sont pas la même chose.</p></div><div class=group>${button("benchmark-map","Voir les actifs sur la carte","","primary")}</div></header>
 <div class=bench-summary><div><span>ÉCART AVEC LE PLUS GRAND PARC RIVAL</span><strong>${e(verdict)}</strong>${gridGap?`<small>${e(gridGap)}</small>`:""}</div><div><span>CE QUI PEUT CHANGER L’ÉCART</span><strong>${e(stage)}</strong>${blocked?`<small>${e(blocked)}</small>`:""}${motion?`<small>${e(motion)}</small>`:""}</div></div>
 ${events.length?`<section aria-label="Mouvements récents des concurrents" class=bench-internal><h3>Mouvements récents des concurrents</h3><ul>${events.map(x=>`<li><b>${e(vdIntelDate(x.at))} · ${e(names.get(String(x.i)))}</b> : ${e(x.text)}</li>`).join("")}</ul></section>`:""}
 ${mix?`<p class=bench-mix><b>Ton mix livré :</b> ${e(mix)}</p>`:""}
 <div class=bench-scroll role=region aria-label="Comparatif des indicateurs, défilement horizontal" tabindex=0><table class=bench-table><thead><tr><th scope=col>Indicateur</th>${companies.map((c,i)=>`<th scope=col${i?"":" class=bench-own"}><strong>${e(c.name??"Ton groupe")}</strong><small>${e(i?c.mix??"Opérateur indépendant":"Ton entreprise")}</small></th>`).join("")}</tr></thead>
 <tbody>${ledger.map(([label,get,formatter])=>`<tr><th scope=row>${e(label)}</th>${companies.map((c,i)=>`<td${i?"":" class=bench-own"}>${!i&&label==="Capitalisation de campagne"&&get(c)==null?"Non coté":val(get(c),formatter)}</td>`).join("")}</tr>`).join("")}
 ${rivals.length?`<tr><th scope=row>Sur la carte</th><td class=bench-own>${button("benchmark-map","Tes installations","","ghost")}</td>${rivals.map(r=>`<td>${r.scope==null||r.scope==="local"?button("benchmark-map","Localiser",`data-id="${r.i}" aria-label="Localiser ${e(r.name)}"`,"ghost"):"Hors carte locale"}</td>`).join("")}</tr>`:""}</tbody></table></div>
 <p class=bench-note><b>—</b> signifie que la donnée n’est pas publiée, pas que la valeur est nulle. Les dossiers de ton groupe incluent financement et autorisations ; les rivaux ne dévoilent que les chantiers annoncés. Le chiffre d’affaires renvoie au dernier rapport publié pour chaque opérateur, et les périodes peuvent différer.</p>
 ${internal.length?`<details class=bench-internal data-live-details=intel-my-metrics${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("intel-my-metrics")?" open":""}><summary>Voir tes données internes</summary><dl>${internal.map(([label,v,formatter])=>`<div><dt>${e(label)}</dt><dd>${val(v,formatter)}</dd></div>`).join("")}</dl></details>`:""}</section>`;
}
let vdArenaMode="market",vdArenaScope="local",vdArenaRival="";
const vdIntelScopes={local:"Régional",europe:"Europe",world:"Monde"};
const vdIntelDate=t=>Number.isFinite(t)?vdStockHour(t).slice(0,-2)+String(t%12*5).padStart(2,"0"):"Non publié";
const vdIntelMoney=n=>Number.isFinite(n)?money(n):"Non publié";
function vdIntelFiling(filing){
 if(!filing)return '<p class=intel-empty>Aucun rapport financier public pour cet opérateur.</p>';
 const prior=(filing.history??[]).filter(x=>x.periodEnd<filing.periodEnd).slice().sort((a,b)=>b.periodEnd-a.periodEnd), previous=prior[0];
 const comparable=previous&&Number.isFinite(previous.periodStart)&&Number.isFinite(filing.periodStart)&&previous.periodEnd-previous.periodStart===filing.periodEnd-filing.periodStart;
 const variation=comparable&&previous.revenue>0&&Number.isFinite(filing.revenue)?vdSigned((filing.revenue/previous.revenue-1)*100,n=>unit(n,"%",1)):null;
 const margin=filing.revenue>0&&Number.isFinite(filing.ebitda)?unit(filing.ebitda/filing.revenue*100,"%",1):"Non publié";
 const kpis=[["Chiffre d’affaires",vdIntelMoney(filing.revenue),variation?variation+" sur la période précédente":""],
  ["Charges opérationnelles",vdIntelMoney(filing.operatingCosts),""],["Excédent brut (EBITDA)",vdIntelMoney(filing.ebitda),margin==="Non publié"?"Marge non publiée":margin+" de marge"]];
 return `<div class=intel-kpis>${kpis.map(([name,value,detail])=>`<div><span>${e(name)}</span><strong>${e(value)}</strong>${detail?`<small>${e(detail)}</small>`:""}</div>`).join("")}</div>
 <p class=meta>${filing.baseline?"Estimation de référence sur sept jours, avant la première publication.":"Période : "+e(vdIntelDate(filing.periodStart))+" → "+e(vdIntelDate(filing.periodEnd))+" · Publication : "+e(vdIntelDate(filing.publishedAt))+"."}</p>
 ${prior.length?`<details class=intel-history data-live-details=intel-reports${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("intel-reports")?" open":""}><summary>Rapports précédents</summary><div class=mkt-scroll tabindex=0 role=region aria-label="Rapports financiers précédents"><table class=mkt-table><thead><tr><th scope=col>Fin de période</th><th scope=col>Chiffre d’affaires</th><th scope=col>Charges</th><th scope=col>EBITDA</th></tr></thead><tbody>${prior.map(f=>`<tr><th scope=row>${e(vdIntelDate(f.periodEnd))}</th><td>${e(vdIntelMoney(f.revenue))}</td><td>${e(vdIntelMoney(f.operatingCosts))}</td><td>${e(vdIntelMoney(f.ebitda))}</td></tr>`).join("")}</tbody></table></div></details>`:""}`;
}
function integritySameRival(lead,r){
 if(typeof lead.rival==="string")return lead.rival.trim().toLocaleLowerCase("fr")===r.name?.trim().toLocaleLowerCase("fr");
 if(typeof lead.rival==="number")return lead.rival===r.i;
 return lead.id===r.i;
}
function integrityRivalDesk(r,at,desk){
 if(!desk)return "";
 const leads=(desk.leads??[]).filter(l=>integritySameRival(l,r)), reports=(desk.reports??[]).filter(l=>integritySameRival(l,r));
 if(!leads.length&&!reports.length)return "";
 return '<section class="intel-report integrity-rival" aria-label="Intégrité du concurrent"><div class=label>VEILLE / INDICES ET SIGNALEMENTS</div><h4>Suivi d’intégrité</h4>'+
  '<p class=meta>Une anomalie publique n’est pas une preuve. Un signalement peut être classé, ou déclencher un contrôle dont l’issue reste indépendante.</p>'+
  leads.map(l=>integrityLeadLine(l,at)).join("")+(reports.length?'<h5>Suites des signalements</h5>'+integrityRecords(reports,"",true):"")+'</section>';
}
function openRivalReport(lead){
 if(!lead?.canReport||!Number.isSafeInteger(lead.id)||lead.id<0||typeof lead.key!=="string"||!lead.key)return;
 modal('<section class=integrity-review><div class=label>VEILLE / AVANT TRANSMISSION</div><h2>Examiner le signalement</h2>'+
  '<p><strong>'+e(typeof lead.rival==="string"?lead.rival:"Concurrent")+' · '+integrityText(lead.title)+'</strong></p>'+
  '<p>'+integrityText(lead.description)+'</p>'+
  integrityMetrics([["Solidité indicative de l’indice",integrityPercent(lead.strength)],["Frais débités à la transmission",integrityValue(lead.fee)],
   ["Signalement possible jusqu’au",integrityDate(lead.until)]])+
  '<p class=integrity-notice>Les frais restent dus si le dossier est classé. La transmission ne constitue pas une preuve et ne garantit ni contrôle ni sanction.</p>'+
  '<div class=group>'+button("rival-report-confirm","Transmettre · "+integrityValue(lead.fee),'data-id="'+lead.id+'" data-k="'+e(lead.key)+'"',"primary")+
  button("close","Revenir à la fiche","","ghost")+'</div></section>');
}
const vdIntelScopeFacts={local:"Régional",europe:"Européen",world:"International"};
function vdIntelFeed(g,benchmark,firms){
 const at=benchmark.at??g.t, paused=g.speed===0&&!g.shift, names=new Map(firms.map(r=>[String(r.i),r.name]));
 const kindLabels={investissement:"Chantier",production:"Mise en service",comptes:"Comptes",concurrence:"Concurrence",capital:"Capital",project:"Chantier",delivery:"Mise en service",report:"Comptes",financials:"Comptes",accounts:"Comptes",auction:"Concession",concession:"Concession",market:"Marché",operation:"Exploitation",tender:"Appel d’offres",activity:"Activité",news:"Annonce"};
 const feed=(benchmark.feed??[]).filter(x=>names.has(String(x.i))&&Number.isFinite(x.at)&&x.at<=at).slice().sort((a,b)=>b.at-a.at).slice(0,6);
 return `<section class=intel-live-panel aria-label="Fil de veille"><header><div><div class=label>LE MARCHÉ BOUGE</div><h3>Fil de veille</h3></div><span class="intel-clock ${paused?"is-paused":""}"><i aria-hidden=true></i>${paused?"Horloge en pause":"Horloge en cours"} · ${e(vdIntelDate(at))}</span></header>
 <p class=meta>Le relevé suit l’horloge de la campagne. Les signaux apparaissent à leur date d’annonce, sans prévision.</p>
 ${feed.length?`<ol class=intel-live-items>${feed.map(x=>`<li><div class=intel-event-time>${e(vdIntelDate(x.at))}<small>${e(Object.hasOwn(kindLabels,x.kind)?kindLabels[x.kind]:"Information publique")}</small></div><div><strong>${e(x.name??names.get(String(x.i)))}</strong><p>${e(x.text)}</p></div></li>`).join("")}</ol>`:"<p class=intel-empty>Aucun signal public récent dans ce périmètre.</p>"}</section>`;
}
function vdIntelRival(r,at,integrity){
 const p=r.project, market=[r.ticker,r.listing].filter(Boolean).join(" · "), location=[r.city??r.place,r.country].filter(Boolean).join(", ");
 const hasMap=r.scope==null||r.scope==="local";
 const quote=!Number.isFinite(r.stock)?"Non publié":unit(r.stock,"€",2), change=Number.isFinite(r.change)?vdSigned(r.change,n=>unit(n,"%",2)):null;
 const profile=[["Positionnement public",r.profile],["Point fort observé",r.advantage],["À surveiller",r.watch]].filter(([,value])=>typeof value==="string"&&value.trim());
 return `<article class=intel-dossier aria-label="Dossier de ${e(r.name)}"><header class=intel-issuer><div><div class=label>FICHE OPÉRATEUR / ${e(market||"REGISTRE CONCURRENTIEL")}</div><h3>${e(r.name)}</h3>
 <p>${e([location,r.mix].filter(Boolean).join(" · "))}</p></div><div class=group>${hasMap?button("benchmark-map","Localiser",`data-id="${r.i}" aria-label="Localiser ${e(r.name)}"`,"ghost"):""}${button("watch-stock","Voir le titre",`data-id="${r.i}"`,"ghost")}</div></header>
 <div class=intel-kpis><div><span>Puissance de production livrée</span><strong>${e(Number.isFinite(r.capacity)?unit(r.capacity,"MW",1):"Non publié")}</strong></div><div><span>Capitalisation de campagne</span><strong>${e(vdIntelMoney(r.capitalization))}</strong></div><div><span>Dernière cotation</span><strong>${e(quote)}</strong>${change?`<small class="${vdMoveTone(r.change)}">${e(change)} sur 24 h de campagne</small>`:""}</div></div>
 ${profile.length||Number.isFinite(r.won)?`<dl class=intel-profile>${profile.map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${e(value)}</dd></div>`).join("")}${Number.isFinite(r.won)?`<div><dt>Concessions remportées</dt><dd>${e(unit(r.won,"",0).trim())}</dd></div>`:""}</dl>`:""}
 <section class=intel-report><div class=label>COMMUNICATION FINANCIÈRE</div><h4>${r.financials?.baseline?"Repère avant publication":"Derniers comptes publiés"}</h4>${vdIntelFiling(r.financials)}<p class=intel-limit>Les comptes ne montrent ni trésorerie disponible ni dette détaillée. L’EBITDA n’est ni le bénéfice net ni la trésorerie.</p></section>
 <section class=intel-report><div class=label>COMMUNICATIONS / INVESTISSEMENTS</div><h4>Dernières annonces</h4>
 ${p?`<div class=intel-notice><strong>${e(p.name)}</strong><p>${e(Number.isFinite(p.mw)?unit(p.mw,"MW",1)+" annoncés":"Puissance non publiée")}</p><dl><div><dt>Type</dt><dd>Investissement annoncé</dd></div><div><dt>Date d’annonce</dt><dd>${e(vdIntelDate(p.announcedAt))}</dd></div><div><dt>Échéance annoncée</dt><dd>${e(vdIntelDate(p.at))}${p.at>at?' · dans '+e(unit((p.at-at)/12,"h de jeu",0)):""}</dd></div></dl><small>La puissance annoncée n’est pas encore incluse dans le parc livré.</small></div>`:"<p class=intel-empty>Aucun chantier actif annoncé.</p>"}
 ${r.last?`<p class=meta><b>Dernière information${Number.isFinite(r.lastAt)?" · "+e(vdIntelDate(r.lastAt)):""}</b> : ${e(r.last)}</p>`:""}</section>
 ${integrityRivalDesk(r,at,integrity)}
 ${!hasMap?'<p class=intel-limit>Implantation hors carte locale. Les titres sont négociables. Raccordement et prise de contrôle ne sont pas ouverts hors région.</p>':""}</article>`;
}
function vdArenaIntel(g,benchmark){
 if(!benchmark)return '<section class=arena-benchmark><h2>Veille concurrentielle</h2><p>Aucun relevé disponible pour le moment.</p></section>';
 const all=benchmark.rivals??[], key=vdArenaScope;
 const firms=all.filter(r=>key==="world"||r.scope==null||r.scope==="local"||(key==="europe"&&r.scope==="europe"));
 const selected=firms.find(r=>String(r.i)===vdArenaRival)??firms[0];
 const scoped={...benchmark,rivals:firms};
 const sub=Object.entries(vdIntelScopes).map(([k,label])=>button("arena-intelligence-scope",label,`data-k="${k}" aria-pressed="${key===k}"`,key===k?"primary":"ghost")).join("");
 const entries=firms.map(r=>{
  const current=r===selected, facts=[r.country??r.place,vdIntelScopeFacts[r.scope],Number.isFinite(r.capacity)?unit(r.capacity,"MW",1):null].filter(Boolean).join(" · ");
  return button("arena-intelligence-rival",`<span><b>${e(r.name)}</b><small>${e(facts)}</small></span>${r.project?'<span class=intel-signal>Projet annoncé</span>':""}`,`data-k="${r.i}" aria-pressed="${current}"`,current?"primary":"ghost");
 }).join("");
 return `<section class=intel-deck aria-labelledby=arena-intel><header class=intel-title><div class=label>ARÈNE / RENSEIGNEMENT COMMERCIAL</div><h2 id=arena-intel>Veille concurrentielle</h2><p>Consulte les chiffres publiés et les chantiers annoncés, de la région aux groupes internationaux.</p></header><nav class="group intel-scopes" aria-label="Périmètre de veille">${sub}</nav>
 ${vdIntelFeed(g,benchmark,firms)}
 <div class=intel-layout><section class=intel-register><div class=label>REGISTRE DES OPÉRATEURS</div><h3>${firms.length} ${firms.length===1?"société suivie":"sociétés suivies"}</h3><div class=intel-list>${entries||"<p>Aucun opérateur indépendant dans ce périmètre.</p>"}</div></section>
 ${selected?vdIntelRival(selected,benchmark.at??g.t,benchmark.integrity):""}</div>
 <details class=intel-compare data-live-details=intel-benchmark${typeof liveDisclosures!=="undefined"&&liveDisclosures.has("intel-benchmark")?" open":""}><summary>Comparer avec mon entreprise</summary>${vdArenaBenchmark(scoped)}</details></section>`;
}
function arenaRetours(g,u){
 const intelligence=vdArenaMode==="intelligence",ppa=vdArenaMode==="ppa",forwards=vdArenaMode==="forwards";
 const tabs=`<nav class="group arena-mode" aria-label="Sections de l’Arène">${button("arena-intelligence-tab","Interconnexions et prix",`data-k="market" aria-pressed="${!intelligence&&!ppa&&!forwards}"`,intelligence||ppa||forwards?"ghost":"primary")}${button("arena-intelligence-tab","Veille concurrentielle",`data-k="intelligence" aria-pressed="${intelligence}"`,intelligence?"primary":"ghost")}${button("arena-intelligence-tab","PPA industriels",`data-k="ppa" aria-pressed="${ppa}"`,ppa?"primary":"ghost")}${button("arena-intelligence-tab","Couverture / Marché à terme",`data-k="forwards" aria-pressed="${forwards}"`,forwards?"primary":"ghost")}</nav>`;
 return marketOperatorNav("arena")+tabs+(forwards?forwardsDesk(g,u):ppa?ppaDesk(g,u.ppa):intelligence?vdArenaIntel(g,u.integrity&&u.benchmark?{...u.benchmark,integrity:u.benchmark.integrity??u.integrity}:u.benchmark):geoBulletin(u)+arenaScreen(g,u)+`<div class="mkt-operator-note"><strong>Comment lire la feuille de prix</strong><p>Un écart entre deux zones ne suffit pas à arbitrer : seules tes interconnexions te donnent accès à un marché, dans la limite des MW disponibles. Une cotation négative rend l’import moins cher sans effacer les frais d’accès.</p><div class=group>${button("view","Ouvrir le guichet des combustibles",'data-v="fuels"')}${button("view","Comparer les garanties d’achat",'data-v="powerdesk"')}</div></div>`)+concessionRegister(g,u);
}
if(typeof document!=="undefined")document.addEventListener("click",ev=>{
 const b=ev.target?.closest?.('button[data-a^="arena-intelligence-"]');
 if(!b||b.disabled||tab!=="arena"||!snapshot)return;
 const type=b.dataset.a,key=b.dataset.k;
 if(type==="arena-intelligence-tab"&&["market","intelligence","ppa","forwards"].includes(key))vdArenaMode=key;
 else if(type==="arena-intelligence-scope"&&Object.hasOwn(vdIntelScopes,key)){vdArenaScope=key;vdArenaRival="";}
 else if(type==="arena-intelligence-rival"&&/^[a-zA-Z0-9-]+$/.test(key))vdArenaRival=key;
 else return;
 ev.preventDefault();ev.stopImmediatePropagation();show(snapshot,true);
 document.querySelector(`.arena-mode button[data-a="${type}"][data-k="${key}"],.intel-deck button[data-a="${type}"][data-k="${key}"]`)?.focus({preventScroll:true});
},true);
function constructionMaterialsPanel(m){
 if(!m)return "";
 return '<section class=card id=construction-materials aria-label="Cotation acier et cuivre"><h2>Matériaux de construction</h2>'+
 '<p>L’acier et le cuivre modifient la part matériaux des nouveaux devis des centrales et des batteries. Une hausse ne change jamais le budget d’un dossier déjà déposé.</p>'+
 m.items.map(x=>row(e(x.label),unit(x.price,"€/t",0)+" · référence "+unit(x.reference,"€/t",0))).join("")+
 '<p class=meta>Cours fictifs de campagne : pondérés par le coût de l’énergie et un cycle d’offre. Prochaine cotation : '+e(caseMoment(m.until))+". Pas de spéculation ni de commande de stock dans cette version.</p>"+
 button("view","Comparer les devis dans le catalogue",'data-v="plant"',"primary")+"</section>";
}
function energyRetours(g,u){
 if(typeof pcPart==="function"&&pcPart("fuels")==="trace")return energyCashTracePanel(u.energyCashTrace);
 if(typeof pcPart==="function"&&pcPart("fuels")==="materials")return constructionMaterialsPanel(u.constructionMaterials);
 if(typeof scadaBrief==="function"&&uiVisibleShell()){
  const k=pcPart("fuels");
  if(k==="depot")return gasInfrastructureDesk(g,u.gasInfra?{...u.gasInfra,agenda:u.fuelAgenda}:null)||'<p>Projection des dépôts non disponible.</p>';
  if(k==="h2")return vdH2Desk(g,u)+hydrogenOperations(g,u,true);
 }

 return marketOperatorNav("fuels")+geoBulletin(u)+`<section class="mkt-terminal mkt-energy">${vdMarketHeader("energy","COMPTOIR PHYSIQUE / STOCKS & LIVRAISON","Bourse de l’énergie","Prix de campagne. Compare les coûts de livraison et de production avant de passer un ordre.","Zone de négociation",e(u.market??"—"))}<div class="mkt-operator-note"><strong>Comptant, stock et livraison</strong><p>Le spot règle tes échanges au poste d’interconnexion. Le gaz et le pétrole sont livrés dans un dépôt. L’hydrogène passe par un dépôt raccordé à l’électrolyseur. Les ventes prélèvent le stock effectivement livré. Les prix ci-dessous n’incluent ni la conversion électrique ni les quotas.</p><div class=group>${button("view","Comparer les zones de prix",'data-v="arena"')}${button("view","Ouvrir le registre des quotas",'data-v="carbon"')+button("pc-part","Suivre les flux vers la caisse",'data-v="fuels" data-k="trace"',"primary")}</div></div>${gasInfrastructureDesk(g,u.gasInfra?{...u.gasInfra,agenda:u.fuelAgenda}:null)}${exchangeView(g,u)}</section>`;
}

function contractsRetours(g,u){
 const supply=u.supplyOffers??[],o=u.offer,c=u.contract,h=u.hedge;
 const allClosed=Boolean(c), demand=g.demand??0;
 const rules='La prime est versée à l’échéance si la part de la demande réellement servie atteint le seuil. Pas de frais de signature.';
 const coverCards=supply.map(q=>{
  const pct=q.target*100, weak=demand>0&&Number.isFinite(g.coverage)&&g.coverage<pct;
  return '<article class=ct-offer><span class=label>GARANTIE DE SERVICE</span><h3>'+e(q.name)+'</h3><b class=ct-price>'+money(q.reward)+'</b><small class=ct-caption>Prime maximale, après livraison</small>'+
   row("Seuil de continuité",unit(pct,"%",1))+row("Durée",unit(q.ticks/12,"h simulées",0))+
   '<p class=ct-check>'+(allClosed?"Un contrat de fourniture est déjà en cours.":demand<=.01?"Pas de demande desservie au relevé actuel.":weak?"Le dernier relevé est sous le seuil.":"Le dernier relevé atteint le seuil.")+'</p>'+
   button("contract-review","Examiner le contrat",'data-k="'+e(q.key)+'" '+(allClosed?"disabled":""),"primary")+'</article>';
 }).join("");
 const rateGap=o?u.importPrice-o.rate:0,mw=o?Math.min(o.mw,u.exchangeNow??u.exchange):0,hr=o?o.ticks/12:0;
 const threshold=mw>0?o.rate+o.fee*1000/(mw*hr):null;
 const hedgeBlocked=h?"Une couverture est déjà active.":o&&g.cash<o.fee?"Il manque "+money(o.fee-g.cash)+" pour payer les frais.":"";
 const spread=rateGap<0?"Spot inférieur au plafond":rateGap>0?"Spot supérieur au plafond":"Spot au niveau du plafond";
 const check=u.marketOn===false?"Échanges coupés : aucun import ne profitera du plafond tant qu’ils restent fermés.":spread+" · "+unit(Math.abs(rateGap),"€/MWh d’écart",2)+".";
 const hedgeCard=o?'<article class=ct-offer><span class=label>COUVERTURE À L’ACHAT</span><h3>Plafond sur les imports</h3><b class=ct-price>'+unit(o.rate,"€/MWh",2)+'</b><small class=ct-caption>Le spot reste appliqué s’il est moins cher</small>'+
 row("Frais payés à la signature",money(o.fee))+row("Volume maximal · durée",unit(o.mw,"MW",0)+" · "+unit(hr,"h",0))+row("Seuil indicatif pour amortir les frais",unit(threshold,"€/MWh",2))+
 '<p class=meta>Seuil calculé avec '+unit(mw,"MW",1)+' importés en continu sur la durée. Avec moins d’imports ou moins d’heures au-dessus du plafond, il faut un prix plus élevé.</p><p class=ct-check>'+e(hedgeBlocked||check)+'</p>'+
 button("contract-review","Examiner la couverture",'data-k="hedge" '+(hedgeBlocked?"disabled":""),"primary")+'</article>':"";
 const active=c?'<p><strong>'+e(c.name)+'</strong> · '+remain(c.at,g.t)+'</p>'+row("Objectif",unit(c.target*100,"%",1))+row("Livraison cumulée",unit(c.cover,"%",2))+row("Énergie livrée / demandée",unit(c.served,"MWh",1)+" / "+unit(c.need,"MWh",1))+row("Prime à l’échéance si objectif atteint",money(c.reward)):'<p>Aucun engagement de fourniture.</p>';
 const protectedNow=h?row("Prix plafond",unit(h.rate,"€/MWh",2))+row("Flux au prix couvert à cet instant",unit(u.fixedMW,"MW",1))+row("Temps restant",remain(h.at,g.t)):'<p>Aucune couverture d’achat active.</p>';
 const recent=(u.contractRegister??[]).map(x=>'<li><b>'+e(x.name)+'</b><small>'+vdStockHour(x.at)+' · '+(x.kind==="supply"?unit(x.cover,"%",5)+" servis · "+(x.paid>0?money(x.paid)+" versés":"objectif non atteint · aucune prime"):'Couverture terminée')+'</small></li>').join("");
 const controls='<details class=ct-context><summary>Marché et compte d’exploitation</summary><div class=ct-context-grid>'+card("Réseau et prix",row("Puissance d’interconnexion disponible",unit(u.exchangeNow??u.exchange,"MW",1))+row("Import / export",unit(u.imported,"MW",1)+" / "+unit(u.spot,"MW",1))+row("Électricité appliquée / repère historique",unit(g.price,"€/MWh",2)+" / "+unit(g.referencePrice,"€/MWh",2))+row("Coût marginal du gaz",unit(u.marginal,"€/MWh",1))+button("view","Ouvrir les interconnexions",'data-v="arena"',"ghost"))+card("Compte d’exploitation",row("Produits",money(u.gross)+"/h")+row("Énergie et combustible",money(u.fuel)+"/h")+row("Pénalités de déficit",money(u.fine)+"/h")+row("Résultat net",money(u.net)+"/h"),"PROJECTION INSTANTANÉE")+'</div></details>';
 const pendingSupply=supplyPending();
 const supplyFollow=(pendingSupply?'<p role=status>Une signature de fourniture est en attente de vérification. '+button("supply-status","Vérifier la même signature",'data-id="'+e(pendingSupply)+'"',"primary")+'</p>':'')+
  (u.supplyReceipts??[]).map(r=>button("supply-status","Voir le reçu · "+r.model,'data-id="'+e(r.id)+'"',"ghost")).join("");
 const pendingHedge=hedgePending(), lastHedge=u.hedgeReceipts?.[0];
 const hedgeFollow=(pendingHedge?'<p role=status>Une couverture est en attente de vérification. '+button("hedge-status","Vérifier le même reçu de couverture",'data-id="'+e(pendingHedge)+'"',"primary")+'</p>':'')+
  (lastHedge?button("hedge-status","Voir le reçu de couverture",'data-id="'+e(lastHedge.id)+'"',"ghost"):"");
 return marketOperatorNav("powerdesk")+'<section class="mkt-terminal mkt-contracts">'+vdMarketHeader("contracts","REGISTRE CONTRACTUEL","Contrats et garanties","Choisis ce que tu veux garantir, puis suis la livraison ou la couverture jusqu’au règlement.","Import au comptant",unit(u.importPrice,"€/MWh",2))+
 '<div class=ct-summary><div><span>Demande servie actuellement</span><strong>'+unit(g.coverage,"%",2)+'</strong></div><div><span>Interconnexion disponible</span><strong>'+unit(u.exchangeNow??u.exchange,"MW",1)+'</strong></div><div><span>Import au comptant, frais inclus</span><strong>'+unit(u.importPrice,"€/MWh",2)+'</strong></div></div><div class=ct-deals><div class=label>OFFRES À EXAMINER</div><h3>Qu’est-ce que tu veux garantir ?</h3><p>'+rules+'</p><div class=ct-offers>'+coverCards+hedgeCard+'</div></div><div class=ct-follow>'+card("Fourniture en cours",active+supplyFollow)+card("Couverture en cours",protectedNow+hedgeFollow)+card("Derniers règlements",recent?'<ul class=ct-ledger>'+recent+'</ul>':'<p>Aucun règlement récent enregistré sur ce registre.</p>')+'</div>'+controls+
 '<div class=ct-links>'+button("view","Voir les appels d’offres publics",'data-v="tenders"',"ghost")+button("view","Demander un avis indépendant",'data-v="advisory"',"ghost")+'</div></section>';
}
const hedgePendingKey="volt.hedge.pending";
let hedgeReceiptMemory=null,hedgeBusy=false;
const validHedgeRef=id=>typeof id==="string"&&/^hg-[a-f0-9]{32}$/.test(id);
function hedgePending(){
 try{const id=sessionStorage.getItem(hedgePendingKey);if(validHedgeRef(id))return id;}catch{}
 return hedgeReceiptMemory;
}
function hedgeRemember(id){
 hedgeReceiptMemory=id;try{if(id)sessionStorage.setItem(hedgePendingKey,id);else sessionStorage.removeItem(hedgePendingKey);}catch{}
}
function hedgeReceiptUi(q){
 const issued=q.status==="issued",done=q.status==="completed";
 modal('<div class=label>CONTRATS / COUVERTURE DES ACHATS</div><h2>'+e(issued?"Examiner la couverture":done?"Reçu de couverture signée":"Couverture non signée")+'</h2>'+
 row("Référence",e(q.id))+row("Plafond à l’achat",unit(q.rate,"€/MWh",2))+row(done?"Débit enregistré":"Frais à la signature",money(q.cost))+
 row("Volume maximal",unit(q.mw,"MW",0))+row(done?"Fin de la couverture":"Durée de couverture",done?e(caseMoment(q.at)):unit(q.hours,"h simulées",0))+
 (issued?row("Devis valable jusqu’à",e(caseMoment(q.expires)))+'<p>Le spot reste appliqué s’il est moins cher. Aucune puissance n’est réservée ; les frais ne sont pas remboursables.</p>':'<p>'+e(q.message??"")+'</p>')+
 '<div class=group>'+(issued?button("hedge-confirm","Confirmer et payer · "+money(q.cost),'data-id="'+e(q.id)+'"',"primary"):"")+button("close","Fermer","","ghost")+'</div>');
}
async function hedgeReceiptAction(id,confirm=false){
 if(hedgeBusy||!validHedgeRef(id)||confirm&&hedgePending()&&hedgePending()!==id)return;
 if(confirm)hedgeRemember(id);
 hedgeBusy=true;
 try{
  const x=confirm?await api("/api/play",{op:"hedgeConfirm",view:"powerdesk",id}):await api("/api/hedge/status",{id}),q=x.order;
  if(q?.id!==id||!["issued","completed","refused","expired"].includes(q.status))throw Error("statut inconnu");
  if(q.status!=="issued"&&hedgePending()===id)hedgeRemember(null);
  if(q.status==="completed")try{await read(true);}catch{}
  hedgeReceiptUi(q);
 }catch{toast("Statut indisponible : vérifie la même référence, sans signer à nouveau.");if(hedgePending()===id){if($("modal")?.open)$("modal").close();if(snapshot)show(snapshot,true);}}
 finally{hedgeBusy=false;}
}
async function hedgeIssueUi(){
 const pending=hedgePending();if(pending){await hedgeReceiptAction(pending);return;}
 if(hedgeBusy)return;
 const from=tab;hedgeBusy=true;
 try{
  const x=await api("/api/play",{op:"hedgeIssue",view:"powerdesk"}),q=x.order;
  if(tab!==from)return;
  if(q?.status==="issued"&&validHedgeRef(q.id))hedgeReceiptUi(q);
  else toast(q?.message??"Le devis de couverture est indisponible. Aucun débit.");
 }catch{toast("Le devis n’a pas pu être affiché. Aucun paiement demandé.");}
 finally{hedgeBusy=false;}
}

const supplyPendingKey="volt.supply.pending";
let supplyReceiptMemory=null,supplyBusy=false;
const validSupplyRef=id=>typeof id==="string"&&/^sc-[a-f0-9]{32}$/.test(id);
function supplyPending(){
 try{const id=sessionStorage.getItem(supplyPendingKey);if(validSupplyRef(id))return id;}catch{}
 return supplyReceiptMemory;
}
function supplyRemember(id){
 supplyReceiptMemory=id;try{if(id)sessionStorage.setItem(supplyPendingKey,id);else sessionStorage.removeItem(supplyPendingKey);}catch{}
}
function supplyReceiptUi(q){
 const issued=q.status==="issued",done=q.status==="completed";
 const settlement=done?snapshot?.ui?.contractRegister?.find(x=>x.kind==="supply"&&x.ref===q.id):null;
 modal('<div class=label>CONTRATS / FOURNITURE</div><h2>'+e(issued?q.model:done?"Reçu de contrat signé":"Contrat non signé")+'</h2>'+
  row("Référence",e(q.id))+row("Offre",e(q.model))+row("Débit à la signature","Aucun")+row("Seuil à l’échéance",unit(q.target*100,"%",1))+
  row("Prime possible",money(q.reward))+row(done?"Échéance du contrat":"Durée",done?e(caseMoment(q.at)):unit(q.hours,"h simulées",0))+
  (settlement?row("Règlement",settlement.paid>0?"Objectif atteint · "+money(settlement.paid)+" versés":"Objectif non atteint · aucune prime"): "")+
  (issued?row("Offre valable jusqu’à",e(caseMoment(q.expires)))+'<p>La prime n’est versée à l’échéance que si le seuil de fourniture est atteint.</p>':'<p>'+e(q.message??"")+'</p>')+
  '<div class=group>'+(issued?button("supply-confirm","Signer sans frais",'data-id="'+e(q.id)+'"',"primary"):"")+button("close","Fermer","","ghost")+'</div>');
}
async function supplyReceiptAction(id,confirm=false){
 if(supplyBusy||!validSupplyRef(id)||confirm&&supplyPending()&&supplyPending()!==id)return;
 if(confirm)supplyRemember(id);
 supplyBusy=true;
 try{
  const x=confirm?await api("/api/play",{op:"supplyConfirm",view:"powerdesk",id}):await api("/api/supply/status",{id}),q=x.order;
  if(q?.id!==id||!["issued","completed","refused","expired"].includes(q.status))throw Error("statut inconnu");
  if(q.status!=="issued"&&supplyPending()===id)supplyRemember(null);
  if(q.status==="completed")try{await read(true);}catch{}
  supplyReceiptUi(q);
 }catch{toast("Statut indisponible : vérifie la même référence, sans signer à nouveau.");if(supplyPending()===id){if($("modal")?.open)$("modal").close();if(snapshot)show(snapshot,true);}}
 finally{supplyBusy=false;}
}
async function openContractReview(k,g,u){
 if(k==="hedge"){void hedgeIssueUi();return;}
 const pending=supplyPending();if(pending){await supplyReceiptAction(pending);return;}
 if(!u||!g||!u.supplyOffers?.some(q=>q.key===k)||u.contract||supplyBusy)return;
 const from=tab;supplyBusy=true;
 try{
  const x=await api("/api/play",{op:"supplyIssue",view:"powerdesk",k}),q=x.order;
  if(tab!==from)return;
  if(q?.status==="issued"&&validSupplyRef(q.id))supplyReceiptUi(q);
  else toast(q?.message??"Le contrat est indisponible. Aucun engagement.");
 }catch{toast("L’offre n’a pas pu être affichée. Aucune signature demandée.");}
 finally{supplyBusy=false;}
}


function geoBulletin(u){
 const q=u.geo;if(!q)return "";
 const effects=[Math.abs(q.gas)>.01?"Gaz "+vdSigned(q.gas,n=>unit(n,"€/MWh thermique",1)):"",Math.abs(q.oil)>.01?"Pétrole "+vdSigned(q.oil,n=>unit(n,"€/baril",1)):"",Math.abs(q.power)>.01?"Électricité "+vdSigned(q.power,n=>unit(n,"€/MWh",1)):"",q.capacity>.001?"Capacité commerciale −"+unit(q.capacity*100,"%",1):""].filter(Boolean);
 return `<section class="mkt-operator-note geo-bulletin"><div class=label>BULLETIN DE CAMPAGNE · ${e(q.category)}</div><strong>${e(q.title)}</strong><p>${e(q.news)}</p><p class=meta>${effects.map(e).join(" · ")} · Effets calculés pour ta zone.</p></section>`;
}

// The browser holds one unresolved direct market order across tabs/reloads.
// A lost response can only reopen that reference, never make up a new one.
const marketPendingKey="volt.market.request.v1", marketPendingLock="volt-market-request";
let marketOrderBusy=false;
const marketIsRef=x=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x);
const marketActionLabels={externalCreditSign:"Souscription d’un prêt",crisisStart:"Déclencher le scénario 2022",crisisApply:"Arbitrage énergétique",competitionAccept:"Accord avec un concurrent",privateLinkBuild:"Construction d’une liaison privée",
 block:"Achat d’un bloc d’actions",blockSell:"Vente d’un bloc d’actions",
 carbonBuy:"Achat de 500 quotas CO₂",carbonSell:"Vente de 500 quotas CO₂",
 cryptoBuy:"Achat crypto",cryptoSell:"Vente crypto",xchSell:"Vente XCH au marché",offshoreApply:"Concession offshore",offshoreAdvance:"Lot offshore",upstreamBuild:"Construction amont",upstreamActivate:"Exploitation amont"
};
const marketCryptoAction=type=>type==="cryptoBuy"||type==="cryptoSell";
function marketValidCrypto(q){
 return marketCryptoAction(q.type)&&typeof q.k==="string"&&/^[A-Z0-9]{1,12}$/.test(q.k)&&
  typeof q.quote==="string"&&q.quote.startsWith("ct:")&&q.quote.length<=180&&
  (q.type==="cryptoBuy"?[10,50,200].includes(q.amount):[25,50,100].includes(q.percent));
}
function marketValidXch(q){
 return Number.isSafeInteger(q.id)&&q.id>0&&Number.isSafeInteger(q.xchAtoms)&&q.xchAtoms>0&&
  Number.isSafeInteger(q.limitPriceCents)&&q.limitPriceCents>=0&&typeof q.quote==="string"&&/^xch1(?::[0-9]+){7}$/.test(q.quote);
}
const marketCreditValid=q=>q.type==="externalCreditSign"&&typeof q.k==="string"&&/^[a-z]{1,20}$/.test(q.k)&&
 Number.isInteger(q.amount)&&q.amount>=500&&q.amount<=18000&&typeof q.quote==="string"&&/^multi-[a-z]+-[a-z]+(?:-\d{1,14}){5}$/.test(q.quote);
const marketCrisis=type=>["crisisStart","crisisApply"].includes(type);
const marketCrisisValid=q=>marketCrisis(q.type)&&
 (q.type==="crisisStart"?["moderate","reference","severe"]:["sleep","storage","market"]).includes(q.k)&&
 typeof q.quote==="string"&&/^ec1:(?:start:[0-9]{1,12}|(?:sleep|battery|fuel|private|market):[0-9]{1,12}:[a-f0-9]{8})$/.test(q.quote);
const marketCompetitionValid=q=>Number.isSafeInteger(q.id)&&q.id>0&&typeof q.quote==="string"&&/^ci1(?::[a-z0-9-]+){6}$/.test(q.quote);
const marketLot4=type=>["offshoreApply","offshoreAdvance","upstreamBuild","upstreamActivate","privateLinkBuild"].includes(type);
const marketPendingLabel=q=>marketActionLabels[q.type]+(q.type==="xchSell"?" · ferme nº "+q.id:marketCryptoAction(q.type)?" · "+q.k:"");
function marketPending(){
 try{
  const raw=localStorage.getItem(marketPendingKey);if(raw===null)return null;
  const q=JSON.parse(raw);
  if(!Object.hasOwn(marketActionLabels,q.type)||!marketIsRef(q.requestRef)||!(q.scope==="legacy"||marketIsRef(q.scope)))return {invalid:true};
  if(q.type.startsWith("block")&&(!Number.isSafeInteger(q.id)||q.id<0))return {invalid:true};
  if(marketCryptoAction(q.type)&&!marketValidCrypto(q)||q.type==="xchSell"&&!marketValidXch(q)||marketLot4(q.type)&&!lot4Payload(q)||q.type==="competitionAccept"&&!marketCompetitionValid(q)||marketCrisis(q.type)&&!marketCrisisValid(q)||q.type==="externalCreditSign"&&!marketCreditValid(q))return {invalid:true};
  return q;
 }catch{return {invalid:true};}
}
function marketPendingPanel(tab){
 if(!["rivals","carbon","cryptomarket","xchmarket","offshore","upstream","connections","ops","mining","map","market"].includes(tab))return "";
 const p=marketPending();
 return !p?"":p.invalid?'<p class=warn>La référence locale est illisible. Aucun nouvel ordre direct ne sera envoyé depuis ce navigateur.</p>':
  '<div class="tile mkt-pending" role=status><strong>Ordre direct à vérifier</strong><p>'+e(marketPendingLabel(p))+'</p>'+
  button("market-order-status","Vérifier le même reçu","","primary")+'</div>';
}
function marketPendingModal(q,msg="Aucun nouvel ordre n’est envoyé par la lecture du reçu."){
 modal('<div class=label>MARCHÉS / COMMANDE À VÉRIFIER</div><h2>'+e(marketPendingLabel(q))+'</h2>'+
  row("Référence",e(q.requestRef))+'<p>'+e(msg)+'</p><div class=group>'+button("market-order-status","Vérifier le reçu","","primary")+
  button("market-order-retry","Reprendre la même référence","","ghost")+button("close","Fermer","","ghost")+'</div>');
}
function marketReviewDirect(type,id){
 const p=marketPending();
 if(p?.invalid){toast("Référence locale indisponible. Aucun ordre envoyé.");return;}
 if(p&&p.scope===snapshot?.game?.marketOrderScope){marketPendingModal(p);return;}
 if(!snapshot?.game?.marketOrderScope||!Object.hasOwn(marketActionLabels,type))return;
 const rival=type.startsWith("block")?snapshot.ui.rivals?.find(r=>r.i===id):null;
 if(type.startsWith("block")&&!rival)return;
 modal('<div class=label>MARCHÉS / ORDRE DIRECT</div><h2>'+e(marketActionLabels[type])+'</h2>'+
  (rival?row("Société",e(rival.name))+row("Volume","50 000 actions"):row("Volume","500 quotas"))+
  '<p>Le moteur fixe le prix à l’exécution. La confirmation crée une référence unique : en cas de coupure, vérifie le reçu avant de continuer.</p><div class=group>'+
  button("market-order-confirm","Confirmer l’ordre",'data-k="'+type+'"'+(rival?' data-id="'+id+'"':''),"primary")+
  button("close","Annuler","","ghost")+'</div>');
}
function marketRenderReceipt(q){
 const credit=q.type==="externalCreditSign"?(q.credit??null):null;
 const eur=c=>new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(c/100);
 modal('<div class=label>'+(q.type==="externalCreditSign"?"BANQUE":"MARCHÉS")+' / REÇU SERVEUR</div><h2>'+e(q.type==="externalCreditSign"?(q.status==="completed"?"Prêt souscrit":"Prêt refusé"):(q.status==="completed"?"Ordre enregistré":"Ordre refusé"))+'</h2>'+
  row("Référence",e(q.id))+row("Heure simulée",e(caseMoment(q.at)))+
  (q.type==="xchSell"&&Number.isSafeInteger(q.grossCents)?row("Produit brut",e(xchEUR(q.grossCents)))+row("Frais",e(xchEUR(q.feeCents))):"")+
  row("Mouvement de caisse",e(new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",signDisplay:"exceptZero"}).format(q.amountCents/100)))+
  (credit?row("Contrat","nº "+credit.loanId+" · "+e(credit.lender))+row("Capital versé",e(eur(credit.principalCents)))+
   row("Frais débités",e(eur(credit.feeCents)))+row("Mensualité",e(eur(credit.paymentCents)))+row("Première échéance",e(caseMoment(credit.due))):"")+
  (q.type==="externalCreditSign"||marketCrisis(q.type)||marketLot4(q.type)||q.type==="competitionAccept"?"":row("Variation de position",e(new Intl.NumberFormat("fr-FR",{signDisplay:"exceptZero",maximumFractionDigits:q.type==="xchSell"?8:marketCryptoAction(q.type)?12:0}).format(q.quantity))+' '+e(q.unit)))+
  '<p>'+e(q.message)+'</p>'+button("close","Fermer","","ghost"));
}
async function marketOrderUi(kind,btn,pick){
 if(marketOrderBusy||busy||btn?.disabled)return;
 const intent=voltBeginDialogIntent(btn),scope=snapshot?.game?.marketOrderScope;
 if(!scope)return;
 marketOrderBusy=true;if(btn)btn.disabled=true;
 const run=async()=>{
  let q=marketPending();
  if(q?.invalid){toast("Référence locale indisponible. Aucun ordre envoyé.");return;}
  if(q&&q.scope!==scope){
   if(kind!=="confirm"){toast("Cette référence appartient à une autre campagne. Elle ne sera pas rejouée.");return;}
   q=null;
  }
  if(kind==="confirm"&&q){voltUseDialogIntent(intent,()=>marketPendingModal(q));return;}
  if(kind==="confirm"){
   let payload;
   if(pick?.k==="externalCreditSign"){
    payload={type:pick.k,k:pick.lender,amount:Number(pick.amount),quote:pick.q};if(!marketCreditValid(payload))return;
   }else if(marketCrisis(pick?.k)){
    payload={type:pick.k,k:pick.choice,quote:pick.q};if(!marketCrisisValid(payload))return;
   }else if(pick?.k==="competitionAccept"){
    payload={type:pick.k,id:Number(pick.id),quote:pick.q};if(!marketCompetitionValid(payload))return;
   }else if(marketLot4(pick?.k)){
    const info=lot4Payload(pick);if(!info)return;
    payload={...info,...(info.type==="upstreamActivate"?{}:{quote:pick.q})};
   }else if(pick?.k==="xchSell"){
    payload={type:"xchSell",id:Number(pick.id),xchAtoms:Number(pick.atoms),limitPriceCents:Number(pick.limit),quote:pick.q};
    if(!marketValidXch(payload))return;
   }else if(pick?.side==="buy"||pick?.side==="sell"){
    payload={type:pick.side==="buy"?"cryptoBuy":"cryptoSell",k:pick.k,quote:pick.q,[pick.side==="buy"?"amount":"percent"]:Number(pick.size)};
    if(!marketValidCrypto(payload))return;
   }else{
    if(!Object.hasOwn(marketActionLabels,pick?.k)||marketCryptoAction(pick.k)||pick.k.startsWith("block")&&(!Number.isSafeInteger(Number(pick.id))||pick.id===""))return;
    payload={type:pick.k,...(pick.k.startsWith("block")?{id:Number(pick.id)}:{})};
   }
   q={...payload,requestRef:crypto.randomUUID(),scope};
   try{localStorage.setItem(marketPendingKey,JSON.stringify(q));}
   catch{toast("Impossible de conserver la référence. Aucun ordre envoyé.");return;}
  }
  if(!q)return;
  const route=q.type==="externalCreditSign"?"market":marketCrisis(q.type)?"ops":q.type==="competitionAccept"?"rivals":marketLot4(q.type)?(q.type==="privateLinkBuild"?"connections":q.type.startsWith("offshore")?"offshore":"upstream"):q.type==="xchSell"?"xchmarket":marketCryptoAction(q.type)?"cryptomarket":q.type.startsWith("block")?"rivals":"carbon";
  const x=kind==="status"?await api("/api/market-order/status",{id:q.requestRef,scope}):
   await api("/api/play",{op:"action",view:route,action:q});
  const receipt=x?.marketReceipt;
  if(receipt?.id===q.requestRef){
   try{if(marketPending()?.requestRef===q.requestRef)localStorage.removeItem(marketPendingKey);}catch{}
   if(typeof read==="function"&&(tab===route||marketCrisis(q.type)&&tab==="mining"||q.type==="competitionAccept"&&["map","offshore"].includes(tab)))void read();
   if(!voltUseDialogIntent(intent,()=>marketRenderReceipt(receipt)))toast(receipt.status==="completed"?"Ordre enregistré. Le relevé sera actualisé.":"Ordre refusé. Aucun mouvement pour cette référence.");
   return;
  }
  voltUseDialogIntent(intent,()=>marketPendingModal(q,x?.error??"Aucun reçu ne confirme encore cet ordre. Tu peux reprendre cette référence, sans générer un nouvel ordre."));
 };
 try{if(navigator.locks?.request)await navigator.locks.request(marketPendingLock,run);else await run();}
 catch{const pending=marketPending();if(pending&&!pending.invalid)voltUseDialogIntent(intent,()=>marketPendingModal(pending,"Réponse interrompue. Vérifie le reçu ou reprends strictement cette référence."));}
 finally{marketOrderBusy=false;if(btn?.isConnected)btn.disabled=false;}
}

const ppaReasons={"public-first":"Effacé · desserte publique prioritaire","disconnected":"Secteur non raccordé",
 "spot-ceiling":"En veille · seuil spot dépassé","capacity":"Puissance résiduelle insuffisante"};
const ppaDraft={z:null,kind:"industrial",mw:2,days:30,rate:100};
let ppaPreview=null,ppaEndPreview=null,ppaFeedback="",ppaWorking=false,ppaLast=null,ppaSafeRetry=false,ppaPendingMemory=null;
const ppaPendingKey="volt.ppa.pending.v1";
const ppaEUR=c=>unit(c/100,"€",2);
function ppaPending(){
 try{return JSON.parse(localStorage.getItem(ppaPendingKey)??"null")??ppaPendingMemory;}catch{return ppaPendingMemory;}
}
function ppaRemember(a){
 ppaPendingMemory=a;
 try{if(a)localStorage.setItem(ppaPendingKey,JSON.stringify(a));else localStorage.removeItem(ppaPendingKey);}catch{}
}
const ppaInputs=form=>{const d=new FormData(form);return {z:Number(d.get("z")),kind:String(d.get("kind")),mw:Number(d.get("mw")),days:Number(d.get("days")),rate:Number(d.get("rate"))};};
function ppaConduite(d){
 if(!d)return "";
 const x=d.totals;
 return `<section class="card vd-ppa-panel" id="vd-ppa-live"><p class=label>Conduite / Fourniture directe</p><h2>PPA industriels</h2>
 <p>Les clients publics sont servis avant les contrats bilatéraux. Chaque pas déficitaire est comptabilisé en Banque.</p>
 ${row("Engagement",unit(x.contractedMW,"MW",2))}${row("Puissance livrée",unit(x.deliveredMW,"MW",2))}${row("Effacée ou non livrée",unit(x.withheldMW,"MW",2))}
 ${row("Facturé au dernier pas projeté",ppaEUR(x.revenueCents))}${row("Pénalité au même pas",ppaEUR(x.penaltyCents))}
 ${d.contracts.filter(q=>q.status==="active"&&q.current?.reason).map(q=>row(e(q.buyer),e(ppaReasons[q.current.reason]??q.current.reason))).join("")}
 ${button("pc-part","Ouvrir les PPA dans Marchés",'data-v="arena" data-k="ppa"',"ghost")}</section>`;
}
function ppaDesk(g,d){
 if(!d)return `<section id="vd-ppa-desk" class=card><h2>PPA industriels</h2><p>Données contractuelles indisponibles.</p></section>`;
 const sites=d.sites,selected=sites.some(s=>s.z===ppaDraft.z)?ppaDraft.z:sites[0]?.z,
  q=ppaPreview,ending=ppaEndPreview,pending=ppaPending(),scope=g.marketOrderScope??"legacy";
 const selectedBuyer=d.customers.find(x=>x.kind===ppaDraft.kind)??d.customers[0];
 const quoted=q&&q.ok&&g.t<q.validUntil&&q.scope===scope,
  locked=Boolean(ppaWorking||pending), state=(ok)=>ok?"":'disabled',
  date=t=>typeof caseMoment==="function"?caseMoment(t):"Tick "+t;
 return `<section class="mkt-terminal vd-ppa-panel" id="vd-ppa-desk">
 <p class=label>Marchés / Fourniture bilatérale</p><h2>PPA industriels B2B</h2>
 <p>Négocie un prix fixe par MWh livré avec une industrie ou un centre de données. La capacité publique passe d’abord. Tout MWh contractuel non livré entraîne la pénalité prévue, y compris si le plafond spot s’active.</p>
 <p class=meta>La livraison utilise le surplus réellement transportable. Un complément spot est admissible si son coût livré n’excède pas le prix signé. Pas de recette pour une énergie non livrée.</p>
 <div class=tiles><article class=tile><h3>Négocier un contrat</h3>
 <form id="vd-ppa-negotiate" class="vd-ppa-form">
  <label>Secteur<select name="z" required>${sites.map(s=>`<option value="${s.z}" ${s.z===selected?"selected":""}>${e(s.place)}</option>`).join("")}</select></label>
  <label>Client<select name="kind" required>${d.customers.map(b=>`<option value="${b.kind}" ${b.kind===ppaDraft.kind?"selected":""}>${e(b.label+" · "+b.buyer)}</option>`).join("")}</select></label>
  <label>Puissance (MW)<input name="mw" type="number" min="1" max="28" step="1" required value="${e(ppaDraft.mw)}"></label>
  <label>Durée (jours simulés)<input name="days" type="number" min="7" max="180" step="1" required value="${e(ppaDraft.days)}"></label>
  <label>Tarif fixe (€/MWh)<input name="rate" type="number" min="85" max="170" step="1" required value="${e(ppaDraft.rate)}"></label>
  <button type="submit" class="btn primary" ${state(sites.length&&!locked)}>Calculer le devis</button>
 </form>
 <p class=meta>Plage indicative du client sélectionné : ${selectedBuyer.minRate} à ${selectedBuyer.maxRate} €/MWh.</p>
 ${q?.ok===false?`<p class=warn>${e(q.reason)}</p>`:quoted?`<section aria-label="Devis PPA" class="card"><h4>${e(q.buyer)} · ${e(q.place)}</h4>
 ${row("Puissance et durée",unit(q.mw,"MW",0)+" · "+unit(q.days,"jours",0))}${row("Tarif fixe",unit(q.rate,"€/MWh livré",0))}
 ${row("Pénalité de livraison",unit(q.penaltyRate,"€/MWh non livré",0))}${row("Indemnité de résiliation anticipée",ppaEUR(q.terminationCents))}
 ${row("Validité de la proposition",e(date(q.validUntil)))}<p>Aucun débit ni paiement à la signature. Le contrat commence à la confirmation.</p>
 ${button("ppa-sign","Confirmer la signature",state(!locked),"primary")}</section>`:q?.ok?"<p>Ce devis a expiré. Recalcule-le avant de signer.</p>":""}</article>
 <article class=tile><h3>Situation au pas courant</h3>
 ${row("Puissance engagée",unit(d.totals.contractedMW,"MW",2))}${row("Puissance livrée",unit(d.totals.deliveredMW,"MW",2))}
 ${row("Non livrée",unit(d.totals.withheldMW,"MW",2))}${row("Vente au tarif signé",ppaEUR(d.totals.revenueCents))}
 ${row("Pénalité comptable",ppaEUR(d.totals.penaltyCents))}
 <p>Sur 5 minutes simulées. Le résultat est enregistré avec les flux d’exploitation du relevé bancaire.</p>
 ${button("pc-part","Voir le relevé banque",'data-v="market" data-k="statement"',"ghost")}
 </article></div>
 <p id="vd-ppa-feedback" role=status>${e(ppaFeedback)}</p>
 ${pending?`<div class=warn><p>Ordre PPA à vérifier. Aucune nouvelle référence ne peut être créée tant que le statut est inconnu.</p>
 ${button("ppa-check","Vérifier le reçu",state(!ppaWorking),"primary")}${ppaSafeRetry&&pending.scope===scope?button("ppa-retry","Rejouer exactement le même ordre",state(!ppaWorking),"ghost"):""}
 ${pending.scope!==scope?button("ppa-forget","Écarter la référence de l’ancienne campagne",state(!ppaWorking),"ghost"):""}</div>`:""}
 ${ppaLast?`<div class=card aria-label="Reçu serveur"><strong>${e(ppaLast.message)}</strong><p>Référence : ${e(ppaLast.id)} · ${ppaEUR(ppaLast.amountCents)}</p></div>`:""}
 <h3>Registre contractuel</h3>
 ${d.contracts.length?`<div class=tiles>${d.contracts.map(c=>`<article class=tile data-ppa-contract="${c.id}">
 <h4>${e(c.buyer)} · PPA nº ${c.id}</h4><p>${e(c.place)} · ${c.status==="active"?"Actif":c.status==="ended"?"Résilié":"Échu"}</p>
 ${row("Puissance et tarif",unit(c.mw,"MW",0)+" · "+unit(c.rate,"€/MWh",0))}
 ${row("Début / Échéance",e(date(c.startAt)+" / "+date(c.endAt)))}${row("Pénalité",unit(c.penaltyRate,"€/MWh non livré",0))}
 ${row("Livraison cumulée",unit(c.stats.deliveredMWh,"MWh",3))}${row("Total vendu / pénalisé",ppaEUR(c.stats.revenueCents)+" / "+ppaEUR(c.stats.penaltyCents))}
 ${c.current?.reason?`<p><b>${e(ppaReasons[c.current.reason]??c.current.reason)}</b> · ${unit(c.current.withheldMW,"MW",2)} non livrés</p>`:""}
 <p class=meta>Reçu de signature : ${e(c.signedRef)}${c.endedRef?" · Résiliation : "+e(c.endedRef):""}</p>
 ${c.termination?button("ppa-review-end","Examiner la résiliation",`data-id="${c.id}" ${state(!locked)}`,"ghost"):""}
 ${ending?.id===c.id&&ending.scope===scope?`<section class=card><p>Résiliation immédiate : ${ppaEUR(ending.feeCents)} d’indemnité. Plus de fourniture ni pénalité à compter de la confirmation.</p>
 ${button("ppa-end","Confirmer la résiliation",state(!locked&&ending.affordable),"danger")}
 ${button("ppa-close-end","Annuler","","ghost")}</section>`:""}
 </article>`).join("")}</div>`:"<p>Aucun PPA enregistré.</p>"}</section>`;
}
function ppaDraw(){
 if(tab==="arena"&&vdArenaMode==="ppa"&&snapshot)show(snapshot,true);
}
async function ppaLookup(action){
 ppaWorking=true;ppaSafeRetry=false;
 try{
  const x=await api("/api/ppa/status",{id:action.requestRef,scope:action.scope});
  if(!x.ok){ppaFeedback=x.error??"Statut indisponible.";return;}
  if(x.ppaReceipt){
   ppaLast=x.ppaReceipt;ppaFeedback=x.ppaReceipt.message;ppaRemember(null);
   ppaPreview=null;ppaEndPreview=null;
   await read(true);
  }else{ppaFeedback="Aucun reçu confirmé. Tu peux rejouer exactement le même ordre.";ppaSafeRetry=true;}
 }catch{ppaFeedback="Vérification indisponible : l’ordre reste en attente.";}
 finally{ppaWorking=false;ppaDraw();}
}
async function ppaSubmit(action){
 ppaWorking=true;ppaSafeRetry=false;ppaRemember(action);
 ppaFeedback="Vérification de la demande en cours…";ppaDraw();
 try{
  const x=await api("/api/play",{op:"action",view:"arena",action});
  if(x.ppaReceipt){
   ppaLast=x.ppaReceipt;ppaFeedback=x.ppaReceipt.message;ppaRemember(null);ppaPreview=null;ppaEndPreview=null;
   if(tab==="arena"&&vdArenaMode==="ppa")show(x,true);
  }else if(x.ok&&x.rejected&&x.ppaDeferred===false){
   ppaFeedback=x.msg??"Ordre refusé sans effet.";
   ppaRemember(null);ppaPreview=null;ppaEndPreview=null;
  }else ppaFeedback=x.error??x.msg??"Statut incertain. Vérifie le même reçu.";
 }catch{ppaFeedback="Réponse perdue. Vérifie la même référence avant tout nouvel ordre.";}
 finally{ppaWorking=false;ppaDraw();}
}
if(typeof document!=="undefined"){
 document.addEventListener("input",ev=>{
  const form=ev.target?.closest?.("#vd-ppa-negotiate");
  if(form)Object.assign(ppaDraft,ppaInputs(form));
 });
 document.addEventListener("submit",async ev=>{
  const form=ev.target;
  if(form?.id!=="vd-ppa-negotiate")return;
  ev.preventDefault();
  if(ppaWorking||ppaPending())return;
  ppaWorking=true;ppaPreview=null;ppaFeedback="";
  Object.assign(ppaDraft,ppaInputs(form));
  try{
   const x=await api("/api/play",{op:"ppaQuote",view:"arena",quote:{...ppaDraft}});
   ppaPreview=x.ui?.ppaQuote?{...x.ui.ppaQuote,scope:x.game?.marketOrderScope??"legacy"}:{ok:false,reason:x.error??x.msg??"Devis indisponible."};
  }catch{ppaPreview={ok:false,reason:"Devis indisponible. Aucun engagement."};}
  finally{ppaWorking=false;ppaDraw();}
 });
 document.addEventListener("click",ev=>{
  const b=ev.target?.closest?.('button[data-a^="ppa-"]');
  if(!b||b.disabled||ppaWorking||tab!=="arena"||vdArenaMode!=="ppa")return;
  ev.preventDefault();ev.stopImmediatePropagation();
  const type=b.dataset.a,scope=snapshot?.game?.marketOrderScope??"legacy",pending=ppaPending();
  if(type==="ppa-check"&&pending){void ppaLookup(pending);return;}
  if(type==="ppa-retry"&&pending?.scope===scope&&ppaSafeRetry){void ppaSubmit(pending);return;}
  if(type==="ppa-forget"&&pending&&pending.scope!==scope){ppaRemember(null);ppaFeedback="Référence de l’ancienne campagne écartée.";ppaDraw();return;}
  if(pending)return;
  if(type==="ppa-review-end"){
   const c=snapshot?.ui?.ppa?.contracts.find(x=>x.id===Number(b.dataset.id));
   if(c?.termination)ppaEndPreview={...c.termination,scope};
   ppaDraw();return;
  }
  if(type==="ppa-close-end"){ppaEndPreview=null;ppaDraw();return;}
  if(type==="ppa-sign"&&ppaPreview?.ok&&ppaPreview.scope===scope&&snapshot.game.t<ppaPreview.validUntil){
   const {z,kind,mw,days,rate,token}=ppaPreview;
   const values={z,kind,mw,days,rate}, form=document.getElementById("vd-ppa-negotiate");
   if(form&&JSON.stringify(ppaInputs(form))!==JSON.stringify(values)){
    ppaPreview=null;ppaFeedback="Les conditions ont changé : recalcule le devis.";ppaDraw();return;
   }
   void ppaSubmit({type:"ppaSign",...values,quote:token,requestRef:crypto.randomUUID(),scope});return;
  }
  if(type==="ppa-end"&&ppaEndPreview?.affordable&&ppaEndPreview.scope===scope){
   void ppaSubmit({type:"ppaEnd",id:ppaEndPreview.id,quote:ppaEndPreview.token,requestRef:crypto.randomUUID(),scope});return;
  }
 },true);
}
