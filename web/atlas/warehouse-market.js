// Les prix sont ceux du marché calculé par le serveur, y compris en consultation.
const warehouseMarketPrice=n=>Number.isFinite(n)?money(n):"Non publié";
const warehouseMarketUnit=(n,s,d)=>Number.isFinite(n)?unit(n,s,d):"Non publié";
const warehouseMarketDate=t=>Number.isFinite(t)?"J"+(Math.floor((t+96)/288)+1)+" · "+String(Math.floor((t+96)%288/12)).padStart(2,"0")+":"+String(t%12*5).padStart(2,"0"):"Non publiée";
const territoryStageLabel={empty:"Aucun dossier",review:"Droit en instruction",licensed:"Droit accordé",permitting:"Permis en instruction",permitted:"Permis accordé",building:"Chantier en cours",built:"Hangar livré",connecting:"Raccordement en cours",ready:"Site autorisé et raccordé",refused:"Dossier refusé"};
function territorySiteCard(g,v){
 const q=v.order;
 const buttonData=`data-region="${e(v.hub)}" data-z="${v.z}"`;
 return `<section class=wm-panel aria-label="Guichet d’implantation interrégional"><h4>${e(v.authority)}</h4><p><strong>${e(v.place)}</strong> · ${e(territoryStageLabel[v.stage])}</p>
 <p>Droit d’exploitation, permis, travaux, raccordement, puis commande du matériel. Ton siège ne change pas. Le site ne tire rien sur le réseau de ton siège.</p>
 ${row("Fourniture locale",unit(v.rate,"€/MWh",0))}${row("Plafond du raccordement",unit(v.cap,"MW",2))}${row("Risque de base par décision",unit(v.risk*100,"%",0))}
 ${v.at!=null?row(v.stage==="refused"?"Nouveau dépôt possible dans":"Échéance simulée",remain(v.at,g.t)):""}
 ${q?row(q.title,money(q.price)+" · "+unit(q.hours,"h simulées",0)):""}
 ${q?.key==="file"?`<p>Réservation : ${money(v.deposit)} restitués si refus. Frais d’instruction : ${money(v.fee)} non remboursables. Permis, aménagement et raccordement facturés séparément.</p>`:""}
 ${q?.key==="order"?`<p>${q.rigs} × ${e(q.machine)} · achat · gains conservés par défaut · démarrage manuel après livraison.</p>`:""}
 <p class=meta>Règles fictives du jeu. Aucun accord rétroactif sur les installations existantes.</p>
 <div class=group>${q&&!q.reason?button("territory-review","Examiner et confirmer",buttonData,"primary"):q?.reason?e(q.reason):""}
 ${v.lot!=null?button("mine-open-room","Ouvrir la salle du lot "+v.lot,`data-id="${v.lot}"`,"primary"):""}
 ${button("warehouse-atlas","Voir la région sur l’Atlas",buttonData,"ghost")}</div></section>`;
}
function warehouseMarket(g,v,choices,concessions,madrid){
 const regions=v.propertyRegions??[], buildings=v.buildingBook??[];
 const region=regions.find(r=>r.id===warehousePick.region)??regions.find(r=>r.current)??regions[0], sectors=region?.sectors??[];
 const site=sectors.find(s=>s.id===warehousePick.site)??sectors[0], kind=buildings.find(b=>b.id===warehousePick.kind)??buildings[0];
 const deal=warehousePick.deal==="buy"?"buy":"rent", q=site?.offers?.[kind?.id], total=Number.isFinite(q?.[deal])&&Number.isFinite(q.fee)?q[deal]+q.fee:null;
 const work=Number.isFinite(q?.work)&&total!=null?total+q.work:null;
 const select=(key,label,rows,selected)=>`<label>${e(label)}<select data-warehouse="${key}" ${rows.length?"":"disabled"}>${rows.length?rows.map(r=>`<option value="${e(r.id)}"${r.id===selected?" selected":""}>${e(r.label)}</option>`).join(""):'<option value="">Non disponible</option>'}</select></label>`;
 const sectorStatus=!region?.current?"Autorisation locale indépendante":site?.owned?(site.linked?"Concession détenue · raccordée":"Concession détenue · non raccordée"):"Concession non détenue";
 const wait=(v.buildings??[]).some(b=>String(b.z)===site?.id&&["review","question","decision"].includes(b.stage));
 const spanish=region?.id==="madrid"&&!region.current&&!!madrid;
 const why=!region||!site?"Aucun secteur disponible à la consultation.":!region.current?(spanish?"Ce terrain n’est pas couvert par le titre d’exploitation de ton site espagnol. Les prix sont indicatifs ; aucun dossier ne peut être déposé ici.":"Ce terrain est hors de ta concession d’exploitation. Les prix sont indicatifs ; aucun dossier ne peut être déposé ici."):
  !site.owned?"Obtiens d’abord la concession de ce secteur.":wait?"Un dossier est déjà en cours à la mairie de ce secteur.":
  !q||total==null||typeof q.token!=="string"||!q.token?q?.reason??"Aucune offre déposée pour ce type de bâtiment.":Number.isFinite(q.cycleEnd)&&q.cycleEnd<=g.t?
  "L’offre a expiré : relève le nouveau prix avant de déposer.":Number.isFinite(g.cash)&&g.cash<total?"Il manque "+money(total-g.cash)+" pour le dépôt.":"";
 const options=[["rent","Location","Bail de 60 jours, renouvelable séparément."],["buy","Achat","Local acquis sans échéance de bail."]];
 const fact=(l,r)=>`<div><dt>${e(l)}</dt><dd>${e(r)}</dd></div>`;
 const risks=Number.isFinite(q?.risk)?warehouseMarketUnit(q.risk<=1?q.risk*100:q.risk,"%",1):(typeof q?.risk==="string"?q.risk:"Non publié");
 const temp=warehouseMarketUnit(site?.temp,"°C",1);
 const gas=site?.gas??"Non renseigné";
 const atmosphere=Number.isFinite(site?.temp)?(site.temp<=15?"Air frais : moins de chaleur à évacuer.":site.temp>=28?"Air chaud : prévois davantage de refroidissement.":"Température modérée au dernier relevé."):"Le climat local n’est pas disponible pour ce relevé.";
 const optionsCapital=concessions&&region?[...concessions.capital.filter(x=>x.hub===region.id),...(region.current?concessions.sales.filter(x=>x.z===Number(site?.id)):[])]:[];
 const partners=concessions&&region&&region.current&&!site?.owned?`<section class=wm-panel aria-label="Droits et cofinancements"><h4>${region.current?"Autre voie : négocier avec un concurrent":"Investir dans la région sans y exploiter"}</h4>
 <p>${region.current?"Une cession locale peut donner accès au terrain, sans raccordement ni permis. Un cofinancement n’accorde aucun droit de construire.":"Tu ne peux pas acheter de droit d’exploiter hors de ta région pour l’instant. Tu peux cofinancer un projet si son opérateur a ouvert son capital."}</p>
 ${optionsCapital.length?optionsCapital.map(o=>concessionOffer(g,o)).join(""):"<p>Aucune cession ni levée de fonds ouverte sur cette sélection.</p>"}
 ${button("concession-registry","Voir toutes les offres et mes opérations",'type="button"',"ghost")}</section>`:"";
 const routing=region?.current&&site?.owned&&!site?.linked?"Le local peut être étudié, mais il te faudra raccorder le secteur si tu comptes miner sur ton réseau.":"Pas de raccordement ni de démarrage automatique.";
 return `<section class=wm-market aria-labelledby=wm-title><header class=wm-banner><div><div class=label>IMMOBILIER / URBANISME ET ÉNERGIE</div><h3 id=wm-title>Implantation des fermes</h3><p>Implante une ferme sur tes concessions ou demande un droit d’exploitation indépendant dans une autre région.</p></div><span class=wm-status>${e(region?.current?"Région du siège":"Implantation hors siège")}</span></header>
 <div class=wm-layout><section class=wm-panel><h4>Sélectionner un site</h4><div class=wm-selects>
  ${select("region","Région",regions.map(r=>({...r,label:[r.label,r.country,r.current?"Ta région":null].filter(Boolean).join(" · ")})),region?.id)}
  ${select("site","Secteur",sectors.map(s=>({...s,label:s.label+(region?.current&&s.owned?" · Concession détenue":"")})),site?.id)}
  ${select("kind","Type de bâtiment",buildings,kind?.id)}</div>
 <section class=wm-location aria-label="Ce qui compte sur ce site"><h4>${e(site?.label??"Aucun site sélectionné")}</h4><span class=wm-status>${e(sectorStatus)}</span>
  <dl class=wm-facts>${fact("Relief",site?.terrain??"Non renseigné")}${fact("Température du secteur",temp)}${fact("Accès au gaz",gas)}${fact("Puissance admissible",warehouseMarketUnit(q?.cap,"MW",2))}</dl>
  <p>${e(atmosphere)} ${e(routing)}</p>${kind?.desc?`<p class=meta>${e(kind.desc)}</p>`:""}</section></section>
 ${site?.territory?territorySiteCard(g,site.territory):`<section class=wm-panel><h4>Offres et devis</h4><fieldset class=wm-deals><legend>Contrat immobilier</legend>
  ${options.map(([key,label,note])=>`<label class="wm-deal ${key===deal?"wm-chosen":""}"><input type=radio name=warehouse-contract data-warehouse=deal value="${key}"${key===deal?" checked":""}><strong>${label}</strong><b>${e(warehouseMarketPrice(q?.[key]))}</b><small>${note}</small></label>`).join("")}</fieldset>
  <dl class=wm-facts>${fact("Frais d’instruction",warehouseMarketPrice(q?.fee))}${fact(why&&!region?.current?"Montant indicatif au dépôt":"Payé au dépôt",warehouseMarketPrice(total))}${fact("Aménagement après accord",warehouseMarketPrice(q?.work)+(Number.isFinite(q?.days)?" · "+warehouseMarketUnit(q.days,"j",1):""))}${fact("Budget immobilier avec aménagement",warehouseMarketPrice(work))}${fact("Délai d’instruction estimé",warehouseMarketUnit(q?.review,"h de jeu",0))}${fact("Risque indicatif de refus",risks)}${fact("Prochaine rotation du catalogue",warehouseMarketDate(q?.cycleEnd))}</dl>
  <p class=meta>Le devis ne couvre pas les machines, leur alimentation ni le raccordement. Les frais d’aménagement ne sont pas débités au dépôt.</p>
  ${why?`<p class=wm-block><strong>Dépôt indisponible.</strong> ${e(why)}</p>`:""}
  <div class=group>${why?"":button("warehouseFile","Déposer à la mairie · "+e(warehouseMarketPrice(total)),`data-q="${e(q.token)}" data-region="${e(region.id)}" data-z="${e(site.id)}" data-kind="${e(kind.id)}" data-deal="${e(deal)}"`,"primary")}${spanish?button("warehouse-madrid-title","Ouvrir mon dossier espagnol",'type="button"',"primary"):""}${region&&site?button("warehouse-atlas",region.current&&!site.owned?"Voir la concession sur l’Atlas":"Voir le secteur sur l’Atlas",`data-region="${e(region.id)}" data-z="${e(site.id)}"`,"ghost"):""}</div></section>`}</div>${partners}</section>`;
}
