"use strict";
const a=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("dist/server/index.js","utf8"), G=vm.runInNewContext(source.slice(0,source.indexOf("const HTML="))+"\nGRID",{structuredClone});
const eq=(x,y,d=1e-8)=>a.ok(Math.abs(x-y)<d,JSON.stringify({x,y}));
const fixture=()=>{
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 Object.assign(s,{cash:600000,rule:"solo",marketOn:true,supplyHome:true,owned:[0,1],linked:[0,1],storageMode:"charge"});
 s.plants=[{id:201,k:"ccgt",z:0,on:true,readyAt:0,wireAt:0,wear:0,fuelChain:true,fuelDepotId:204,fuelFeedAt:0},{id:202,k:"gas",z:0,on:true,readyAt:0,wireAt:0,wear:0},{id:203,k:"battery",z:0,model:"stationary_10h",on:true,readyAt:0,wireAt:0,wear:0}];
 s.fuelInfrastructure=[{id:204,key:"depot",z:0,on:true,at:0,stock:1e6,capacity:1e6}];
 s.batteryBalances={203:70};return s;
};
const s0=fixture(), p0=G.preview(s0);
a.equal(p0.spotProtection?.profile,"automatic","profil par défaut et relevé serveur requis");
const change=(s,k,spotCeil)=>G.act(s,{type:"dispatchPolicy",k,spotCeil})[0];
const s1=change(s0,"local",null);a.notEqual(s1,s0);a.equal(change(s1,"local",null),s1);
const p1=G.preview(s1);
a.equal(p1.spotProtection.spotCeil,null);a.ok(p1.powers[201]>0);eq(p1.powers[202],0);
const s2=change(s1,"reserves",0);a.equal(s2.dispatchPolicy.spotCeil,0);
const p2=G.preview(s2);a.ok(p2.imported>0,"le plafond n'interdit pas les imports du service public");
eq(p2.served,p1.served);eq(p2.charged,0);eq(p2.mineMW,0);eq(p2.chia.kw,0);
a.equal(p2.spotProtection.paused,true);
a.equal(change(s2,"reserves",-1),s2);a.equal(change(s2,"bogus",10),s2);
// At the same threshold, regular price permits real Chia and charging; a shock
// disables both even with surplus generation and does not touch a hosted ASIC.
const run=(s,a)=>{const [n,m]=G.act(s,a);if(n===s)throw Error(m);return n;};
let peak=fixture();peak.owned=[0];peak.linked=[0];peak.supplyHome=false;
peak.plants.push({id:205,k:"nuclear",z:0,on:true,readyAt:0,wireAt:0,wear:0});
peak=run(peak,{type:"chiaOrder",k:"one",site:0});
peak=run(peak,{type:"fleetOrder",asset:"BTC",machine:"pro",rigs:20,host:"sla",term:"medium",plan:"growth",deal:"buy",settle:"store"});
peak.mining.fleet[0].at=0;peak.mining.fleet[0].end=null;peak.mining.fleet[0].paused=false;
const localMining={...peak.mining.fleet[0],id:1001,host:"local",source:"gas",building:1,site:0,wireAt:0,started:true,supplyChain:false,energyIntegration:{sectorId:0,link:"heat",required:true}};
peak.mining.buildings=[{id:1,kind:"hall",z:0,deal:"buy",stage:"ready",end:null}];
peak.fuels.gas=100;peak.mining.fleet.push(localMining);
peak.mining.chia.readyAt=0;
peak=change(peak,"local",50);
const normal=G.preview(peak);
a.ok(normal.importPrice<50&&!normal.spotProtection.paused,JSON.stringify(normal.spotProtection));
a.ok(normal.charged>0&&normal.chia.kw>0&&normal.fleetRemote>0&&normal.fleetIsolated>0&&normal.fleetGas>0);
peak=run(peak,{type:"crisisStart",k:"reference",quote:"ec1:start:"+peak.t});
const shock=G.preview(peak);
a.ok(shock.importPrice>50&&shock.spotProtection.paused);eq(shock.charged,0);eq(shock.chia.kw,0);
a.equal(shock.chia.rows[0].reason,"spot-threshold");eq(shock.fleetRemote,normal.fleetRemote);a.ok(shock.fleetIsolated>0&&shock.fleetGas>0,"plafond d'achat seul : le surplus/gaz local reste utilisable, pas d'effacement");
console.log(JSON.stringify({ceiling:50,priceNormal:normal.importPrice,priceShock:shock.importPrice,storageNormalMW:normal.charged,storageShockMW:shock.charged,chiaNormalKW:normal.chia.kw,chiaShockKW:shock.chia.kw,hostedStillMW:shock.fleetRemote,localAutonomousNormalMW:normal.fleetIsolated,localAutonomousShockMW:shock.fleetIsolated,gasStillMining:shock.fleetGas>0}));
let seq=0,max=0,s=s2;
for(let i=0;i<2048;i++){
 const p=G.preview(s), cash=s.cash, k=s.bankLedger?.next??0;
 G.tick(s);const other=s.bankLedger.rows.filter(r=>r.id>k&&!r.flows).reduce((t,r)=>t+r.amount,0);
 eq(s.cash-cash,p.net+other,1e-7);if(p.spotProtection.paused){eq(p.charged,0);eq(p.mineMW,0);eq(p.chia.kw,0);seq++;}
 max=Math.max(max,p.shortage);
}
console.log(JSON.stringify({ticks:2048,cutoffTicks:seq,publicDemand:p2.demand,publicServed:p2.served,publicImportMW:p2.imported,ccgtBeforeSimpleMW:p1.powers[201],simpleMW:p1.powers[202],effectiveSpot:p2.importPrice,maxDeficitMW:max}));
