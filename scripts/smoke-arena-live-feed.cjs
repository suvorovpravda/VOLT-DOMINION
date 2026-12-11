const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const scope=vm.createContext({
 e:x=>String(x??"").replaceAll("<","&lt;").replaceAll(">","&gt;"),unit:(x,u)=>x+" "+u,money:x=>x+" k€",
 button:(a,t,d)=>'<button data-a="'+a+'" '+d+'>'+t+'</button>'
});
vm.runInContext(fs.readFileSync("web/atlas/market-retours.js","utf8"),scope);
const local={i:1,name:"Rhodanienne",scope:"local",capacity:60,country:"France",ticker:"RHD",stock:12.3,change:2.5,lastAt:126,last:"Nouveau chantier",profile:"Hydraulique",advantage:"Un parc flexible"};
Object.assign(scope,{g:{t:130,speed:0},b:{at:130,self:{name:"Ton groupe",capacity:20,output:7},rivals:[local],feed:[
 ...Array.from({length:7},(_,i)=>({i:1,at:101+i,name:"Rhodanienne",text:"Signal "+i,kind:"project"})),
 {i:1,at:900,name:"Rhodanienne",text:"Futur interdit",kind:"project"},
 {i:18,at:123,name:"Extérieur",text:"Hors région",kind:"project"}
]}});
let html=vm.runInContext("vdArenaIntel(g,b)",scope);
assert.match(html,/Fil de veille/);assert.match(html,/Horloge en pause/);assert.match(html,/Signal 6/);
assert.doesNotMatch(html,/Signal 0|Futur interdit|Hors région/);
assert.match(html,/12.3 €/);assert.match(html,/\+2.5 %/);assert.match(html,/Un parc flexible/);
const table=html.match(/<table class=bench-table>[\s\S]*?<\/table>/)[0];
assert.doesNotMatch(table,/Production instantanée/);assert.match(html,/Production instantanée[\s\S]*?7 MW/);
console.log("PASS : fil borné, horloge en pause, données publiques et indicateurs internes séparés.");
