const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const p=[...fs.readFileSync("scripts/build.py","utf8").split("\n").find(x=>x.startsWith("inputs=")).matchAll(/root\/'(engine\/[^']+)'/g)].map(x=>x[1]);
const G=vm.runInNewContext(p.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\nGRID",{});
const safe=(s,a)=>{const [n,msg]=G.act(s,a);assert.notEqual(n,s,msg);return n;};
const newWorld=t=>{const s=G.enrich(G.fresh());s.t=t;s.rep=80;return s;};
function advance(s){assert.ok(G.madridView(s).state.at>s.t);s.t=G.madridView(s).state.at-1;G.tick(s);return s;}
const view=s=>G.madridView(s);
const act=(s,type,o)=>safe(s,{type,k:o.key,quote:o.token});
const old=newWorld(0);
assert.equal(view(old).state,null);
assert.equal(view(old).powerPermit,null);
assert.equal(view(old).quotes.length,2);
assert.equal(G.act(old,{type:"fleetOrder",asset:"BTC",host:"madridsite",madridSite:true,machine:"pro",rigs:40,cooling:"air",term:"medium",profile:"normal",plan:"margin",settle:"store",deal:"buy"})[0],old);
assert.equal(G.act(old,{type:"madridOrder",k:"sha",quote:"forged"})[0],old);
let yes=null,no=null;
for(let d=0;d<90&&(!yes||!no);d++){
 let current=newWorld(d*288);
 const quote=view(current).quotes.find(x=>x.key==="public"), before=current.cash;
 current=act(current,"madridTitle",quote);
 assert.equal(before-current.cash,quote.total);
 assert.equal(view(current).orders.length,0);
 const running=current.cash;current.t=view(current).state.at-1;const net=G.preview(current).net;G.tick(current);
 if(view(current).state.stage==="title")yes=current;
 else{no=current;assert.match(view(current).state.last,/480 k€ restitués/);assert.ok(current.cash>=running+net+quote.price-1e-8);}
}
assert.ok(yes&&no);
assert.equal(view(no).quotes.length,0);
let s=yes; const anchor={hq:s.hq,owned:Array.from(s.owned),linked:Array.from(s.linked)};
assert.equal(G.act(s,{type:"madridStep",k:"build",quote:"fake"})[0],s);
for(let i=0;i<4&&view(s).state.stage!=="permitted";i++){
 if(view(s).state.retryAt>s.t)s.t=view(s).state.retryAt;
 s=advance(act(s,"madridStep",view(s).next));
}
assert.equal(view(s).state.stage,"permitted");
s=advance(act(s,"madridStep",view(s).next));assert.equal(view(s).state.stage,"built");
assert.equal(view(s).powerPermit.status,"pending-connection");
assert.equal(view(s).orders.length,0);
s=advance(act(s,"madridStep",view(s).next));assert.equal(view(s).state.stage,"ready");
const ready=s;
assert.equal(view(ready).powerPermit.status,"active");
assert.equal(view(ready).powerPermit.maxMW,0.8);
assert.equal(view(ready).powerPermit.exportAllowed,false);
assert.equal(view(ready).powerPermit.scope,"own-site");
assert.equal(view(ready).powerPermit.authority,"Convention publique d’implantation");
assert.equal(view(ready).powerPermit.includesGeneration,false);
assert.equal(view(s).orders.length,3);
// A private power right does not approve a new Madrid construction.
assert.equal(view(old).solar,null);
const roof=view(ready).solar;
assert.equal(roof.stage,"file");
assert.equal(roof.next.key,"file");
assert.equal(G.act(ready,{type:"madridSolar",k:"build",quote:roof.next.token})[0],ready);
assert.equal(G.act({...ready,cash:0},{type:"madridSolar",k:"file",quote:roof.next.token})[0].cash,0);
let es=act(ready,"madridSolar",roof.next);
assert.equal(es.cash,ready.cash-roof.next.price);
assert.equal(view(es).solar.stage,"review");
assert.equal(view(es).solar.outputMW,0);
function advanceSolar(s){const at=view(s).solar.at;assert.ok(at>s.t);s.t=at-1;G.tick(s);return s;}
es=advanceSolar(es);assert.equal(view(es).solar.stage,"approved");
const build=view(es).solar.next, cashBefore=es.cash;
es=act(es,"madridSolar",build);assert.equal(es.cash,cashBefore-build.price);
es=advanceSolar(es);assert.equal(view(es).solar.stage,"commission");
assert.equal(view(es).solar.outputMW,0);
es=act(es,"madridSolar",view(es).solar.next);
assert.equal(view(es).solar.stage,"live");
const eOrder=view(es).orders[0];
es=act(es,"madridOrder",eOrder);es.t=es.mining.fleet[0].at;
const eId=es.mining.fleet[0].id;
es=safe(es,{type:"fleetPause",id:eId});es=safe(es,{type:"fleetPlan",id:eId,k:"growth"});
let selfUse=false;
for(let i=0;i<576&&!selfUse;i++){
 const without=G.enrich(JSON.parse(JSON.stringify(es)));delete without.madridExclave.solar;
 const withSolar=G.preview(es), reference=G.preview(without), x=withSolar.fleetRows.find(r=>r.id===eId);
 if(x.madridSolarMW>0){
  selfUse=true;assert.ok(x.madridSolarMW<=x.mw);
  assert.ok(withSolar.fleetCosts<reference.fleetCosts);
  assert.equal(withSolar.exported,reference.exported);
  assert.equal(withSolar.imported,reference.imported);
 }
 G.tick(es);
}
assert.ok(selfUse,"La toiture de Madrid doit réduire uniquement la facture électrique du hangar");
const baseRig=act(ready,"madridOrder",view(ready).orders.find(x=>x.key==="sha"));
const lotD=baseRig.mining.fleet[0];baseRig.t=lotD.at;
const oversized=G.fleetResizeQuote(baseRig,lotD.id,205);
assert.equal(oversized.eligible,false);
assert.equal(oversized.maxHere,201);assert.ok(oversized.needKw>813&&oversized.needKw<814);
assert.equal(oversized.madridUpgrade,true);
let upgraded=baseRig;
const step=()=>view(upgraded).upgrade?.next;
function advanceUpgrade(){const at=view(upgraded).upgrade.at;assert.ok(at>upgraded.t);upgraded.t=at-1;G.tick(upgraded);}
const u=step();assert.equal(u.key,"apply");
upgraded=act(upgraded,"madridPowerUp",u);advanceUpgrade();
assert.equal(step().key,"build");
upgraded=act(upgraded,"madridPowerUp",step());advanceUpgrade();
assert.equal(view(upgraded).cap,.8);assert.equal(step().key,"start");
upgraded=act(upgraded,"madridPowerUp",step());
assert.equal(view(upgraded).cap,1.6);assert.equal(view(upgraded).powerPermit.maxMW,1.6);
assert.equal(G.fleetResizeQuote(upgraded,lotD.id,205).eligible,true);
const complementary=view(upgraded).orders.find(o=>o.key==="sha165");assert.ok(complementary);
const expanded=act(upgraded,"madridOrder",complementary);
assert.equal(expanded.mining.fleet.filter(l=>l.host==="madridsite").length,2);
assert.equal(view(expanded).orders.length,0);
assert.equal(G.fleetResizeQuote(expanded,lotD.id,250).eligible,false);
assert.equal(view(expanded).upgrade.next.key,"apply");
let late=expanded;
for(let i=0;i<3;i++){
 const q=view(late).upgrade.next;late=act(late,"madridPowerUp",q);
 if(q.hours){late.t=view(late).upgrade.at-1;G.tick(late);}
}
assert.equal(view(late).cap,2.4);
const more=G.madridCustomQuote(late,{machine:"pro",asset:"BTC",rigs:200});
assert.ok(more.available);assert.equal(more.rigs+40+165,405);
const other=G.madridCustomQuote(late,{machine:"dense",asset:"XMR",rigs:161});
assert.ok(other.available);assert.equal(other.rigs,161);
assert.equal(G.madridCustomQuote(late,{machine:"m390h",asset:"BTC",rigs:20}).available,false);
const [accepted,why]=G.act(late,{type:"madridCustomOrder",machine:"pro",asset:"BTC",rigs:200,quote:more.token});
assert.notEqual(late,accepted,why);assert.equal(accepted.mining.fleet.length,3);
const counterSeeds=Array.from({length:40},(_,i)=>i*113+27);
let rejected;
for(const seed of counterSeeds){
 const temp=G.enrich(JSON.parse(JSON.stringify(baseRig)));temp.geoSeed=seed;
 let f=act(temp,"madridPowerUp",view(temp).upgrade.proposals.find(x=>x.key==="apply"));
 f.t=view(f).upgrade.at-1;G.tick(f);if(view(f).upgrade.stage==="refused"){rejected=f;break;}
}
assert.ok(rejected,"l’autorité doit pouvoir refuser la demande");
assert.equal(view(rejected).cap,.8);
const half=view(rejected).upgrade.alternative.next;assert.equal(half.price,340);
let estate=act(rejected,"madridPowerUp",half);estate.t=view(estate).upgrade.alternative.at-1;G.tick(estate);
estate=act(estate,"madridPowerUp",view(estate).upgrade.alternative.next);
assert.equal(view(estate).cap,.8);assert.equal(view(estate).sites.find(x=>x.id==="relief").cap,1.6);
const alt=G.madridCustomQuote(estate,{machine:"pro",asset:"BTC",rigs:210,site:"relief"});
assert.ok(alt.available);assert.equal(alt.place,"Pôle industriel de Guadarrama");


const order=view(s).orders.find(x=>x.key==="sha"), beforeOrder=s.cash;
s=act(s,"madridOrder",order);assert.equal(beforeOrder-s.cash,order.cost);
const ordered=s;
const l=s.mining.fleet[0];assert.equal(l.host,"madridsite");assert.equal(l.paused,true);
assert.equal(G.act(s,{type:"fleetPause",id:l.id})[0],s);assert.equal(view(s).orders.length,0);
s.t=l.at;assert.equal(G.fleetResizeQuote(s,l.id,250).eligible,false);
s=safe(s,{type:"fleetPause",id:l.id});s=safe(s,{type:"fleetPlan",id:l.id,k:"growth"});assert.equal(view(s).lot.paused,false);
for(let i=0;i<96&&!G.preview(s).fleetRemote;i++)G.tick(s);
const live=G.preview(s), row=live.fleetRows.find(x=>x.id===l.id);
assert.ok(live.fleetRemote>0&&live.fleetCosts>0&&row.grid===false);
assert.ok(row.runningCostPerHour>0);
assert.equal(s.hq,anchor.hq);assert.deepEqual(Array.from(s.owned),anchor.owned);assert.deepEqual(Array.from(s.linked),anchor.linked);
let inspected=false, publicRefusal=false;
for(let d=0;d<80&&(!inspected||!publicRefusal);d++){
 const x=newWorld(d*288);x.rivals[5].projectAt=x.t+2400;
 const q=view(x).quotes.find(x=>x.key==="rival");
 const initial=x.rivals[5].cash;
 let n=act(x,"madridTitle",q);
 assert.equal(view(n).state.stage,"seller");assert.equal(n.rivals[5].cash,initial);
 n=advance(n);
 if(view(n).state.stage==="authority"){
  inspected=true;
  const before=n.rivals[5].cash;n=advance(n);
  if(view(n).state.stage==="refused"){publicRefusal=true;assert.match(view(n).state.last,/autorité espagnole/);assert.match(view(n).state.last,/1[0\s]*50 k€ restitués/);assert.ok(n.rivals[5].cash<before+q.price);}
 }
}
assert.ok(inspected&&publicRefusal);
const missing=newWorld(0);missing.rivals[5].projectAt=0;assert.equal(view(missing).quotes.length,1);
const domestic=newWorld(0);domestic.hq="madrid";assert.equal(view(domestic),null);
const ui=vm.runInNewContext(fs.readFileSync("web/atlas/madrid.js","utf8")+"\n({panel:madridPanel,entry:typeof madridMiningEntry==='function'?madridMiningEntry:null,command:madridCommand})",{e:String,money:n=>n+" k€",unit:(n,s)=>n+" "+s,row:(k,v)=>k+v,remain:()=>"1 jour",toast(){},button:(a,l,d)=>`<button data-a="${a}" ${d}>${l}</button>`});
const page=ui.panel({t:0},view(old),true);
assert.match(page,/Corredor del Henares/);assert.match(page,/Plaine de Tolède/);assert.match(page,/14 jours/);
assert.match(page,/l’autorité espagnole/);
assert.match(page,/Prochaine étape/);
assert.match(page,/Comparer les droits d’implantation/);
assert.match(ui.panel({t:yes.t},view(yes)),/Déposer le permis municipal/);
assert.match(ui.panel({t:ready.t},view(ready)),/Choisir le matériel/);
assert.match(ui.panel({t:ready.t},view(ready)),/Licence électrique interne/);
assert.match(ui.panel({t:ready.t},view(ready)),/Toiture solaire pour le hangar/);
assert.match(ui.panel({t:ready.t},view(ready)),/Déposer le dossier d’urbanisme/);
assert.equal(ui.command(view(ready),{kind:"solar",k:"file",quote:view(ready).solar.next.token}).type,"madridSolar");

assert.match(ui.panel({t:ready.t},view(ready)),/La vente à des tiers n’est pas autorisée/);
assert.ok(ui.entry,"Nouveau lot doit proposer un raccourci pour le hangar déjà acquis");
assert.match(ui.entry({t:ready.t},view(ready)),/data-v="mining" data-k="sites"/);
assert.match(ui.entry({t:ready.t},view(ready)),/Madrid/);
assert.equal(ui.entry({t:old.t},view(old)),"");
const noCash={...ready,cash:0};
assert.match(ui.panel({t:noCash.t},view(noCash)),/Trésorerie insuffisante/);
assert.match(ui.panel({t:l.at-1},view(ordered)),/Attendre la livraison/);
const delivered={...view(ordered),lot:{id:l.id,at:l.at,paused:true}};
assert.match(ui.panel({t:l.at},delivered),/Ouvrir la salle pour démarrer/);
assert.match(ui.panel({t:s.t},view(s)),/Parcours terminé/);
const q=view(old).quotes[0];
assert.equal(ui.command(view(old),{kind:"title",k:q.key,quote:q.token}).type,"madridTitle");
assert.equal(ui.command(view(old),{kind:"title",k:q.key,quote:"faux"}),null);
console.log("PASS Madrid : titres souverains et refus, permis, aménagement, câble, lot réel, plafond et participation électrique hors siège.");
