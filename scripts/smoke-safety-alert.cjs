const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const path="web/atlas/pc-desk.js";
let reads=[],focus=[],scroll=[],buttonCalls=[];
const listeners={};
const makeAlert=()=>({scrollIntoView(arg){scroll.push(arg.block);},querySelector(){return {focus(arg){focus.push(arg.preventScroll);}};}});
const ids={modal:{open:false},viewpanel:{replaceChildren(){}}, "ops-alert":makeAlert()};
const clock={hq:"aix",t:320,cash:9000,speed:0,safety:{heading:"Offensive commerciale de Rivage Solaire",detail:"Consulte l’opération",tab:"ops"}};
const ctx=vm.createContext({views:{overview:"Entreprise",ops:"Conduite",bank:"Banque"},active:true,
 hubScreen:"game",tab:"overview",hubView:"overview",snapshot:{view:"overview",game:clock},
 window:{addEventListener(k,f){listeners[k]=f;}},$:(x)=>ids[x],read:(force)=>{reads.push(force);},
 navigation(){},row:(n,v)=>n+" : "+v,remain:()=> "10 h",
 money:v=>v+" k€",e:s=>String(s).replaceAll("<","&lt;"),
 button:(a,l,flags)=>{buttonCalls.push([a,flags]);return '<button data-a="'+a+'" '+flags+'>'+l+'</button>';},
});
vm.runInContext(fs.readFileSync(path,"utf8"),ctx);
const open=()=>vm.runInContext('pcOpenAlert(snapshot.game.safety?.tab)',ctx);
const render=(g,u)=>vm.runInContext("operationsAlert(g,u)",Object.assign(ctx,{g,u}));
open();
assert.equal(ctx.tab,"ops");assert.deepEqual(reads,[true]);assert.equal(clock.speed,0);assert.deepEqual(focus,[]);
ctx.snapshot={view:"ops",game:clock};vm.runInContext("pcFocusAlert(tab)",ctx);
assert.deepEqual(scroll,["start"]);assert.deepEqual(focus,[true]);
open();assert.deepEqual(reads,[true]);assert.deepEqual(focus,[true,true]);
const threat={name:"Rivage Solaire",at:550,defended:false,cost:300,risk:1200};
const current=render(clock,{threat});
assert.match(current,/id=ops-alert/);
assert.match(current,/Offensive commerciale de Rivage Solaire/);
assert.match(current,/Défendre les contrats · 300 k€/);
assert.match(current,/ne relance pas l’horloge/);
const defended=render(clock,{threat:{...threat,defended:true}});
assert.match(defended,/Contre-offre déposée/);
assert.doesNotMatch(defended,/data-a="defend"/);
const unaffordable=render({...clock,cash:125},{threat});
assert.match(unaffordable,/data-a="defend" disabled/);
assert.doesNotMatch(render(clock,{threat:{...threat,at:clock.t}}),/data-a="defend"/);
assert.equal(render({...clock,safety:null},{}),"");
ctx.snapshot={view:"ops",game:{...clock,safety:null}};
open();assert.deepEqual(focus,[true,true]);
console.log("PASS : navigation depuis un autre poste, focus en Conduite et contre-offre conditionnée à un dossier réel.");
