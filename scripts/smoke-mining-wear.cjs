"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const paths=[...fs.readFileSync("scripts/build.py","utf8").split("\n").find(x=>x.startsWith("inputs=")).matchAll(/root\/'(engine\/[^']+)'/g)].map(x=>x[1]);
const G=vm.runInNewContext(paths.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\n({GRID, mineWearPerHour:typeof mineWearPerHour==='function'?mineWearPerHour:null})",{});
const {GRID}=G;
function campaign(){const s=GRID.enrich(GRID.fresh());s.t=2000;s.cash=4500;s.mining.fleet=[{id:1,rdWear:0,asset:"BTC",machine:"pro",rigs:35,host:"sla",profile:"normal",cooling:"air",deal:"buy",plan:"growth",term:"medium",settle:"store",source:"grid",at:0,wireAt:0,end:null,paused:false,started:true,cost:124}];return s;}
const initial=campaign(), b=initial.mining.fleet[0], tune={powerFactor:.799,hashFactor:.98,heatFactor:.55,exclusiveDays:45,exclusiveUntil:initial.t+45*288};
a.ok(G.mineWearPerHour,"le minage doit avoir une usure par heure active");
const wear=l=>G.mineWearPerHour(l,37,initial.t);
a.ok(wear({...b,rdTune:tune})<wear(b));
a.ok(wear({...b,profile:"overclock",rdTune:tune})>wear({...b,rdTune:tune}));
a.ok(wear({...b,cooling:"water",rdTune:tune})<wear({...b,rdTune:tune}));
let s=campaign(), l=s.mining.fleet[0];for(let i=0;i<300&&l.rdWear<=0;i++)GRID.tick(s);a.ok(l.rdWear>0);
l.paused=true;const pausedWear=l.rdWear;for(let i=0;i<12;i++)GRID.tick(s);a.equal(l.rdWear,pausedWear);
l.rdWear=25;l.paused=false;
const q=GRID.mineServiceQuotes(s,l).find(x=>x.key==="vendor");
a.ok(q&&q.available&&q.days===0.5);a.equal(GRID.mineServiceQuotes(s,{...l,deal:"lease"}).length,0);
a.equal(GRID.act(s,{type:"fleetMaintenance",id:l.id,k:"vendor",quote:"bad"})[0],s);
const cash=s.cash;
let [repair,msg]=GRID.act(s,{type:"fleetMaintenance",id:l.id,k:"vendor",quote:q.token});a.notEqual(repair,s,msg);
const target=repair.mining.fleet[0];a.equal(repair.cash,cash-q.cost);a.equal(target.rdWear,25);a.equal(target.paused,true);
a.equal(GRID.act(repair,{type:"fleetPause",id:1})[0],repair);
a.match(GRID.preview(repair).fleetRows[0].state,/Entretien/);
repair.t=target.serviceUntil-1;GRID.tick(repair);
a.ok(Math.abs(target.rdWear-5)<1e-8);a.equal(target.paused,true);a.ok(!target.serviceUntil);
GRID.tick(repair);a.ok(Math.abs(target.rdWear-5)<1e-8);
const old=campaign();delete old.mining.fleet[0].rdWear;a.equal(GRID.preview(old).fleetRows[0].wear,0);
console.log("PASS : cadence, refroidissement, usure en production, devis, arrêt, restauration sans redémarrage automatique.");
function swap(key){
 const s=campaign(),l=s.mining.fleet[0];l.rdWear=42;l.rdTune={...tune};
 const qs=GRID.mineServiceQuotes(s,l),q=qs.find(x=>x.key===key);
 a.ok(q&&q.credit>0);
 a.equal(qs.find(x=>x.key==="transfer").vendor,qs.find(x=>x.key==="new").vendor);
 a.ok(qs.find(x=>x.key==="transfer").cost>qs.find(x=>x.key==="new").cost);
 if(key==="switch"){a.equal(q.losesTune,true);a.notEqual(q.vendor,qs.find(x=>x.key==="new").vendor);a.notEqual(q.model,l.machine);}
 if(key==="transfer"){a.equal(q.transfer,true);a.equal(q.model,l.machine);}
 const [n,msg]=GRID.act(s,{type:"fleetMaintenance",id:1,k:key,quote:q.token});a.notEqual(n,s,msg);
 const kept=n.mining.fleet[0];a.ok(kept.rdTune);n.t=kept.serviceUntil-1;GRID.tick(n);
 a.equal(kept.paused,true);a.equal(kept.rdWear,q.target);a.equal(kept.machine,q.model);
 if(key==="transfer"){a.equal(JSON.stringify(kept.rdTune),JSON.stringify(l.rdTune));a.equal(kept.rdTune.exclusiveUntil,tune.exclusiveUntil);}
 else a.equal(kept.rdTune,undefined);
 return {n,q};
}
swap("transfer");swap("switch");
const refurb=swap("refurbished");a.equal(refurb.n.mining.fleet[0].rdWear,15);
console.log("PASS : reprise déduite, neuf et reconditionné, transfert payant même fabricant, perte lors du changement et aucune remise à zéro d’exclusivité.");
