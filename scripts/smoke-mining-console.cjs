const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const files=["history-2025.js","hubs.js","region-archive.js","mining-history.js","finance-cents.js","finance-ledger.js","xch-market.js","xch-campaign.js","chia-report.js","mining.js","mining-floor.js","mining-rd.js","climate-2025.js","campaign-setup.js","consulting.js","line-plans.js","madrid.js","gpu-compute.js","hr-tax.js","restructuring.js","capital-recovery.js","prospect-deals.js","agenda.js","sector-transport.js","competition.js","energy-crisis.js","private-links.js","offshore.js","offshore-campaign.js","upstream-fuels.js","upstream-campaign.js","lot4-infrastructure.js","lot7-compute.js","lot7-mix.js","lot7-research-mix.js","lot7-fission-finance.js","lot7-mutation.js","lot7-hydrogen.js","lot7-nuclear.js","lot7-infrastructure.js","lot7-infra-finance.js","forwards.js","diagnostic.js","spot-simulator.js","grid.js"];
const G=vm.runInNewContext(files.map(n=>fs.readFileSync("engine/"+n,"utf8")).join("\n")+"\nGRID");
const s=G.fresh();
s.mining.fleet=[{id:9,asset:"BTC",host:"sla",source:"grid",machine:"pro",rigs:4,cooling:"air",profile:"normal",plan:"margin",settle:"store",paused:false,at:0,end:1500}];
let [n]=G.act(s,{type:"fleetPlan",id:9,k:"growth"});
assert.equal(n.mining.fleet[0].plan,"growth");assert.equal(G.act(n,{type:"fleetPlan",id:9,k:"surplus"})[0],n);
assert.equal(G.act({...n,t:1500},{type:"fleetPlan",id:9,k:"margin"})[0].mining.fleet[0].plan,"growth");
const metric=G.preview(n).fleetRows[0];
assert.equal(metric.importCostHour,0);assert.ok(Number.isFinite(metric.opportunityHour));
assert.ok(metric.valuePerHour>=0);assert.ok(metric.runningCostPerHour>=0);
const c=vm.createContext({pcMiningGuide:null,e:String,unit:(v,k)=>v+" "+k,f:String,
  button:(a,n,d)=>"<button data-a='"+a+"' "+d+">"+n+"</button>",row:(a,b)=>"<p>"+a+" "+b+"</p>",
  card:(a,b)=>"<h3>"+a+"</h3>"+b,remain:(at,t)=>(at-t)+" ticks",money:n=>n+" k€",time:()=>"",minePolicyNotes:{growth:"Production prioritaire"}});
vm.runInContext(fs.readFileSync("web/atlas/mining-console.js","utf8")+"\nthis.render=mineOperations;this.room=mineRoomScreen;",c);
vm.runInContext(fs.readFileSync("web/atlas/mining-market.js","utf8"),c);
const base={assets:[{id:"ORV",label:"Bitcon"}],hosts:[{id:"sla",label:"Nord Test"}],machines:[{id:"pro",label:"Foudre"}],plans:[{id:"growth",label:"Production prioritaire"}],profiles:[],cooling:[],power:[],sites:[],buildings:[],fleet:[]};
const w={...base, fleet:[{...n.mining.fleet[0],...metric,asset:"ORV",wireAt:0,deal:"lease",resale:null},{...n.mining.fleet[0],...metric,id:10,asset:"ORV",wireAt:0,at:200,end:null,deal:"buy",resale:50}]};
let html=c.render({t:0,clock:{}},w);
assert.match(html,/Nord Test/);assert.match(html,/Lot 9/);assert.match(html,/Valeur produite/);assert.match(html,/Ventes au rythme du relevé/);assert.doesNotMatch(html,/Salle des baies/);
vm.runInContext("mineSelected=10",c);html=c.render({t:0,clock:{}},w);assert.match(html,/Livraison prévue/);
assert.doesNotMatch(html,/data-a='fleetPause'/);
console.log("PASS : commande par lot, hébergeur, séparation valeur/caisse, parcours sans plan de salle.");

const roomData={...w,history:[{id:9,at:10,note:"Uniquement pour le 9"},{id:10,at:15,note:"Uniquement pour le 10"}]};
let room=c.room({t:0,clock:{}},roomData,9);
assert.match(room,/Salle de minage · Projet 9/);
assert.match(room,/Uniquement pour le 9/);
assert.doesNotMatch(room,/Lot 10|Uniquement pour le 10|Salle des baies|mine-lot-index/);
assert.match(room,/data-id="9"/);
room=c.room({t:0,clock:{}},roomData,10);
assert.match(room,/Livraison prévue/);
assert.doesNotMatch(room,/data-a='fleetPause'/);
assert.match(c.room({t:0,clock:{}},roomData,999),/Salle indisponible/);
console.log("PASS : salles par lot, historique filtré, lot non livré protégé, identifiant inconnu sans substitution.");
