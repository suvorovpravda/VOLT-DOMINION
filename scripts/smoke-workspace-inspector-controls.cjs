const assert=require("node:assert/strict"), fs=require("node:fs"),vm=require("node:vm");
const modelModules=require("./test-model-modules.cjs");
const ctx=vm.createContext({
 e:String, unit:(x,u)=>x+" "+u, remain:(x,t)=>String(x-t),money:String,row:(a,b)=>a+b,
 card:(a,b)=>a+b,termValue:String,caseMoment:String,liveDisclosures:new Set(),
 button:(a,label,attrs)=>'<button data-a="'+a+'" '+attrs+'>'+label+'</button>',
 document:{addEventListener(){}}
});
vm.runInContext(modelModules,ctx);
for(const name of ["connections","project-dossier","bank-portal","gas-infrastructure","empire-ui"])
 vm.runInContext(fs.readFileSync("web/atlas/"+name+".js","utf8"),ctx);
const html=expr=>vm.runInContext(expr,ctx);
const inspect=(output,kind,id)=>assert.match(output,new RegExp('data-a="workspace-inspect" type="button" data-k="'+kind+'" data-id="'+id+'"'));
inspect(html('plantReadout({id:5,name:"Parc solaire"}, {})'),"asset",5);
assert.match(fs.readFileSync("web/atlas/project-dossier.js","utf8"),/button\("workspace-inspect","Inspecter le dossier",[^\n]*data-k="project"/);
assert.doesNotMatch(html('projectCancelledArchive([{seq:9,stage:"cancelled",name:"Batterie",place:"Aix"}])'),/data-a="workspace-inspect"/,"le reçu annulé reste en lecture seule");
const loan=html('vdTermBank({},{credit:{termBank:{loans:[{id:15,balance:10,rate:.04,paid:1,term:6,due:25,next:{total:1,principal:.7,interest:.3}}]}}})');
inspect(loan,"loan",15);
const depot=html('gasSiteDesk({t:0,cash:500},{design:{},custody:{},price:{}},{label:"Aix",depot:{id:31,name:"Dépôt",stock:0,capacity:100,at:2,incoming:[]}},"gas")');
inspect(depot,"depot",31);
const tender=html('tenderBoard({t:0},{country:"France",next:20,offers:[{id:12,k:"service",name:"Équilibre",desc:"test",target:.8,hours:24,award:10,bond:1,readiness:"Ouvert"}]})');
inspect(tender,"contract",12);
assert.match(tender,/data-a="tender"/,"Inspecter ne remplace pas Signer");
console.log("PASS : sélecteurs accessibles installation, dossier, prêt, dépôt et marché.");
