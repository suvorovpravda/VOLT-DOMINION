const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({});
vm.runInContext(["history-2025","hubs","region-archive","mining-history","finance-cents","finance-ledger","xch-market","xch-campaign","chia-report","mining","mining-floor","mining-rd","climate-2025","campaign-setup","consulting","line-plans","madrid","gpu-compute","hr-tax","restructuring","capital-recovery","prospect-deals","agenda","sector-transport","competition","energy-crisis","private-links","offshore","offshore-campaign","upstream-fuels","upstream-campaign","lot4-infrastructure","lot7-compute","lot7-mix","lot7-research-mix","lot7-fission-finance","lot7-mutation","lot7-hydrogen","lot7-nuclear","lot7-infrastructure","lot7-infra-finance","forwards","diagnostic","spot-simulator","grid"].map(f=>fs.readFileSync("engine/"+f+".js","utf8")).join("\n")+"\nthis.G=GRID;this.options=typeof mineProfileOptions==='function'?mineProfileOptions:null;",ctx);
a.equal(typeof ctx.options,"function");
const s=ctx.G.fresh();
s.mining.buildings=[{id:2,z:0,kind:"hall",stage:"ready",end:null}];
const lot={id:1,asset:"BTC",host:"local",site:0,source:"grid",building:2,machine:"pro",rigs:4,cooling:"water",profile:"normal",plan:"growth",settle:"store",paused:true,started:true,at:0,wireAt:0,end:null,review:5000,days:14,deal:"buy"};
s.mining.fleet=[lot];
const change=x=>ctx.G.act(x,{type:"fleetProfile",k:"overclock",id:1})[0];
a.ok(ctx.options(s,lot).find(x=>x.key==="overclock").allowed);
const n=change(s);a.notEqual(n,s);a.equal(n.mining.fleet[0].profile,"overclock");a.equal(n.mining.fleet[0].paused,true);a.equal(n.cash,s.cash);
for(const delta of [{paused:false},{cooling:"air"},{host:"sla"},{wireAt:null}]){const x={...s,mining:{...s.mining,fleet:[{...lot,...delta}]}};a.equal(change(x),x);}
a.ok(ctx.options(s,lot).find(x=>x.key==="overclock").reserveMW>ctx.options(s,lot).find(x=>x.key==="normal").reserveMW);
console.log("PASS : profils réels côté serveur, surcadence compatible seulement, démarrage manuel.");
