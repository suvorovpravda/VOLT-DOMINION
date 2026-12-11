"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const build=fs.readFileSync("scripts/build.py","utf8");
const files=[...build.match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>x[1]);
const G=vm.runInNewContext(files.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\nGRID");
const s=G.configure(G.campaign("normal","solo"),"aix","medium","miner",{guide:false});
const cfg={asset:"XMR",machine:"cpu",host:"local",source:"gas",site:0,building:0,rigs:30,term:"medium",deal:"lease",plan:"margin",settle:"store",cooling:"air",profile:"normal"};
const get=(n=s,x=cfg)=>G.fleetComparison(n,G.preview(n),x).main;
const before=JSON.stringify(s),draft=get(), local=draft.fullCost;
a.equal(JSON.stringify(s),before);
a.equal(local.order,draft.cost);a.equal(local.laterWire,draft.wire);a.equal(local.depositState,"new");
a.ok(local.parts.some(x=>x.key==="hangar")&&local.parts.some(x=>x.key==="generator")&&local.parts.some(x=>x.key==="fuelFeed"));
a.ok(local.advance.commodity>0&&local.advance.freight>0);
a.ok(local.cashNeed>=local.setup+local.advance.commodity+local.advance.freight-1e-8);
a.equal(local.central.total,-local.setup-local.advance.freight,"ne déduit pas deux fois la marchandise");
a.equal(local.central.revenue,0);a.equal(local.central.hours,0);a.equal(local.downside.hours,0);a.equal(local.residue,null);
a.equal(local.minDays,0);a.equal(local.prepaid,true);a.equal(local.paysRewards,false);
const ext=get(s,{...cfg,host:"boreal",source:"grid"}).fullCost;
a.equal(ext.minDays,14);a.equal(ext.minRigs,30);
a.equal(ext.depositState,"none");a.equal(ext.parts.length,0);a.equal(ext.cashNeed,ext.order);
a.ok(ext.downside.total<=ext.central.total+1e-8);
const yes=get(s,{...cfg,host:"boreal",source:"grid",plan:"growth"});
a.ok(yes.fullCost.central.hours>0&&yes.fullCost.central.hours<yes.fullCost.quoteHours);
a.equal(yes.fullCost.downside.hours,yes.fullCost.central.hours*.75);
a.ok(Math.abs(yes.fullCost.downside.revenue-yes.fullCost.central.revenue*.8*.75)<1e-8);
a.ok(Math.abs(yes.fullCost.downside.operating-yes.fullCost.central.operating*.75)<1e-8);
const bought=get(s,{...cfg,host:"boreal",source:"grid",deal:"buy",plan:"growth"}).fullCost;
a.ok(bought.residue.value>0&&bought.residue.value<bought.order);
a.equal(bought.residue.factor,.75);
a.ok(Math.abs(bought.central.total-(bought.central.margin-bought.setup))<1e-8);
a.ok(Math.abs(ext.central.total-(ext.central.revenue-ext.central.operating-ext.setup))<1e-8);
const existing=JSON.parse(before);
existing.mining.buildings=[{id:1,z:0,kind:"atelier",stage:"ready",deal:"buy",end:null}];
existing.fuelInfrastructure=[{id:10,key:"depot",z:0,at:0,on:true,stock:2000,capacity:20000},
 {id:11,key:"group",z:0,at:0,feedAt:0,on:true,power:1.25}];
const active=get(existing,{...cfg,building:1,plan:"growth"}).fullCost;
a.equal(active.depositState,"existing");a.equal(active.parts.length,0);
a.equal(active.advance,null);a.equal(active.setup,active.order+active.laterWire);
a.ok(active.central.operating>0);
a.equal(active.central.hours,active.activeLimit*.9);
a.equal(active.downside.hours,active.activeLimit*(.9*.75));
const client=fs.readFileSync("web/client.js","utf8"), from=client.indexOf("const mineQuoteMoney"), to=client.indexOf("function mineForecast");
const render=vm.runInNewContext(client.slice(from,to)+"\nmineFullCostPanel",{
 e:String,money:n=>n+" k€",unit:(n,k)=>n+" "+k,row:(a,b)=>a+": "+b
});
const panel=render(draft,s.t,0);
for(const expected of ["paiement de la commande seule","Trésorerie à prévoir","Fret de cette livraison","Scénario central","Scénario dégradé","−20 %","deuxième fois","n’est pas de la trésorerie"]){
 a.ok(panel.includes(expected),expected);
}
a.ok(panel.includes("dépassent la trésorerie"));
a.match(panel,/Matériel loué : aucune valeur de revente/);
a.match(panel,/Heures actives estimées/);
a.match(render({fullCost:bought},s.t,s.cash),/Valeur de revente indicative/);
a.match(render(get(s,{...cfg,host:"boreal",source:"grid"}),s.t,s.cash),/30 machines minimum · 14 j minimum/);
console.log("PASS : chiffrage avant commande, prérequis distingués, trésorerie initiale, rentabilité dégradée et pas de double compte sur le stock");
