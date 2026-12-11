const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({e:s=>String(s??"").replaceAll("<","&lt;"),unit:(v,s)=>v+" "+s,money:n=>n+" k€",
 button:(a,t,d)=>'<button data-a="'+a+'" '+d+'>'+t+'</button>',arenaScreen:()=>"<p>Prix spot historique</p>"});
vm.runInContext(fs.readFileSync("web/atlas/market-retours.js","utf8"),ctx);
vm.runInContext(fs.readFileSync("web/atlas/concessions.js","utf8"),ctx);
const fin={periodStart:0,periodEnd:2016,revenue:2100,operatingCosts:1800,ebitda:300,publishedAt:2016,baseline:false,history:[]};
Object.assign(ctx,{g:{t:2016},u:{benchmark:{at:2016,self:{name:"Moi",capacity:35},rivals:[
 {i:0,name:"Rivage",scope:"local",city:"Berre",capacity:44,capitalization:12000,financials:fin},
 {i:3,name:"Rhein",scope:"europe",city:"Köln",country:"Allemagne",capacity:61,financials:fin,
 project:{name:"Extension Rhin",mw:16,at:2560,announcedAt:1820}},
 {i:12,name:"Pacific",scope:"world",city:"Seattle",country:"États-Unis",capacity:300,financials:{...fin,revenue:null,baseline:true}},
]}}});
const run=s=>vm.runInContext(s,ctx);
assert.match(run("arenaRetours(g,u)"),/Veille concurrentielle/);
assert.match(run("arenaRetours(g,u)"),/Prix spot historique/);
let out=run("vdArenaMode='intelligence';arenaRetours(g,u)");
assert.match(out,/Rivage/);assert.doesNotMatch(out,/Rhein|Pacific|Prix spot historique/);assert.match(out,/Chiffre d’affaires[\s\S]*2100 k€/);
assert.match(out,/data-a="benchmark-map" data-id="0"/);
out=run("vdArenaScope='europe';vdArenaRival='3';arenaRetours(g,u)");
assert.match(out,/Rivage/);assert.match(out,/Extension Rhin/);assert.match(out,/Échéance annoncée/);assert.doesNotMatch(out,/Pacific|data-a="benchmark-map" data-id="3"/);
out=run("vdArenaScope='world';vdArenaRival='12';arenaRetours(g,u)");
assert.match(out,/Pacific/);assert.match(out,/Non publié/);
console.log("PASS : prix et veille distincts, filtres, documents financiers, projet daté et carte limitée à la région.");
