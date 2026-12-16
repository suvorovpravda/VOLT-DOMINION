// One read model for every screen. Deadlines use simulated ticks, never wall time.
const agendaOrder={late:0,urgent:1,ready:2,soon:3,planned:4};
function campaignAgenda(s,finance,{assetSpec,zoneAt,publicThreat}){
 const now=s.t,items=new Map(), flags=s.agendaSeen??{};
 const add=(kind,code,at,title,note,target,opt={})=>{
  if(!Number.isSafeInteger(at)||at<0)return;
  const priority=opt.priority??(opt.overdue&&at<now?"late":at<=now?"ready":at<=now+288?(opt.deadline?"urgent":"soon"):"planned");
  const key=kind+":"+code+":"+at+":"+priority;
  items.set(key,{key,kind,at,title,note,target,priority,seen:Object.hasOwn(flags,key),
   notify:priority!=="planned",markable:["late","ready","urgent"].includes(priority),amount:opt.amount??null});
 };
 for(const d of Object.values(s.prospectDeals??{})){
  const q=prospectView(s,d.site);if(!q)continue;
  const target={kind:"heat",ref:q.key};
  if(q.stage==="studying"||q.stage==="report"&&!d.heatWork){
   const ready=q.stage==="report";
   add("etude",q.key,q.due,ready?"Rapport de faisabilité prêt":"Rapport de faisabilité attendu",q.name+" · ouvre le rapport pour consulter la suite.",target);
  }
  if(["intent","counter","accepted"].includes(q.stage)&&q.expires>=now)
   add("contrat",q.key,q.expires,"Expiration des conditions chaleur",q.name+" · aucun engagement de travaux à ce stade.",target,{deadline:true});
  const w=q.infrastructure,last=w?.journal.at(-1);
  if(w&&last&&w.phase!=="online"){
   const step=w.steps.find(x=>x.id===last.id),next=w.next;
   add(last.id==="file"?"dossier":"travaux",q.key+":"+last.id,last.due,
    next?(last.id==="file"?"Dossier instruit":"Lot terminé"):(last.id==="file"?"Instruction du raccordement":"Fin de lot prévue"),
    q.name+" · "+(next?"Étape suivante : "+next.title:step?.title??""),target);
  }
 }
 for(const q of (s.lot7Infra?.projects??[])){
  if(!["review","building"].includes(q.status))continue;
  add(q.status==="review"?"dossier":"travaux","l7infra"+q.id,q.dueTick,q.status==="review"?"Décision de permis · Lot 7":"Livraison d’ouvrage · Lot 7",
   LOT7_INFRA.pName(q.kind)+" · "+zoneAt(s,q.z).name,{kind:"lot7-project",id:q.id},{overdue:true});
 }
 for(const a of (s.plants??[])){
  if(!NUCLEAR_ADV.key(a))continue;
  const cycle=a.nuclearAdvanced?.reload, name=assetSpec(a).name, target={kind:"lot7-nuclear",id:a.id};
  const service=a.lot7Maintenance;
  if(service?.startAt>=now)add("travaux","l7service:"+a.id+":start",service.startAt,"Arrêt programmé · maintenance civile",name,target);
  if(service?.readyAt>=now)add("travaux","l7service:"+a.id+":end",service.readyAt,"Fin de maintenance programmée",name,target,{deadline:true});
  if(cycle?.startAt>=now)add("travaux","l7reload:"+a.id+":start",cycle.startAt,"Arrêt programmé · rechargement civil",name,target);
  if(cycle?.readyAt>=now)add("travaux","l7reload:"+a.id+":end",cycle.readyAt,"Reprise prévue · cycle rechargé",name,target,{deadline:true});
 }
 for(const q of (s.projects??[])){
  const date=q.at, code="p"+q.seq, target={kind:"project",id:q.seq,z:q.z,stage:q.stage};
  if(["finance","permit","build"].includes(q.stage)&&date>0){
   const kind=q.stage==="build"?"travaux":"dossier",title={finance:"Décision de financement prévue",permit:"Décision de permis prévue",build:"Livraison du chantier prévue"}[q.stage];
   add(kind,code+":"+q.stage,date,title,assetSpec(q).name+" · "+zoneAt(s,q.z).name,target,{overdue:true});
  }
  if(["blocked","approved","done","refused"].includes(q.stage)){
   const a=q.stage==="done"?(s.plants??[]).find(x=>x.id===q.asset):null;
   if(q.stage==="done"&&(!a||a.on))continue;
   const t=q.caseRecord?.[q.stage];if(!Number.isSafeInteger(t))continue;
   const title={blocked:"Dossier bloqué par le financement",approved:"Permis accordé : décision de chantier",done:"Chantier livré : raccordement ou démarrage",refused:"Permis refusé"}[q.stage];
   add(q.stage==="done"?"travaux":"dossier",code+":"+q.stage,t,title,assetSpec(q).name+" · "+zoneAt(s,q.z).name,target,q.stage==="blocked"?{priority:"urgent"}:{});
  }
 }
 const fuels={depot:["gas","MWh PCI","Dépôt de gaz naturel"],oilDepot:["oil","barils","Dépôt de fioul"],h2Depot:["h2","kg","Dépôt d’hydrogène"],group:["gas","MW électriques","Groupe au gaz"]};
 function fuelReminder(d,op,value,at,ref,stage,seq=0,proceeds=null){
  const spec=fuels[d.key];if(!spec||!Number.isFinite(value))return;
  const [fuel,unit,label]=spec, done=stage==="completed",ext=op==="extension",sale=op==="sale";
  const title=(sale?(done?"Vente encaissée":"Vente à encaisser"):ext?(done?"Extension livrée":"Extension de capacité prévue"):(done?"Livraison de combustible reçue":"Livraison de combustible prévue"))+" · "+zoneAt(s,d.z).name;
  const code=ref??[op,d.id,at,seq].join(":");
  add(sale?"finance":"travaux","fuel:"+code,at,title,label+" nº "+d.id+" · "+value.toLocaleString("fr-FR")+" "+unit,
   {kind:"fuel",id:d.id,z:d.z,fuel,op,ref:ref??null,stage},{overdue:!sale&&!done,amount:sale&&Number.isFinite(proceeds)?-proceeds:null});
 }
 for(const d of s.fuelInfrastructure??[]){
  if(d.extension)fuelReminder(d,"extension",d.extension.target,d.extension.until,d.extension.ref,"pending");
  for(const [i,j] of (d.incoming??[]).entries())if(Number.isFinite(j.amount))
   fuelReminder(d,"delivery",j.amount,j.at,j.ref,"pending",i);
 }
 for(const sale of s.fuelDispatches??[])if(sale.ref&&Number.isSafeInteger(sale.depotId)&&Number.isSafeInteger(sale.z)&&Object.hasOwn(fuels,sale.depotKey))
  fuelReminder({key:sale.depotKey,id:sale.depotId,z:sale.z},"sale",sale.amount,sale.at,sale.ref,"pending",0,sale.proceeds);
 for(const j of s.fuelAgendaDone??[])if(j.at>=now-7*288)fuelReminder(j,j.op,j.value,j.at,j.ref,"completed",j.seq,j.proceeds);
 for(const a of s.upstream?.sites??[]){
  const title=a.formation==="gas"?"Bassin gazier":"Gisement de pétrole", place=zoneAt(s,a.z).name;
  if(a.readyAt>now)add("travaux","upstream:"+a.id,a.readyAt,"Livraison · "+title.toLowerCase(),title+" nº "+a.id+" · "+place,{kind:"upstream",id:a.id},{deadline:true});
  else if(a.repairUntil>now)add("incident","upstream:"+a.id,a.repairUntil,"Reprise · "+title.toLowerCase(),title+" nº "+a.id+" · "+place,{kind:"upstream",id:a.id},{deadline:true});
 }
 for(const l of (s.links??[]))add("reseau","l"+l.z,l.at,"Réception de ligne prévue",zoneAt(s,l.z).name,{kind:"line",z:l.z,at:l.at},{overdue:true});
 if(s.bid)add("contrat","c"+s.bid.z,s.bid.at,"Décision sur la concession",zoneAt(s,s.bid.z).name,{kind:"map",z:s.bid.z},{overdue:true});
 for(const b of (s.mining?.buildings??[]))if(["review","decision","building","works","permit","hearing"].includes(b.stage)&&b.at>0)
  add(b.stage==="building"||b.stage==="works"?"travaux":"dossier","min"+b.id,b.at,b.stage==="building"||b.stage==="works"?"Livraison des locaux de minage":"Décision sur les locaux de minage","Implantation nº "+b.id,{kind:"mining"},{overdue:true});
 if(s.exchangeReady>0)add("reseau","exchange",s.exchangeReady,"Renforcement d’interconnexion","Mise en service de la capacité supplémentaire.",{kind:"connections"},{overdue:true});
 for(const [key,d] of Object.entries(s.territorialSites??{}))if(["review","permitting","building","connecting"].includes(d.stage)&&d.at>0)
  add(d.stage==="building"?"travaux":d.stage==="connecting"?"reseau":"dossier","terr:"+key,d.at,
   {review:"Réponse au dossier d’implantation",permitting:"Décision sur le permis",building:"Livraison du bâtiment",connecting:"Réception du raccordement"}[d.stage],
   "Implantation territoriale",{kind:"territory",hub:d.hub,z:d.z},{overdue:true});
 const m=s.madridExclave;
 if(m?.at>0)add(m.stage==="building"?"travaux":m.stage==="connecting"?"reseau":"dossier","madrid:"+m.stage,m.at,
  {seller:"Réponse du vendeur",authority:"Décision de l’autorité",permit:"Décision sur le permis",building:"Livraison du hangar",connecting:"Mise en service du raccordement"}[m.stage]??"Échéance du dossier", "Madrid · implantation historique",{kind:"madrid"},{overdue:true});
 if(m?.activateBy>now)add("contrat","madrid-title",m.activateBy,"Date limite du droit d’implantation","Madrid · le délai continue jusqu’à l’engagement des travaux.",{kind:"madrid"},{deadline:true});
 if(m?.solar?.at>0)add(m.solar.stage==="building"?"travaux":"dossier","madrid-solar",m.solar.at,"Échéance de la toiture solaire","Madrid",{kind:"madrid"},{overdue:true});
 if(m?.upgrade?.at>0)add(m.upgrade.stage==="review"?"dossier":"reseau","madrid-upgrade",m.upgrade.at,"Échéance du renforcement électrique","Madrid",{kind:"madrid"},{overdue:true});
 for(const [site,x] of Object.entries(m?.ventilation??{}))if(x.pending?.at>0)
  add("travaux","madrid-vent:"+site,x.pending.at,"Réception de la ventilation","Madrid",{kind:"madrid"},{overdue:true});
 for(const l of (s.mining?.fleet??[])){
  if(l.at>now)add("travaux","lot"+l.id,l.at,"Livraison du lot de minage","Lot nº "+l.id,{kind:"lot",id:l.id});
  if(l.end>now)add("contrat","lot-end"+l.id,l.end,"Fin du contrat du lot de minage","Lot nº "+l.id,{kind:"lot",id:l.id},{deadline:true});
 }
 for(const j of (s.compute?.jobs??[]))if(j.status==="running"&&j.due>0)
  add("contrat","gpu"+j.id,j.due,"Date limite du contrat de calcul",j.client??"Calcul GPU",{kind:"compute"},{deadline:true,overdue:true});
 if(s.mission?.at>0)add("contrat","mission",s.mission.at,"Échéance du marché public",s.mission.name??"Marché en cours",{kind:"tenders"},{deadline:true,overdue:true});
 if(s.contract?.at>0)add("contrat","supply",s.contract.at,"Fin du contrat de fourniture",s.contract.name??"Contrat de fourniture",{kind:"powerdesk"},{deadline:true,overdue:true});
 if(s.hostile&&!s.hostile.defended){
  const h=publicThreat(s);if(h)add("incident","r"+s.hostile.i,h.at,"Offensive concurrente : réponse",h.name+" · "+h.title,{kind:"ops"},{deadline:true,overdue:true});
 }
 const recovery=s.capitalRecovery, state=s.insolvency;
 if(recovery?.streak>=7&&["administration","direction"].includes(state?.governance)&&recovery.managementEligibleAt!=null)
  add("finance","capital-governance",recovery.managementEligibleAt,"Réexamen de la gestion possible","Les critères de retour à la gestion peuvent être examinés dans Banque.",{kind:"rescue"});
 if(recovery?.streak>=14&&(recovery.book?.state||recovery.book?.private)&&recovery.buybackEligibleAt!=null)
  add("finance","capital-buyback",recovery.buybackEligibleAt,"Examiner un rachat de capital","Le prix et la réserve à protéger sont calculés dans le dossier.",{kind:"rescue"});
 if(s.termOffer?.expires>now){
  const o=s.termOffer, exact=Number.isSafeInteger(o.id)&&o.id>0;
  add("finance","offer"+(exact?":"+o.id:""),o.expires,"Expiration de l’offre de prêt"+(exact?" nº "+o.id:""),
   "Consulte les conditions de la banque. Aucun tirage tant que tu n’acceptes pas.",
   exact?{kind:"credit-offer",id:o.id,at:o.expires}:{kind:"credit"},{deadline:true});
 }
 if(s.rule==="rivals")for(const offer of s.competition?.offers??[]){
  if(!Number.isSafeInteger(offer.id)||offer.id<1||offer.expires<=now)continue;
  const label=offer.kind==="buyout"?"l’offre de rachat":offer.kind==="partnership"?"l’offre de partenariat":"la proposition";
  add("contrat","competition:"+offer.id,offer.expires,"Expiration de "+label,
   [offer.rivalName,offer.place].filter(Boolean).join(" · "),{kind:"competition-offer",id:offer.id,at:offer.expires},
   {deadline:true,amount:Number.isSafeInteger(offer.amountCents)?offer.amountCents/100000:null});
 }
 if(s.funding?.at>0)add("finance","funding",s.funding.at,"Décision de la banque attendue","Un dossier de financement est en instruction.",{kind:"credit"},{overdue:true});
 const ndh=s.nordhavnAccord;
 if(ndh&&ndh.end>now&&s.rivals?.[ndh.id]?.acquired){
  const at=ndh.start+((ndh.settled??0)+1)*9*288;
  if(at<=ndh.end)add("finance","accord-nordhavn:"+ndh.start,at,"Accord Nordhavn · versement de période",
   "Prime minimale de 2 M€ pour cette période ; le montant final dépend des livraisons.",{kind:"statement"});
  add("contrat","accord-nordhavn-fin:"+ndh.start,ndh.end,"Accord Nordhavn · fin des bonus",
   "Les remises et l’aide à la production cessent à cette date.",{kind:"statement"},{deadline:true});
 }
 for(const l of s.termLoans??[])if(l.graceInterest!=null&&l.balance>0&&l.due>now+30*288)
  add("finance","accord-nordhavn-echeance:"+l.id,l.due,"Prêt #"+l.id+" · première échéance Nordhavn",
   "Fin du différé : intérêts du report ajoutés au capital, puis première mensualité.",{kind:"loan",id:l.id,at:l.due},{amount:l.payment,deadline:true});
 for(const x of finance){
  if(x.fuelAgenda||!x.amount||!Number.isSafeInteger(x.originalAt??x.at))continue;
  const at=x.originalAt??x.at, code=Array.from(x.part+":"+String(x.id??"")+":"+x.label).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
  const topic=x.part==="check"?"reseau":x.part==="nuclear"?"travaux":"finance";
  const valid=Number.isSafeInteger(x.id)&&x.id>0;
  const target=x.part==="check"&&valid?{kind:"plant",id:x.id,at,section:"inspection"}:
   x.part==="loan"&&valid?{kind:"loan",id:x.id,at}:
   x.part==="loan"&&["public-advance","rescue"].includes(x.id)?{kind:"rescue",ref:x.id,at}:
   {kind:x.part==="check"?"plant":x.part==="nuclear"?"tenders":"statement"};
  add(topic,"f"+code,at,x.label,x.amount>0?"Montant à payer":"Encaissement prévu",target,{amount:x.amount,overdue:x.amount>0,deadline:x.amount>0});
 }
 return [...items.values()].sort((a,b)=>agendaOrder[a.priority]-agendaOrder[b.priority]||a.at-b.at||a.key.localeCompare(b.key));
}
