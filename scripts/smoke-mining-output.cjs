const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const G=vm.runInNewContext(["history-2025.js","hubs.js","region-archive.js","mining-history.js","finance-cents.js","finance-ledger.js","xch-market.js","xch-campaign.js","chia-report.js","mining.js","mining-floor.js","mining-rd.js","climate-2025.js","campaign-setup.js","consulting.js","line-plans.js","madrid.js","gpu-compute.js","hr-tax.js","restructuring.js","capital-recovery.js","prospect-deals.js","agenda.js","sector-transport.js","competition.js","energy-crisis.js","private-links.js","offshore.js","offshore-campaign.js","upstream-fuels.js","upstream-campaign.js","lot4-infrastructure.js","lot7-compute.js","lot7-mix.js","lot7-research-mix.js","lot7-fission-finance.js","lot7-mutation.js","lot7-hydrogen.js","lot7-nuclear.js","lot7-infrastructure.js","lot7-infra-finance.js","forwards.js","diagnostic.js","spot-simulator.js","grid.js"].map(n=>fs.readFileSync("engine/"+n,"utf8")).join("\n")+"\n;GRID");
let s=G.fresh();const spec={type:"fleetOrder",asset:"BTC",machine:"pro",rigs:50,host:"sla",term:"medium",plan:"growth",deal:"buy",settle:"store"};
for(let i=0;i<3;i++){const [n,m]=G.act(s,spec);assert.notEqual(s,n,m);s=n;}
s.t=1500;for(const l of s.mining.fleet.slice(0,2))l.paused=false;
for(let i=0;i<24&&G.preview(s).fleetRows.filter(x=>x.mw>0).length<2;i++)s.t+=12;
const p=G.preview(s),a=p.fleetRows[0],idle=p.fleetRows[2];
assert.ok(a.unitsPerHour>0&&a.valuePerHour>0&&a.runningCostPerHour>0&&a.mw>0,"live outputs are per lot");
assert.equal(idle.unitsPerHour,0);assert.equal(idle.valuePerHour,0);assert.equal(idle.cashPerHour,0);
assert.equal(a.cashPerHour,0,"stored rewards are not credited as cash");
s.mining.fleet[0].settle="sell";assert.ok(G.preview(s).fleetRows[0].cashPerHour>0);
const {rackDraw}=vm.runInNewContext(fs.readFileSync('web/atlas/mining-room.js','utf8')+'\n;({rackDraw});',{e:String,unit:(v,k)=>v+' '+k,button:(a,t)=>'<button>'+t+'</button>',row:(a,t)=>a+': '+t,card:(h,c)=>h+c});
const screen=rackDraw({t:s.t},{buildings:[],fleet:p.fleetRows.map(x=>({...x,host:"sla",asset:"ORV",rigs:50,machine:"pro",settle:"store"})),hosts:[{id:"sla",label:"Datacenter Test"}],machines:[{id:"pro",label:"ASIC"}],cooling:[]});
assert.match(screen,/Projet minage 1/);assert.match(screen,/Projet minage 3/);assert.match(screen,/Datacenter Test/);assert.match(screen,/Production de crypto/);
console.log('PASS : trois projets hébergés sans hangar, débits et euros distincts, arrêt et conservation');
