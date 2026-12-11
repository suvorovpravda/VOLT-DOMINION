"use strict";
const A=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const files=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>x[1]);
const src=files.map(f=>fs.readFileSync(f,"utf8")).join("\n").replace("publicProjects,publicThreat,wired","publicProjects,publicThreat,scheduleRivalThreat,wired");
const G=vm.runInNewContext(src+"\n;GRID",{structuredClone});
const dayTicks=288;
const start=()=>{const s=G.configure(G.campaign(),"aix","medium","producer",{guide:false});s.owned=[0,1];s.linked=[0,1];s.rep=75;s.supplyHome=true;s.clockPolicy="notify";return s;};
function run(networkBusy){
 const s=start(), events=[];
 for(let day=30;day<390;day++){
  s.t=day*dayTicks;
  G.scheduleRivalThreat(s,day,{w:{price:92},exchange:50,imported:networkBusy?47:5},s.rivals);
  if(!s.hostile)continue;
  events.push({day,...s.hostile});s.hostile=null;delete s.clockNotice;
 }
 return events;
}
const events=run(true),light=run(false), capacities=events.filter(x=>x.kind==="capacity");
const gaps=events.slice(1).map((x,i)=>x.day-events[i].day);
console.log("Scénario chargé :",events.length,"opérations concurrentes, intervalle minimum",Math.min(...gaps),"jours, capacité",capacities.length);
A.ok(events.length>=9&&!gaps.some(g=>g<10),"Il faut un répit d’au moins 10 jours entre nouvelles opérations");
A.ok(new Set(gaps).size>=4,"L’intervalle ne doit pas être régulier");
A.ok(capacities.length>=2,"La bataille doit exister quand l’import est réellement chargé");
A.ok(light.every(x=>x.kind!=="capacity"),"Pas de bataille réseau si l’interconnexion est loin de la saturation");
A.ok(capacities.every(x=>x.cost<=Math.round(x.risk*.25/5)*5),"La protection ne doit plus coûter environ 43 % de la perte");
const seen={};
for(const x of events){const k=x.kind+":"+x.z;if(seen[k]!=null)A.ok(x.day-seen[k]>=28,"Pas de répétition du même scénario sectoriel en moins de 28 jours");seen[k]=x.day;}
const past=start(), own=past.cash;
past.hostile={i:1,z:1,kind:"capacity",at:72,defended:true,cost:255,risk:590,rep:4};
A.equal(G.publicThreat(past).cost,255);
A.equal(G.act(past,{type:"defend"})[0],past);
A.equal(past.cash,own,"Une protection déjà payée ne change ni de tarif ni de solde");
const active=G.enrich(JSON.parse(JSON.stringify(past)));
A.equal(G.publicThreat(active).cost,255);
const migrated=start();migrated.hostileNextDay=32;migrated.hostileResult={at:30*dayTicks,paid:255,defended:true};
for(let day=31;day<40;day++){
 migrated.t=day*dayTicks;
 G.scheduleRivalThreat(migrated,day,{w:{price:92},exchange:50,imported:47},migrated.rivals);
 A.ok(!migrated.hostile,"Une ancienne campagne respecte aussi le répit après l’opération terminée");
}
console.log("PASS : délai variable, déclenchement physique, repli moins cher, ancien reçu conservé.");
