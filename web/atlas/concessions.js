const concessionGroupTitle={capital:"Cofinancer le projet",sale:"Proposer le rachat du droit"};
const concessionStatus={active:"Participation en cours",pending:"Demande de cession à l’étude",settled:"Participation réglée",loss:"Participation réglée avec perte",transferred:"Droit local acquis",declined:"Cession refusée · fonds restitués"};
function concessionMarkupButton(q){
 return button("concession-review","Examiner "+(q.type==="capital"?"le partenariat":"la cession"),`data-kind="${e(q.type)}" data-id="${q.i}" ${q.type==="sale"?`data-z="${q.z}"`:""} ${q.available?"":"disabled"}`,"primary");
}
function concessionOffer(g,q){
 if(q.type==="sale")return `<article class=concession-offer><p class=label>CESSION RÉGIONALE</p><h3>${e(q.place)}</h3><p>${e(q.name)} a inscrit son droit de concession à la vente. Les ouvrages et le raccordement ne sont pas inclus.</p>${row("Prix demandé",money(q.amount))}${row("Offre valable encore",remain(q.until,g.t))}${row("Examen du vendeur",unit(q.hours,"h simulées",0))}${concessionMarkupButton(q)}${!q.available?"<p class=meta>Trésorerie insuffisante.</p>":""}</article>`;
 return `<article class=concession-offer><p class=label>PARTENARIAT PASSIF</p><h3>${e(q.name)} · ${e(q.place)}</h3><p>${e(q.project)} · ${unit(q.mw,"MW annoncés",0)}. Tu finances une part du projet sans contrôler le site.</p>${row("Apport à la signature",money(q.amount))}${row("Scénario favorable",money(Math.round(q.amount*(1+q.upside/100))))}${row("Scénario dégradé",money(Math.round(q.amount*q.floor/100))+" ou moins")}${row("Règlement prévu dans",remain(q.at,g.t))}${concessionMarkupButton(q)}${!q.available?"<p class=meta>Budget insuffisant ou deux cofinancements sont déjà en cours.</p>":""}</article>`;
}
function concessionAtlas(g,u,q,chosen,local){
 const p=u.concessions;if(!p)return "";
 const offers=local?p.sales.filter(x=>x.z===q.z):p.capital.filter(x=>x.hub===chosen.id);
 const pending=local&&p.pending?.z===q.z?p.pending:null;
 const owned=local&&(q.status==="À raccorder"||q.owned);
 if(!offers.length&&!pending&&local&&!q.auction)return "";
 const no=local?owned?"Le droit appartient déjà à ton groupe.":"Cette concession concurrente n’est pas mise en vente à cet instant.":`Aucun appel de capitaux public à ${e(chosen.name)} pour l’instant. Les partenariats hors de ta région ne donnent aucun droit de construire.`;
 const linked=button("concession-registry","Voir le registre des opérations","","ghost");
 const body=pending?`<p><strong>${money(pending.amount)} consignés</strong> auprès de ${e(pending.name)}. Décision dans ${remain(pending.at,g.t)}.</p>`:offers.length?offers.map(x=>concessionOffer(g,x)).join(""):`<p>${no}</p>`;
 return card("Droits et capitaux",body+linked,"CONCESSIONS / ATLAS");
}
function concessionRegister(g,u){
 const c=u.concessions;if(!c)return "";
 const pending=c.pending?[c.pending]:[], positions=[...pending,...c.positions], all=[...c.capital,...c.sales];
 return `<section class=concession-registry id=concession-registry aria-labelledby=concession-heading><header><p class=label>REGISTRE DES OPÉRATIONS</p><h2 id=concession-heading tabindex="-1">Concessions et cofinancements</h2><p>Une participation finance un projet et ne donne aucun droit sur le site. Une cession transfère un droit de construire uniquement dans ta région et après accord du vendeur.</p></header>
 ${all.length?`<div class=concession-catalogue>${all.map(x=>concessionOffer(g,x)).join("")}</div>`:"<p>Aucune opération ouverte actuellement. Les offres apparaissent lorsque des concurrents cherchent des fonds ou inscrivent un droit local à la vente.</p>"}
 <section class=concession-record><h3>Mes opérations</h3>${positions.length?`<ul>${positions.map(x=>`<li><div><strong>${e(x.name)} · ${e(x.place)}</strong><small>${e(concessionStatus[x.status]??x.status)} · ${money(x.amount)} engagés</small></div><div>${x.status==="active"||x.status==="pending"?e(remain(x.at,g.t))+" restantes":x.status==="transferred"?"Droit transféré":money(x.paid??0)+" reçus"}</div></li>`).join("")}</ul>`:"<p>Aucune participation ni demande de cession enregistrée.</p>"}</section></section>`;
}
function concessionCurrent(u,a){
 const id=Number(a.id);
 if(!Number.isInteger(id)||id<0||!u?.concessions)return null;
 return a.kind==="capital"?u.concessions.capital.find(x=>x.i===id)??null:a.kind==="sale"?u.concessions.sales.find(x=>x.i===id&&x.z===Number(a.z))??null:null;
}
function concessionReview(g,u,a){
 const q=concessionCurrent(u,a);
 if(!q?.available){toast("L’offre a changé ou ne peut plus être déposée.");return;}
 const data=`data-kind="${q.type}" data-id="${q.i}" data-quote="${e(q.token)}" ${q.type==="sale"?`data-z="${q.z}"`:""}`;
 const warning=q.type==="capital"?"Apport immédiatement versé. Un retard, un mauvais résultat ou l’insolvabilité de l’opérateur peuvent entraîner une perte totale. Tu ne contrôles pas les travaux et ne peux rien construire ici.":"Tes fonds sont consignés jusqu’à la réponse. Un refus ou une offre devenue caduque rend la somme entière. Une acceptation ne raccorde pas le secteur et ne délivre pas de permis.";
 modal(`<p class=label>AVANT ENGAGEMENT</p><h2>${e(concessionGroupTitle[q.type])} · ${e(q.place)}</h2><p>${e(warning)}</p>${concessionOffer(g,q).replace(concessionMarkupButton(q),"")}<div class=group>${button("concession-confirm","Confirmer · "+money(q.amount),data,"primary")}${button("close","Annuler",'type="button"',"ghost")}</div>`);
}
function concessionAction(u,a){
 const q=concessionCurrent(u,a);
 if(!q?.available||a.quote!==q.token){toast("Devis expiré : ouvre l’offre de nouveau.");return null;}
 return {type:q.type==="capital"?"concessionCapital":"concessionBuy",id:q.i,...(q.type==="sale"?{z:q.z}:{}),quote:q.token};
}
function concessionScroll(){
 const heading=$("concession-heading");
 if(!heading)return false;
 heading.scrollIntoView({block:"start"});heading.focus({preventScroll:true});return true;
}
