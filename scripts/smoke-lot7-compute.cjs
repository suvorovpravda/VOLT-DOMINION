const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../engine/lot7-compute.js'),'utf8')+'\nCOMPUTE7');
const state={},events=[];
let balance=130000;
const post=(amount,meta)=>{balance+=amount;events.push({amount,...meta});};
const make=(id,over={})=>({id,sectorId:0,powerKW:12,bandwidthMbps:200,storageGB:2000,busy:false,...over});
const ctx={tick:0,pqDeadlineTick:6,cashCents:balance,
 racks:[make(1),make(2),make(3),make(4,{busy:true}),make(5,{sectorId:2}),make(6,{bandwidthMbps:70})],
 links:[{sectorId:0,heatKW:3.6,curtailmentKW:7,heatCapacityKW:10,curtailmentCapacityKW:10}]};
const job=(rackId,over={})=>({kind:'start',rackId,lot:'hpc',link:'heat',durationTicks:12,...over});
assert.equal(C.quote(state,ctx,job(4)).ok,false);
assert.equal(C.quote(state,ctx,job(5)).ok,false);
assert.equal(C.quote(state,ctx,job(6)).ok,false);
assert.equal(C.quote(state,ctx,job(1,{link:'none'})).ok,false);
assert.equal(C.quote(state,ctx,job(1,{durationTicks:11})).ok,false);
assert.equal(state.compute7,undefined);
const up={kind:'upgrade',rackId:2};
assert.equal(C.act(state,ctx,up,'up',post).costCents,120000);ctx.cashCents=balance;
assert.equal(C.act(state,ctx,up,'up',post).replayed,true);
assert.equal(C.act(state,ctx,{...up,rackId:3},'new-up',post).ok,false);
assert.equal(balance,10000);
assert.equal(C.act(state,ctx,job(1),'heat',post).ok,true);
assert.equal(C.act(state,ctx,job(2,{lot:'zk',link:'curtailment'}),'zk',post).pqDegraded,false);
assert.equal(C.act(state,ctx,job(3,{lot:'depin',link:'curtailment'}),'render',post).pqDegraded,true);
assert.equal(C.rackBusy(state,2),true);
assert.equal(C.act(state,ctx,job(2),'other',post).ok,false);
const frozen=JSON.stringify(state);
const plan=C.plan(state,ctx);
assert.equal(JSON.stringify(state),frozen);
assert.equal(JSON.stringify(plan.map(p=>p.powerKW)),JSON.stringify([5,4,3]));
assert.equal(plan.find(p=>p.id==='render').bandwidthMbps,150);
assert.equal(plan.find(p=>p.id==='render').storageGB,750);
for(ctx.tick=0;ctx.tick<=12;ctx.tick++){
 const alloc=[{id:'heat',powerKW:ctx.tick===0?0:999},{id:'zk',powerKW:999},{id:'render',powerKW:999}];
 if(ctx.tick===5)ctx.links[0].curtailmentKW=0;
 if(ctx.tick===6)ctx.links[0].curtailmentKW=7;
 const rows=C.settle(state,ctx,alloc,post);
 assert.equal(C.settle(state,ctx,alloc,post).length,0);
 const h=rows.find(x=>x.id==='heat');
 if(h){assert.ok(h.heatKW<=0.72*h.powerKW+1e-9);assert.equal(h.heatKW,ctx.tick===0?0:3.6);}
 if(ctx.tick===0)assert.equal(h.rewardCents,0);
 if(ctx.tick===5)assert.equal(rows.find(x=>x.id==='render').mintedMicrotokens,0);
}
const v=C.view(state,ctx);
assert.equal(v.tokens.zk,132000); // 11 supplied full ticks, upgrade prevents degradation
assert.equal(v.tokens.depin,77400); // 5 half-power ticks then 6 at half-power and 60% performance
assert.equal(v.lots[0].rewardCents,1591); // 5 full + 6 at 60%, rounded only cumulatively
assert.equal(v.lots[0].penaltyCents,374);
assert.equal(v.lots[0].closedTick,12);
assert.equal(v.lots[0].status,'shortfall');
assert.equal(C.rackBusy(state,2),false);
assert.equal(events.filter(x=>x.kind==='compute7-sla').length,1);
assert.equal(balance,11217);
assert.equal(C.act(JSON.parse(JSON.stringify(state)),ctx,job(1),'heat',post).replayed,true);
console.log('Lot 7 · Calcul : SLA sur livraison, PQ payée/idempotente, capacité commune, chaleur mesurée et jetons virtuels entiers.');
