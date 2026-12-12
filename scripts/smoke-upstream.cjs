"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const F=vm.runInNewContext(fs.readFileSync("engine/upstream-fuels.js","utf8")+"\nUPSTREAM_FUELS");
for(const [kind,atFullRoom] of [["oil",3200],["gas",14400]]){
 let prev={raw:0,product:0}, totalExtract=0,totalShipped=0,totalLoss=0;
 for(let tick=1;tick<=240;tick++){
  const room=tick<100?100000:tick<170?0:2250;
  const n=F.step(kind,prev,room);
  const spec=F.spec(kind);
  assert.equal(n.raw,prev.raw+n.extract-n.treated);
  assert.equal(n.product,prev.product+n.produced-n.shipped);
  assert.equal(n.treated,n.loss+n.produced);
  assert(n.raw>=0&&n.raw<=spec.rawCap&&n.product>=0&&n.product<=spec.productCap);
  assert(n.shipped>=0&&n.shipped<=Math.min(room,spec.haul,prev.product));
  assert(Number.isSafeInteger(n.costCents)&&n.costCents>=0);
  if(tick===3)assert.equal(n.shipped,atFullRoom);
  totalExtract+=n.extract;totalShipped+=n.shipped;totalLoss+=n.loss;prev=n;
 }
 assert.equal(totalExtract,totalShipped+totalLoss+prev.raw+prev.product);
 assert.equal(Array.from({length:4093},(_,t)=>F.incident(491,12,t)).filter(Boolean).length,1);
 console.log(JSON.stringify({kind,ticks:240,firstRefinedMilli:atFullRoom,totalExtract,totalShipped,totalLoss,endingRaw:prev.raw,endingProduct:prev.product,conservation:"pass"}));
}
