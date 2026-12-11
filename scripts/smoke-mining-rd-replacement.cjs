"use strict";
const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const X=vm.runInNewContext(["mining","mining-rd"].map(k=>fs.readFileSync("engine/"+k+".js","utf8")).join("\n")+"\n;({mineResearchView,mineResearchAction,mineResearchTick})");
function campaign(id){
 const tune={mode:"efficiency",powerFactor:.912,hashFactor:.964,heatFactor:.981};
 const l={id,machine:"pro",deal:"buy",host:"local",at:0,end:null,rigs:35,cooling:"air",paused:false,rdTune:tune,rdSpent:{efficiency:true},rdProject:{lot:id,mode:"efficiency",opened:12,at:24,cost:34,spent:48,testKey:"stress",risk:16}},s={t:48,cash:20000,geoSeed:1657,mining:{fleet:[l,{id:id+500,machine:"pro",deal:"buy",host:"local",at:0,rigs:18}]}};
 const view=()=>X.mineResearchView(s).lots[0], act=(type,quote,k)=>X.mineResearchAction(s,{type,id,k,quote});
 return {s,l,view,act,tune};
}
let good,bad;
for(let i=1;i<=45&&(!good||!bad);i++){
 const w=campaign(i),{s,l,view,act,tune}=w;
 a.equal(view().project.stage,"installed");a.equal(view().project.canClose,false);
 const q=view().offers.find(x=>x.key==="efficiency");
 a.ok(q?.replacement,"Une adaptation installée ouvre un devis indépendant de remplacement.");
 a.equal(act("fleetRdStart","ancien",q.key).ok,false);
 const cash=s.cash;
 a.ok(act("fleetRdStart",q.token,q.key).ok);a.equal(s.cash,cash-q.cost);
 a.equal(l.rdTune,tune);a.equal(view().project.stage,"prototype");a.equal(view().project.replacement,true);a.equal(view().project.version,2);
 a.equal(X.mineResearchView(s).busyLot,i);a.equal(X.mineResearchView(s).lots[1].offers.length,0);
 a.equal(view().offers.length,0);
 s.t=view().project.at;a.match(X.mineResearchTick(s),/Prototype livré/);
 const q2=view().project.tests[1];
 a.ok(act("fleetRdTest",q2.token,q2.key).ok);
 s.t=view().project.at;X.mineResearchTick(s);
 const result=view().project;
 a.equal(l.rdTune,tune);
 if(result.stage==="passed"){
  a.ok(result.result.powerFactor>0);
  a.equal(act("fleetRdInstall",result.installToken).ok,false);
  l.paused=true;
  a.ok(act("fleetRdInstall",result.installToken).ok);
  a.equal(l.rdTune.powerFactor,result.result.powerFactor);
  a.notEqual(l.rdTune,tune);good=w;
 }else{
  a.equal(result.stage,"failed");
  a.ok(act("fleetRdClose").ok);a.equal(l.rdTune,tune);
  a.equal(s.cash,cash-q.cost-q2.cost);bad=w;
 }
 a.equal(view().project.stage,"installed");
 a.equal(view().offers.length,0);
 a.equal(act("fleetRdStart",q.token,q.key).ok,false);
 a.equal(X.mineResearchView(s).busy,false);
}
a.ok(good&&bad);
console.log("PASS : remplacement unique, adaptation maintenue, devis distinct, échec neutre et nouvelle pose non cumulative.");
let modalHTML="";
const U=vm.runInNewContext(fs.readFileSync("web/atlas/mining-rd.js","utf8")+"\n;({mineResearchPanel,mineResearchReview,mineResearchAction})",{
 e:String,money:n=>n+" k€",unit:(n,u)=>n+" "+u,remain:()=>"",
 button:(type,label,attrs)=>"<button "+attrs+">"+label+"</button>",modal:value=>{modalHTML=value;}
});
const {s,l,view,act}=campaign(61), w=()=>({research:X.mineResearchView(s)});
const order=view().offers[0];
a.match(U.mineResearchPanel({t:s.t},w()),/Commander une nouvelle étude/);
const click={kind:"fleetRdStart",id:l.id,k:order.key,quote:order.token};
a.equal(U.mineResearchReview({t:s.t},w(),click),true);
a.match(modalHTML,/les gains ne se cumulent pas/);
a.equal(U.mineResearchAction({t:s.t},w(),click).quote,order.token);
a.ok(act("fleetRdStart",order.token,order.key).ok);
a.match(U.mineResearchPanel({t:s.t},w()),/Adaptation actuelle conservée/);
console.log("PASS : nouvelle étude accessible depuis installé, modale et réglage en place.");
