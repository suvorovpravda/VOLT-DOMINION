const MINE_RD={
 efficiency:{label:"Rendement énergétique",hours:36,fee:1,risk:29},
 cooling:{label:"Tenue thermique",hours:48,fee:1.14,risk:36}
};
const MINE_PROTO_ADVANTAGE_DAYS=60;
const MINE_RD_TESTS={standard:{label:"Essai nominal",hours:12,fee:.31,risk:0},stress:{label:"Essai de charge prolongé",hours:24,fee:.54,risk:-13}};
function mineResearchLot(s,id){return Number.isSafeInteger(id)&&id>0?s.mining?.fleet?.find(l=>l.id===id):null;}
function mineResearchActive(l){return Boolean(l.rdProject&&(!l.rdTune||l.rdProject.replaces&&!l.rdProject.installed));}
const mineResearchVendor=l=>MINE_BOOK.machines[l.machine]?.vendor??"Constructeur";
function mineResearchBusy(s,vendor=null){return s.mining?.fleet?.find(l=>mineResearchActive(l)&&(vendor==null||mineResearchVendor(l)===vendor))?.id??null;}
function mineResearchReasons(s,l){
 if(l.deal!=="buy")return "Le fabricant exige un équipement détenu, pas un lot loué.";
 if(!Object.hasOwn(MINE_BOOK.machines,l.machine))return "Ce modèle n’a pas de partenariat constructeur.";
 if(l.at>s.t||l.end!=null&&l.end<=s.t)return "Le lot doit avoir été livré et rester dans le parc.";
 if(l.resizeUntil>s.t||l.serviceUntil>s.t)return "Attends la fin de l’intervention sur le matériel.";
 if(l.host==="local"&&l.building&&!s.mining.buildings?.some(b=>b.id===l.building&&b.stage==="ready"&&(b.end==null||b.end>s.t)))return "Le local du lot n’est pas disponible.";
 return null;
}
// Le résultat ne dépend pas de l’heure du clic. Une reprise utilise un seul second tirage,
// distinct du premier. Ni le tirage ni la graine ne quittent le serveur.
function mineResearchRoll(s,project,salt){
 let n=(Number(s.geoSeed??491)|0)^Math.imul(project.lot,0x85ebca6b)^(project.mode==="cooling"?0x3aabc309:0x6bb10506)^salt;
 n^=Math.imul((project.version??1)-1,0x9e3779b9);
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
 return ((n^(n>>>16))>>>0)/4294967296;
}
function mineResearchToken(l,step,cost,k="",opened=0,version=l.rdProject?.version??1){
 return ["rd",version,l.id,l.machine,l.rigs??MINE_BOOK.machines[l.machine]?.n,step,k,opened,cost].join("-");
}
function mineResearchOffers(s,l,busy){
 const replacement=!!l.rdTune;
 if(mineResearchReasons(s,l)||mineResearchActive(l)||busy!=null||replacement&&l.rdReplacementUsed)return [];
 const version=replacement?2:1,m=MINE_BOOK.machines[l.machine], material=m.cost*(l.rigs??m.n)/m.n;
 return Object.keys(MINE_RD).filter(key=>(replacement||!l.rdSpent?.[key])&&(key!=="cooling"||l.host==="local")).map(key=>{
  const d=MINE_RD[key],cost=Math.max(22,Math.round((22+material*.095)*d.fee)),hours=d.hours+Math.min(18,Math.floor((m.lead??0)/12));
  return {key,label:d.label,cost,hours,version,replacement,affordable:s.cash>=cost,token:mineResearchToken(l,"prototype",cost,key,0,version)};
 });
}
function mineResearchTestQuotes(s,l,p){
 const d=MINE_RD[p.mode],cool=l.cooling==="air"||!l.cooling, extra=p.mode==="cooling"&&!cool?5:0;
 return Object.keys(MINE_RD_TESTS).map(key=>{
  const t=MINE_RD_TESTS[key],cost=Math.max(14,Math.round(p.cost*t.fee)),risk=d.risk+t.risk+extra;
  return {key,label:t.label,cost,hours:t.hours,risk,affordable:s.cash>=cost,token:mineResearchToken(l,"test",cost,key,p.opened)};
 });
}
// Targets compare to the validated prototype, not to the original machine.
const MINE_RD_LEVELS={
 prudent:{efficiency:3,cooling:7,scale:.56,time:-12,risk:-15},
 standard:{efficiency:6,cooling:14,scale:.82,time:0,risk:0},
 ambitious:{efficiency:10,cooling:22,scale:1.32,time:18,risk:19}
};
function mineResearchOptimizationTarget(p,result,percent){
 const rnd=n=>Math.round(n*1000)/1000,reduction=1-percent/100;
 return p.mode==="efficiency"?{...result,powerFactor:rnd(result.powerFactor*reduction),hashFactor:rnd(result.hashFactor*(1-.005*percent/6))}:
  {...result,heatFactor:rnd(result.heatFactor*reduction),powerFactor:rnd(result.powerFactor*(1+.012*percent/14))};
}
// Each axis has four positions. Displayed outcomes include cross-effects, not just targets.
function mineResearchBenchTarget(result,key){
 const match=/^t([0-3])([0-3])([0-3])$/.exec(key);
 if(!match||key==="t000")return null;
 const [hash,save,cool]=match.slice(1).map(Number), r=x=>Math.round(x*10000)/10000;
 return {...result,hashFactor:r(result.hashFactor*(1+.05*hash-.018*save+.009*cool)),
  powerFactor:r(result.powerFactor*(1+.041*hash+.006*hash**2-.05*save+.009*cool)),
  heatFactor:r(result.heatFactor*(1+.058*hash-.013*save-.064*cool))};
}
const MINE_RD_SERVICES={
 "svc-economy": {label:"Économie ciblée",desc:"Réduit les watts, au prix d’un peu de débit.",axis:"t020",work:.39,tests:.30,hours:30,risk:-3},
 "svc-throughput": {label:"Débit renforcé",desc:"Hausse le calcul ; consomme plus et chauffe davantage.",axis:"t200",work:.78,tests:.33,hours:36,risk:3},
 "svc-thermal": {label:"Tenue à chaud",desc:"Réduit la sensibilité à la chaleur ; les auxiliaires consomment davantage.",axis:"t002",work:.82,tests:.51,hours:39,risk:0},
 "svc-balance": {label:"Compromis atelier",desc:"Travaille les trois axes sans viser le maximum sur un seul.",axis:"t111",work:1.04,tests:.58,hours:42,risk:5},
 "svc-validation": {label:"Double validation",desc:"Même objectif que Compromis atelier, avec un deuxième protocole et un risque inférieur.",axis:"t111",work:1.04,tests:1.04,hours:60,risk:-11},
 "svc-priority": {label:"Créneau prioritaire",desc:"Même objectif et même risque que Compromis atelier ; tu paies pour gagner du temps.",axis:"t111",work:1.04,tests:.58,extra:.64,extraLabel:"Créneau prioritaire",hours:24,risk:5},
 "svc-backup": {label:"Copie de secours",desc:"Même objectif que Compromis atelier. Si l’essai échoue, le prototype validé reste installable.",axis:"t111",work:1.04,tests:.58,extra:.96,extraLabel:"Sauvegarde du prototype",hours:50,risk:5,protected:true},
 "svc-field": {label:"Endurance haute charge",desc:"Visée thermique plus forte, échantillonnage prolongé, consommation auxiliaire accrue.",axis:"t103",work:1.75,tests:1.24,hours:72,risk:1},
};
function mineResearchServiceQuotes(s,l,p,result){
 return Object.entries(MINE_RD_SERVICES).map(([key,d])=>{
  const target=mineResearchBenchTarget(result,d.axis);
  const component=(label,w)=>({label,cost:Math.max(1,Math.round(p.cost*w))});
  const lines=[component("Travail constructeur",d.work),component("Essais et validation",d.tests),
    ...(d.extra?[component(d.extraLabel,d.extra)]:[])];
  const cost=lines.reduce((sum,x)=>sum+x.cost,0), risk=Math.max(9,Math.min(90,p.risk+24+d.risk));
  return {key,label:d.label,description:d.desc,custom:d.axis,cost,lines,risk,hours:d.hours,target,protected:!!d.protected,
   fits:mineServiceFits(s,l,l.machine,target),affordable:s.cash>=cost,
   token:mineResearchToken(l,"optimize",cost,p.mode+"-"+key,p.opened)};
 });
}
function mineResearchBenchQuote(s,l,p,result,key){
 const target=mineResearchBenchTarget(result,key);
 if(!target)return null;
 const [hash,save,cool]=key.slice(1).split("").map(Number), effort=hash+save+cool, conflict=hash*save;
 const cost=Math.max(20,Math.round(p.cost*(.24+.31*effort+.12*effort**2+.09*conflict)));
 const factors=[["Ouverture du banc",.24],["Débit de calcul",.31*hash],["Économie d’électricité",.31*save],["Tenue à chaud",.31*cool]];
 const lines=factors.filter(([,w])=>w>0).map(([label,w])=>({label,cost:Math.floor(p.cost*w)}));
 lines.push({label:"Essai combiné et intégration",cost:cost-lines.reduce((sum,x)=>sum+x.cost,0)});
 return {key,cost,lines,hours:24+effort*5+conflict*2,risk:Math.min(95,Math.max(10,p.risk+8)+effort*6+conflict*2),target,fits:mineServiceFits(s,l,l.machine,target),affordable:s.cash>=cost,
  token:mineResearchToken(l,"optimize",cost,p.mode+"-"+key,p.opened)};
}
function mineResearchBenchQuotes(s,l,p,result){
 const bench={};
 for(let h=0;h<=3;h++)for(let e=0;e<=3;e++)for(let c=0;c<=3;c++){
  const key="t"+h+e+c; if(key!=="t000")bench[key]=mineResearchBenchQuote(s,l,p,result,key);
 }
 return bench;
}
function mineResearchOptimizationQuote(s,l,p,result){
 const options=Object.entries(MINE_RD_LEVELS).map(([key,d])=>{
  const percent=d[p.mode],cost=Math.max({prudent:18,standard:32,ambitious:49}[key],Math.round(p.cost*d.scale)),
   hours=(p.mode==="cooling"?44:36)+d.time,risk=Math.min(95,Math.max(40,p.risk+25)+d.risk);
  return {key,percent,cost,hours,risk,target:mineResearchOptimizationTarget(p,result,percent),affordable:s.cash>=cost,
   token:mineResearchToken(l,"optimize",cost,p.mode+(key==="standard"?"":"-"+key),p.opened)};
 });
 return {...options[1],options,services:mineResearchServiceQuotes(s,l,p,result),bench:mineResearchBenchQuotes(s,l,p,result)};
}
function mineResearchStatus(s,l,p){
 if(l.rdTune&&!mineResearchActive(l))return {stage:"installed",result:l.rdTune};
 if(!p.testKey)return {stage:p.at>s.t?"prototype":"ready",result:null};
 if(p.at>s.t)return {stage:p.optimization?"optimizing":"testing",result:null};
 const trial=p.retried?2:1;
 if(mineResearchRoll(s,p,trial)<p.risk/100)return {stage:"failed",result:null};
 const quality=mineResearchRoll(s,p,30+trial)*.024+(p.testKey==="stress"?.015:0);
 const r=n=>Math.round(n*1000)/1000;
 const result=p.mode==="efficiency"?{powerFactor:r(.815-quality),hashFactor:.98,heatFactor:.94,exclusiveDays:MINE_PROTO_ADVANTAGE_DAYS}:
  {powerFactor:.94,hashFactor:1.065,heatFactor:r(.55-quality*2),exclusiveDays:MINE_PROTO_ADVANTAGE_DAYS};
 if(p.optimization){
  if(mineResearchRoll(s,p,0x23acc61d)<p.optimization.risk/100)return p.optimization.protected?{stage:"passed",result,protectedFallback:true}:{stage:"optimizationFailed",result:null};
  return {stage:"passed",result:(p.optimization.custom?mineResearchBenchTarget(result,p.optimization.custom):null)??mineResearchOptimizationTarget(p,result,p.optimization.percent??MINE_RD_LEVELS.standard[p.mode])};
 }
 return {stage:"passed",result};
}
function mineResearchCommission(l,at){
 const tune=l.rdTune;
 if(!tune?.exclusiveDays||tune.exclusiveDays>=MINE_PROTO_ADVANTAGE_DAYS&&Number.isFinite(tune.exclusiveUntil))return;
 const started=Number.isFinite(tune.exclusiveUntil)?tune.exclusiveUntil-tune.exclusiveDays*288:at;
 tune.exclusiveDays=MINE_PROTO_ADVANTAGE_DAYS;
 tune.exclusiveUntil=started+tune.exclusiveDays*288;
}
function mineResearchAdvantage(s,l,tune){
 if(!tune?.exclusiveDays)return null;
 const temp=37, b=l.host==="local"?s.mining.buildings?.find(x=>x.id===l.building):null, building=MINE_BOOK.buildings[b?.kind];
 const before=mineRig({...l,rdTune:null},temp,building),after=mineRig({...l,rdTune:tune},temp,building);
 const launch=mineRig({...l,rdTune:{...tune,exclusiveUntil:s.t+1}},temp,building,s.t);
 const delta=(rig)=>({power:rig.watts/before.watts,hash:rig.hash/before.hash,kwSaved:(before.watts-rig.watts)*1000,
  efficiency:rig.watts/rig.hash/(before.watts/before.hash)});
 const until=Number.isFinite(tune.exclusiveUntil)?tune.exclusiveUntil:null;
 return {days:tune.exclusiveDays,until,state:tune!==l.rdTune?"planned":until==null?"pending":until>s.t?"active":"expired",
  permanent:delta(after),exclusive:delta(launch),temp};
}
function mineResearchReadProject(s,l){
 const p=l.rdProject;if(!p||!Object.hasOwn(MINE_RD,p.mode))return null;
 const {stage,result,protectedFallback=false}=mineResearchStatus(s,l,p),reason=mineResearchReasons(s,l);
 const tests=stage==="ready"&&!reason?mineResearchTestQuotes(s,l,p):[];
 const installCost=Math.max(13,Math.round(p.cost*.34));
 const installFits=stage!=="passed"||mineServiceFits(s,l,l.machine,result);
 const installable=stage==="passed"&&!reason&&installFits&&l.paused===true&&s.cash>=installCost;
 const installToken=stage==="passed"&&!reason?mineResearchToken(l,p.optimization?"installOptimized":"install",installCost,p.mode,p.opened):null;
 const optimization=stage==="passed"&&!p.optimization&&!reason?mineResearchOptimizationQuote(s,l,p,result):null;
 let retry=null;
 if(stage==="failed"&&!p.retried&&!reason){
  const cost=Math.max(27,Math.round(p.cost*.68+(p.spent-p.cost)*.64)),hours=30,risk=Math.max(12,p.risk-9);
  retry={cost,hours,risk,affordable:s.cash>=cost,token:mineResearchToken(l,"retry",cost,p.mode,p.opened)};
 }
 return {mode:p.mode,label:MINE_RD[p.mode].label,stage,version:p.version??1,replacement:!!p.replaces,at:p.at,cost:p.cost,spent:p.spent,tests,installCost,installToken,installable,installFits,result,advantage:mineResearchAdvantage(s,l,result),testKey:p.testKey??null,testRisk:p.risk??null,retry,optimization,protectedFallback,optimized:!!p.optimization&&stage==="passed"&&!protectedFallback,optimizationRisk:p.optimization?.risk??null,optimizationChoice:p.optimization?.service?{label:MINE_RD_SERVICES[p.optimization.service]?.label}:p.optimization?.custom?{custom:p.optimization.custom}:p.optimization?.percent?{percent:p.optimization.percent}:null,canClose:stage!=="installed"};
}
function mineResearchView(s){
 const busyLot=mineResearchBusy(s);
 return {busy:busyLot!=null,busyLot,market:mineMarketResearchView(s),lots:(s.mining?.fleet??[]).map(l=>{
  const m=MINE_BOOK.machines[l.machine],project=mineResearchReadProject(s,l),vendorBusy=mineResearchBusy(s,mineResearchVendor(l));
  return {id:l.id,machine:m?.label??l.machine,vendor:m?.vendor??"Constructeur",rigs:l.rigs??m?.n??0,paused:l.paused===true,reason:mineResearchReasons(s,l)
   ??(vendorBusy!=null&&vendorBusy!==l.id?"Ce constructeur travaille déjà sur le lot nº "+vendorBusy+". Les autres fournisseurs restent disponibles.":null),
   offers:mineResearchOffers(s,l,vendorBusy),project,installed:l.rdTune??null,marketUse:l.rdTune?.marketRival!=null?{expired:Number.isFinite(l.rdTune.usageUntil)&&l.rdTune.usageUntil<=s.t,until:l.rdTune.usageUntil}:null,advantage:mineResearchAdvantage(s,l,l.rdTune),replacementUsed:!!l.rdReplacementUsed,last:l.rdLast??null};
 })};
}
function mineResearchAction(s,a){
 const deny=message=>({ok:false,message}),l=mineResearchLot(s,a.id);
 if(!l)return deny("Lot introuvable.");
 const p=l.rdProject,view=mineResearchReadProject(s,l);
 if(a.type==="fleetRdClose"){
  if(!view?.canClose)return deny("Ce dossier ne peut pas être clôturé maintenant.");
  l.rdLast={label:view.label,status:["failed","passed","optimizationFailed"].includes(view.stage)?view.stage:"abandoned",spent:p.spent,at:s.t};
  if(p.replaces&&l.rdPreviousInstalled){l.rdProject=l.rdPreviousInstalled;delete l.rdPreviousInstalled;}else delete l.rdProject;
  const message="Dossier constructeur clôturé sans installation. "+l.rdLast.spent+" k€ restent engagés."+(p.replaces?" L’adaptation en place reste active.":"");
  mineFleetJournal(s,l,message);return {ok:true,message};
 }
 const reason=mineResearchReasons(s,l);if(reason)return deny(reason);
 const spend=q=>{
  if(!q||typeof a.quote!=="string"||a.quote!==q.token)return "Le devis n’est plus valable. Ouvre de nouveau le dossier.";
  if(s.cash<q.cost)return "Trésorerie insuffisante.";
  s.cash-=q.cost;return null;
 };
 let message;
 if(a.type==="fleetRdStart"){
  const q=mineResearchOffers(s,l,mineResearchBusy(s,mineResearchVendor(l))).find(x=>x.key===a.k),error=spend(q);if(error)return deny(error);
  if(q.replacement){l.rdReplacementUsed=true;l.rdPreviousInstalled=l.rdProject??null;}else (l.rdSpent??={})[q.key]=true;
  l.rdProject={lot:l.id,mode:q.key,opened:s.t,at:s.t+12*q.hours,cost:q.cost,spent:q.cost,version:q.version,replaces:q.replacement};
  message=(q.replacement?"Nouvelle étude de remplacement : ":"Partenariat ")+q.label.toLowerCase()+" signé avec "+MINE_BOOK.machines[l.machine].vendor+". Prototype attendu dans "+q.hours+" h, "+q.cost+" k€ engagés.";
 }else if(a.type==="fleetRdTest"||a.type==="fleetRdRetry"){
  const retry=a.type==="fleetRdRetry",q=retry?view?.retry:view?.tests.find(t=>t.key===a.k),error=spend(q);if(error)return deny(error);
  p.retried=retry;p.testKey=q.key??p.testKey;p.risk=q.risk;p.at=s.t+12*q.hours;p.spent+=q.cost;delete p.reported;
  message=(retry?"Reprise du prototype lancée":"Essai constructeur lancé")+" : "+q.cost+" k€ débités, résultat dans "+q.hours+" h. Total engagé : "+p.spent+" k€.";
 }else if(a.type==="fleetRdOptimize"){
  const opt=view?.optimization,q=(typeof a.k==="string"&&Object.hasOwn(opt?.bench??{},a.k)?opt.bench[a.k]:[...(opt?.options??[]),...(opt?.services??[])].find(x=>x.key===(a.k??"standard")));
  if(q?.fits===false)return deny("Ce réglage dépasse la puissance autorisée du site.");
  const error=spend(q);if(error)return deny(error);
  p.optimization=Number.isFinite(q.percent)?{risk:q.risk,percent:q.percent}:{risk:q.risk,custom:q.custom??q.key,...(q.label?{service:q.key,protected:q.protected}:{} )};p.at=s.t+q.hours*12;p.spent+=q.cost;delete p.reported;
  message="Optimisation approfondie lancée"+(q.percent!=null?" (cible supplémentaire : −"+q.percent+" %)":" (réglage personnalisé)")+" : "+q.cost+" k€ débités, résultat dans "+q.hours+" h. "+(q.protected?"La copie de secours conserve le prototype déjà validé si l’essai échoue.":"Le prototype validé est désormais engagé dans cet essai.")+" Aucun changement aux machines.";
 }else if(a.type==="fleetRdInstall"){
  if(view?.stage!=="passed")return deny("Un essai concluant est nécessaire.");
  if(l.paused!==true)return deny("Mets le lot à l’arrêt avant l’installation.");
  if(!view.installFits)return deny("La puissance autorisée du site ne suffit pas pour poser cette adaptation.");
  const error=spend({cost:view.installCost,token:view.installToken});if(error)return deny(error);
  p.spent+=view.installCost;p.at=s.t;p.installed=true;l.rdTune={mode:p.mode,...view.result};delete l.rdPreviousInstalled;
  message=(p.replaces?"Adaptation précédente remplacée (sans cumul) sur le lot ":"Adaptation installée sur le lot ")+l.id+". Total engagé : "+p.spent+" k€. Le lot reste à l’arrêt. L’exclusivité de 60 jours commencera quand le lot produira après le redémarrage manuel.";
 }else return deny("Commande constructeur inconnue.");
 mineFleetJournal(s,l,message);return {ok:true,message};
}
function mineResearchTick(s){
 const notices=[];
 for(const l of s.mining?.fleet??[]){
  if(!mineResearchActive(l))continue;
  const p=l.rdProject;if(p.at>s.t||p.reported)continue;
 const v=mineResearchReadProject(s,l), note=v.stage==="ready"?"Prototype livré. Les essais restent à commander."
  :v.stage==="passed"?v.protectedFallback?"Optimisation non concluante. La copie de secours reste disponible à l’installation ; les frais sont engagés.":v.optimized?"Optimisation concluante. Le résultat reste à installer manuellement.":"Essais concluants. Installation manuelle à autoriser."
  :v.stage==="optimizationFailed"?"Optimisation échouée. Prototype validé perdu, "+v.spent+" k€ engagés. Le lot garde "+(v.replacement?"son adaptation actuelle.":"ses réglages d’origine.")
  :v.stage==="failed"?"Essai échoué. "+v.spent+" k€ déjà engagés, sans remboursement.":null;
 if(note){p.reported=true;mineFleetJournal(s,l,note);notices.push("Lot "+l.id+" · R&D : "+note);}
 }
 return notices.length?notices.join(" · "):null;
}

