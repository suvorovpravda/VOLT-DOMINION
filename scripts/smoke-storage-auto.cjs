const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const src=fs.readFileSync("dist/server/index.js","utf8");
const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+"\nGRID",{structuredClone});
const asset=(id,k,wear=0)=>({id,k,z:0,on:true,readyAt:0,repairUntil:0,wear});
const run=(mode,o={})=>{
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 Object.assign(s,{t:o.tick??1356,plants:[asset(1,"battery",o.wear??0),...(o.prod?[asset(2,"nuclear")]:[])],
  batteryBalances:{1:o.stock??5},storageMode:mode,storageArbitrage:o.legacy!==true,
  marketOn:o.market!==false,cash:o.cash??100,supplyHome:o.demand??false});
 s.mining.mode="off";return G.preview(s);
};
const cheap=run("auto");a.ok(cheap.importPrice<=20);a.ok(cheap.batteries[0].importMW>0);
a.equal(run("auto",{cash:-20}).chargeImports,0);
a.equal(run("auto",{tick:48}).chargeImports,0);
a.equal(run("discharge").discharged,0,"pas de vente forcée à prix bas");
a.ok(run("discharge",{legacy:true}).discharged>0,"consigne historique sans arbitrage garde sa vente");
a.ok(run("auto",{tick:216}).batteries[0].toSurplusMW>0);
a.equal(run("auto",{demand:true,prod:true}).discharged,0,"pas d’appel si les clients sont déjà alimentés");
a.ok(run("auto",{demand:true,market:false}).batteries[0].toDemandMW>0);
a.equal(run("discharge",{stock:2,demand:true,market:false}).discharged,0,"réserve de 20 %");
a.ok(run("emergency",{stock:2,demand:true,market:false}).batteries[0].toDemandMW>0);
a.equal(run("emergency",{tick:48}).discharged,0,"le secours ne vend pas");
a.ok(run("charge",{stock:10.35,prod:true}).batteryBalances[1]<=11.562*.9+1e-8);
a.equal(run("charge",{wear:91,prod:true}).charged,0);
const fresh=G.fresh();a.equal(G.act(fresh,{type:"storageMode",k:"auto"})[0].storageArbitrage,true);
console.log("PASS : moteur complet, auto, seuil, réserve, secours explicite, charge et trésorerie.");
