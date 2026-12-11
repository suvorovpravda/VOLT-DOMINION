"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({e:s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;"),caseMoment:x=>"Date "+x,
 money:n=>n+" k€",unit:(n,u)=>n+" "+u,card:(h,b)=>"<h2>"+h+"</h2>"+b,row:(l,v)=>"<div>"+l+": "+v+"</div>",
 button:(id,s,a="")=>'<button data-a="'+id+'" '+a+">"+s+"</button>",liveDisclosures:new Set()});
const render=vm.runInContext(fs.readFileSync("web/atlas/bank-portal.js","utf8")+"\n;vdBankStatement",ctx);
const g={cash:3400,t:600};
const base={bankStatement:{opening:5000,since:200,clipped:true,labels:{},rows:[
 {id:5,at:595,label:"Perte après opération concurrente · Rivage Solaire",amount:-1600,balance:3400},
 {id:4,at:590,label:"Vérification mandatée · 300 k€ débités. Résultat à l’échéance.",amount:-300,balance:5000},
 {id:3,at:585,label:"Intérêts",amount:-10,balance:5300},
 {id:2,at:580,label:"Perte après opération concurrente · La Rhodanienne",amount:250,balance:5310}
]},cashRunway:{asOf:600,reserved:0,daily:47,stressDaily:35,hours:168,basis:"ledger",horizons:[{days:7,base:3000,stress:2900,charges:750,principal:100,interest:100,receivables:0},{days:30,base:3700,stress:3350,charges:1100,principal:200,interest:300,receivables:0}],events:[],count:0}};
const threat={name:"Rivage <Solaire>",title:"Guerre des prix",at:720,cost:320,risk:900,defended:false};
const h=render(g,{...base,competitionThreat:threat});
assert.match(h,/Risques de concurrence/);
assert.match(h,/Rivage &lt;Solaire>/);
assert.match(h,/Coût de la réponse: 320 k€/);
assert.match(h,/Perte si tu ne réponds pas: 900 k€/);
assert.match(h,/Écart entre les deux: 580 k€/);
assert.match(h,/Solde prudent avec réponse: 2580 k€/);
assert.match(h,/Solde prudent sans réponse: 2000 k€/);
assert.match(h,/Pertes concurrentes débitées: 1600 k€/);
assert.match(h,/Réponses déjà payées: 300 k€/);
assert.match(h,/<button data-a="view" data-v="ops">Voir dans Conduite<\/button>/);
assert.match(h,/engagements connus/);
assert.doesNotMatch(render(g,{...base,competitionThreat:{...threat,defended:true}}),/Solde prudent avec réponse|Coût de la réponse/);
assert.match(render(g,{...base,competitionThreat:{...threat,defended:true}}),/Réponse déjà payée/);
assert.doesNotMatch(render(g,{...base,competitionThreat:{...threat,at:600}}),/Solde prudent avec réponse|Coût de la réponse/);
assert.doesNotMatch(render(g,{...base,competitionThreat:{...threat,at:600+8*288}}).split("À 30 jours simulés")[0],/Solde prudent avec réponse/);
console.log("PASS : menace chiffrée, échéance, historique comptabilisé et variantes sans double débit.");
