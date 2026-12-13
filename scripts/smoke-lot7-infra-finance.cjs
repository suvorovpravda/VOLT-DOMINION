const assert=require("node:assert/strict");
const F=require("../engine/lot7-infra-finance.js");
const current=365*288*10;
const hubs=[{greenMWh:6,otherMWh:4},null,{greenMWh:2,otherMWh:2},{greenMWh:-1,otherMWh:NaN}];
assert.deepEqual(F.h2Stock(hubs),{greenMWh:8,otherMWh:6,kg:420});
assert.equal((F.h2Stock(hubs).kg+60)*2.3,1104); // legacy 60 kg added outside helper exactly once
assert.deepEqual(F.h2Stock({2:{greenMWh:30,otherMWh:10}}),{greenMWh:30,otherMWh:10,kg:1200});
const projects=[
 {id:1,kind:"electrolyser",z:0,status:"online",paidCents:900000001,capitalizedCents:800000000,onlineAt:0},
 {id:2,kind:"cavern",z:1,status:"build",paidCents:300000000,readyAt:current-10},
 {id:3,kind:"reconverter",z:2,status:"commissioned",paidCents:460000000,commissionedAt:current},
 {id:4,kind:"nuclear",z:0,status:"online",paidCents:1000000000,onlineAt:0},
 {id:5,kind:"reconverter",z:1,status:"cancelled",paidCents:460000000},
 {id:6,kind:"electrolyser",z:3,status:"commissioned",paidCents:300000000},
 {id:7,kind:"cavern",z:3,status:"denied",paidCents:130000000}
];
const snapshot=JSON.stringify({projects,hubs});
const v=F.assets([...projects,projects[0]],current,z=>["Aix","Estuaire","Rhône","Luberon"][z]);
assert.deepEqual(v.fixedLines.map(x=>[x.kind,x.grossEUR,x.netEUR]),[["lot7-electrolyser",8000000,4000000],["lot7-reconverter",4600000,4600000]]);
assert.equal(v.workLines.length,1);assert.equal(v.workLines[0].amountEUR,3000000);
assert.match(v.unpriced[0],/Luberon/);assert.equal(v.unpriced.length,1);
assert.equal(F.assets(projects,3*current).fixedLines[0].netEUR,0);
assert.equal(F.assets([{...projects[2],commissionedAt:current+1}],current).workLines[0].amountEUR,4600000);
assert.equal(JSON.stringify({projects,hubs}),snapshot);
console.log("Lot 7 H₂ · 420 kg PCI sans doublon · VNC/coût en cours exacts · nucléaire distinct · lecture pure");
