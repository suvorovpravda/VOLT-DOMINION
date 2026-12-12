"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const inputs=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>m[1]);
const G=vm.runInNewContext(inputs.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\nGRID",{structuredClone});
const act=(s,type,input={})=>G.act(s,{type,...input});
const go=(s,type,input={})=>{const [n,msg]=act(s,type,input);assert.notEqual(n,s,msg);return n;};
const eq=(v,x)=>assert.ok(Math.abs(v-x)<1e-7,v+" ≠ "+x);
assert.ok(G.catalogue().some(x=>x.k==="ccgt"),"le catalogue doit proposer une CCGT");
let s=G.fresh();s.cash=500000;s.marketOn=false;s.plants=[];s.carbon.auto=false;
const quote=G.buildQuote(s,"ccgt",0);
assert.ok(quote.cost>100000&&quote.totalDays>=365,"investissement et délai industriels");
s=go(s,"build",{k:"ccgt",z:0,quote:quote.materials.token});
const id=s.projects[0].seq;
function next(){s.t=s.projects[0].at-1;G.tick(s);}
next();next();assert.equal(s.projects[0].stage,"approved");
s=go(s,"projectStart",{id});
assert.equal(act(s,"projectStart",{id})[0],s);assert.equal(s.plants.length,1);
next();const unit=s.plants[0].id;
// Also runs on the isolated CCGT worktree before the common explicit command is merged.
const start=process.env.VD_CCGT_ONLY==="1"?"toggle":"plantOnline";
assert.equal(s.projects[0].stage,"done");
assert.equal(act(s,start,{id:unit})[0],s);
s=go(s,"wirePlant",{id:unit});s=go(s,"gasRent",{k:"depot",z:0});s=go(s,"gasPlantFeed",{id:unit});
assert.equal(act(s,"gasPlantFeed",{id:unit})[0],s);
s.t=Math.max(s.plants[0].wireAt,s.plants[0].fuelFeedAt);
assert.equal(act(s,start,{id:unit})[0],s);
let d=G.fuelChainDepot(s,0,"gas");d.stock=3;
s=go(s,start,{id:unit});const firstOnline=s.projects[0].caseRecord.online;
if(start==="plantOnline")assert.equal(act(s,start,{id:unit})[0],s);
assert.equal(s.projects[0].caseRecord.online,firstOnline);
assert.ok(s.plants[0].on);
const p=G.preview(s);d=G.fuelChainDepot(s,0,"gas");eq(p.powers[unit]*G.STEP,3*.58);eq(p.physicalFuelUse[d.id],3);eq(p.fuel,p.powers[unit]*4*G.STEP/1000);
const turbine=structuredClone(s);turbine.plants[0].k="gas";
const plain=G.preview(turbine);eq(plain.powers[unit]*G.STEP,3*.41);
function compare(high,simple){assert.ok(high.assets[unit].marginal<simple.assets[unit].marginal*.78);eq((high.assets[unit].marginal-4)*.58,(simple.assets[unit].marginal-4)*.41);}
compare(p,plain);
const crisis=go(s,"crisisStart",{k:"reference",quote:"ec1:start:"+s.t});const standard=structuredClone(crisis);standard.plants[0].k="gas";
const shock=G.preview(crisis),shockPlain=G.preview(standard);assert.ok(shock.prices.gas>p.prices.gas);
compare(shock,shockPlain);
G.tick(s);eq(d.stock,0);assert.equal(G.preview(s).plantNotes[unit].key,"fuel-empty");
console.log(JSON.stringify({ccgtMW:p.powers[unit],turbineMW:plain.powers[unit],sameFuelThermalMWh:3,normal:{ccgt:p.assets[unit].marginal,turbine:plain.assets[unit].marginal},shock:{ccgt:shock.assets[unit].marginal,turbine:shockPlain.assets[unit].marginal},baseCapexEUR:G.types.ccgt.cost*1000,baseBuildDays:G.types.ccgt.days}));
// Isolated operating horizon. A synthetic, prepaid reserve deliberately removes
// supplier downtime from this accounting test; the coupled-depot case above
// covers a real depot with a finite capacity and a stock-out.
const sim=structuredClone(crisis), depot=G.fuelChainDepot(sim,0,"gas");
sim.rule="normal";sim.carbon.auto=true;sim.carbon.bank=0;
sim.hostile=null;sim.hostileNextDay=1e6;sim.inspectionAutoRestart=true;
depot.leaseEnd=null;depot.capacity=1e6;depot.stock=1e6;
let elec=0,thermal=0,net=0,cash0=sim.cash,generated0=sim.generated;
for(let i=0;i<4096;i++){
 const before=G.preview(sim), cash=sim.cash, seq=sim.bankLedger.next, stock=depot.stock, power=before.powers[unit]??0;
 const input=before.physicalFuelUse[depot.id]??0, book=G.energyCashTrace(sim,before);
 eq(power*G.STEP,input*.58);eq(book.cash.delta,0);eq(book.cash.fuelDelta,0);
 G.tick(sim);
 eq(stock-depot.stock,input);
 const booked=sim.bankLedger.rows.filter(row=>row.id>seq&&!row.flows).reduce((sum,row)=>sum+row.amount,0);
 eq(sim.cash-cash,before.net+booked);
 thermal+=input;elec+=power*G.STEP;net+=before.net+booked;
}
eq(sim.cash-cash0,net);eq(sim.generated-generated0,elec);eq(1e6-depot.stock,thermal);eq(elec,thermal*.58);
assert.ok(elec>10000,"the CCGT must operate throughout the simulated horizon");
console.log(JSON.stringify({longRunTicks:4096,thermalMWh:thermal,electricalMWh:elec,cashDeltaEUR:net*1000,maxBalanceResidual:"< 1e-7 (k€ ou MWh)"}));
