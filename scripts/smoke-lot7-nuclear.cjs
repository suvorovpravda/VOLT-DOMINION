"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const N=vm.runInNewContext(fs.readFileSync("engine/lot7-nuclear.js","utf8")+"\nNUCLEAR_ADV");
const stepHours=1/12;
function preview(a,tick,override={}){return N.preview(a,{tick,stepHours,available:true,maxMW:N.specs[a.model].cap,temperatureC:20,flowFactor:.9,...override});}
function same(a,b){assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);}
for(const model of ["smr","base_tranche"]){
 let a={id:1,k:"nuclear",model};
 const spec=N.specs[model];assert.ok(spec.cap>=100&&spec.cost>=100000&&spec.buildDays>=365);
 const empty=preview(a,0);assert.equal(empty.status,"fuel-empty");assert.equal(empty.offeredMW,0);
 const quote=N.contractQuote(a,{tick:0});
 assert.ok(quote.ok);assert.ok(Number.isSafeInteger(quote.costCents)&&quote.costCents>0);
 assert.equal(N.commitReload(a,{tick:0,token:"tampered"}).ok,false);
 assert.equal(N.commitReload(a,{tick:12,token:quote.token}).ok,false);
 const reserve=N.commitReload(a,{tick:1,token:quote.token});assert.ok(reserve.ok);
 assert.equal(reserve.next.reload.deliveryMWh,quote.deliveryMWh);
 a.nuclearAdvanced=reserve.next;assert.equal(N.commitReload(a,{tick:1,token:quote.token}).ok,false);
 const work=preview(a,quote.readyAt-1);assert.equal(work.status,"reload");assert.equal(work.offeredMW,0);
 let tick=reserve.next.reload.readyAt;
 let initial=preview(a,tick);assert.equal(initial.fuelMWh,quote.deliveryMWh);
 assert.ok(initial.offeredMW>0);same(initial.offeredMW,spec.rampMWPerHour*stepHours);
 a.nuclearAdvanced=N.advance(a,initial,initial.offeredMW/2);
 same(a.nuclearAdvanced.fuelMWh,quote.deliveryMWh-initial.offeredMW/2*stepHours);
 assert.equal(a.nuclearAdvanced.reload,null);
 const alreadyMetered=a.nuclearAdvanced.fuelMWh;
 same(N.advance(a,initial,initial.offeredMW/2).fuelMWh,alreadyMetered);
 same(N.advance({...a,id:2},initial,initial.offeredMW/2).fuelMWh,alreadyMetered);
 assert.equal(N.contractQuote(a,{tick}).ok,false,"cannot take another delivery against a full tranche");
 let generated=0,thermalSafety=0;
 for(let i=0;i<3500;i++){
  const plan=preview(a,++tick), measured=plan.offeredMW;
  same(plan.fuelUsedMWh,measured*stepHours);
  assert.ok(plan.offeredMW>=0&&plan.offeredMW<=spec.cap);
  assert.ok(plan.offeredMW-plan.previousMW<=spec.rampMWPerHour*stepHours+1e-8);
  if(plan.fuelMWh>0&&measured>0)generated+=measured*stepHours;
  a.nuclearAdvanced=N.advance(a,plan,measured);
  assert.ok(a.nuclearAdvanced.fuelMWh>=0);
 }
 same(quote.deliveryMWh-initial.offeredMW/2*stepHours,generated+a.nuclearAdvanced.fuelMWh);
 assert.ok(generated>1000);
 // Prepaid but fully synthetic healthy credit to isolate normal ramp from fuel cutoff.
 a.nuclearAdvanced={...a.nuclearAdvanced, fuelMWh:10000, lastMW:spec.cap};
 const set=N.setting(a,{targetPct:25});assert.ok(set.ok);a.nuclearAdvanced=set.next;
 assert.ok(!N.setting(a,{targetPct:25}).ok);assert.ok(!N.setting(a,{targetPct:101}).ok);
 const down=preview(a,++tick);
 same(down.offeredMW,spec.cap-spec.rampMWPerHour*stepHours);
 const warm=preview(a,tick,{temperatureC:34,flowFactor:.55});
 assert.ok(warm.offeredMW<down.offeredMW);assert.equal(warm.emergency,false);
 const dry=preview(a,tick,{temperatureC:44,flowFactor:.1});
 assert.equal(dry.offeredMW,0);assert.equal(dry.emergency,true);
 a.nuclearAdvanced=N.advance(a,dry,0);
 assert.ok(a.nuclearAdvanced.emergencyUntil>tick);
 assert.equal(preview(a,tick+1).status,"safety-hold");
 assert.equal(preview(a,a.nuclearAdvanced.emergencyUntil).emergency,false);
 assert.equal(preview(a,tick,{flowFactor:NaN}).offeredMW,0);
 console.log(JSON.stringify({model,nominalMW:spec.cap,buildDays:spec.days,capexEUR:spec.cost*1000,variableEURPerMWh:spec.variableEURPerMWh,reloadHours:spec.reloadHours,generatedMWh:generated}));
}
assert.equal(N.preview({id:2,k:"nuclear",model:""},{tick:0}),null);
assert.equal(N.preview({id:3,k:"nuclear",model:"smr",statePilot:true},{tick:0}),null);
console.log("PASS : calendrier du crédit combustible fictif, rejeu, tranche fixe, conservation, rampe et sûreté météo.");
