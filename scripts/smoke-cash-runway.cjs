"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const inputs=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>fs.readFileSync(m[1],"utf8"));
const G=vm.runInNewContext(inputs.join("\n")+"\nGRID");
const day=288,s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
s.t=day*20;s.cash=100;s.plants=[];
s.termLoans=[{id:1,lenderName:"Sélène",balance:1000,payment:100,rate:.12,term:12,paid:0,due:s.t+2*day}];
s.hqBill={total:160,due:s.t+5*day};
s.projects=[{seq:1,k:"solar",z:0,budget:500,deposit:10,funded:0,stage:"finance",at:s.t+2*day,financeChoice:"cash"}];
s.bankLedger={start:s.t-day,rows:Array.from({length:24},(_,i)=>({hour:Math.floor(s.t/12)-i-1,amount:1,flows:{supply:1}})).concat([{at:s.t-2,amount:50000}])};
const prior=JSON.stringify(s),q=G.cashRunway(s,G.preview(s));
a.equal(JSON.stringify(s),prior,"prévision en lecture seule");
a.equal(q.basis,"ledger");a.equal(q.hours,24);a.equal(q.daily,24);a.equal(q.stressDaily,18);
a.equal(q.horizons[0].charges,260);a.equal(q.horizons[0].base,8);a.equal(q.horizons[0].stress,-34);
a.equal(q.horizons[0].low,-70);a.equal(q.horizons[0].firstRisk,s.t+5*day);
a.equal(q.horizons[1].base,560);a.equal(q.projectTotal,490);
a.ok(q.projects[0].automatic);
a.equal(G.cashRunway({...s,bankLedger:null},{net:-.5}).stressDaily,-180);
a.equal(G.cashRunway({...s,termLoans:[{...s.termLoans[0],due:s.t-1}]},G.preview(s)).events[0].originalAt,s.t-1);
const html=vm.runInNewContext(fs.readFileSync("web/atlas/bank-portal.js","utf8")+"\nvdCashRunway(g,u)",{g:s,u:{cashRunway:q},row:(l,v)=>l+" "+v,caseMoment:n=>"Date "+n,e:String,money:x=>x+" k€",button:()=>"",card:(h,b)=>h+b});
a.match(html,/À 7 jours/);a.match(html,/À 30 jours/);a.match(html,/Projets à financer, non déduits/);a.match(html,/risque de manque de liquidités/);
console.log("PASS : rythme observé, échéances fermes, projets séparés, cas prudent et impayé, rendu 7/30 jours.");
s.projects[0].funded=100;
s.fuelDispatches=[{key:"gas",at:s.t+3*day,proceeds:50}];
const transit=G.cashRunway(s,G.preview(s));
a.equal(transit.reserved,100);
a.equal(transit.horizons[0].receivables,50);
a.equal(transit.horizons[0].base,q.horizons[0].base+50,"les fonds réservés déjà débités ne le sont pas une deuxième fois");
a.equal(transit.horizons[0].principal,90);
a.equal(transit.horizons[0].interest,10);
a.equal(transit.projectTotal,390);
console.log("PASS : encaissement futur distinct, réserves non redéduites, capital et intérêts exacts.");

