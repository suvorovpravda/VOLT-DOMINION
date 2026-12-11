"use strict";
// Comparaison de jeu, sans nouveau cours ni frais réels. Hangar déjà prêt dans les quatre scénarios.
const A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const blob=fs.readFileSync("dist/server/index.js","utf8");
const {G,F,quote,orderQuote,tag}=vm.runInNewContext(blob.slice(0,blob.indexOf("const HTML="))+
 "\n({G:GRID,F:chiaFarms,quote:chiaOffer,orderQuote:mineOrderQuote,tag:BUILD_VERSION})",{structuredClone});
const budget=50000, day=288, since=7*day, snapshots=[7,30,90], fix=n=>Math.round(n*100)/100;
const action=(s,a)=>{const [next,msg]=G.act(s,a);A.notEqual(next,s,msg);return next;};
function setup(seed){
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 s.t=since;s.geoSeed=seed;s.cash=50000;s.plants=[];s.supplyHome=false;s.marketOn=true;s.exchange=50;s.storageMode="stop";
 s.mining.buildings=[{id:1,kind:"atelier",z:0,stage:"ready",deal:"buy",end:null}];
 // This ready building is a common sunk cost; ASIC wiring is not.
 return s;
}
function simulate(mode,seed){
 let s=setup(seed),capex=0,qty=0,measures=[];
 if(mode.startsWith("XCH")){
  const offer=quote(s,"sixteen",0);
  qty=Math.min(Number(process.env.VD_CHIA_MAX)||Infinity,Math.floor(budget/offer.ttc));
  for(let i=0;i<qty;i++)s=action(s,{type:"chiaOrder",k:"sixteen",site:0,settle:"sell"});
  capex=offer.ttc*qty;
 }else if(mode==="ASIC"){
  const options={type:"fleetOrder",asset:"BTC",machine:"pro",host:"local",site:0,building:1,source:"grid",term:"long",plan:"margin",deal:"buy",settle:"sell",cooling:"air",profile:"eco"};
  for(let i=1;i<=10;i++){const q=orderQuote(s,{...options,rigs:i});if(q&&(q.cost+42)*1000<=budget)qty=i;}
  A.ok(qty>0);s=action(s,{...options,rigs:qty});capex=orderQuote(s,{...options,rigs:qty}).cost*1000+42000;
 }
 for(let i=0;i<=90*day;i++){
  if(i&&i%day===0&&snapshots.includes(i/day)){
   const farms=F(s), salesEUR=mode==="ASIC"?s.mining.fleetFiat*1000:farms.reduce((sum,f)=>sum+f.receiptsEUR,0);
   const cost=mode==="ASIC"?s.mining.fleet[0]?.observedFinance?.operatingEUR??0:farms.reduce((sum,f)=>sum+(f.gridImportEUR??0)+(f.electricityEUR??0),0);
   const client=farms.reduce((sum,f)=>sum+(f.serviceCashEUR??0),0),net=salesEUR+client-cost;
   measures.push({day:i/day,capex,qty,cryptoSales:fix(salesEUR),clientSales:fix(client),operatingCostEUR:fix(cost),netOperatingEUR:fix(net),netAfterCapexEUR:fix(net-capex),
    kwh:fix(mode==="ASIC"?s.mining.fleetEnergy*1000:farms.reduce((sum,f)=>sum+f.energyKWh,0)),plots:farms.reduce((sum,f)=>sum+f.plots,0)});
  }
  if(i===90*day)break;
  // Identical electricity outage in each path, between days 9 and 10.
  s.exchange=i>=8*day&&i<9*day?0:50;
  if(mode==="ASIC"){
   const l=s.mining.fleet[0];
   if(l.at===s.t)s=action(s,{type:"fleetWire",id:l.id});
   if(l.wireAt===s.t)s=action(s,{type:"fleetPause",id:l.id});
  }
  if(mode==="XCH+service"&&i%12===0)for(const f of F(s)){
   const q=G.chiaPlotServiceQuote(s,f.id);
   if(q)s=action(s,{type:"chiaPlotService",id:f.id,quote:q.token});
  }
  G.tick(s);
 }
 return measures;
}
for(const seed of process.argv.slice(2).map(Number)){
 for(const mode of (process.env.VD_CHIA_MAX?["XCH","XCH+service"]:["XCH","XCH+service","ASIC"])){
  const scenarios=simulate(mode,seed);
  console.log(JSON.stringify({tag,seed,budget,mode,scenarios}));
 }
}
