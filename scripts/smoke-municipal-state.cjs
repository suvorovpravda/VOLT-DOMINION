const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const baseline=process.argv.includes("--baseline");
const fn=process.argv.slice(2).find(x=>x!=="--baseline")??"dist/server/index.js";
const src=fs.readFileSync(fn,"utf8");
const G=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+";GRID",{structuredClone});
const sample=()=>{
 let s=G.configure(G.campaign(),"aix","realistic","producer",{guide:false});
 s.cash=100000;
 const [next,msg]=G.act(s,{type:"build",k:"hydro",z:0,aid:["municipal"]});
 assert.notEqual(next,s,msg);s=next;
 const q=s.projects[0], due=q.aids.municipal.at;
 while(s.t<due)G.tick(s);
 return s;
};
const current=sample(), q=current.projects[0], offer=s=>G.publicProjects(s).offers[0];
assert.equal(current.t,144);assert.equal(q.aids.municipal.status,"approved");
assert.equal(q.aids.municipal.amount,2111);
const count=s=>s.bankLedger.rows.filter(r=>r.label.startsWith("Prime municipale")).length;
assert.equal(count(current),0);assert.equal(q.stage,"permit");assert.equal(q.funded,18779);
console.log(JSON.stringify({tick:current.t,awardEUR:q.aids.municipal.amount*1000,cashEUR:current.cash*1000,
 reserveEUR:q.funded*1000,credits:count(current),paid:current.municipalPaid[0]??null,
 approval:current.municipalCaseWindow?.[0]??null,view:offer(current).status}));
if(baseline){assert.match(offer(current).status,/déjà versée/);process.exit(0);}
assert.equal(current.municipalPaid[0],undefined);assert.equal(current.municipalCaseWindow[0].at,144);
assert.equal(offer(current).activity,"assigned");assert.match(offer(current).status,/aucun versement/);
assert.equal(offer(current).reward,0,"Pas de modification du refroidissement du guichet.");
const legacy=structuredClone(current);delete legacy.municipalCaseWindow;legacy.municipalPaid[0]=144;
assert.equal(offer(legacy).activity,"assigned");legacy.projects=[];
assert.equal(offer(legacy).activity,"unverified");assert.doesNotMatch(offer(legacy).status,/encaissée/);
const commissioning=structuredClone(current);commissioning.t=144+1440;
commissioning.plants=[{id:42,k:"solar",z:0,on:false,readyAt:0,repairUntil:0,wear:0}];
commissioning.projects=[{seq:900,asset:42,k:"solar",z:0,stage:"done",reward:180}];
const [paid,msg]=G.act(commissioning,{type:"toggle",id:42});
assert.notEqual(paid,commissioning,msg);
assert.equal(count(paid),1);assert.equal(paid.municipalPaid[0],commissioning.t);
assert.equal(offer(paid).activity,"paid");assert.match(offer(paid).status,/encaissée/);
assert.equal(Math.round((paid.cash-commissioning.cash)*1000),180000);
console.log(JSON.stringify({tick:paid.t,credits:count(paid),creditedEUR:180000,view:offer(paid).status}));
console.log("PASS aides : affectation distincte du cash, ancien suivi sans faux versement, vrai crédit de mise en service.");
