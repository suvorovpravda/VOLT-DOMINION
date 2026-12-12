"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const exec=fs.readFileSync("engine/sector-transport.js","utf8"), ctx=vm.createContext({});
vm.runInContext(exec,ctx);
const solve=(s,req,cap,sale,ratios)=>ctx.transportSectorBalance(s,req,cap,sale,1/12,ratios);
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,JSON.stringify({a,b}));
const req=(n=0)=>[n,0,0];
let p=solve([100,0],[req(),req(100)],[Infinity,100],0,[1,.98]);
close(p.servedPowerMW,98);
close(p.sectors[1].lineSentPowerMW,100);
close(p.sectors[1].lineReceivedPowerMW,98);
close(p.sectors[1].lineLossPowerMW,2);
p=solve([0,130],[req(15),req()],[Infinity,100],100,[1,.98]);
close(p.exportedPowerMW,83);
close(p.sectors[1].curtailedPowerMW,30);
close(p.sectors[1].lineLossPowerMW,2);
p=solve([0,110,0],[req(),req(),req(130)],[Infinity,100,100],0,[1,.98,.98]);
close(p.servedPowerMW,96.04);
close(p.sectors.reduce((a,s)=>a+s.lineLossPowerMW,0),3.96);
const js=fs.readFileSync("dist/server/index.js","utf8");
const [G,lossAt]=vm.runInNewContext(js.slice(0,js.indexOf("const HTML="))+"\n[GRID,linePhysicalLossRate]",{structuredClone});
assert(lossAt(1000,"hvdc")<lossAt(1000,"high"));
assert(lossAt(25,"hvdc")>lossAt(25,"high"),"les convertisseurs ont un coût fixe sur courte distance");
close(lossAt(1000,"hvdc"),.03);close(lossAt(1000,"high"),.074);
const s=G.enrich(G.fresh());
console.log("PASS HVDC transit aller/retour et deux pertes en série");
for(let i=0;i<2048;i++){
 const inj=[i%41,i%97,i%153], requests=inj.map((_,z)=>[i%(11+z),(i+23)%(32+z),(i+31)%(28+z)]);
 const r=solve(inj,requests,[Infinity,45,70],25,[1,.98,.96]);
 for(const x of r.sectors){
  close(x.injectionPowerMW,x.servedPowerMW+x.netExportPowerMW+x.curtailedPowerMW);
  if(x.z)assert(x.lineSentPowerMW<=x.capacityPowerMW+1e-8);
  close(x.lineSentPowerMW,x.lineReceivedPowerMW+x.lineLossPowerMW);
 }
 close(inj.reduce((a,b)=>a+b),r.servedPowerMW+r.curtailedPowerMW+r.exportedPowerMW+r.lineLossPowerMW);
}
s.cash=900000;s.owned=[0,1];s.linked=[0,1];s.supplyHome=false;s.marketOn=false;s.rule="solo";
s.gridRoutes={1:{voltage:"hvdc",capacityMW:150,lossRate:lossAt(23.89,"hvdc")}};
s.plants=[
 {id:20,k:"ccgt",z:0,on:true,readyAt:0,wireAt:0,fuelChain:true,fuelDepotId:22,fuelFeedAt:0,repairUntil:0,wear:0},
 {id:21,k:"battery",model:"stationary_10h",z:1,on:true,readyAt:0,wireAt:0,repairUntil:0,wear:0}
];
s.fuelInfrastructure=[{id:22,key:"depot",z:0,at:0,on:true,capacity:100000,stock:100000}];
s.batteryBalances={21:160};s.storageMode="auto";s.mining.mode="off";
const opening=s.cash;let losses=0,accountedCash=0,firstFuel=s.fuelInfrastructure[0].stock,usedFuel=0,generated=0;
for(let i=0;i<4096;i++){
 const p=G.preview(s), trace=G.energyCashTrace(s,p);
 close(trace.cash.delta,0);close(trace.cash.fuelDelta,0);
 const {sectorTransport:r}=p;
 const total=key=>r.reduce((sum,x)=>sum+(x[key]??0),0);
 close(total("injectionPowerMW"),total("servedPowerMW")+total("curtailedPowerMW")+p.spot+p.lineLossPowerMW);
 close(total("lineLossPowerMW"),p.lineLossPowerMW);
 for(const x of r){
  close(x.injectionPowerMW,x.servedPowerMW+x.netExportPowerMW+x.curtailedPowerMW);
  if(x.voltage==="hvdc")assert(x.lineSentPowerMW<=150+1e-8);
 }
 const f=p.physicalFuelUse[22]??0; usedFuel+=f;generated+=(p.powers[20]??0)*G.STEP;
 close((p.powers[20]??0)*G.STEP,.58*f);
 losses+=p.lineLossPowerMW*G.STEP;
 accountedCash+=p.net;
 const before=s.cash,seq=s.bankLedger?.next??0;
 G.tick(s);
 const extra=s.bankLedger.rows.filter(q=>q.id>seq&&!q.flows).reduce((a,q)=>a+q.amount,0);
 accountedCash+=extra;close(s.cash-before,p.net+extra);
}
close(s.cash-opening,accountedCash);close(firstFuel-s.fuelInfrastructure[0].stock,usedFuel);
assert(losses>50&&generated>10000);
console.log(JSON.stringify({crossTicks:4096,randomPureBalances:2048,capMW:150,lossMWh:losses,gasThermalMWh:usedFuel,ccgtElectricalMWh:generated,cashReconciledEUR:accountedCash*1000}));
