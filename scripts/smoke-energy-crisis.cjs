"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const files=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>m[1]);
const {G,C}=vm.runInNewContext(files.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\n({G:GRID,C:ENERGY_CRISIS})",{structuredClone});
const s=G.fresh(), start=s.t;
const before=G.preview(s), no=structuredClone(s);
const [st,msg]=G.act(s,{type:"crisisStart",k:"reference",quote:"ec1:start:"+s.t});
assert.notEqual(st,s,msg);
assert.equal(s.energyCrisis,undefined);
assert.equal(G.act(st,{type:"crisisStart",k:"reference",quote:"ec1:start:"+s.t})[0],st);
const same=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,JSON.stringify({a,b}));
let count=0, maxPrice=-Infinity, maxGas=-Infinity, capped=0, normalCapped=0, additionalCapped=0;
const phases=new Set();
for(let i=0;i<31*288;i++){
 const p=G.preview(st);
 if(p.crisis.active){
  const without=G.preview({...st,energyCrisis:null});
  same(p.prices.gas-without.prices.gas,p.crisis.gasDeltaEURPerMWhThermal);
  same(p.marginal-without.marginal,p.crisis.gasDeltaEURPerMWhThermal/.41);
  same(p.powerPrice-without.powerPrice,p.crisis.spotDeltaEURPerMWh);
  assert(p.exchange<without.exchange);
  assert(p.imported+p.spot<=p.exchange+1e-7);
  for(const sector of p.sectorTransport){
   const {injectionPowerMW,servedPowerMW,netExportPowerMW,curtailedPowerMW,capacityPowerMW}=sector;
   same(injectionPowerMW-servedPowerMW,netExportPowerMW+curtailedPowerMW);
   if(capacityPowerMW!==null)assert(Math.abs(netExportPowerMW)<=capacityPowerMW+1e-8);
  }
  const full=p.imported>=p.exchange-1e-7, normalFull=without.imported>=without.exchange-1e-7;
  if(full)capped++;if(normalFull)normalCapped++;if(full&&!normalFull)additionalCapped++;
  phases.add(p.crisis.phase);
  count++;maxGas=Math.max(maxGas,p.prices.gas);maxPrice=Math.max(maxPrice,p.powerPrice);
 }
 G.tick(st);
}
assert.equal(st.t,start+8928);
assert.equal(count,8064);
assert.ok(additionalCapped>0);
assert.deepEqual([...phases],["Montée","Pic","Reflux"]);
assert.ok(maxGas>=200&&maxPrice>400);
assert.equal(G.preview(st).crisis.active,false);
assert.equal(G.preview(no).powerPrice,before.powerPrice);
assert.equal(C.curve({startTick:0,profile:"reference"},300*12).phase,"Reflux");
console.log(JSON.stringify({ticks:st.t-start,activeTicks:count,maxGas,maxPrice,importCapTicks:capped,baselineImportCapTicks:normalCapped,newCapTicks:additionalCapped,phases:[...phases]}));
