"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=fs.readFileSync("engine/prospect-deals.js","utf8")+"\n"+["europe","empire-ui"].map(x=>fs.readFileSync("web/atlas/"+x+".js","utf8")).join("\n");
const ctx={document:{addEventListener(){}}, window:{addEventListener(){}},EURO_DATA:{bounds:[-25,30,45,75],towns:[]},
 Intl,e:String,money:x=>x+" k€",unit:(x,k)=>x+" "+k,button:(k,l,a="")=>`<button data-a="${k}" ${a}>${l}</button>`};
vm.runInNewContext(code,ctx);
const sweden={pt:[15.726,58.735],country:"SE"};
const rivals=[
 {i:4,name:"Nordhavn Énergie",country:"Danemark",mix:"Éolien maritime",gen:"wind",worth:85600,ticker:"NDH",report:{revenue:7310,baseline:false}},
 {i:6,name:"Danube Hydro",country:"Autriche",mix:"Hydraulique & contrats",gen:"hydro",worth:82400,ticker:"DNH",report:{revenue:6330,baseline:true}}];
const data={rivals,financing:{reason:"L’État décide du nouvel endettement."}};
const home=ctx.atlasImplantDialog(null,sweden,false);
assert.match(home,/data-a="atlas-implant-select" data-k="hydro"/,"Il faut un bouton de sélection pour l’hydraulique dans la Suède de Vincent");
const market=ctx.atlasMarketStudyDialog({h:null,point:sweden,home:false},"hydro",data,1040);
for(const x of ["Suède","Étude de marché","Débouchés possibles","Concurrence recensée en Suède","Aucun acteur identifié","Danube Hydro","Autriche","6330 k€","simulation","L’État décide","Enregistrer le dossier"])assert.ok(market.includes(x),x);
assert.doesNotMatch(market,/Nordhavn Énergie|Construire maintenant/);
assert.equal(ctx.atlasMarketStudyDialog({h:null,point:sweden},"__proto__",data,1040),"");
assert.equal(ctx.atlasMarketStudyDialog({h:null,point:{...sweden,country:null}},"hydro",data,1040),"");
const at=ctx.atlasMarketStudyDialog({h:null,point:{pt:[16.5,48],country:"AT"}},"hydro",data,100);
assert.match(at,/Direct dans le pays/);
const st=new Map();
ctx.localStorage={getItem:k=>st.get(k),setItem:(k,v)=>st.set(k,v)};
const draft={h:null,point:sweden,home:false};
assert.equal(ctx.atlasSaveProspect(draft,"hydro"),true);
assert.equal(ctx.atlasSaveProspect(draft,"hydro"),true);
assert.equal(ctx.atlasSavedProspects().length,1,"Pas de doublon à la deuxième sauvegarde");
assert.deepEqual([...ctx.atlasSavedProspects()[0].point.pt],sweden.pt);
assert.match(ctx.atlasMarketStudyDialog(draft,"hydro",data,1040),/Dossier enregistré sur cet appareil/);
console.log("PASS : boutons, Suède, comparables correctement qualifiés, budget, financement, dossier persistant sans doublon.");
