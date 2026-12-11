const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const input=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>x[1]);
const G=vm.runInNewContext(input.map(f=>fs.readFileSync(f,"utf8")).join("\n")+"\nGRID");
const s=G.configure(G.campaign("normal","solo"),"aix","easy","producer",{guide:false});
const lot={host:"sla",term:"long",asset:"BTC",machine:"pro",rigs:50,source:"grid",deal:"buy",plan:"growth",cooling:"air",profile:"normal",end:null,at:0,paused:false,started:true,cost:300,wireAt:0};
s.t=720;s.mining.fleet=[{...lot,id:1,settle:"sell"},{...lot,id:2,settle:"store"}];
const copy=JSON.stringify(s);G.preview(s);assert.equal(JSON.stringify(s),copy);
let tested=0, measured=0, earnings=0, expectedFees=0;
for(let i=0;i<60;i++){
 const p=G.preview(s,true);
 tested+=p.fleetRows.some(x=>x.mw>0);
 measured+=p.fleetRows.reduce((v,r)=>v+r.mw,0)*G.STEP;
 earnings+=1000*p.fleetSales;
 expectedFees+=p.fleetRows.reduce((v,r)=>v+r.runningCostPerHour,0)*G.STEP;
 G.tick(s);
}
assert.ok(tested&&earnings>0);
const observed=s.mining.fleet.map(x=>x.observedFinance);
assert.ok(observed.every(Boolean),"les deux lots doivent avoir un historique persisté et indépendant");
assert.equal(observed[0].from,720);
assert.equal(observed[0].through,s.t);
assert.ok(Math.abs(observed[0].soldEUR-earnings)<1e-8);
assert.equal(observed[1].soldEUR,0,"jetons conservés ≠ euros encaissés");
assert.ok(Math.abs(observed.reduce((v,d)=>v+d.activeMWh,0)-measured)<1e-8);
assert.ok(Math.abs(observed.reduce((v,d)=>v+d.operatingEUR,0)-expectedFees)<1e-8);
assert.deepEqual(G.enrich(JSON.parse(JSON.stringify(s))).mining.fleet.map(x=>x.observedFinance),JSON.parse(JSON.stringify(observed)));
const statement=G.bankingView(s,true).bankStatement;
assert.ok(Math.abs(statement.opening+statement.rows.reduce((v,r)=>v+r.amount,0)-s.cash)<1e-6);
console.log("PASS : suivi ASIC daté, ventes attribuées, conservation hors caisse, coûts alloués, MWh et relevé bancaire.");
