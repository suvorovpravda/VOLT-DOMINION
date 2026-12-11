"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("web/atlas/empire-ui.js","utf8");
const sandbox=vm.createContext({document:{addEventListener(){}},mapscope:"europe",e:x=>String(x).replaceAll("<","&lt;"),unit:(n,u)=>n+" "+u,money:n=>n+" k€",
 caseMoment:t=>"Heure "+t,card:(h,b)=>"<h2>"+h+"</h2>"+b,button:(k,l,a="")=>'<button data-a="'+k+'" '+a+'>'+l+'</button>'});
const render=vm.runInContext(src+"\n;atlasCompetitionDesk",sandbox);
const u={atlasCompetition:{operators:7,projects:2,announcements:[{i:2,name:"Rivage <Solaire>",scope:"local",country:"France",at:19,kind:"production",text:"12 MW en service",point:{z:0,name:"Pays d’Aix"}},
 {i:4,name:"Deutsche Strom",scope:"europe",country:"Allemagne",at:18,kind:"investissement",text:"Extension"},
 {i:1,name:"Annonce future",scope:"local",country:"France",at:30,kind:"production",text:"Pas arrivée"}],
 threat:{title:"Guerre des prix",name:"Rivage Solaire",at:24,cost:295,risk:1180}}};
let h=render({t:20,speed:1},u);
assert.match(h,/Activité des concurrents/);assert.match(h,/class=intel-live-items data-atlas-activity/);
const css=fs.readFileSync("web/atlas/europe.css","utf8");
assert.match(css,/\[data-atlas-activity\]\{grid-template-columns:minmax\(0,1fr\)/);
assert.match(css,/\[data-atlas-activity\]>li\{grid-template-columns:minmax\(0,1fr\)/);assert.match(h,/7 opérateurs suivis/);
assert.match(h,/Rivage &lt;Solaire>/);assert.match(h,/Deutsche Strom/);assert.match(h,/295 k€/);assert.match(h,/1180 k€/);
assert.match(h,/data-a="atlas-rival-event" data-id="2" data-z="0"/);
assert.match(h,/data-a="view" data-v="arena" data-atlas-rival="4" data-scope="europe"/);
assert.doesNotMatch(h,/Annonce future/);
vm.runInContext('mapscope="france"',sandbox);assert.doesNotMatch(render({t:20,speed:0},u),/Deutsche Strom/);
assert.match(render({t:20,speed:0},{atlasCompetition:{operators:0,projects:0,announcements:[]}}),/Aucun mouvement/);
const sector=vm.runInContext("atlasSectorActions",sandbox);
const q={z:0,name:"Pays d’Aix",status:"Raccordé",localDemand:49,output:34,owned:true,linked:true};
const ops=sector({},q,[{id:1,z:0}],[],[{i:2,z:0,scope:"local",name:"VoltAzur"}],"<button>Construire ici</button>",false);
for(const label of ["Options du secteur","Construire ici","Centrer sur ce secteur","Épingler ce secteur au comparatif","Voir les ouvrages","Ouvrir les appels d’offres","Dossier de VoltAzur"])assert.ok(ops.includes(label),label);
assert.match(ops,/data-k="sector-0"/);
const foreign=sector({}, {...q,owned:false,linked:false},[],[],[],"<p>Concession détenue par un rival.</p>",false);
assert.doesNotMatch(foreign,/Construire ici|Voir les ouvrages/);
assert.match(foreign,/Concession détenue par un rival/);
console.log("PASS : mouvements datés, action de carte, dossiers, menace et périmètres cohérents.");