const MINE_RIVAL_RD=[
 {i:0,machine:"pro",asset:"BTC",mode:"efficiency",wait:2,cost:198,risk:.27},
 {i:1,machine:"dense",asset:"XMR",mode:"cooling",wait:4,cost:155,risk:.32},
 {i:2,machine:"l9",asset:"LTC",mode:"efficiency",wait:6,cost:240,risk:.34}
];
const mineMarketProjects=s=>s.mining?.rdMarket?.programs??[];
function mineMarketResearchTick(s,{notify,publicNote,roll,canRun}){
 if(s.rule!=="rivals")return;
 const m=s.mining.rdMarket??={opened:s.t,programs:[],player:[]};
 let p;
 for(const d of MINE_RIVAL_RD){
  const r=s.rivals?.[d.i];
  if(!r||r.acquired)continue;
  p=m.programs.find(x=>x.i===d.i);
  if(!p&&s.t>=m.opened+d.wait*288&&r.cash>=d.cost+5000){
   r.cash-=d.cost;p={...d,stage:"testing",at:s.t+7*288};m.programs.push(p);
   publicNote(r,s.t,"innovation","Développement annoncé avec "+MINE_BOOK.machines[p.machine].vendor+".");
  }else if(s.t>=p?.at&&p.stage==="testing"){
   p.stage=roll(d.i,m.opened)<d.risk?"failed":"commissioning";
   p.at=p.stage==="failed"?null:s.t+2*288;
   publicNote(r,s.t,"innovation",p.stage==="failed"?"Les essais du prototype n’ont pas abouti.":"Essais réussis ; prototype en préparation pour mise en service.");
  }else if(p?.stage==="commissioning"&&s.t>=p.at&&(typeof canRun==="function"?canRun(p.asset):canRun)){
   p.stage="exclusive";p.liveAt=s.t;p.releaseAt=s.t+MINE_PROTO_ADVANTAGE_DAYS*288;p.at=null;
   p.tune=p.mode==="cooling"?{heatFactor:.51,powerFactor:.94,hashFactor:1.065}:{heatFactor:.94,powerFactor:.80,hashFactor:.98};
   publicNote(r,s.t,"innovation","Prototype opérationnel, exclusif pour 60 jours simulés.");
  }else if(p?.stage==="exclusive"&&s.t>=p.releaseAt){
   p.stage="public";publicNote(r,s.t,"innovation","Exclusivité terminée : adaptation disponible à l’achat ou sous licence.");
   notify(r.name+" : le prototype est ouvert aux offres dans le Laboratoire matériel.");
  }
 }
 // A second operator may adopt a player adaptation after public release, without changing the player's hardware.
 for(const offer of m.player??[]){
  if(offer.adopter!=null||s.t<offer.releaseAt)continue;
  const r=s.rivals.find(x=>!x.acquired&&x.cash>=offer.cost+10000&&!x.rdLicensed);
  if(!r)continue;
  r.cash-=offer.cost;offer.adopter=r.i;
  r.rdLicensed={machine:offer.machine,asset:offer.asset,tune:offer.tune,releaseAt:0,stage:"public"};
  publicNote(r,s.t,"innovation","Adaptation développée par ton groupe adoptée auprès du constructeur après l’exclusivité.");
  notify(r.name+" a adopté une adaptation de ton groupe après la fin de l’exclusivité.");
 }
}
function mineResearchRunning(s,rows){
 for(const r of rows){
  if(!(r.mw>0))continue;
  const l=mineResearchLot(s,r.id);
  if(!l?.rdTune?.exclusiveDays)continue;
  mineResearchCommission(l,s.t);
  if(s.rule!=="rivals"||l.rdTune.marketRegistered||!Number.isFinite(l.rdTune.exclusiveUntil))continue;
  const book=s.mining.rdMarket??={opened:s.t,programs:[],player:[]};
  (book.player??=[]).push({machine:l.machine,asset:l.asset,releaseAt:l.rdTune.exclusiveUntil,cost:135,
   tune:{powerFactor:l.rdTune.powerFactor,hashFactor:l.rdTune.hashFactor,heatFactor:l.rdTune.heatFactor}});
  l.rdTune.marketRegistered=true;
  mineFleetJournal(s,l,"Première production réussie : début de l’exclusivité constructeur de 60 jours.");
 }
}
function mineRivalResearchFlows(s,r,w,workingFee){
 const originals=mineMarketProjects(s).filter(p=>p.i===r.i&&["exclusive","public"].includes(p.stage));
 const programs=[...originals,...(r.rdLicensed?[r.rdLicensed]:[])];
 let revenue=0,operatingCosts=0;
 for(const p of programs){
  const [price,network,reward]=mineReprice(p.asset,w);
  if(!(price>0&&network>0&&reward>0))continue;
  const rig=mineRig({machine:p.machine,host:"sla",rigs:40,cooling:"air",profile:"normal",
   rdTune:{...p.tune,exclusiveUntil:p.releaseAt}},28,null,s.t);
  const cash=rig.hash/network*reward*price*.98*.99/1000,cost=rig.watts*(MINE_BOOK.hosts.sla.rate+workingFee+rig.service)*24/1000;
  if(cash>cost){revenue+=cash;operatingCosts+=cost;}
 }
 return {revenue,operatingCosts};
}
function mineMarketResearchQuotes(s,p,l){
 const r=s.rivals?.find(x=>x.i===p.i);
 if(!r||r.acquired||p.stage!=="public"||s.t<p.releaseAt||l.machine!==p.machine||mineResearchReasons(s,l)||mineResearchActive(l)||!l.paused)return [];
 if(l.rdTune?.marketRival===p.i&&(l.rdTune.usageUntil==null||l.rdTune.usageUntil>s.t))return [];
 const ratio=(l.rigs??40)/40, purchase=Math.max(35,Math.ceil(p.cost*.48*ratio)), rent=Math.max(12,Math.ceil(purchase*.38));
 return [["purchase",purchase,null],["license",rent,30]].map(([key,cost,days])=>({key,cost,days,lot:l.id,token:`mrd-${p.i}-${l.id}-${key}-${p.releaseAt}-${cost}`,affordable:s.cash>=cost}));
}
function mineMarketResearchView(s){
 if(s.rule!=="rivals")return null;
 const programs=mineMarketProjects(s).map(p=>{
  const r=s.rivals?.find(x=>x.i===p.i),m=MINE_BOOK.machines[p.machine];
  return {i:p.i,name:r?.name??"Groupe concurrent",machine:m.label,vendor:m.vendor,mode:MINE_RD[p.mode].label,
   stage:r?.acquired?"withdrawn":p.stage,releaseAt:p.releaseAt??null,at:p.at??null,
   compatible:(s.mining.fleet??[]).filter(l=>l.machine===p.machine&&l.deal==="buy"&&l.at<=s.t).map(l=>({id:l.id,paused:!!l.paused})),
   offers:(s.mining.fleet??[]).flatMap(l=>mineMarketResearchQuotes(s,p,l))};
 });
 return {programs};
}
function mineMarketResearchAction(s,a,pay){
 const deny=message=>({ok:false,message}),l=mineResearchLot(s,a.id);
 if(s.rule!=="rivals"||!l)return deny("Lot ou accord indisponible.");
 for(const p of mineMarketProjects(s)){
  const q=mineMarketResearchQuotes(s,p,l).find(x=>x.key===a.k&&x.token===a.quote);
  if(!q)continue;
  if(!pay(q.cost))return deny("Trésorerie insuffisante.");
  if(q.key==="purchase")s.rivals.find(r=>r.i===p.i).cash+=q.cost;
  l.rdTune={mode:p.mode,...p.tune,marketRival:p.i,usageUntil:q.days==null?null:s.t+q.days*288};
  delete l.rdProject;delete l.rdPreviousInstalled;
  const message=(q.key==="purchase"?"Adaptation du rival achetée":"Licence constructeur de 30 jours activée")+" sur le lot "+l.id+". Redémarrage manuel requis.";
  mineFleetJournal(s,l,message);return {ok:true,message};
 }
 return deny("L’offre a changé ou le lot n’est pas compatible et arrêté.");
}
