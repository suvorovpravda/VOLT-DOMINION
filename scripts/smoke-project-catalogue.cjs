const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const file=p=>fs.readFileSync(p,"utf8"), dossier=file("web/atlas/project-dossier.js"), client=file("web/client.js");
const moduleSrc=dossier.slice(dossier.indexOf("const dossierAidLabels="),dossier.indexOf("function dossierAidCards("))+dossier.slice(dossier.indexOf("const catalogueFamilies="),dossier.indexOf("function openProjectCredit("));
const ctx=vm.createContext({e:String,unit:(n,u)=>n==null?"—":n+" "+u,money:n=>n+" k€",row:(k,x)=>k+" : "+x,projectDuration:n=>n/12+" h",
 button:(a,t,prop)=>'<button data-a="'+a+'" '+prop+'>'+t+'</button>',modal(html){ this.last=html; }});
vm.runInContext('let unitOutput; const renderModal = modal; modal=html=>{unitOutput=html;};\n'+moduleSrc+';this.getOutput=()=>unitOutput;',ctx);
const open=vm.runInContext("openProjectBudget",ctx);
const quote={allowed:true,cost:4000,deposit:180,transport:300,km:40,terrain:"Plaine",totalDays:3.5,loadMW:12,gridMW:10,needsHighVoltage:true,
 aids:{municipal:{eligible:true,amount:100,ticks:24,reason:"Aide à étudier"}}};
const blocked={...quote,allowed:false,reason:"Desserte insuffisante ici."};
const state={owned:[{z:1,name:"Pays d’Aix"},{z:2,name:"Plateau"}], projectCredit:2000,catalog:[
 {k:"battery",name:"Ancienne batterie",cap:5,power:2,cost:500,quotes:{1:{cost:500,deposit:35}}},
 {k:"battery",model:"power-12",name:"Batterie Grand Pic",cap:24,power:12,cost:3700,detail:"Pour la pointe",rte:.88,chemistry:"LFP",quotes:{1:quote,2:blocked}}]};
open("battery",1,{cash:900},state,"power-12");
let html=ctx.getOutput();
assert.match(html,/Batterie Grand Pic/);assert.doesNotMatch(html,/Ancienne batterie/);assert.match(html,/24 MWh/);assert.match(html,/12 MW/);assert.match(html,/2 h/);
assert.match(html,/Haute tension/);assert.match(html,/88 %/);assert.match(html,/LFP/);assert.match(html,/data-model="power-12"/);assert.match(html,/Déposer · 180 k€/);
assert.match(html,/project-aid/);assert.match(html,/project-finance/);
open("battery",2,{cash:900},state,"power-12");html=ctx.getOutput();assert.match(html,/Desserte insuffisante ici/);assert.doesNotMatch(html,/data-a="project-budget-confirm"/);
open("battery",1,{cash:900},state);html=ctx.getOutput();assert.match(html,/Ancienne batterie/);
const catalogue=vm.runInContext("cataloguePanel",ctx);
state.catalog.push({k:"wind",name:"Montagne",model:"montagne",cap:10,cost:6000,quotes:{1:quote}});
assert.match(catalogue(state,1),/Grand Pic[\s\S]*Ancienne batterie|Ancienne batterie[\s\S]*Grand Pic/);
vm.runInContext('catalogueFamily="wind";',ctx);
assert.match(catalogue(state,1),/Montagne/);assert.doesNotMatch(catalogue(state,1),/Grand Pic/);
assert.match(client,/model:a\.model/);
console.log("PASS : modèle et projet exacts, MW/MWh, délais, choix d’aides et protection contre dépôt incompatible.");
