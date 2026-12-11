const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const source=fs.readFileSync("worker/service.js","utf8");
const bits=source.slice(source.indexOf("const SHIFT_TICK="),source.indexOf("function summary("));
const {step,shift}=vm.runInNewContext(bits+"\n({step:clockStep,shift:startShift})",{
 GRID:{tick(s){s.t++;if(s.trigger===s.t)s.safeFlag={heading:"Alerte critique"};}},
 mineLogText:v=>v,
});
const old={speed:16,clock_at:0,lease_until:7000};
const state=(fields={})=>({t:0,cash:1000,log:[],...fields});
const asRow=x=>({speed:x.speed,clock_at:x.at,lease_until:x.lease});
const normal=step(old,state({autoContinue:true}),27000);
assert.equal(normal.s.t,22);
assert.equal(normal.s.shift.at,7000);
assert.equal(normal.speed,0);
const hours=state({shift:{...shift(state(),0,6)},autoContinue:true});
const active=step({speed:0,clock_at:0,lease_until:0},hours,1000000);
assert.equal(active.s.t,10);assert.equal(active.s.shift.hours,6);
const hidden={speed:16,clock_at:0,lease_until:95000},bg=state({backgroundLease:true,autoContinue:true});
let elapsed=step(hidden,bg,95000);
assert.equal(elapsed.speed,16);assert.equal(elapsed.pending,176);assert.equal(bg.t,128);assert.equal(bg.shift,undefined);
elapsed=step(asRow(elapsed),bg,111000);
assert.equal(elapsed.pending,48);assert.equal(bg.t,256);assert.equal(elapsed.speed,16);
elapsed=step(asRow(elapsed),bg,111000);
assert.equal(elapsed.pending,0);assert.equal(bg.t,304);assert.equal(elapsed.speed,0);
assert.equal(bg.autoContinue,false);assert.equal(bg.shift,undefined);
const returning=state({backgroundLease:true,autoContinue:true});
const ret=step(hidden,returning,40000);
assert.equal(ret.speed,16);assert.equal(ret.pending,0);assert.equal(returning.t,128);
assert.equal(returning.shift,undefined);
const cut=step(hidden,state({backgroundLease:true,autoContinue:true,trigger:5}),80000);
assert.equal(cut.speed,0);assert.equal(cut.lease,0);assert.equal(cut.s.t,5);assert.equal(cut.pending,0);assert.equal(cut.s.backgroundLease,undefined);
console.log("PASS : ×16 sans perte au rattrapage, reprise visible possible, protection critique et veille volontaire intactes.");
