const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const files=["history-2025","hubs","region-archive","mining-history","finance-cents","finance-ledger","xch-market","xch-campaign","chia-report","mining","mining-floor","mining-rd","climate-2025","campaign-setup","consulting","line-plans","madrid","gpu-compute","hr-tax","restructuring","capital-recovery","prospect-deals","agenda","sector-transport","competition","energy-crisis","private-links","offshore","offshore-campaign","upstream-fuels","upstream-campaign","lot4-infrastructure","lot7-compute","lot7-mix","lot7-research-mix","lot7-fission-finance","lot7-mutation","lot7-hydrogen","lot7-nuclear","lot7-infrastructure","lot7-infra-finance","forwards","diagnostic","spot-simulator","grid"];
const G=vm.runInNewContext(files.map(n=>fs.readFileSync("engine/"+n+".js","utf8")).join("\n")+"\n;GRID", {structuredClone});
function world(){
 const s=G.configure(G.campaign(),"aix","easy");s.rule="rivals";s.cash=10000;
 s.mission={k:"storage",z:0,at:288,target:19,hours:24,award:470,bond:55,value:0,need:0,critical:0};
 return s;
}
const publicView=s=>G.publicTenders(s), q=(s,k)=>publicView(s).active?.routes.find(x=>x.key===k);
function buy(s,key){
 const own=q(s,key);assert.ok(own?.eligible);
 assert.equal(G.act(s,{type:"tenderRoute",k:key,quote:"stale"})[0],s);
 const n=G.act(s,{type:"tenderRoute",k:key,quote:own.token})[0];
 assert.ok(Math.abs(n.cash-s.cash+own.cost)<1e-7);
 assert.equal(n.mission.at,s.mission.at);
 assert.equal(G.act(n,{type:"tenderRoute",k:key,quote:own.token})[0],n);
 return n;
}
function tick(s,t){while(s.t<t)G.tick(s);return s;}
const base=world();
assert.deepEqual(Array.from(publicView(base).active.routes,x=>x.key),["public","rival","mandate"]);
assert.ok(!q(base,"mandate").eligible);
const plant=publicView(base).active.investment;
assert.equal(plant.z,0);assert.ok(plant.canBuild&&plant.hours>24&&!plant.fits);
const n=buy(base,"public"), active=n.mission.route;
tick(n,active.startAt);assert.equal(active.used,undefined);assert.equal(n.mission.value,0);
tick(n,active.startAt+12);assert.ok(Math.abs(active.used-active.maxMW)<1e-8);
assert.ok((n.batteryBalances??{})[1234]===undefined);
tick(n,n.mission.at);assert.equal(n.mission,null);assert.equal(n.missionDone,1);
assert.equal(publicView(n).journal[0].volume,19);
const privateCase=buy(world(),"rival");
tick(privateCase,privateCase.mission.route.startAt+24);
assert.ok(privateCase.mission.route.used>0&&privateCase.mission.route.used<=privateCase.mission.route.volume);
const late=world();late.t=late.mission.at-50;
assert.ok(q(late,"public").partial&&q(late,"public").beforeDeadline<1);
let success=false, failure=false;
for(let seed=1;seed<=60&&(!success||!failure);seed++){
 let m=world();m.geoSeed=seed;m.offshore=true;const offer=q(m,"mandate");m=buy(m,"mandate");
 assert.ok(offer.risk>0&&offer.fine>0&&offer.supplement>0&&offer.aux>0);
 tick(m,m.mission.route.startAt);
 if(!m.mission){
  failure=true;const j=publicView(m).journal[0];assert.equal(j.status,"Mandat sanctionné");assert.equal(j.net,-55-offer.cost-offer.fine);assert.equal(publicView(m).auxBalance,0);
 }else{
  success=true;tick(m,m.mission.at);const j=publicView(m).journal[0];
  assert.equal(j.status,"Livré");assert.equal(j.net,470+offer.supplement-offer.cost);assert.equal(publicView(m).auxBalance,offer.aux);
 }
}
assert.ok(success&&failure);
const newSale=world();delete newSale.mission;
newSale.missionOffers=[{k:"storage",z:0,id:73,hours:24,target:19,award:470,bond:55,until:1000}];
const forthcoming=publicView(newSale).offers[0];assert.ok(forthcoming.hours>=48);
const signed=G.act(newSale,{type:"tender",id:73})[0];
assert.equal(signed.mission.at,newSale.t+forthcoming.hours*12);
console.log("Réserve : trois devis serveur, capacité finie, échéance existante inchangée, construction indicative, gain et sanction vérifiés.");
