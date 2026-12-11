const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({
 e:s=>String(s??"").replaceAll("<","&lt;").replaceAll(">","&gt;"),unit:(value,suffix)=>value+" "+suffix,money:n=>n+" k€",
 button:(action,title,data)=>'<button data-a="'+action+'" '+data+'>'+title+'</button>',arenaScreen:()=>"<p>Spot</p>"
});
vm.runInContext(fs.readFileSync("web/atlas/market-retours.js","utf8"),ctx);
const u={benchmark:{at:72,self:{name:"Ton groupe",capacity:20,output:7,storageMW:4,storageMWh:10,assets:2,projects:1,
 concessions:2,network:2,hashrate:15000,capitalization:7000,cash:400,debt:250,last:"Fonds réservés"},
 rivals:[{i:0,name:"Rivage <Solaire>",capacity:38,projects:1,concessions:2,capitalization:15000,stake:5,last:"Chantier",place:"Étang de Berre"}]}};
const view=vm.runInContext("vdArenaBenchmark(u.benchmark)",Object.assign(ctx,{u}));
assert.match(view,/Comparatif des entreprises/);
assert.match(view,/18 MW.*derrière Rivage &lt;Solaire&gt;/);
assert.match(view,/Voir tes données internes[\s\S]*?Production instantanée[\s\S]*?7 MW/);
assert.doesNotMatch(view.match(/<table class=bench-table>[\s\S]*?<\/table>/)[0],/Production instantanée/);
assert.match(view,/Voir les actifs sur la carte/);
assert.doesNotMatch(view,/Rivage <Solaire>/);
console.log("PASS : comparaison, écart interprété, actifs dans l’Atlas, pas de valeur adverse inventée.");
