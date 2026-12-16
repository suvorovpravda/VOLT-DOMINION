const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const sources=["history-2025","hubs","region-archive","mining-history","finance-cents","finance-ledger","xch-market","xch-campaign","chia-report","mining","mining-floor","mining-rd","climate-2025","campaign-setup","consulting","line-plans","madrid","gpu-compute","hr-tax","restructuring","capital-recovery","prospect-deals","agenda","sector-transport","competition","energy-crisis","private-links","offshore","offshore-campaign","upstream-fuels","upstream-campaign","lot4-infrastructure","lot7-compute","lot7-mix","lot7-research-mix","lot7-fission-finance","lot7-mutation","lot7-hydrogen","lot7-nuclear","lot7-infrastructure","lot7-infra-finance","forwards","diagnostic","spot-simulator","grid"];
const G=vm.runInNewContext(sources.map(n=>fs.readFileSync(`engine/${n}.js`,"utf8")).join("\n")+"\nGRID", {structuredClone});

const easy=G.configure(G.campaign(),"aix","easy");
easy.debt=G.localLimit(easy)-750;
assert.equal(G.creditDecision(easy).available,750);
assert.equal(G.act(easy,{type:"loan",amount:751})[0],easy);
const [draw]=G.act(easy,{type:"loan",amount:400});
assert.equal(draw.cash-easy.cash,400);
assert.equal(draw.debt-easy.debt,400);
assert.equal(G.creditDecision(draw).available,350);

const draft=G.configure(G.campaign(),"aix","realistic"), file={type:"applyLoan",amount:4500,term:60,use:"asset",docs:["accounts","budget"]};
assert.equal(G.creditDecision(draft).available,0);
assert.equal(G.creditQuote(draft,file).match,true);
assert.equal(G.creditQuote(draft,{...file,docs:["site","cash"]}).match,false);
for(const invalid of [{amount:501.1},{amount:20000},{term:12},{use:"unknown"},{docs:["accounts","accounts"]},{docs:["accounts","secret"]}]){
 const bad={...file,...invalid};assert.equal(G.creditQuote(draft,bad),null);assert.equal(G.act(draft,bad)[0],draft);
}
const tight={...draft,creditLine:34900};
assert.equal(G.act(tight,file)[0],tight);
draft.rep=100;
draft.cash=200000;
const [pending]=G.act(draft,file);
assert.equal(pending.cash,draft.cash-40);
assert.equal(pending.debt,0);
assert.equal(pending.funding.quote.amount,4500);
assert.equal(G.act(pending,file)[0],pending);
for(let i=0;i<576;i++)G.tick(pending);
assert.equal(pending.funding,null);
assert.equal(pending.debt,0);
const outcome=G.creditDecision(pending).last;
assert.equal(outcome.requested,4500);
assert.ok(outcome.reason);
assert.equal(pending.creditLine,outcome.approved?4500:0);
const old={...draft,funding:{kind:"loan",at:1}};
G.tick(old);assert.equal(old.funding,null);assert.equal(G.creditDecision(old).last.requested,15000);
console.log("PASS : tranche réelle, validation montant/durée/pièces, étude indicative, décision et dossiers historiques.");

const isolated=G.configure(G.campaign(),"aix","easy");
const oldSave=JSON.parse(JSON.stringify(isolated));oldSave.cash=-1600;
assert.ok(G.creditDecision(oldSave).available>0,"ancienne sauvegarde pas suspendue avant observation");
G.tick(oldSave);
assert.equal(G.creditDecision(oldSave).status.reason,undefined);
for(let t=0;t<288;t++){oldSave.cash=-1600;G.tick(oldSave);}
assert.equal(G.creditDecision(oldSave).status.reason,"cash");
assert.equal(G.creditDecision(oldSave).available,0);
assert.ok(G.creditDecision(oldSave).authorized>0);
assert.equal(G.act(oldSave,{type:"loan",amount:200})[0],oldSave);
oldSave.cash=14000;
const [repaid]=G.act(oldSave,{type:"repay"});
assert.equal(oldSave.debt-repaid.debt,10000);
assert.equal(G.creditDecision(repaid).available,0);
for(let i=0;i<576;i++){repaid.cash=3500;G.tick(repaid);}
assert.equal(G.creditDecision(repaid).status.reason,undefined);
assert.ok(G.creditDecision(repaid).available>0);
const adverse=G.configure(G.campaign(),"aix","easy");
const adverseAudit=()=>({i:0,at:adverse.t+1,stage:"evidence",chosen:[],confirmed:true});
adverse.bankAudit=adverseAudit();G.tick(adverse);
assert.equal(G.creditDecision(adverse).status.incidents,1);
adverse.bankAudit=adverseAudit();G.tick(adverse);
assert.equal(G.creditDecision(adverse).status.reason,"compliance");
assert.equal(G.creditDecision(adverse).status.reviewAt-adverse.t,7*288);
adverse.bankEvent={type:"credit",at:adverse.t+12};
assert.equal(G.act(adverse,{type:"bankReply",k:"accept"})[0],adverse);
adverse.rep=44;
for(let i=0;i<7*288;i++){adverse.cash=3500;adverse.rep=25;G.tick(adverse);}
assert.equal(G.creditDecision(adverse).status.reason,"compliance");
adverse.rep=70;adverse.bankAudit=null;G.tick(adverse);
assert.equal(G.creditDecision(adverse).status.reason,undefined);
assert.equal(G.creditDecision(adverse).status.incidents,0);
const enhanced={...file,equity:4000,reserve:1500,term:120};
const quote=G.creditQuote(draft,enhanced);
assert.equal(quote.bankroll,5540);
assert.equal(quote.funded,true);
assert.ok(quote.interestCost>=0);
assert.equal(G.creditQuote(draft,{...enhanced,reserve:999}),null);
const thin={...draft,cash:2000};
assert.equal(G.act(thin,enhanced)[0],thin);
const [activeFile]=G.act(draft,enhanced);
assert.equal(draft.cash-activeFile.cash,40);
activeFile.creditWatch={negativeSince:null,confirmed:[],freeze:{reason:"cash",at:activeFile.t,reviewAt:activeFile.t+900}};
assert.equal(G.act({...draft,creditWatch:activeFile.creditWatch},file)[1].includes("suspendus"),true);
for(let i=0;i<576;i++)G.tick(activeFile);
assert.equal(activeFile.creditDecision.approved,false);
assert.equal(activeFile.creditDecision.reason,"Les financements sont suspendus.");
console.log("PASS : apport et réserve contrôlés, liquidité persistante, 2 jugements, accès au remboursement et rétablissement.");
