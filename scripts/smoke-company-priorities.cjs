"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const worker=fs.readFileSync("worker/service.js","utf8");
const start=worker.indexOf("function companyPriorities(");
assert.ok(start>=0,"L’accueil doit avoir une liste de priorités réglée par le serveur.");
const run=vm.runInNewContext(worker.slice(start,worker.indexOf("function viewState",start))+"\ncompanyPriorities",{
 GRID:{publicThreat:s=>s.hostile,publicInspections:s=>s.inspectionFixtures,assetSpec:q=>({name:q.name})}
});
const t=24000;
const s={t,cash:3500,plants:[],projects:[{seq:41,stage:"blocked",name:"Hydro"},{seq:42,stage:"approved",name:"Solaire"}],mining:{fleet:[{id:5,plan:"growth"},{id:6,plan:"growth"}]},hostile:{at:t+24,name:"Rivage Solaire",title:"Pression",risk:500,defended:false},mission:{at:t+5,name:"Réserve"},
 inspectionFixtures:{restart:[{id:7,name:"Centrale hydraulique",canStart:true}],active:[],upcoming:[]}};
const p={shortage:0,fleetRows:[{id:5,mw:1.3,runningCostPerHour:150,opportunityHour:5,valuePerHour:100},{id:6,mw:0,runningCostPerHour:0,valuePerHour:0}]};
const before=JSON.stringify(s), rows=run(s,p,[]);
assert.equal(JSON.stringify(s),before,"Lire l’accueil ne doit pas agir sur la partie.");
assert.deepEqual(Array.from(rows,x=>x.key),["tender","threat","inspection-7","project-41","project-42","mine-5"]);
assert.equal(rows.find(x=>x.key==="mine-5").amount,55);
assert.equal(rows.find(x=>x.key==="inspection-7").id,7);
s.hostile.defended=true;s.mission.at=t;s.mining.fleet[0].plan="margin";s.projects=[];s.inspectionFixtures.restart=[];
assert.equal(run(s,p,[]).length,0,"Ne pas alerter sur une opération résolue, une perte volontaire déjà protégée ou un contrat échu.");
console.log("PASS : ordre des échéances, état réel, lot coûteux et lecture sans commandes.");
