"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const modelModules=require("./test-model-modules.cjs");
const paths=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>x[1]);
const ctx=vm.createContext({});vm.runInContext(paths.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\n;this.testGrid=GRID;",ctx);
const G=ctx.testGrid, p={k:"heat",country:"SE",lon:15.981,lat:61.398};
let s=G.configure(G.campaign(),"aix","medium");s.cash=10000;
const v=()=>G.prospectView(s,p);
const act=(type,extra={})=>G.act(s,{...p,type,turn:v().turn,...extra});
s=act("prospectTalk",{choice:"balanced"})[0];
s=act("prospectIntent")[0];s=act("prospectStudy",{cost:v().fee})[0];s.t=v().due;
a.ok(v().infrastructure?.next,"Le rapport payé doit ouvrir les démarches d’infrastructure.");
const cash=s.cash,hq=s.linked.length,plants=s.plants.length;
const initialProject=v();
Object.assign(ctx,{document:{addEventListener(){}},window:{addEventListener(){}},EURO_DATA:{bounds:[-25,30,45,75],towns:[]},Intl,e:String,money:x=>x+" k€",unit:(x,k)=>x+" "+k,caseMoment:x=>"Date "+x,button:(k,l,d="")=>`<button data-a="${k}" ${d}>${l}</button>`});
vm.runInContext(modelModules+["europe","empire-ui"].map(x=>fs.readFileSync("web/atlas/"+x+".js","utf8")).join("\n"),ctx);
const view=ctx.atlasHeatDialog(initialProject,cash,{});
for(const text of ["Chantier et interconnexion","Poser le réseau aller et retour","Construire le poste d’interconnexion","Examiner : Déposer le dossier"])a.ok(view.includes(text),text);
a.match(ctx.atlasHeatDialog(initialProject,cash,{},"work"),/data-step="file" data-cost="0"/);
a.equal(act("heatWork",{step:"commission",cost:0})[0],s);
for(const id of ["file","unit","pipe","point","test","commission"]){
 const q=v().infrastructure.next;
 a.equal(q.id,id);a.equal(act("heatWork",{step:id,cost:q.cost+1})[0],s);
 const before=s, oldTurn=v().turn;
 s=act("heatWork",{step:id,cost:q.cost})[0];a.notEqual(s,before);
 a.equal(Math.round((before.cash-s.cash)*100)/100,q.cost);
 a.equal(G.act(s,{...p,type:"heatWork",step:id,cost:q.cost,turn:oldTurn})[0],s);
 if(q.days){a.equal(v().infrastructure.next,null);s.t=v().infrastructure.due;}
}
a.equal(v().infrastructure.phase,"online");a.ok(s.cash<cash);
a.equal(s.linked.length,hq);a.equal(s.plants.length,plants);
const offline=G.enrich(JSON.parse(JSON.stringify(s)));a.equal(G.prospectView(offline,p).infrastructure.phase,"online");
a.equal(typeof G.heatNetworkDay,"function");
const initial=offline.cash,start=offline.t;
for(let i=0;i<29;i++){offline.t=start+(i+1)*288;G.heatNetworkDay(offline);}
a.equal(offline.cash,initial);
offline.t=start+30*288;G.heatNetworkDay(offline);const net=G.prospectView(offline,p).infrastructure.account.last;
a.ok(net.mwh>0&&net.electric>0&&net.gross>0&&net.cost>0);a.ok(Math.abs(offline.cash-initial-net.gross+net.cost)<.015);
const settled=offline.cash;G.heatNetworkDay(offline);a.equal(offline.cash,settled);
console.log("PASS : ordre des lots, devis strict, aucun double paiement, chauffe hors siège et règlement unique.");
