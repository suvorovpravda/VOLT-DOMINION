"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const read=p=>fs.readFileSync(p,"utf8");
const client=read("web/client.js"),desk=read("web/atlas/pc-desk.js");
const actualViews=vm.runInNewContext("("+client.match(/^const views=(.+);$/m)[1]+")");
const actualParts=vm.runInNewContext("("+desk.split("const pcParts=")[1].split(";")[0]+")");
const moves=[], inspect=[];
const ctx={views:actualViews, pcParts:actualParts,pcDirectory:null,$:()=>null,snapshot:{game:{hq:"aix",t:40}},active:true,tab:"",
 pcGo:v=>moves.push(v),pcGoPart:(v,p)=>moves.push(v+"/"+p),workspaceInspect:(k,id)=>inspect.push([k,id]),workspaceCloseInspector:()=>false};
const nav=vm.runInNewContext(read("web/atlas/workspace-nav.js")+"\n;({workspacePoles,workspaceChoose,workspaceRouteFor,workspaceMetric,workspaceKeyboard})",ctx);
const matrix={
 "network/atlas":"map/europe map/france map/local offshore",
 "network/flows":"ops connections arena/market",
 "network/stocks":"fuels/depot fuels/h2 fuels/trace fuels/materials upstream",
 "assets/production":"plant",
 "assets/mining":"mining/fleet mining/configure mining/sites mining/wallet mining/networks mining/chia mining/compute mining/room",
 "assets/catalogue":"mining/market",
 "projects/sites":"projects/files projects/opportunities projects/mining projects/municipal",
 "projects/contracts":"tenders powerdesk",
 "finance/cash":"market/statement overview market/overview market/property market/people",
 "finance/loans":"market/rescue market/credit market/collateral market/providers market/inbox market/compliance advisory",
 "finance/markets":"fuels/spot rivals carbon cryptomarket xchmarket arena/intelligence marketref",
 "system/saves":"archive/saves",
 "system/journal":"log archive/records mining/history",
 "system/guide":"guide wiki sources"};
const checked=new Set;
for(const [path,entries] of Object.entries(matrix))for(const route of entries.split(" ")){
 const [v,p]=route.split("/");
 const {pole,section,entry}=nav.workspaceRouteFor(v,p);
 assert.equal(pole.id+"/"+section[0],path,route);
 assert.ok(entry,route+" must have an entry");
 checked.add(route);
}
for(const v of Object.keys(actualViews)){
 assert.ok(nav.workspaceRouteFor(v).entry,v);
 for(const [p] of actualParts[v]??[])assert.ok(checked.has(v+"/"+p),v+"/"+p);
}
nav.workspaceChoose("projects","hq");assert.equal(moves.pop(),"market/property");
assert.equal(nav.workspaceRouteFor("market","property").pole.id,"finance");
assert.equal(nav.workspacePoles.length,5);
assert.ok(nav.workspacePoles.every(p=>p.tabs.length===3));
for(const [legacy,pole] of Object.entries({enterprise:"finance",network:"network",energy:"finance",assets:"assets",records:"system"}))assert.equal(nav.workspaceRouteFor("overview",null,legacy).pole.id,pole);
for(const [key,target] of Object.entries({cash:"market/statement",reserved:"projects/files",credit:"market/credit",due:"market/statement"})){
 nav.workspaceMetric(key);assert.equal(moves.pop(),target);
}
ctx.snapshot.game.commandBar={nextDue:{kind:"loan",id:42,at:100}};
nav.workspaceMetric("due");
assert.equal(moves.pop(),"market/credit");assert.deepEqual(inspect.pop(),["loan",42]);
ctx.snapshot.game.commandBar.nextDue.at=2100;
nav.workspaceMetric("due");assert.equal(moves.pop(),"market/statement");assert.deepEqual(inspect,[]);
assert.equal(nav.workspaceKeyboard({altKey:true,code:"Digit5",preventDefault(){}}),true);
assert.equal(moves.pop(),"archive/saves");
console.log("PASS : postes de travail, sous-routes, anciens services, cinq pôles et liens financiers.");
