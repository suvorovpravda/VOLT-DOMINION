"use strict";
const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const source=k=>fs.readFileSync(k,"utf8");
const X=vm.runInNewContext(["mining","mining-rd"].map(k=>source("engine/"+k+".js")).join("\n")+"\n;({mineResearchView,mineResearchAction,mineResearchTick})");
function campaign(id,mode){
 const l={id,machine:"pro",deal:"buy",host:"local",at:0,end:null,rigs:35,cooling:"air",paused:false},s={t:48,cash:20000,geoSeed:1657,mining:{fleet:[l]}};
 const view=()=>X.mineResearchView(s).lots[0], act=(type,quote,k)=>X.mineResearchAction(s,{type,id,k,quote});
 a.ok(act("fleetRdStart",view().offers.find(x=>x.key===mode).token,mode).ok);
 s.t=view().project.at;
 a.ok(act("fleetRdTest",view().project.tests[1].token,"stress").ok);
 s.t=view().project.at;X.mineResearchTick(s);
 return {s,l,view,act};
}
let paths={};
for(const mode of ["efficiency","cooling"])for(let id=1;id<55;id++){
 const {s,l,view,act}=campaign(id,mode), base=view().project;
 if(base.stage!=="passed")continue;
 const q=base.optimization;
 a.ok(q&&q.cost>0&&q.hours>0&&q.risk>0&&q.risk<100,"Un prototype validé propose un devis risqué.");
 a.ok(q.target.powerFactor<base.result.powerFactor || q.target.heatFactor<base.result.heatFactor);
 const wallet=s.cash;
 a.equal(act("fleetRdOptimize","périmé").ok,false);a.equal(s.cash,wallet);
 a.equal(act("fleetRdOptimize",q.token).ok,true);a.equal(s.cash,wallet-q.cost);
 a.equal(view().project.stage,"optimizing");
 a.equal(act("fleetRdOptimize",q.token).ok,false);a.equal(act("fleetRdInstall",base.installToken).ok,false);
 a.equal(view().project.spent,base.spent+q.cost);a.equal(l.rdTune,undefined);
 const frozen=JSON.parse(JSON.stringify(s));
 s.t=view().project.at;
 const ended=view().project;
 frozen.t=s.t+48;const res=X.mineResearchView(frozen).lots[0].project;
 a.equal(ended.stage,res.stage);a.deepEqual(ended.result,res.result);a.equal(ended.optimization,null);
 a.equal(act("fleetRdOptimize",q.token).ok,false);
 a.equal(l.rdTune,undefined);a.match(X.mineResearchTick(s),/Optimisation/);a.equal(X.mineResearchTick(s),null);
 if(ended.stage==="passed"){
  paths[mode+"Success"]=true;
  a.deepEqual(ended.result,q.target);
  a.notEqual(ended.installToken,base.installToken);
  l.paused=true;
  a.equal(act("fleetRdInstall",base.installToken).ok,false);
  a.equal(act("fleetRdInstall",ended.installToken).ok,true);
  a.equal(l.rdTune.powerFactor,q.target.powerFactor);
 }else{
  paths[mode+"Failure"]=true;
  a.equal(ended.stage,"optimizationFailed");
  a.equal(ended.result,null);a.equal(ended.retry,null);a.equal(ended.installToken,null);
  a.equal(act("fleetRdInstall",base.installToken).ok,false);
  a.equal(act("fleetRdClose").ok,true);a.equal(view().last.status,"optimizationFailed");
  a.equal(s.cash,wallet-q.cost);a.equal(l.rdTune,undefined);
 }
}
a.equal(Object.keys(paths).length,4);
console.log("PASS : choix après essai, optimisation unique, branches déterministes, frais, perte du prototype et installation manuelle.");
const html={value:null};
const U=vm.runInNewContext(source("web/atlas/mining-rd.js")+"\n;({mineResearchPanel,mineResearchReview,mineResearchAction})",{
 e:String, money:n=>n+" k€", unit:(n,u)=>n+" "+u, remain:()=>"",
 button:(type,label,attrs)=>"<button "+attrs+">"+label+"</button>",modal:value=>{html.value=value;}
});
const won=Array.from({length:30},(_,i)=>campaign(i+1,"efficiency")).find(w=>w.view().project.stage==="passed");
const query={kind:"fleetRdOptimize",id:won.l.id,quote:won.view().project.optimization.token};
const workshop={research:X.mineResearchView(won.s)};
const panel=U.mineResearchPanel({t:won.s.t},workshop);
a.match(panel,/Examiner l’optimisation/);a.match(panel,/Examiner l’installation/);a.match(panel,/Risque de perdre le prototype/);
a.equal(U.mineResearchReview({t:won.s.t},workshop,query),true);
a.match(html.value,/cible si réussite/);a.match(html.value,/frais restent engagés/);
a.equal(U.mineResearchAction({t:won.s.t},workshop,query).type,"fleetRdOptimize");
a.equal(U.mineResearchAction({t:won.s.t},workshop,{...query,quote:"stale"}),null);
console.log("PASS : alternatives visibles, devis détaillé et confirmation liée au devis.");
for(const mode of ["efficiency","cooling"]){
 const current=Array.from({length:30},(_,i)=>campaign(i+1,mode)).find(w=>w.view().project.stage==="passed");
 const base=current.view().project, options=base.optimization.options, wallet=current.s.cash;
 a.equal(options?.length,3,"Trois cibles constructeur doivent exister.");
 const [light,normal,bold]=options, factor=mode==="efficiency"?"powerFactor":"heatFactor";
 a.ok(light.percent<normal.percent&&normal.percent<bold.percent);
 a.ok(light.risk<normal.risk&&normal.risk<bold.risk);
 a.ok(light.cost<normal.cost&&normal.cost<bold.cost);
 a.ok(light.hours<normal.hours&&normal.hours<bold.hours);
 a.ok(light.target[factor]>normal.target[factor]&&normal.target[factor]>bold.target[factor]);
 a.equal(current.act("fleetRdOptimize",normal.token,bold.key).ok,false);
 a.equal(current.act("fleetRdOptimize",bold.token,"unknown").ok,false);
 a.equal(current.s.cash,wallet);
 const w={research:X.mineResearchView(current.s)},args={kind:"fleetRdOptimize",id:current.l.id,k:bold.key,quote:bold.token};
 a.equal(U.mineResearchReview({t:current.s.t},w,args),true);
 a.match(html.value,/Objectif supplémentaire/);
 a.match(html.value,new RegExp(bold.percent+" %"));
 a.equal(U.mineResearchAction({t:current.s.t},w,args).k,bold.key);
 a.equal(current.act("fleetRdOptimize",bold.token,bold.key).ok,true);
 a.equal(current.s.cash,wallet-bold.cost);
 a.equal(current.view().project.optimizationChoice.percent,bold.percent);
 current.s.t=current.view().project.at;
 if(current.view().project.stage==="passed")a.deepEqual(current.view().project.result,bold.target);
}
console.log("PASS : objectifs croissants, coût, délai, risque, confirmation et cible sauvegardée.");
const bench=Array.from({length:30},(_,i)=>campaign(i+1,"efficiency")).find(w=>w.view().project.stage==="passed");
const p0=bench.view().project, initial=bench.s.cash;
const q1=p0.optimization.bench?.["t100"], q2=p0.optimization.bench?.["t300"], q3=p0.optimization.bench?.["t333"];
a.ok(q1&&q2&&q3,"Les trois curseurs doivent produire des devis validés par le moteur.");
a.equal(p0.optimization.bench.t000,undefined);
a.ok(q2.target.hashFactor>q1.target.hashFactor&&q2.target.powerFactor>q1.target.powerFactor&&q2.target.heatFactor>q1.target.heatFactor);
a.ok(q3.cost>q2.cost*3&&q3.risk>q2.risk);
a.equal(bench.act("fleetRdOptimize",q2.token,"t333").ok,false);
a.equal(bench.s.cash,initial);
a.equal(bench.act("fleetRdOptimize",q2.token,"t300").ok,true);
a.equal(bench.s.cash,initial-q2.cost);
a.equal(bench.view().project.optimizationChoice.custom,"t300");
bench.s.t=bench.view().project.at;
if(bench.view().project.stage==="passed")a.deepEqual(bench.view().project.result,q2.target);
const vendors=campaign(100,"efficiency");
vendors.s.mining.fleet.push({id:101,machine:"m390h",deal:"buy",host:"local",at:0,rigs:40,cooling:"water"});
const different=X.mineResearchView(vendors.s).lots[1].offers[0];
a.ok(different,"Un constructeur différent doit pouvoir ouvrir un dossier.");
a.ok(X.mineResearchAction(vendors.s,{type:"fleetRdStart",id:101,k:different.key,quote:different.token}).ok);
vendors.s.t+=36*288;
X.mineResearchTick(vendors.s);
a.ok(vendors.s.mining.fleet[1].rdProject.reported,"Un premier dossier ne doit pas bloquer les notifications chez l’autre constructeur.");
console.log("PASS : devis à curseurs, compromis chiffrés et développement multiconstructeur.");
const beforeBench=Array.from({length:30},(_,i)=>campaign(i+1,"efficiency")).find(w=>w.view().project.stage==="passed");
const bw={research:X.mineResearchView(beforeBench.s)}, bq=beforeBench.view().project.optimization.bench.t333;
a.match(U.mineResearchPanel({t:beforeBench.s.t},bw),/Ouvrir le banc à curseurs/);
a.equal(U.mineResearchReview({t:beforeBench.s.t},bw,{kind:"fleetRdOptimize",id:beforeBench.l.id,k:bq.key,quote:bq.token}),true);
a.match(html.value,/Réglage personnalisé/);a.match(html.value,/Débit de calcul/);
const serviceCase=()=>Array.from({length:30},(_,i)=>campaign(i+1,"efficiency")).find(w=>w.view().project.stage==="passed");
const all=serviceCase(), initialSrv=all.view().project, catalog=initialSrv.optimization.services;
a.ok(catalog?.length>=8,"Le banc propose au moins huit prestations tarifées.");
a.equal(new Set(catalog.map(x=>x.cost)).size,catalog.length);
for(const q of [...catalog,initialSrv.optimization.bench.t111]){
 a.equal(q.lines.reduce((sum,x)=>sum+x.cost,0),q.cost);
 a.ok(q.lines.every(x=>x.cost>=0));
}
const standardSrv=catalog.find(x=>x.key==="svc-balance"), quickSrv=catalog.find(x=>x.key==="svc-priority"), safeSrv=catalog.find(x=>x.key==="svc-backup");
a.deepEqual(standardSrv.target,quickSrv.target);
a.ok(quickSrv.hours<standardSrv.hours&&quickSrv.cost>standardSrv.cost);
a.deepEqual(standardSrv.target,safeSrv.target);a.ok(safeSrv.protected&&safeSrv.cost>standardSrv.cost);
a.match(U.mineResearchPanel({t:all.s.t},{research:X.mineResearchView(all.s)}),/Catalogue des services constructeur/);
a.equal(U.mineResearchReview({t:all.s.t},{research:X.mineResearchView(all.s)},{kind:"fleetRdOptimize",id:all.l.id,k:safeSrv.key,quote:safeSrv.token}),true);
a.match(html.value,/Copie de secours/);a.match(html.value,/Installation non comprise/);
let fallback=false, win=false;
for(let id=1;id<=50;id++){
 const c=campaign(id,"efficiency"), p=c.view().project;
 if(p.stage!=="passed")continue;
 const q=p.optimization.services.find(o=>o.key==="svc-backup"), cash=c.s.cash;
 a.equal(c.act("fleetRdOptimize",q.token,"svc-balance").ok,false);
 a.equal(c.s.cash,cash);
 a.equal(c.act("fleetRdOptimize",q.token,q.key).ok,true);
 a.equal(c.s.cash,cash-q.cost);
 a.equal(c.act("fleetRdOptimize",q.token,q.key).ok,false);
 c.s.t=c.view().project.at;
 const after=c.view().project;a.equal(after.stage,"passed");a.equal(after.optimization,null);a.equal(c.l.rdTune,undefined);
 if(after.protectedFallback){fallback=true;a.deepEqual(after.result,p.result);a.ok(after.installToken);a.match(X.mineResearchTick(c.s),/copie de secours/);}
 else{win=true;a.deepEqual(after.result,q.target);}
}
a.ok(fallback&&win);
console.log("PASS : catalogue tarifé, ventilation des prix, priorité chronologique, copie de secours sans nouvelle tentative.");
