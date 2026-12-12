"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const inputs=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>m[1]);
const G=vm.runInNewContext(inputs.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\nGRID",{structuredClone});
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" ≠ "+b);
const setup=()=>{
 const s=G.fresh();s.owned=[0,1];s.linked=[0,1];s.gridRoutes={1:{voltage:"high",capacityMW:1}};
 s.supplyHome=true;s.marketOn=false;s.cash=1e6;s.t=100;s.flex=false;s.storageMode="charge";
 s.plants=[{id:401,k:"nuclear",z:1,on:true,readyAt:0,wear:0,repairUntil:0},
  {id:402,k:"battery",z:0,on:true,readyAt:0,wear:0,repairUntil:0}];
 s.batteryBalances={402:0};
 s.fuels.h2Mode="surplus";s.fuels.h2Plants=[{at:0,on:true,wireAt:0,z:0,fuelFeedAt:0,fuelDepotId:19}];
 s.fuelInfrastructure=[{id:19,key:"h2Depot",kind:"leased",z:0,stock:0,capacity:1000,on:true,at:0,leaseEnd:9000,incoming:[]}];
 return s;
};
function cable(s,sourceKey,targetKey,capacityMW){
 const a={type:"privateLinkBuild",sourceKey,targetKey,capacityMW},q=G.privateLinkQuote(s,a);
 assert(q.ok,q.reason);const [n]=G.act(s,{...a,quote:q.token});assert.notEqual(n,s);return n;
}
let s=setup(), n=cable(s,"plant:401","battery:402",.5);
n=cable(n,"plant:401","h2:1",.8);n.t=n.privateLinks.at(-1).readyAt;
const plain=structuredClone(n);delete plain.privateLinks;const before=G.preview(plain),after=G.preview(n);
assert(before.shortage>0);close(before.shortage,after.shortage);assert.deepEqual(before.client,after.client);
assert.equal(after.privateLinks[0].sentMW,.5);assert.equal(after.privateLinks[1].sentMW,.8);
const battery=after.privateLinks[0],h2=after.privateLinks[1];
close(after.batteryBalances[402]-before.batteryBalances[402],battery.receivedMWh*after.batteries[0].eta);
close(after.physicalFuelAdd[19],h2.receivedMWh/.054);
close(after.output-before.output,battery.sentMW+h2.sentMW);
close(before.curtailed-after.curtailed,battery.sentMW+h2.sentMW);
G.tick(n);close(n.fuelInfrastructure[0].stock,h2.receivedMWh/.054);
assert(n.batteryBalances[402]>0);
console.log(JSON.stringify({batterySentMW:battery.sentMW,batteryReceivedMW:battery.receivedMW,batteryStoredMWh:n.batteryBalances[402],h2SentMW:h2.sentMW,h2ReceivedMW:h2.receivedMW,hydrogenKg:n.fuelInfrastructure[0].stock,publicShortageMW:before.shortage}));
s=setup();s.plants.shift();s.storageMode="charge";
s.fuelInfrastructure.push({id:20,key:"depot",kind:"leased",z:1,stock:2,capacity:1000,on:true,at:0,leaseEnd:9000,incoming:[]},
 {id:21,key:"group",z:1,power:1.25,on:true,at:0,feedAt:0});
n=cable(s,"group:21","battery:402",.5);n.t=n.privateLinks[0].readyAt;
const no=structuredClone(n);delete no.privateLinks;
const ref=G.preview(no), fed=G.preview(n), k=fed.privateLinks[0];
close(ref.shortage,fed.shortage);close(fed.output-ref.output,k.sentMW);assert(fed.em>ref.em);close(fed.em-ref.em,fed.direct-ref.direct);
assert.equal(k.sentMW,.5);assert(fed.physicalFuelUse[20]>0);
close(fed.physicalFuelUse[20],k.sentMWh/.41);
G.tick(n);close(n.fuelInfrastructure.find(x=>x.id===20).stock,2-fed.physicalFuelUse[20]);
console.log(JSON.stringify({groupSentMW:k.sentMW,groupBurnMWhPCI:fed.physicalFuelUse[20],groupBatteryMWh:n.batteryBalances[402]}));
