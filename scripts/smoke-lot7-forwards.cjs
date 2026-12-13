const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const F=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../engine/forwards.js'),'utf8')+'\nFORWARDS');
const fixture=()=>({
 s:{physical:{storage:8}},rows:[],balance:1000000, tick:0, marks:{electricityBuy:7000,electricitySell:6000,gas:4000},
 capacities:{electricityBuy:2000,electricitySell:2000,gasBuy:2000},
 ctx(){return {tick:this.tick,cashCents:this.balance,prices:this.marks,capacityKW:this.capacities};},
 post(amount,meta){this.balance+=amount;this.rows.push({...meta,amount});}
});
const order={product:'electricity',side:'buy',powerMW:1,delayDays:1,durationDays:1};
const buy=fixture(), b=(...args)=>buy.post(...args);
assert.equal(F.quote(buy.s,buy.ctx(),order).fixedPriceCents,7100);
assert.equal(buy.s.forwards,undefined);
assert.equal(F.open(buy.s,{...buy.ctx(),cashCents:47999},order,'low',b).ok,false);
assert.equal(buy.s.forwards,undefined);
const start=F.open(buy.s,buy.ctx(),order,'buy',b);
assert.equal(start.marginCents,51120);
assert.equal(buy.balance,948880);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,powerMW:1.001}).ok,false);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,delayDays:2,powerMW:2}).ok,true);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,side:'sell',powerMW:2}).ok,true);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,product:'gas'}).fixedPriceCents,4100);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,product:'gas',side:'sell'}).ok,false);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,delayDays:0}).ok,false);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,durationDays:31}).ok,false);
assert.equal(F.quote(buy.s,buy.ctx(),{...order,powerMW:0.0001}).ok,false);
assert.equal(F.open(buy.s,buy.ctx(),{...order,powerMW:2},'buy',b).ok,false);
buy.s=JSON.parse(JSON.stringify(buy.s)); // durable replay after serialization
assert.equal(F.open(buy.s,buy.ctx(),order,'buy',b).replayed,true);
buy.tick=287; F.tick(buy.s,buy.ctx(),b); assert.equal(buy.rows.length,1);
buy.tick=288; buy.marks.electricityBuy=8300;
F.tick(buy.s,buy.ctx(),b); F.tick(buy.s,buy.ctx(),b);
assert.equal(buy.rows.length,2); assert.equal(buy.rows[1].amount,100);
buy.tick=289;
const mtm=F.closeQuote(buy.s,buy.ctx(),'buy');
assert.equal(mtm.remainingTicks,287); assert.equal(mtm.settlementCents,28700);
assert.equal(F.close(buy.s,buy.ctx(),'buy','close',b).cashDeltaCents,79820);
assert.equal(buy.balance,1028800);
buy.s=JSON.parse(JSON.stringify(buy.s)); buy.tick=20000;
assert.equal(F.close(buy.s,buy.ctx(),'buy','close',b).replayed,true);
assert.equal(F.close(buy.s,buy.ctx(),'buy','different',b).ok,false);
assert.equal(F.open(buy.s,buy.ctx(),order,'buy',b).replayed,true);
F.tick(buy.s,buy.ctx(),b);
assert.equal(buy.rows.length,4);
assert.deepEqual(buy.s.physical,{storage:8});

const sell=fixture(),p=(...args)=>sell.post(...args);
const qs=F.open(sell.s,sell.ctx(),{...order,side:'sell',powerMW:0.001},'tiny',p);
assert.equal(qs.fixedPriceCents,5900);
sell.marks.electricitySell=6002;
for(sell.tick=288;sell.tick<=576;sell.tick++)F.tick(sell.s,sell.ctx(),p);
assert.equal(sell.balance,999998); // -102 cents/MWh * 0.024 MWh, not 0 from tick rounding
assert.equal(sell.rows.filter(x=>x.kind==='forward-release').length,1);
assert.equal(F.view(sell.s,sell.ctx()).contracts[0].status,'expired');
assert.equal(F.view(sell.s,sell.ctx()).contracts[0].closedTick,576);
assert.equal(F.view(sell.s,sell.ctx()).marginBlockedCents,0);

const gas=fixture(),g=(...args)=>gas.post(...args);
const qg=F.open(gas.s,gas.ctx(),{...order,product:'gas',powerMW:0.001},'gas',g);
assert.equal(qg.marginCents,48);
gas.marks.gas=4200;
for(gas.tick=288;gas.tick<290;gas.tick++)F.tick(gas.s,gas.ctx(),g);
assert.equal(F.close(gas.s,gas.ctx(),'gas','gas-close',g).settlementCents,2);
assert.equal(gas.balance,1000002);

const disjoint=fixture(),d=(...args)=>disjoint.post(...args);
for(const delayDays of [1,2])assert.equal(F.open(disjoint.s,disjoint.ctx(),{...order,delayDays},'d'+delayDays,d).ok,true);
assert.equal(F.quote(disjoint.s,disjoint.ctx(),{...order,durationDays:2}).ok,true); // overlapping disjoint intervals must not double count
disjoint.tick=289;
assert.throws(()=>F.tick(disjoint.s,disjoint.ctx(),d),/manquant/);
assert.equal(disjoint.rows.length,2);
console.log('Lot 7 · Forwards : achats et vente signés, marge/MTM/échéance en cents, capacité chevauchante, rejeu durable.');
