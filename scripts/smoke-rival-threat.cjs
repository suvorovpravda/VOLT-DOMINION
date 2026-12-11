const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const files=["history-2025","hubs","region-archive","climate-2025","campaign-setup","mining-history","mining","consulting","grid"];
const G=vm.runInNewContext(files.map(n=>fs.readFileSync("engine/"+n+".js","utf8")).join("\n").replace("publicProjects,publicThreat,wired","publicProjects,publicThreat,scheduleRivalThreat,wired")+"\n;GRID");
const base=G.configure(G.campaign(),"aix","medium");base.linked.push(1);base.owned.push(1);base.clockPolicy="notify";
const s=structuredClone(base),kinds=new Set(),prices=new Set(),rivals=new Set();
let previous;
for(let day=1;day<=130;day++){
 s.t=day*288;const p=G.preview(s);G.scheduleRivalThreat(s,day,p,s.rivals);
 if(!s.hostile)continue;
 const h=G.publicThreat(s);
 assert.notEqual(h.title,previous?.title);assert.ok(h.cost<h.risk&&h.risk>0&&h.rep>0);
 assert.ok(h.place&&h.move&&h.response&&h.closed);assert.ok(s.clockNotice&&!s.safeFlag);
 if(previous)assert.ok(s.t-previous.started>=4*288);
 previous={...h,started:s.t};kinds.add(h.title);prices.add(h.risk);rivals.add(h.name);
 s.hostile=null;delete s.clockNotice;
}
assert.ok(kinds.size>=4);assert.ok(prices.size>=6);assert.ok(rivals.size>=2);
const before=structuredClone(base), active={i:1,z:1,kind:"supply",at:1,defended:false,cost:610,risk:1320,rep:4};
before.hostile=active;const paid=G.act(before,{type:"defend"})[0];
assert.equal(paid.cash,before.cash-610);assert.ok(G.publicThreat(paid).defended);
assert.equal(G.act(paid,{type:"defend"})[0],paid);
const clean=structuredClone(before);delete clean.hostile;
G.tick(clean);G.tick(paid);G.tick(before);
assert.ok(Math.abs(before.cash-clean.cash+1320)<1e-6);
assert.ok(Math.abs(before.rep-clean.rep+4)<1e-6);
assert.equal(paid.hostileResult.defended,true);assert.equal(before.hostileResult.paid,1320);
const legacy=structuredClone(base);legacy.hostile={i:0,at:30,defended:false};
assert.equal(G.publicThreat(legacy).cost,420);assert.equal(G.publicThreat(legacy).risk,1500);
const protect=structuredClone(base);protect.clockPolicy="protect";
for(let d=3;d<50&&!protect.hostile;d++){protect.t=d*288;G.scheduleRivalThreat(protect,d,G.preview(protect),protect.rivals);}
assert.ok(protect.safeFlag?.rival);assert.equal(protect.clockNotice,undefined);
console.log("Rivalités : "+kinds.size+" types, "+prices.size+" mises distinctes, "+rivals.size+" concurrents ; coût, échéance, pause et anciens dossiers validés.");
