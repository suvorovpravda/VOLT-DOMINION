// Exclave industrielle du jeu. Elle ne figure ni dans owned, ni dans linked.
const MADRID_HOST="madridsite", MADRID_CAP=.80, MADRID_OPERATOR=5, MADRID_REVIEW=48*12;
const MADRID_RIGHTS={public:{place:"Corredor del Henares",title:"Convention publique d’implantation",price:480,fee:55,investment:410},
 rival:{place:"Plaine de Tolède",title:"Rachat du droit de site à Meseta Solaire",price:1050,fee:90,investment:390}};
const MADRID_PRESETS={
 sha:{label:"Bitcon · 40 ASIC Foudre F234",asset:"BTC",machine:"pro",rigs:40,cooling:"air"},
 rx:{label:"Monéra · 90 nœuds CPU Orbe RX47",asset:"XMR",machine:"dense",rigs:90,cooling:"air"},
 sc:{label:"Litcoin · 42 ASIC Silex SX16",asset:"LTC",machine:"l9",rigs:42,cooling:"air"}
};
const madridState=s=>s.madridExclave??null;
const madridCapacity=s=>madridState(s)?.approvedCapacity??(madridState(s)?.upgrade?.stage==="live"?1.60:MADRID_CAP);
const madridPlace=(s,site)=>site==="relief"?"Pôle industriel de Guadarrama":MADRID_RIGHTS[madridState(s)?.kind]?.place??"Madrid";
const madridSiteKey=l=>l?.madridSite==="relief"?"relief":"main";
const madridSiteCapacity=(s,site)=>site==="relief"?(madridState(s)?.alternative?.stage==="live"?1.6:0):madridCapacity(s);
const madridLotLimit=(s,site="main")=>Math.max(1,Math.round(madridSiteCapacity(s,site)/.8));
const madridLotCount=(s,site="main")=>(s.mining?.fleet??[]).filter(l=>l.host===MADRID_HOST&&madridSiteKey(l)===site).length;
const MADRID_VENT_BOOK={
 airfit:{name:"AirFlux Ibérica",tech:"Rénovation des gaines et contrôle des flux",mode:"air",pue:1.09,capIT:3.2,price:95,hours:30},
 airsmart:{name:"Aurore Calcul",tech:"Allées confinées et ventilation pilotée",mode:"air",pue:1.06,capIT:3.2,price:168,hours:54},
 hydrocompact:{name:"Termoclima Henares",tech:"Boucle liquide Compact",mode:"water",pue:1.10,capIT:.60,price:185,hours:48},
 hydromax:{name:"Micronyx",tech:"Boucle liquide industrielle",mode:"water",pue:1.075,capIT:1.80,price:325,hours:84},
 immersionlocal:{name:"IberLoop",tech:"Cuves d’immersion modulaires",mode:"immersion",pue:1.085,capIT:.75,price:295,hours:72},
 immersionpro:{name:"Basalte Solutions",tech:"Bain industriel à échangeur dédié",mode:"immersion",pue:1.055,capIT:1.65,price:460,hours:108}
};
const MADRID_STANDARD_AIR={mode:"air",pue:1.13,capIT:3.2,tech:"Ventilation d’origine"};
const madridVentState=(s,site)=>madridState(s)?.ventilation?.[site];
function madridCoolingSpec(s,site,mode){
 const key=madridVentState(s,site)?.installed?.[mode];
 return Object.hasOwn(MADRID_VENT_BOOK,key)?MADRID_VENT_BOOK[key]:(mode==="air"?MADRID_STANDARD_AIR:null);
}
function madridVentOffers(s,site,mode=null){
 if(!["main","relief"].includes(site)||!madridOperational(s)||!madridSiteCapacity(s,site))return [];
 const d=madridState(s),v=madridVentState(s,site);
 if(v?.pending)return [];
 return Object.entries(MADRID_VENT_BOOK).flatMap(([key,q])=>{
  const current=madridCoolingSpec(s,site,q.mode);
  if(mode&&q.mode!==mode||current&&(current.capIT>q.capIT||current.pue<q.pue||current.capIT===q.capIT&&current.pue===q.pue))return [];
  return [{...q,key,site,place:madridPlace(s,site),available:s.cash>=q.price,
   token:`mv-${site}-${key}-${d.acquiredAt??0}-${v?.finishedAt??0}-${q.price}`}];
 });
}
function madridVentView(s,site){
 const v=madridVentState(s,site), pending=v?.pending, spec=pending&&MADRID_VENT_BOOK[pending.key];
 return {site,place:madridPlace(s,site),offers:madridVentOffers(s,site),pending:spec?{...spec,at:pending.at}:null,
  installed:["air","water","immersion"].flatMap(mode=>{const x=madridCoolingSpec(s,site,mode);return x?[x]:[];})};
}
function madridVentAct(n,a,pay){
 const q=madridVentOffers(n,a.site).find(x=>x.key===a.k);
 if(!q||a.quote!==q.token)return {ok:false,msg:"Devis expiré, site non exploitable ou travaux de ventilation déjà engagés."};
 if(!pay(q.price))return {ok:false,msg:"Trésorerie insuffisante pour ces travaux."};
 const bySite=(madridState(n).ventilation??={}), v=(bySite[a.site]??={installed:{}});
 v.pending={key:q.key,at:n.t+q.hours*12};
 return {ok:true,msg:"Madrid · "+q.name+" : "+q.tech+" commandée, "+q.price+" k€ engagés. Travaux et essais : "+q.hours+" h."};
}
function madridVentTick(n,add){
 for(const [site,v] of Object.entries(madridState(n)?.ventilation??{})){
  const job=v.pending;if(!job||job.at>n.t)continue;
  const q=MADRID_VENT_BOOK[job.key];
  if(q)(v.installed??={})[q.mode]=job.key;
  v.finishedAt=n.t;delete v.pending;
  if(q)add(n,madridPlace(n,site)+" : "+q.tech+" réceptionnée. Relance le devis du lot pour utiliser ce système.");
 }
}
const madridThermalReserved=(s,exclude,site,mode)=>(s.mining?.fleet??[])
 .filter(l=>l.host===MADRID_HOST&&madridSiteKey(l)===site&&(l.cooling??"air")===mode&&l.id!==exclude&&(l.end==null||l.end>s.t))
 .reduce((sum,l)=>sum+madridThermalDraw(s,l,site),0);