// Cas daté inspiré de J100 : échéance Sélène en J105, caisse indépendante du crédit.
const j=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
j.t=day*99+103; const due=j.t+5*day-28;j.cash=1480;j.plants=[];j.debt=50000;
j.termLoans=[{id:8,lenderName:"Sélène",balance:50000,payment:455.023,rate:.072,term:180,paid:0,due}];
j.fuelDispatches=[{at:j.t+6*day,key:"gas",proceeds:180}];
j.projects=[
 {seq:14,k:"solar",z:0,budget:910,deposit:100,funded:110,stage:"finance",at:j.t+3*day,financeChoice:"cash"},
 {seq:15,k:"wind",z:0,budget:1010,deposit:10,funded:0,stage:"finance",at:j.t+4*day,financeChoice:"cash"},
 {seq:16,k:"gas",z:0,budget:24110,deposit:10,funded:0,stage:"finance",at:j.t+day,financeChoice:"credit"},
 {seq:17,k:"solar",z:0,budget:620,deposit:20,funded:0,stage:"finance",at:j.t+day,financeChoice:"cash",aids:{regional:{status:"pending",amount:20,at:j.t+2*day}}}
];
const w=G.cashRunway(j,{net:0}), h=w.horizons[0], nh=w.horizons[1];
const near=(x,v)=>a.ok(Math.abs(x-v)<1e-6,x+" ≠ "+v);
a.equal(w.reserved,110);near(h.low,1024.977);a.equal(h.lowAt,due);
a.equal(h.lowCause.label,"Prêt #8 · Sélène");a.equal(h.lowCause.id,8);
near(h.interest,300);near(h.principal,155.023);
near(h.withProjects.reserved,700);near(h.withProjects.low,324.977);
a.equal(h.withProjects.lowAt,due);a.equal(h.withProjects.countSkipped,1);
a.equal(nh.withProjects.countReserved,1);
a.equal(w.projects.find(x=>x.seq===17).pendingAid,true);
a.equal(w.projects.find(x=>x.seq===16).automatic,false);
near(w.events.find(x=>x.part==="loan").after,1024.977);
a.equal(w.events.find(x=>x.part==="sale").amount,-180);
const quiet=G.cashRunway({...j,termLoans:[],projects:[],fuelDispatches:[]},{net:-1}).horizons[0];
a.equal(quiet.lowAt,j.t+7*day);a.equal(quiet.lowCause,null);a.equal(quiet.firstRisk,j.t+1185);
console.log("PASS : scénario J100 isolé, point bas daté, dossier conditionnel sans aide inventée ni double déduction.");
const exactHtml=vm.runInNewContext(fs.readFileSync("web/atlas/bank-portal.js","utf8")+"\nvdCashRunway(g,u)",{
 g:j,u:{cashRunway:w,credit:{available:9290}},row:(l,v)=>l+" "+v,caseMoment:n=>"Date "+n,e:String,money:x=>x+" k€",
 button:(name,label,attrs)=>name+" "+label+" "+attrs,card:(h,b)=>h+b
});
a.match(exactHtml,/455\s023\s€/);a.match(exactHtml,/155\s023\s€ de capital/);a.match(exactHtml,/324\s977\s€/);
a.match(exactHtml,/data-kind="loan" data-id="8"/);
a.match(exactHtml,/aide en instruction/);a.match(exactHtml,/Tirage possible, hors caisse/);

const simDate=vm.runInNewContext(fs.readFileSync("web/atlas/project-dossier.js","utf8").split("\n").find(l=>l.startsWith("const caseMoment="))+"\n;caseMoment");
a.equal(simDate(j.t),"J100 · 16:35");a.equal(simDate(due),"J105 · 14:15");
const tight=G.cashRunway({...j,cash:435,projects:[],fuelDispatches:[]},{net:0}).horizons[1];
near(tight.low,-20.023);a.equal(tight.firstRisk,due);a.equal(tight.lowAt,due);
const constrained={...j,cash:435,projects:[],fuelDispatches:[]};
const inexpensive={type:"build",k:"solar",model:"rooftops",z:0};
const expensive={type:"build",k:"gas",z:0};
a.ok(G.buildQuote(constrained,"solar",0,"rooftops").allowed,"variante disponible au siège");
const [approved]=G.act(constrained,inexpensive);
a.notEqual(approved,constrained,"une prévision négative n’interdit pas un acompte couvert aujourd’hui");
a.ok(approved.cash<435&&approved.projects.length===1);
const [blocked,msg]=G.act(constrained,expensive);
a.equal(blocked,constrained,"aucune écriture si l’acompte réel dépasse la caisse");
a.match(msg,/Trésorerie insuffisante/);
console.log("PASS : exactitude de l’heure J105, alerte non bloquante, dépense couverte possible, refus sans écriture si caisse insuffisante.");
