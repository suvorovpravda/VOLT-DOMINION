const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const src=fs.readFileSync("web/atlas/project-dossier.js","utf8");
const ui=vm.runInNewContext(src+`\n({projectBoard,projectDuration,caseMoment})`,{
 row:(l,v)=>l+" "+v+"\n",money:n=>n+" k€",unit:(n,u)=>n==null?"—":n+" "+u,e:String,
 remain:()=> "1 j",button:(k,n)=>n,card:(k,n)=>n,venue:()=>"",
});
const p={seq:-4,stage:"build",name:"Centrale hydraulique",place:"Pays d’Aix",at:292,cost:2000,capacity:9,detail:"Créneau prioritaire confirmé.",express:{build:true},expressHistory:{build:{status:"confirmed",from:400,to:292,method:"cash"}}};
assert.equal(ui.projectDuration(292),"1 j 20 min");
assert.match(ui.projectBoard({t:0,speed:1},{projects:[p],offers:[]}),/1 j 20 min/);
assert.match(ui.projectBoard({t:0,speed:0},{projects:[p],offers:[]}),/Horloge en pause/);
const html=ui.projectBoard({t:0,speed:1},{projects:[p],offers:[]});
assert.match(html,/Gain sur cette étape : 9 h/);assert.match(html,/Ancienne échéance.*J2 · 17:20/);assert.match(html,/Nouvelle échéance.*J2 · 08:20/);
const old=ui.projectBoard({t:0,speed:1},{projects:[{...p,expressHistory:undefined}],offers:[]});
assert.match(old,/1 j 20 min/);assert.doesNotMatch(old,/Gain sur cette étape : 9 h/);
const failed=ui.projectBoard({t:0,speed:1},{projects:[{...p,expressHistory:{build:{status:"failed",from:292,to:292,method:"broker"}}}],offers:[]});
assert.match(failed,/Délai inchangé/);
console.log("Dossiers : décompte exact, échéance datée, reçu express et compatibilité historique.");