function madridThermalDraw(s,l,site=madridSiteKey(l)){
 const spec=madridCoolingSpec(s,site,l.cooling??"air");
 return madridRigDraw(l,s,site)/(spec?.pue??1.13);
}
function madridThermalFits(s,l,exclude=l.id,site=madridSiteKey(l)){
 const mode=l.cooling??"air",spec=madridCoolingSpec(s,site,mode);
 return !!spec&&madridThermalReserved(s,exclude,site,mode)+madridThermalDraw(s,l,site)<=spec.capIT+1e-8;
}
function madridCustomModels(){
 return Object.entries(MINE_BOOK.machines).map(([id,m])=>({id,label:m.label,vendor:m.vendor,max:m.n,kw:m.kw,algo:m.algo,cooling:mineMachineCooling(id),
  assets:Object.entries(MINE_BOOK.assets).filter(([,a])=>a.algo===m.algo).map(([id,a])=>({id,ticker:a.ticker,label:a.label}))}));
}
function madridCommercialQuote(machine,asset,rigs,cooling){
 return mineQuote({machine,asset,rigs,host:MADRID_HOST,term:"medium",profile:"normal",cooling,plan:"margin",deal:"buy",settle:"store",madridSite:true,madridCooling:true});
}
function madridCustomQuote(s,{machine,asset,rigs,site="main",cooling="air"}){
 const details={machine,asset,rigs,site,place:madridPlace(s,site),cooling};
 const deny=(reasonCode,reason,rest={})=>({...details,available:false,reasonCode,reason,...rest});
 if(!madridOperational(s)||!madridSiteCapacity(s,site))return deny("site","Le site doit être raccordé.");
 const model=MINE_BOOK.machines[machine],coin=MINE_BOOK.assets[asset];
 if(!model||!coin||model.algo!==coin.algo)return deny("algorithm","Cette machine ne mine pas le réseau choisi. Change de réseau ou de modèle.");
 if(!Number.isInteger(rigs)||rigs<1||rigs>model.n)return deny("quantity","Le constructeur limite ce lot à "+model.n+" machines. Répartis une quantité supérieure entre plusieurs lots si tu as des emplacements.",{maxOrder:model.n});
 if(!mineMachineCooling(machine).includes(cooling))return deny("machine-cooling","Cette machine ne fonctionne pas avec le refroidissement choisi. Choisis une technologie compatible.",{compatible:mineMachineCooling(machine)});
 if(madridLotCount(s,site)>=madridLotLimit(s,site)||s.mining.fleet.length>=24)return deny("slots","Aucun emplacement libre : libère un lot ou agrandis le site. La ventilation ne crée pas d’emplacement.");
 const spec=madridCoolingSpec(s,site,cooling), vent=madridVentView(s,site),works=vent.offers.filter(o=>o.mode===cooling);
 if(!spec)return deny("cooling",vent.pending?"Travaux de refroidissement en cours ou poste déjà occupé par un autre chantier.":"Ce système de refroidissement n’est pas encore installé sur le site.",{works,pending:vent.pending});
 const q=madridCommercialQuote(machine,asset,rigs,cooling);
 if(!q)return deny("configuration","Configuration incompatible avec ce modèle.");
 const available=Math.max(0,madridSiteCapacity(s,site)-madridReserved(s,null,site)),need=madridRigDraw(q,s,site),per=need/rigs;
 const heat=madridThermalDraw(s,q,site), heatFree=Math.max(0,spec.capIT-madridThermalReserved(s,null,site,cooling));
 const facts={needKW:need*1000,availableKW:available*1000,maxHere:Math.max(0,Math.min(model.n,Math.floor((available+1e-8)/per))),
  thermalNeedKW:heat*1000,thermalFreeKW:heatFree*1000,pue:spec.pue};
 if(need>available+1e-8)return deny("power","Puissance électrique insuffisante. Réduis le lot ou renforce le raccordement. Le refroidissement ne relève pas la puissance autorisée.",{...facts,works,pending:vent.pending});
 if(heat>heatFree+1e-8)return deny("thermal-capacity","La capacité de refroidissement installée ne couvre pas ce lot. Choisis un constructeur ou réduis le nombre de machines.",{...facts,works,pending:vent.pending});
 return {...details,...facts,label:model.label,coin:coin.label,cost:q.cost,hours:q.delay/12,
  available:s.cash>=q.cost,reason:s.cash<q.cost?"Trésorerie insuffisante.":null,token:`mc-${site}-${machine}-${asset}-${cooling}-${rigs}-${q.cost}-${Math.round(spec.pue*1000)}`};
}
function madridCustomAct(n,a,pay){
 const q=madridCustomQuote(n,a);
 if(!q.available||a.quote!==q.token)return {ok:false,msg:q.reason??"Le devis a changé."};
 if(!pay(q.cost))return {ok:false,msg:"Trésorerie insuffisante."};
 const data=madridCommercialQuote(q.machine,q.asset,q.rigs,q.cooling);
 const at=n.t+data.delay,id=n.mining.fleetID++;
 n.mining.fleet.push({...data,madridSite:q.site,pqEnrolled:true,energyIntegration:{link:"curtailment",required:true},id,at,review:at+data.days*288,end:null,wireAt:0,slot:null,paused:true,started:false});
 mineFleetJournal(n,n.mining.fleet.at(-1),"Commande personnalisée · Madrid.");
 return {ok:true,msg:"Lot "+id+" commandé à Madrid. Le démarrage reste manuel après livraison."};
}
function madridRigDraw(l,s,site=madridSiteKey(l)){
 return mineGroupEnvelope(l,45,s?{madridPue:madridCoolingSpec(s,site,l.cooling??"air")?.pue}:null);
}
function madridReserved(s,exclude=null,site="main"){
 return (s.mining?.fleet??[]).filter(l=>l.host===MADRID_HOST&&madridSiteKey(l)===site&&l.id!==exclude&&(l.end==null||l.end>s.t)).reduce((n,l)=>n+madridRigDraw(l,s,site),0);
}
function madridPowerStatus(s){
 const d=madridState(s);
 if(!d||!Object.hasOwn(MADRID_RIGHTS,d.kind))return null;
 if(d.stage==="ready")return "active";
 return ["built","connecting"].includes(d.stage)?"pending-connection":null;
}
const madridOperational=s=>madridPowerStatus(s)==="active";
function madridPowerPermit(s){
 const status=madridPowerStatus(s);
 if(!status)return null;
 return {status,scope:"own-site",authority:MADRID_RIGHTS[madridState(s).kind].title,
  maxMW:madridCapacity(s),exportAllowed:false,includesGeneration:false};
}
function madridSupplier(s){
 if(s.rule==="solo")return null;
 const r=s.rivals?.[MADRID_OPERATOR];return r&&!r.acquired&&r.projectAt>s.t+144?r:null;
}
function madridOptions(s){
 const d=madridState(s), seller=madridSupplier(s);
 if(d&&!["refused","expired"].includes(d.stage)||d?.retryAt>s.t)return [];
 return Object.entries(MADRID_RIGHTS).filter(([k])=>k==="public"||seller).map(([k,x])=>{
  const total=x.price+x.fee,roundId=Math.floor(s.t/288),source=k==="rival"?seller.projectAt:roundId;
  return {...x,key:k,total,hours:k==="rival"?60:48,available:s.cash>=total,token:`mr-${k}-${source}-${total}`};
 });
}
function madridOrderOptions(s){
 const cap=madridCapacity(s),existing=madridLotCount(s);
 if(!madridOperational(s)||existing>=madridLotLimit(s)||s.mining.fleet.length>=24)return [];
 const stock=cap>MADRID_CAP?{...MADRID_PRESETS,sha165:{...MADRID_PRESETS.sha,rigs:165,label:"Bitcon · complément de 165 ASIC Foudre F234"}}:MADRID_PRESETS;
 const available=cap-madridReserved(s);
 return Object.entries(stock).flatMap(([k,x])=>{
  const q=mineQuote({...x,host:MADRID_HOST,term:"medium",plan:"margin",deal:"buy",settle:"store",madridSite:true});
  if(!q)return [];
  const reserve=madridRigDraw(q,s);
  if(reserve>available+1e-8)return [];
  return [{key:k,label:x.label,q,cost:q.cost,power:reserve,hours:q.delay/12,token:`ml-${k}-${madridState(s).acquiredAt}-${q.cost}`,available:s.cash>=q.cost}];
 });
}
function madridNext(s){
 const d=madridState(s);if(!d)return null;
 const site=MADRID_RIGHTS[d.kind];
 const menu=d.stage==="title"?{key:"permit",label:"Déposer le permis municipal",price:36,hours:36}:
  d.stage==="permitted"?{key:"build",label:"Commander l’aménagement du hangar",price:site.investment,hours:36}:
  d.stage==="built"?{key:"connect",label:"Commander le raccordement local",price:85,hours:8}:null;
 if(!menu||d.retryAt>s.t)return null;
 return {...menu,token:`mm-${menu.key}-${d.acquiredAt}-${menu.price}`,available:s.cash>=menu.price};
}
// First local expansion: fixed-size industrial roof, self-consumption only.
const MADRID_SOLAR={mw:.15,permit:8,build:156,reviewHours:36,buildHours:60};
function madridSolarAssetValue(s){
 const stage=s.madridExclave?.solar?.stage;return stage==="building"?MADRID_SOLAR.build*.57:["commission","live"].includes(stage)?MADRID_SOLAR.build*.76:0;
}
function madridSolarOutput(s,weather,solarFactor){
 if(s.madridExclave?.solar?.stage!=="live"||!madridOperational(s))return 0;
 const w=weather(s.t,s.archiveOffset,"madrid"),z=s.madridExclave.kind==="rival"?2:1;
 return MADRID_SOLAR.mw*solarFactor({k:"solar",model:"rooftops",z},w,regionBook.madrid.zones[z]);
}
function madridSolarView(s,p,outputMW=0){
 if(!madridOperational(s))return null;
 const d=madridState(s),file=d.solar,stage=file?.stage??"file";
 const next={file:{key:"file",label:"Déposer le dossier d’urbanisme",price:MADRID_SOLAR.permit,hours:MADRID_SOLAR.reviewHours},
  approved:{key:"build",label:"Commander le chantier solaire",price:MADRID_SOLAR.build,hours:MADRID_SOLAR.buildHours},
  commission:{key:"start",label:"Mettre en service",price:0,hours:0}}[stage]??null;
 const usedMW=(p?.fleetRows??[]).reduce((sum,r)=>sum+(r.madridSolarMW??0),0);
 return {stage,at:file?.at??null,openedAt:file?.openedAt??null,cap:MADRID_SOLAR.mw,
  outputMW,usedMW, savedEURh:usedMW*MINE_BOOK.hosts[MADRID_HOST].rate,
  next:next?{...next,available:s.cash>=next.price,token:`ms-${next.key}-${file?.openedAt??d.acquiredAt}-${next.price}`}:null};
}
function madridSolarAct(n,a,pay){
 const d=madridState(n),q=madridSolarView(n)?.next;
 const no=msg=>({ok:false,msg}),yes=msg=>({ok:true,msg});
 if(!q||a.k!==q.key||a.quote!==q.token)return no("Cette étape du chantier espagnol n’est pas disponible.");
 if(q.price&&!pay(q.price))return no("Trésorerie insuffisante pour cette étape.");
 if(a.k==="file"){d.solar={stage:"review",openedAt:n.t,at:n.t+q.hours*12};return yes("Madrid : dossier solaire déposé. Pas de travaux avant la décision locale.");}
 if(a.k==="build"){d.solar.stage="building";d.solar.at=n.t+q.hours*12;return yes("Madrid : chantier solaire commandé après accord municipal.");}
 d.solar.stage="live";d.solar.at=null;
 return yes("Madrid : toiture solaire en service pour le hangar, sans injection.");
}
function madridSolarTick(n,add){
 const f=madridState(n)?.solar;
 if(!f||f.at==null||f.at>n.t)return;
 f.at=null;
 if(f.stage==="review"){f.stage="approved";add(n,"Madrid : dossier de toiture solaire approuvé pour la parcelle du hangar ; chantier à commander.");}
 else if(f.stage==="building"){f.stage="commission";add(n,"Madrid : toiture solaire livrée. Mise en service manuelle requise.");}
}
const MADRID_NEGOTIATION={
 apply:{label:"Demander sans contrepartie",file:18,extra:0,jobs:0,daily:0},
 local:{label:"Garantir des emplois et l’entretien local",file:24,extra:0,jobs:12,daily:.84},
 network:{label:"Cofinancer les travaux du réseau public",file:30,extra:180,jobs:0,daily:0}
};
function madridUpgradeView(s){
 if(!madridOperational(s))return null;
 const d=madridState(s),x=d.upgrade,current=madridCapacity(s),final=current>=3.2;
 const stage=final?"live":x?.stage==="live"||!x||x.stage==="refused"&&x.retryAt<=s.t?"apply":x.stage;
 const target=final?current:Math.min(3.2,Math.round((current+.8)*100)/100);
 const stageCost=target>2.4?490:target>1.6?360:240;
 const bind=(q)=>({...q,available:s.cash>=q.price,token:`mu-${q.key}-${x?.openedAt??d.acquiredAt}-${q.price}`});
 const proposals=stage==="apply"?Object.entries(MADRID_NEGOTIATION).map(([key,c])=>bind({key,label:c.label,price:c.file+(target>1.6?10:0),hours:40,jobs:c.jobs,daily:c.daily,extra:c.extra,
  risk:key==="apply"?(target>1.6?"Très élevé":"Élevé"):key==="local"?"Modéré":"Plus faible"})):[];
 const next={approved:{key:"build",label:"Commander le poste et la liaison",price:stageCost+(x?.extra??0),hours:60},
  commission:{key:"start",label:"Mettre le renforcement en service",price:0,hours:0}}[stage]??null;
 const alt=d.alternative,altCosts={offered:{key:"accept",label:"Accepter la concession à 50/50",price:340,hours:72},commission:{key:"open",label:"Ouvrir le nouveau site",price:0,hours:0}};
 const altStep=altCosts[alt?.stage];
 return {stage,at:stage==="apply"?null:x?.at??null,retryAt:x?.retryAt??null,current,target,reserved:madridReserved(s),proposals,
  next:next?bind(next):proposals[0]??null,condition:x?.jobs?"12 emplois via un contrat local de 840 €/jour pendant 90 jours après mise en service.":x?.extra?"180 k€ de cofinancement public inclus dans le chantier.":null,
  alternative:alt?{stage:alt.stage,at:alt.at??null,next:altStep?{...altStep,available:s.cash>=altStep.price,token:`mu-${altStep.key}-${alt.offeredAt}-${altStep.price}`}:null}:null};
}
function madridUpgradeAct(n,a,pay){
 const d=madridState(n),v=madridUpgradeView(n);
 const q=[...v?.proposals??[],v?.next,v?.alternative?.next].find(x=>x?.key===a.k&&x.token===a.quote);
 if(!q)return {ok:false,msg:"Étape de renforcement indisponible."};
 if(q.price&&!pay(q.price))return {ok:false,msg:"Trésorerie insuffisante."};
 if(Object.hasOwn(MADRID_NEGOTIATION,a.k)){
  d.approvedCapacity=v.current;
  d.upgrade={stage:"review",openedAt:n.t,at:n.t+q.hours*12, target:v.target,option:a.k,jobs:q.jobs,daily:q.daily,extra:q.extra};
 }
 if(a.k==="build"){d.upgrade.stage="building";d.upgrade.at=n.t+q.hours*12;}
 if(a.k==="start"){d.approvedCapacity=d.upgrade.target??1.6;d.upgrade.stage="live";d.upgrade.at=null;if(d.upgrade.daily)(d.employment??=[]).push({rate:d.upgrade.daily,until:n.t+90*288});}
 if(a.k==="accept"){d.alternative.stage="building";d.alternative.at=n.t+q.hours*12;}
 if(a.k==="open"){d.alternative.stage="live";d.alternative.at=null;}
 return {ok:true,msg:"Espagne : "+q.label+(a.k==="start"?" · puissance autorisée "+madridCapacity(n)+" MW.":".")};
}
function madridUpgradeTick(n,add,hash,bankPost){
 const d=madridState(n),u=d?.upgrade,other=d?.alternative;
 if(n.t%288===0){
  const active=(d.employment??[]).filter(x=>n.t<=x.until),due=active.reduce((sum,x)=>sum+x.rate,0);
  if(due)bankPost(n,-due,"Contrat local d’emplois et entretien · Espagne");
 }
 if(other?.stage==="building"&&other.at<=n.t){other.stage="commission";other.at=null;add(n,"Guadarrama : concession livrée. Mets le nouveau site en service.");}
 if(!u||u.at==null||u.at>n.t)return;
 u.at=null;
 if(u.stage==="review"){
  const chance=u.option==="apply"?(u.target>1.6?.12:.32):u.option==="local"?(.78-(u.target>2.4?.12:0)):.90;
  const approved=!u.option||hash((n.geoSeed??491)*.013+u.openedAt*.037+u.target*7+(u.extra||u.jobs))<chance;
  if(approved){u.stage="approved";add(n,"Espagne : renforcement autorisé selon l’offre déposée. Le chantier reste à confirmer.");}
  else{u.stage="refused";u.retryAt=n.t+2*288;d.alternative??={stage:"offered",offeredAt:n.t};add(n,"Espagne : agrandissement refusé. Une autre concession est proposée à parité.");}
 }else{u.stage="commission";add(n,"Madrid : poste livré. La mise en service est à confirmer.");}
}
function madridView(s,p,outputMW){
 if(!s.hq||s.hq==="madrid")return null;
 const d=madridState(s), buyer=d?MADRID_RIGHTS[d.kind]:null, lot=s.mining.fleet.find(x=>x.host===MADRID_HOST);
 return {place:buyer?.place??"Madrid et sa région",pilot:"Espace minier industriel indépendant",cap:madridCapacity(s),rate:MINE_BOOK.hosts[MADRID_HOST].rate,
  state:d?{stage:d.stage,kind:d.kind,title:buyer.title,at:d.at??null,retryAt:d.retryAt??null,activateBy:d.activateBy??null,fee:d.fee,price:d.price,last:d.last??null}:null,
  ventilation:madridOperational(s)?["main",...(madridSiteCapacity(s,"relief")?["relief"]:[])].map(site=>madridVentView(s,site)):[],
  powerPermit:madridPowerPermit(s),solar:madridSolarView(s,p,outputMW),upgrade:madridUpgradeView(s),sites:[{id:"main",label:madridPlace(s,"main"),cap:madridCapacity(s),count:madridLotCount(s),limit:madridLotLimit(s)},...(madridSiteCapacity(s,"relief")?[{id:"relief",label:madridPlace(s,"relief"),cap:1.6,count:madridLotCount(s,"relief"),limit:2}]:[])],lotLimit:madridLotLimit(s),custom:madridOperational(s)?madridCustomModels():[],quotes:madridOptions(s),next:madridNext(s),orders:madridOrderOptions(s).map(({q,...o})=>o),
  lot:lot?{id:lot.id,at:lot.at,paused:lot.paused}:null,lots:s.mining.fleet.filter(x=>x.host===MADRID_HOST).map(x=>({id:x.id,at:x.at,paused:x.paused}))};
}
function madridAct(n,a,weather){
 const no=msg=>({ok:false,msg}),yes=msg=>({ok:true,msg}),d=madridState(n);
 if(!n.hq||n.hq==="madrid")return no("Si ton siège est à Madrid, passe par les concessions de ton réseau local.");
 if(a.type==="madridTitle"){
  const q=madridOptions(n).find(x=>x.key===a.k);
  if(!q?.available||a.quote!==q.token)return no("L’offre de titre a expiré ou la trésorerie est insuffisante.");
  n.cash-=q.total;
  n.madridExclave={kind:q.key,stage:q.key==="rival"?"seller":"authority",at:n.t+(q.key==="rival"?144:MADRID_REVIEW),opened:n.t,fee:q.fee,price:q.price,sellerProject:q.key==="rival"?n.rivals[MADRID_OPERATOR].projectAt:null};
  return yes(`Dossier espagnol ouvert. ${q.price} k€ consignés ; ${q.fee} k€ de frais d’instruction non remboursables.`);
 }
 if(a.type==="madridStep"){
  const q=madridNext(n);
  if(!q?.available||q.key!==a.k||a.quote!==q.token)return no("Étape non disponible ou devis expiré.");
  n.cash-=q.price;d.at=n.t+q.hours*12;delete d.retryAt;
  d.stage={permit:"permit",build:"building",connect:"connecting"}[q.key];
  if(q.key==="build")delete d.activateBy;
  return yes(q.label+" : "+q.price+" k€ engagés. Délai : "+q.hours+" h simulées.");
 }
 const offer=madridOrderOptions(n).find(x=>x.key===a.k);
 if(!offer?.available||a.quote!==offer.token)return no("Impossible de commander ce lot sans droit, hangar et contrat de raccordement actifs.");
 const q=offer.q;
 if(!mineReprice(q.asset,weather(n.t,n.archiveOffset,n.hq))[0])return no("Archives de minage indisponibles.");
 n.cash-=q.cost;const at=n.t+q.delay,id=n.mining.fleetID++;
 n.mining.fleet.push({...q,pqEnrolled:true,energyIntegration:{link:"curtailment",required:true},id,at,review:at+q.days*288,end:null,wireAt:0,slot:null,paused:true,started:false});
 mineFleetJournal(n,n.mining.fleet.at(-1),"Commande pour ton site titulaire en Espagne.");
 return yes("Lot "+id+" commandé pour ton site de Madrid ("+q.cost+" k€). La mise en service reste manuelle.");
}
function madridTick(n,{hash,add,rivalPublicNote,clamp,bankPost=(s,c)=>{s.cash+=c;}}){
 const d=madridState(n);if(!d)return;
 madridSolarTick(n,add);
 madridVentTick(n,add);
 madridUpgradeTick(n,add,hash,bankPost);
 if(d.activateBy!=null&&n.t>=d.activateBy&&["title","permit","permitted"].includes(d.stage)){
  d.stage="expired";d.at=null;d.retryAt=n.t+576;delete d.activateBy;
  d.last="Droit expiré : l’aménagement n’a pas été commandé avant l’échéance. Les frais et prix déjà versés restent engagés.";
  add(n,"Madrid : "+d.last);return;
 }
 if(d.at==null||d.at>n.t)return;
 d.at=null;
 const s=MADRID_RIGHTS[d.kind], goodwill=clamp((n.rep-55)/420,-.1,.12), roll=(salt)=>hash(d.opened*.081+salt+(d.kind==="rival"?185:23));
 function refuse(text){
  bankPost(n,d.price,"Restitution du droit de site · Madrid");d.stage="refused";d.retryAt=n.t+576;d.last=text+" "+d.price+" k€ restitués ; seuls les frais restent engagés.";add(n,"Madrid : "+d.last);
 }
 if(d.stage==="seller"){
  const r=n.rivals[MADRID_OPERATOR];
  if(!r||r.acquired||r.projectAt!==d.sellerProject||!(r.projectAt>n.t)||roll(41)>.85+goodwill){refuse("Le vendeur a refusé ou retiré son offre.");return;}
  d.stage="authority";d.at=n.t+MADRID_REVIEW;d.last="Le vendeur accepte sous réserve de l’autorisation espagnole. La consignation n’est pas débloquée.";
 }else if(d.stage==="authority"){
  const r=n.rivals[MADRID_OPERATOR];
  if(d.kind==="rival"&&(!r||r.acquired)){refuse("Le cédant ne peut plus transférer le droit.");return;}
  if(roll(86)>(d.kind==="rival"?.76:.83)+goodwill){refuse("L’autorité espagnole n’a pas donné son accord au transfert.");return;}
  if(d.kind==="rival"){r.cash+=d.price;rivalPublicNote(r,n.t,"capital","Droit immobilier cédé après autorisation de l’État espagnol.");}
  d.stage="title";d.acquiredAt=n.t;d.activateBy=n.t+14*288;
  d.last=`Droit obtenu à ${s.place}. Dépose le permis et engage au moins ${s.investment} k€ de travaux sous 14 jours simulés.`;
 }else if(d.stage==="permit"){
  if(hash(n.t*.053+d.acquiredAt*.011)<.86+goodwill){d.stage="permitted";d.last="Permis délivré. Tu peux commander les travaux.";}
  else{d.stage="title";d.retryAt=n.t+576;d.last="Permis refusé. Tu peux déposer un nouveau dossier après 48 h simulées ; le délai d’implantation continue.";}
 }else if(d.stage==="building"){d.stage="built";d.last="Hangar livré. Commande le raccordement commercial local.";}
 else if(d.stage==="connecting"){d.stage="ready";d.last="Raccordement réceptionné et licence électrique interne active. Tu peux commander un lot pour ton hangar ; il faudra le démarrer manuellement.";}
 if(d.last)add(n,"Madrid : "+d.last);
}
