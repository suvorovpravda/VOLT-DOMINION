"use strict";
const A=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const build=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>fs.readFileSync(x[1],"utf8")).join("\n");
const {G,view}=vm.runInNewContext(build+"\n({G:GRID,view:chiaView})",{structuredClone});
const act=(s,a)=>{const [next,msg]=G.act(s,a);A.notEqual(next,s,msg);return next;};
let s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
s.owned=[0,1];s.linked=[0,1];s.plants=[];s.supplyHome=false;s.exchange=50;s.marketOn=true;
for(let i=0;i<12;i++)s=act(s,{type:"chiaOrder",k:"sixteen",site:0});
s=act(s,{type:"chiaOrder",k:"sixteen",site:1});
const collected=[];
for(let id=1;id<=12;id++){
 const q=G.chiaPlotServiceQuote(s,id);
 if(q){collected.push(q);s=act(s,{type:"chiaPlotService",id,quote:q.token});}
}
const reserved=collected.reduce((n,q)=>n+q.plots,0);
A.ok(reserved>=36&&reserved<=72,"Acheter 12 fermes n’ouvre pas 12 carnets séparés : "+reserved+" plots promis au même site.");
A.ok(G.chiaPlotServiceQuote(s,13),"Un autre site conserve sa demande.");
A.equal(view(s).clientMarkets.find(x=>x.z===0).remaining,0);
const accepted=collected[0], restored=G.enrich(JSON.parse(JSON.stringify(s)));
A.equal(restored.mining.chia.plotJob.plots,accepted.plots);
A.equal(G.chiaPlotServiceQuote(restored,1),null);
restored.mining.chia.plotJob.status="expired";
A.equal(view(restored).clientMarkets.find(x=>x.z===0).remaining,0,"Une mission échue ne rouvre pas artificiellement une demande de la même semaine.");
restored.t+=288*7;
A.ok(view(restored).clientMarkets.find(x=>x.z===0).remaining>=36);
console.log("PASS : "+reserved+" plots réservés au site, aucun nouveau devis au-delà de sa demande ; deuxième site indépendant, cycle suivant et ancien état conservés.");
const html=vm.runInNewContext(fs.readFileSync("web/atlas/compute-network.js","utf8")+"\nmineChiaScreen",{
 e:String,row:(a,b)=>a+": "+b,button:(a,b)=>b,caseMoment:t=>"J "+t,hardwareOrderPanel:()=>"",unit:(x,u)=>x+" "+u
});
const one={id:1,site:0,tb:16,target:146,plots:6,plotHours:1,progress:.5,requestedKW:.18,kw:.18,receiptsEUR:25,serviceCashEUR:84,electricityEUR:3,gridImportEUR:2,costEUR:1320};
const panel=html({offers:[],farms:[one],clientMarkets:[{z:0,demand:60,remaining:12,refreshAt:2016}]},{},{speed:1});
A.match(panel,/Demande du site, partagée entre tes fermes: 12 \/ 60/);
A.match(panel,/Marge encaissée après électricité: 104/);
A.match(panel,/Solde après le matériel: [-−]1[\s ]?216/);
console.log("PASS UI : demande restante, marge encaissée et capital à récupérer affichés séparément.");
