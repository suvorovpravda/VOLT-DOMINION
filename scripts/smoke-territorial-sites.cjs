const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const names=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>x[1]);
const G=vm.runInNewContext(names.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\nGRID");
const setup=(hq="aix")=>G.configure(G.campaign(),hq,"easy","producer",{guide:false});
const origin=setup(), hubs=G.publicHubs().map(x=>x.id);
for(const hq of hubs){
 const s=G.configure(G.campaign(),hq,"easy","producer",{guide:false});
 const rows=G.publicWarehouseMarkets(s);
 assert.equal(rows.flatMap(r=>r.sectors.filter(z=>z.territory?.order?.key==="file")).length,28,"4 dossiers doivent être ouverts à la demande dans chaque région distante");
 assert.ok(!s.territorialSites,"aucune écriture à la lecture");
}
const get=(s,hub,z=0)=>G.publicWarehouseMarkets(s).find(r=>r.id===hub).sectors[z].territory;
assert.notEqual(get(origin,"lyon").rate,get(origin,"berlin").rate);
const action=(s,hub,z=0)=>{const q=get(s,hub,z).order;return {type:"territoryStep",hub,z,k:q.key,quote:q.token};};
let berlin=action(origin,"berlin",1), lyon=action(origin,"lyon");
assert.equal(G.act(origin,{...berlin,hub:"lyon"})[0],origin);
assert.equal(G.act({...origin,cash:0},berlin)[0].territorialSites,undefined);
let [s]=G.act(origin,lyon); s=G.act(s,berlin)[0];assert.equal(s.hq,"aix");
assert.equal(s.owned.length,origin.owned.length);
assert.equal(G.act(s,berlin)[0],s);
assert.equal(get(s,"berlin",1).stage,"review");
assert.equal(get(s,"berlin",0).stage,"empty");
let test=G.act(origin,berlin)[0], gotReady=false;
for(let i=0;i<36;i++){
 const v=get(test,"berlin",1);
 if(v.stage==="ready"){gotReady=true;break;}
 if(v.order?.key){test=G.act(test,action(test,"berlin",1))[0];}
 else{test.t=v.at-1;test=G.tick(test);}
 test=JSON.parse(JSON.stringify(test));
}
assert.ok(gotReady,"parcours réglementaire jouable");
const buy=action(test,"berlin",1), before=test.cash;
let [b]=G.act(test,buy);
assert.ok(b.cash<before);assert.equal(b.mining.fleet.length,1);assert.equal(G.act(b,buy)[0],b);
const lot=b.mining.fleet[0];
assert.ok(lot.paused&&lot.at>b.t);
assert.equal(G.act(b,{type:"fleetPause",id:lot.id})[0],b);
b.t=lot.at;[b]=G.act(b,{type:"fleetPause",id:lot.id});assert.ok(!b.mining.fleet[0].paused);
b.mining.fleet[0].plan="growth";
let sawProduction=false;
for(let i=0;i<12;i++){
 const p=G.preview(b),row=p.fleetRows.find(x=>x.id===lot.id);
 if(row.mw>0){
  assert.ok(row.mw<=get(b,"berlin",1).cap);assert.equal(row.grid,false);
  assert.ok(row.runningCostPerHour>=row.mw*get(b,"berlin",1).rate);
  assert.ok(p.fleetRemote>=row.mw);sawProduction=true;break;
 }
 b.t+=12;
}
assert.ok(sawProduction,"minage distant porté au budget d’exploitation");
for(const hub of hubs.filter(h=>h!=="aix")){
 let c=setup(), ready=false;
 for(let i=0;i<42;i++){
  const v=get(c,hub,3);
  if(v.stage==="ready"){ready=true;break;}
  if(v.order)c=G.act(c,action(c,hub,3))[0];
  else{c.t=v.at-1;c=G.tick(c);}
 }
 assert.ok(ready,hub+" doit permettre la livraison et le raccordement");
}
let denial=false;
for(let t=0;t<42;t++){
 const c=setup();c.t=t;
 const d=G.act(c,action(c,"berlin"))[0];
 d.t=get(d,"berlin").at-1;
 const f=G.tick(d);
 if(get(f,"berlin").stage!=="refused")continue;
 const lines=f.bankLedger.rows.filter(x=>x.label.includes("Restitution du droit d’implantation"));
 assert.equal(lines.length,1);assert.equal(lines[0].amount,get(d,"berlin").deposit);
 assert.equal(get(f,"berlin").order,null);denial=true;break;
}
assert.ok(denial,"refus effectivement exercé");
console.log("PASS : 8 sièges, 28 secteurs hors siège chacun, parcours Lyon/Berlin, conservation du siège, devis, sauvegarde et lot distant.");
