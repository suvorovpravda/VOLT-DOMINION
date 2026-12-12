const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(process.argv[2]??"dist/server/index.js","utf8");
const [G,solve]=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\n[GRID,typeof transportSectorBalance==='function'?transportSectorBalance:null]",{structuredClone});
assert.ok(solve,"module de bilan pur absent");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+" != "+b);
const run=(generation,customers,sale=0)=>solve(generation,customers,[Infinity,3,5],sale,1/12);
let r=run([0,69,0],[[7,0,0],[60,0,0],[0,0,0]]);
close(r.sectors[1].netExportPowerMW,3);close(r.sectors[1].curtailedPowerMW,6);close(r.sectors[0].deficitPowerMW,4);
r=run([69,0,0],[[30,0,0],[2,40,0],[0,0,0]]);
close(r.sectors[1].netExportPowerMW,-3);close(r.sectors[1].deficitPowerMW,39);
close(r.sectors[1].servedByPriority[0],2);close(r.sectors[1].servedByPriority[1],1);
r=run([0,7,0],[[1,0,0],[1,0,8],[2,0,0]]);
close(r.sectors[2].servedByPriority[0],2);close(r.sectors[1].servedByPriority[2],3);
r=run([0,20,20],[[0,0,0],[0,0,0],[0,0,0]],10);
close(r.exportedPowerMW,8);
for(let i=0;i<100;i++){
 const inj=[i%11,i%13,i%17],req=Array.from({length:3},(_,z)=>[i%(z+3),(i+z)%6,i%7]);
 r=run(inj,req,5);
 for(const x of r.sectors){
  close(x.injectionPowerMW-x.servedPowerMW-x.netExportPowerMW-x.curtailedPowerMW,0);
  close(x.curtailedEnergyMWh,x.curtailedPowerMW/12);
  if(x.z)assert.ok(Math.abs(x.netExportPowerMW)<=x.capacityPowerMW+1e-8);
 }
 close(inj.reduce((a,b)=>a+b,0),r.servedPowerMW+r.exportedPowerMW+r.curtailedPowerMW);
}
console.log("transport pur : plafonds, service prioritaire, vente et conservation sur 104 bilans");

// A remote electrolyser and two farms must share the same residual feeder
// headroom after serving all customers, not each reuse the line capacity.
const action=(s,type,fields)=>{const [result,message]=G.act(s,{type,...fields});assert.notEqual(result,s,message);return result;};
let campaign=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
campaign.owned=[0,1];campaign.linked=[0,1];campaign.supplyHome=false;campaign.marketOn=false;campaign.mining.mode="off";
campaign.plants=[{id:77,k:"nuclear",z:0,on:true,readyAt:0,repairUntil:0,wear:0}];
campaign=action(campaign,"gasRent",{k:"h2Depot",z:1});
campaign=action(campaign,"h2Build",{z:1});
campaign.t=campaign.fuels.h2Plants[0].at;
campaign=action(campaign,"h2Wire",{id:1});
campaign=action(campaign,"gasH2Feed",{id:1});
campaign.t=Math.max(campaign.fuels.h2Plants[0].wireAt,campaign.fuels.h2Plants[0].fuelFeedAt);
campaign=action(campaign,"h2Toggle",{id:1});
campaign=action(campaign,"chiaOrder",{k:"one",site:1});
campaign=action(campaign,"chiaOrder",{k:"one",site:1});
campaign.t=48; // Align the weather sample; synthetic assets are already commissioned.
const h2=campaign.fuels.h2Plants[0];
h2.at=h2.wireAt=h2.fuelFeedAt=0;
campaign.fuels.h2Mode="surplus";
const depot=G.fuelChainDepot(campaign,1,"h2");
let min=Infinity,max=0;
for(let i=0;i<24;i++){
 depot.stock=depot.capacity-.5*G.STEP/.054; // Fixture opens a fixed receiving volume at every step.
 const local=G.preview(campaign).zoneDemand[1].projected;
 campaign.gridRoutes={1:{capacityMW:local+.500100}};
 const p=G.preview(campaign),sector=p.sectorTransport[1];
 close(p.shortage,0);close(p.h2MW,.5);
 close(p.chia.rows[0].kw,.062);assert.equal(p.chia.rows[1].kw,0);
 close(Math.abs(sector.netExportPowerMW)-local,.500062);
 assert.ok(Math.abs(sector.netExportPowerMW)<=sector.capacityPowerMW+1e-8);
 close(p.output+p.imported+p.discharged,p.served+p.h2MW+p.chia.kw/1000+p.charged+p.spot);
 min=Math.min(min,-sector.netExportPowerMW);max=Math.max(max,-sector.netExportPowerMW);
 G.tick(campaign);
}
console.log("24 pas H2 + 2 fermes XCH : 500,062 kW de charge, seconde ferme coupée ; flux entrant",min,max,"MW.");
