const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const src=["hub-retours.js","station.js"].map(f=>fs.readFileSync("web/atlas/"+f,"utf8")).join("\n");
const fn=vm.runInNewContext(src+"\n;({stationAnswer,stationPriorityMarkup,stationReplyButton});",{
 e:x=>String(x),unit:(n,k)=>n+" "+k,money:n=>n+" k€",caseMoment:t=>"J2 · "+t,
 document:{addEventListener(){}},button:(a,label,d)=>'<button data-a="'+a+'" '+d+'>'+label+'</button>'
});
const project={game:{cash:50,t:10,speed:0},ui:{projects:[{seq:4,name:"Batterie Relais",stage:"blocked",capital:{status:"cash-gap",gap:210.001,needed:260,creditAvailable:100,balance:50}}, {seq:5,name:"Toitures Hélios",stage:"finance",capital:{status:"aid-pending",needed:80,gap:30,aidPendingAt:42}}]}};
let r=fn.stationAnswer("projects","Pourquoi le projet est bloqué ?",project,0);
assert.match(r.text,/Batterie Relais/);assert.match(r.text,/210001 €/);assert.match(r.text,/110001 €/);
assert.equal(r.link.action,"project-credit-open");
assert.match(fn.stationReplyButton(r.link),/data-id="4"/);
r=fn.stationAnswer("projects","Pourquoi le dossier 5 est bloqué ?",project,0);
assert.match(r.text,/Toitures Hélios/);assert.match(r.text,/J2 · 42/);assert.match(r.text,/pause/);
assert.doesNotMatch(fn.stationPriorityMarkup("projects",project,0),/data-a="projectFinanceConfirm"|data-a="projectAidRequest"/);
const bank={game:{cash:30,t:10},ui:{debt:2000,credit:{available:0,termBank:{arrears:true,offer:{id:2,canAccept:false},loans:[{lateSince:10,next:{total:70},balance:2000}]}}}};
r=fn.stationAnswer("market","Que faire avec cette échéance impayée ?",bank);
assert.match(r.text,/40000 €/);assert.match(r.text,/nouveau financement/);
assert.equal(r.link.action,"bank-tab");assert.match(fn.stationReplyButton(r.link),/data-k="credit"/);
const offer={...bank,ui:{...bank.ui,credit:{available:20,termBank:{offer:{id:2,canAccept:true,amount:3000,expires:30,payment:54},loans:[]}}}};
r=fn.stationAnswer("market","L’offre à signer est débloquée ?",offer);
assert.match(r.text,/3000 k€/);assert.match(r.text,/54 k€/);assert.equal(r.link.action,"term-review");
assert.doesNotMatch(fn.stationReplyButton(r.link),/term-sign/);
console.log("PASS : infos exactes du dossier nommé, crédit affecté et reste, aide en attente, impayé et offre avec liens sans ordre financier.");
