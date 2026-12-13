"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const b=fs.readFileSync("dist/server/index.js","utf8");
const {G,C,D,gpuOfferList,gpuAction,gpuDispatch,chiaTick,mineWearTick}=vm.runInNewContext(
 b.slice(0,b.indexOf("const HTML="))+"\n({G:GRID,C:COMPUTE7,D:MUTATION7.pqDeadlineTick,gpuOfferList,gpuAction,gpuDispatch,chiaTick,mineWearTick})",{structuredClone});
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-11,JSON.stringify({x,y}));
const historic={},newTerms={pqEnrolled:true};
for(const t of [D-1,D,D+1]){
 a.equal(C.pqFactor({},historic,"asic-1",t,D),1);
 a.equal(C.pqFactor({},newTerms,"asic-1",t,D),t<D?1:.6);
 a.equal(C.pqFactor({compute7:{upgrades:[{rackId:"asic-1"}]}},newTerms,"asic-1",t,D),1);
}
const fixture=t=>{
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 Object.assign(s,{t,cash:100000,rule:"solo",owned:[0],linked:[0]});
 s.compute={seq:20,racks:[{id:1,model:"matrix80",count:16,at:0,end:null,online:true,mode:"surplus"}],jobs:[],capex:0};
 return s;
};
const p={served:true,spare:1,importRoom:0,exportRoom:0,exportPrice:0,tariff:0};
for(const t of [D-1,D,D+1]){
 const s=fixture(t);
 s.compute.jobs=[{id:2,rack:1,status:"running",due:t+100,volume:100,progress:0}];
 const old=JSON.stringify(s),one=gpuDispatch(s,p,G.STEP);
 a.equal(JSON.stringify(s),old); near(one.work[0].hours,16*G.STEP);
 const fresh=fixture(t), offer=gpuOfferList(fresh)[0];
 a.ok(gpuAction(fresh,{type:"gpuAccept",id:1,offer:offer.id},()=>true).ok);
 a.equal(fresh.compute.jobs[0].pqEnrolled,true);
 const renewed=JSON.parse(JSON.stringify(fresh));
 const modern=gpuDispatch(renewed,p,G.STEP);
 near(modern.work[0].hours,one.work[0].hours*(t<D?1:.6));
 near(modern.work[0].energy,one.work[0].energy);
}
const f=fixture(D-1);
const opt={type:"fleetOrder",asset:"BTC",machine:"pro",rigs:20,host:"sla",term:"medium",plan:"growth",deal:"buy",settle:"store"};
const [created,message]=G.act(f,opt);a.notEqual(created,f,message);
const newLot=created.mining.fleet[0];a.equal(newLot.pqEnrolled,true);
newLot.at=0;newLot.end=null;newLot.paused=false;
for(const tick of [D-1,D,D+1]){
 const current=structuredClone(created);current.t=tick;
 const old=structuredClone(current);delete old.mining.fleet[0].pqEnrolled;
 const L=G.preview(old,true).fleetRows[0], R=G.preview(current,true).fleetRows[0];
 a.ok(L.poolUnitsPerHour>0);near(R.mw,L.mw);near(R.poolUnitsPerHour,L.poolUnitsPerHour*(tick<D?1:.6));
}
// A contract signed just before the cutoff carries its new-cohort marker through the save boundary.
{
 const x=fixture(D-1),offer=gpuOfferList(x)[0];
 a.ok(gpuAction(x,{type:"gpuAccept",id:1,offer:offer.id},()=>true).ok);
 near(gpuDispatch(x,p,G.STEP).work[0].hours,16*G.STEP);
 const y=JSON.parse(JSON.stringify(x));y.t++;
 near(gpuDispatch(y,p,G.STEP).work[0].hours,16*G.STEP*.6);
}
{
 const x=structuredClone(created),l=x.mining.fleet[0];
 x.t=D+1;delete l.pqEnrolled;
 Object.assign(l,{host:"local",building:1,wireAt:0,paused:true});
 x.mining.buildings=[{id:1,kind:"hall",z:0,stage:"ready",end:null}];
 const [profile,msg]=G.act(x,{type:"fleetAllocate",id:l.id,pool:19,solo:0});
 a.notEqual(profile,x,msg);a.equal(profile.mining.fleet[0].pqEnrolled,undefined);
 const [conversion,notice]=G.act(profile,{type:"fleetAllocate",id:l.id,pool:19,solo:0,poolAsset:"BCH",soloAsset:"BTC"});
 a.notEqual(conversion,profile,notice);a.equal(conversion.mining.fleet[0].pqEnrolled,true);
 a.equal(profile.mining.fleet[0].pqEnrolled,undefined);
}
const [renewed,renewMessage]=G.act(created,opt);
a.notEqual(renewed,created,renewMessage);a.equal(renewed.mining.fleet.at(-1).pqEnrolled,true);
function chia(t,newFarm,newPlot=false){
 let s=fixture(t), f={id:1,key:"one",plots:16,progress:0,pendingKWh:0,energyKWh:0,pendingXCH:0,gridImportEUR:0,xch:0,mined:0};
 if(newFarm)f.pqEnrolled=true;
 f.plotJob={plots:20,payEUR:100,progress:0,done:0,due:t+96,status:"active",...(newPlot?newTerms:{})};
 s.mining.chia=f;
 chiaTick(s,G.STEP,()=>{}, {rows:[{kw:.012,boughtKW:0,pace:1}]},0);
 return f;
}
for(const t of [D-1,D,D+1]){
 const old=chia(t,false), cur=chia(t,true,true);
 const coins=f=>f.xch+f.pendingXCH;
 a.ok(coins(old)>0);near(coins(cur),coins(old)*(t<D?1:.6));
 near(cur.plotJob.progress,old.plotJob.progress*(t<D?1:.6));near(cur.energyKWh,old.energyKWh);
 near(chia(t,true).plotJob.progress,old.plotJob.progress);
}
// A swap already ordered in a legacy save must not trigger the new policy when it completes.
for(const isNew of [false,true]){
 const s=structuredClone(created),l=s.mining.fleet[0];delete l.pqEnrolled;
 l.serviceUntil=s.t+1;l.serviceJob={model:l.machine,target:0,swap:true,gross:12,transfer:true,...(isNew?newTerms:{})};
 mineWearTick(s,[],G.STEP);
 a.equal(l.pqEnrolled,isNew?true:undefined);
}
const [chiaOrder,chiaMsg]=G.act(fixture(D),{type:"chiaOrder",k:"one",site:0});
a.ok(chiaOrder.mining.chia,chiaMsg);a.equal(chiaOrder.mining.chia.pqEnrolled,true);
console.log("Droits acquis PQ : historique/converti, D-1/D/D+1, ASIC/Chia/GPU, nouveau bail, remplacement ancien/nouveau, travail ≠ énergie.");
