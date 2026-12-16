const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const scripts=["history-2025","hubs","region-archive","mining-history","finance-cents","finance-ledger","xch-market","xch-campaign","chia-report","mining","mining-floor","mining-rd","climate-2025","campaign-setup","consulting","line-plans","madrid","gpu-compute","hr-tax","restructuring","capital-recovery","prospect-deals","agenda","sector-transport","competition","energy-crisis","private-links","offshore","offshore-campaign","upstream-fuels","upstream-campaign","lot4-infrastructure","lot7-compute","lot7-mix","lot7-research-mix","lot7-fission-finance","lot7-mutation","lot7-hydrogen","lot7-nuclear","lot7-infrastructure","lot7-infra-finance","forwards","diagnostic","spot-simulator","grid"];
const G=vm.runInNewContext(scripts.map(n=>fs.readFileSync("engine/"+n+".js","utf8")).join("\n")+"\n;GRID");
const worker=fs.readFileSync("worker/service.js","utf8");
const allowed=vm.runInNewContext(worker.slice(worker.indexOf("function allowedAction("),worker.indexOf("async function play("))+";allowedAction",{rnd:()=>new Uint8Array([128,0,0,0])});
function sample(legacy){const s=G.configure(G.campaign(),"aix","easy");const id=99;s.plants.push({id,k:"solar",z:0,wear:0,on:false,readyAt:360,repairUntil:0,wireAt:null});if(!legacy)s.projects.push({seq:24,asset:id,k:"solar",z:0,at:360,stage:"build",deposit:0,reward:0,funded:0});s.mining.wallet=100;s.mining.sideWallet.BTC=.0005;return s;}
function action(id,k){return allowed({type:"projectExpress",id,k,roll:0});}
for(const legacy of [false,true]){
 const id=legacy?-99:24;
 for(const k of ["cash","crypto","broker"]){
  const s=sample(legacy),q=G.publicProjects(s).projects.find(p=>p.seq===id),a=action(id,k);
  assert.equal(a.roll,.5);
  const [n,msg]=G.act(s,a);
  assert.notEqual(n,s,msg);
  assert.equal(n.plants.at(-1).readyAt,360-(k==="broker"?q.expressOffer.brokerSaving:q.expressOffer.saving));
  if(!legacy)assert.equal(n.projects[0].at,n.plants.at(-1).readyAt);
  assert.equal(n.cash,s.cash-(k==="broker"?q.expressOffer.broker:k==="cash"?q.expressOffer.fee:0));
  if(k==="crypto"){assert.ok(Math.abs(n.mining.wallet+n.mining.sideWallet.BTC-100.0005+q.expressOffer.crypto)<1e-10);assert.equal(q.expressOffer.cryptoValue,Math.ceil(q.expressOffer.fee*1.6));}
  const view=G.publicProjects(n).projects.find(p=>p.seq===id);
  assert.equal(view.expressOffer,null);
  assert.equal(view.expressHistory.build.from,360);
  assert.equal(view.expressHistory.build.to,n.plants.at(-1).readyAt);
  assert.equal(view.expressHistory.build.method,k);
  const reload=JSON.parse(JSON.stringify(n));
  assert.equal(G.publicProjects(reload).projects.find(p=>p.seq===id).expressHistory.build.to,view.expressHistory.build.to);
  assert.equal(G.act(n,a)[0],n);
 }
 const s=sample(legacy),q=G.publicProjects(s).projects.find(p=>p.seq===id),a=action(id,"broker");
 const [failed,msg]=G.act(s,{...a,roll:.1});
 assert.match(msg,/aucun créneau/);
 assert.equal(failed.cash,s.cash-q.expressOffer.broker);
 assert.equal(failed.plants.at(-1).readyAt,360);
 assert.equal(G.publicProjects(failed).projects.find(p=>p.seq===id).expressHistory.build.status,"failed");
 assert.equal(G.act(failed,a)[0],failed);
}
const s=sample(false);
assert.equal(G.act(s,action(-99,"cash"))[0],s,"Normal dossiers must not be bypassed by the synthetic ID");
assert.equal(G.act(s,action(-42,"cash"))[0],s,"An unknown asset must not be accepted");
assert.equal(action(0,"cash"),null);
assert.equal(action(-1.5,"cash"),null);
assert.equal(action(-99,"other"),null);
const poor=sample(true);poor.cash=0;poor.mining.wallet=0;poor.mining.sideWallet={};
for(const k of ["cash","crypto","broker"])assert.equal(G.act(poor,action(-99,k))[0],poor);
console.log("Priority slots: cash, crypto, broker, historical sites, timing, payment and privacy checks passed");
