"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const file="engine/private-links.js";
assert(fs.existsSync(file),"La règle isolée des liaisons privées n’existe pas encore.");
const P=vm.runInNewContext(fs.readFileSync(file,"utf8")+"\nPRIVATE_LINKS");
const link=(id,k,t,cap,loss)=>({id,sourceKey:k,targetKey:t,capacityMW:cap,lossRate:loss});
const fixtures=[link(1,"s1","weak",1,.02),link(2,"s1","store",.04,.05),link(3,"s2","full",.075,.02)];
const budget={s1:.05,s2:.1}, demand={weak:.062,full:.062,store:.3};
const plan=P.dispatch(fixtures,budget,demand,{weak:true,full:true});
assert.equal(plan[0].receivedMW,0,"ne gaspille pas la source si la ferme ne peut pas démarrer");
assert(Math.abs(plan[1].sentMW-.04)<1e-10);
assert(Math.abs(plan[1].receivedMW-.038)<1e-10);
assert(Math.abs(plan[2].receivedMW-.062)<1e-10);
for(const x of plan){
 assert(x.sentMW<=x.capacityMW+1e-10);
 assert(Math.abs(x.sentMW-x.receivedMW-x.lossMW)<1e-10);
 assert(Math.abs(x.sentMWh-x.receivedMWh-x.lossMWh)<1e-10);
}
assert.deepEqual(budget,{s1:.05,s2:.1});
console.log("PASS budgets privés bornés, pertes, conservation et démarrage tout ou rien.");
