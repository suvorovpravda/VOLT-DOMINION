const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const ctx=vm.createContext({structuredClone});
const G=vm.runInContext(["history-2025.js","hubs.js","region-archive.js","mining-history.js","finance-cents.js","finance-ledger.js","xch-market.js","xch-campaign.js","chia-report.js","mining.js","mining-floor.js","mining-rd.js","climate-2025.js","campaign-setup.js","consulting.js","line-plans.js","madrid.js","gpu-compute.js","hr-tax.js","restructuring.js","capital-recovery.js","prospect-deals.js","agenda.js","sector-transport.js","competition.js","energy-crisis.js","private-links.js","offshore.js","offshore-campaign.js","upstream-fuels.js","upstream-campaign.js","lot4-infrastructure.js","lot7-compute.js","lot7-mix.js","lot7-research-mix.js","lot7-fission-finance.js","lot7-mutation.js","lot7-hydrogen.js","lot7-nuclear.js","lot7-infrastructure.js","lot7-infra-finance.js","forwards.js","diagnostic.js","spot-simulator.js","grid.js"].map(n=>fs.readFileSync("engine/"+n,"utf8")).join("\n")+"\n;GRID",ctx);
const archive=vm.runInContext("ARCHIVE",ctx), epsilon=1e-8;
const act=(s,type)=>{const [state,msg]=G.act(s,{type});assert.notEqual(s,state,msg);return state;};
let s=G.fresh();s.plants.forEach(p=>p.on=false);s.exchange=40;
const base=G.preview(s);
s=act(s,"exercise");const fallen=G.preview(s);
assert.ok(fallen.exchange<base.exchange);
assert.equal(fallen.client.critical.unserved,0);
assert.ok(fallen.client.industry.unserved>0);
assert.ok(Math.abs(fallen.client.critical.served+fallen.client.domestic.served+fallen.client.industry.served-fallen.served)<epsilon);
s=act(s,"flex");const flex=G.preview(s);
assert.ok(flex.flexMW>0&&flex.flexCost>0);
assert.ok(flex.shortage<fallen.shortage);
assert.equal(flex.mineMW,0);
s.flexTicks=G.FLEX_MAX_TICKS;assert.equal(G.preview(s).flexMW,0);
const beforePrice=s.cash;s=act(s,"intervene");assert.equal(s.incident.at-s.t,36);assert.ok(Math.abs(s.cash-beforePrice+G.INTERVENTION)<epsilon);
for(let i=0;i<36;i++)G.tick(s);assert.equal(s.incident,null);assert.ok(s.log.some(x=>x.msg.includes("Interconnexion rétablie")));
let hedge=G.fresh();hedge.plants.forEach(p=>p.on=false);
const priceHour=Math.floor(archive.spot.indexOf(Math.max(...archive.spot))/4);
hedge.archiveOffset=priceHour-8;
const noCover=G.preview(hedge);assert.ok(noCover.importPrice>84);
hedge=act(hedge,"hedge");const cover=G.preview(hedge);
assert.ok(cover.fixedMW>0&&cover.fixedMW<=18);
assert.equal(cover.served,noCover.served);assert.ok(cover.fuel<noCover.fuel);
const low=G.forScenario("negative");hedge.archiveOffset=low-8;
const cheap=G.preview(hedge);assert.equal(cheap.fixedMW,0);
let t=G.fresh();t=act(t,"exercise");t=act(t,"flex");t=act(t,"hedge");t.mining.racks.push({at:0});t.mining.mode="market";
for(let i=0;i<20*288;i++){
 const p=G.preview(t);assert.ok(Math.abs(p.output+p.imported+p.discharged-p.served-p.spot-p.charged-p.mineMW-p.h2MW)<epsilon,"energy balance at "+t.t);
 assert.ok(p.imported<=p.exchange+epsilon);
 assert.ok(finite(p.client.critical.unserved)&&p.client.critical.unserved<=p.shortage+epsilon);
 if(p.shortage>.001)assert.equal(p.mineMW,0);
 G.tick(t);
}
function finite(x){return Number.isFinite(x);}
assert.ok(t.log.some(x=>x.msg.includes("accord d’achat"))||t.hedge==null);
console.log("PASS : priorité, délestage volontaire, réparation, option de prix avec spot bon marché, crédit et équilibre électrique pendant 20 jours.");
