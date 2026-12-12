import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHmac} from "node:crypto";
const {default:worker}=await import(process.env.VD_WORKER??new URL("../dist/server/index.js",import.meta.url));
const restarting=false;
const dir=restarting?null:mkdtempSync(join(tmpdir(),"vd-mining-power-"));
const database=restarting?process.argv[3]:join(dir,"sandbox.sqlite");
const sqlite=new DatabaseSync(database);
if(!restarting){sqlite.exec(readFileSync(new URL("../drizzle/0000_player.sql",import.meta.url),"utf8"));
 process.on("exit",()=>{sqlite.close();rmSync(dir,{recursive:true,force:true});});}
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const result=[];for(const x of fns)result.push(await x.run());sqlite.exec("COMMIT");return result;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
let ms=1796800000000;Date.now=()=>ms;
const origin="https://test.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", pin="Quartz!9Roche&27";
function otp(key="12345678901234567890"){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(ms/30000)));const h=createHmac("sha1",key).update(b).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");}
async function call(path,body,cookie,src=origin){const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=src;}if(cookie)headers.Cookie=cookie;const r=await worker.fetch(new Request(origin+path,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const text=await r.text();return {status:r.status,text,j:r.headers.get("content-type").startsWith("application/json")?JSON.parse(text):null,headers:r.headers};}
const setup=await call("/api/setup",{pin,code:otp(),seed});
assert.equal(setup.status,200,setup.text);
const token=setup.headers.get("set-cookie").split(";")[0];
const play=x=>call("/api/play",{view:"mining",...x},token);
const loaded=await play({op:"hq",hub:"aix",level:"easy",business:"producer"});
assert.equal(loaded.status,200,loaded.text);
const row=()=>sqlite.prepare("SELECT game,rev FROM mw_player WHERE id=1").get();
const mutate=f=>{const s=JSON.parse(row().game);f(s);sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));};
const act=a=>play({op:"action",action:a});

const state=()=>JSON.parse(row().game);
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<=eps, a+" != "+b);
const record=[];
const req=async x=>{const r=await play(x);assert.equal(r.status,200,r.text);assert.equal(r.j.ok,true,r.text);assert.notEqual(r.j.rejected,true,r.text.slice(0,900));return r.j;};
const action=action=>req({op:"action",action});
const advance=async n=>{
 const before=state().t;
 const fast=await req({op:"speed",speed:16});
 assert.equal(fast.game.speed,16,fast.msg);
 while(n){
  const steps=Math.min(n,16);n-=steps;ms+=steps*312.5;await req({op:"read"});
 }
 await req({op:"speed",speed:0});
 return state().t-before;
};
const checkpoint=async phase=>{
 const before=row(),j=await req({op:"read"}),s=state(),u=j.ui.workshop,f=u.chia.farm,l=u.fleet[0], xch=u.portfolio.assets.find(x=>x.id==="XCH");
 assert.deepEqual(row(),before,"Le read à l’arrêt ne doit pas persister un tick");
 const result={phase,t:s.t,rev:before.rev,heure:j.game.clock,cashEUR:s.cash*1000,
  energy:{outputMW:j.game.output,demandMW:j.game.demand,shortageMW:j.game.shortage,exchangeMW:s.exchange,site:u.powerContracts[0]&&{available:u.powerContracts[0].available,shortageMW:u.powerContracts[0].priorityShortageMW},summary:j.game.pulse??null},
  chia:f&&{plots:f.plots,target:f.target,progressH:f.progress,kw:f.kw,energyKWh:f.energyKWh,pendingXCH:f.pendingXCH,xch:f.xch,reason:f.why,bottleneck:f.bottleneck,importEUR:f.gridImportEUR??0,price:u.chia.price,wallet:xch?.balance,status:f.plotJob?.status},
  asic:l&&{state:l.state,host:l.host,rigs:l.rigs,at:l.at,mw:l.mw,hash:l.hash,unitsPerHour:l.unitsPerHour,unitValuePerHour:l.valuePerHour,costPerHour:l.runningCostPerHour,wallet:s.mining.sideWallet.BTC??0,fleetEnergyMWh:s.mining.fleetEnergy,fleetFiatK:s.mining.fleetFiat,obs:l.observedFinance??null}};
 record.push(result); console.log(JSON.stringify(result)); return result;
};
const buy=async purchase=>{const a=(await req({op:"hardwareIssue",purchase})).order;assert.equal(a.status,"issued",JSON.stringify(a));const b=(await req({op:"hardwareConfirm",id:a.id})).order;assert.notEqual(b.status,"refused",JSON.stringify(b));console.log("ORDER "+JSON.stringify({type:purchase.type,preview:a,receipt:b}));return b;};
console.log("VERSION "+(await call("/api/version")).text);
await req({op:"clockPolicy",policy:"notify"});
await checkpoint("J1 en pause, siège neuf");
await buy({type:"chiaOrder",k:"one",site:0,settle:"store"});
await buy({type:"fleetOrder",asset:"BTC",machine:"pro",rigs:50,host:"sla",term:"medium",plan:"growth",deal:"buy",settle:"store"});
const b=await checkpoint("deux commandes signées");
assert.equal(b.chia.plots,0);assert.equal(b.asic.wallet,0);
assert.equal(await advance(60),60);const pow=await checkpoint("5 h après achat");
assert.equal(pow.chia.plots,b.chia.plots);assert.equal(pow.chia.kw,0);
await action({type:"market"});
const onPlants=state().plants.filter(p=>p.on).map(p=>p.id);
for(const id of onPlants)await action({type:"toggle",id});
const cut=await checkpoint("coupure d’exercice : spot fermé et production arrêtée");
assert.equal(cut.chia.kw,0);
const mapDuringCut=(await req({op:"read",view:"map"})).ui;
if(process.env.BASELINE!=="1"){
 const marker=mapDuringCut.mapAssets.find(x=>x.kind==="chia");
 assert.deepEqual({ready:marker.ready,loadMW:marker.loadMW,reason:marker.reason},{ready:"off",loadMW:0,reason:"network-first"});
}
const capParams={z:0,authority:"region",mode:"manual",kw:1};
const cap=(await req({op:"minePowerQuote",quote:capParams})).ui.minePowerQuote;
const beforeRefusal=row();
const refuse=await act({type:"minePowerSign",...capParams,quote:cap.token});
assert.ok(refuse.j.rejected);
assert.deepEqual(row(),beforeRefusal);
console.log("REFUS_REGION "+JSON.stringify({tick:state().t,shortageMW:cut.energy.shortageMW,kw:cap.kw,monthlyCents:cap.monthlyCents,reason:refuse.j.msg}));

assert.equal(await advance(24),24);const stop=await checkpoint("2 h de coupure");
close(stop.chia.energyKWh,cut.chia.energyKWh);close(stop.chia.progressH,cut.chia.progressH);
assert.equal(stop.chia.plots,cut.chia.plots);
await action({type:"market"});
for(const id of onPlants)await action({type:"toggle",id});
await action({type:"upgrade"});
const work=await checkpoint("spot et parc rétablis, renforcement commandé");
const due=state().mining.fleet[0].at;
assert.equal(await advance(Math.max(12,due-state().t+1)),Math.max(12,due-stop.t+1));
const delivered=await checkpoint("lot ASIC livré, non démarré");
await action({type:"fleetPause",id:state().mining.fleet[0].id});
const on=await checkpoint("lot ASIC lancé");
const gridDeadline=state().exchangeReady;
const remaining=gridDeadline-state().t+1;
assert.equal(await advance(remaining),remaining);
const restart=await checkpoint("renforcement mis en service");
assert.equal(restart.energy.exchangeMW,50);assert.ok(restart.chia.kw>0);
assert.equal(await advance(288),288);
const end=await checkpoint("24 h après renforcement");
assert.ok(end.asic.wallet>on.asic.wallet);assert.ok(end.chia.xch>0);close(end.chia.xch,end.chia.wallet);
assert.ok(end.chia.energyKWh>stop.chia.energyKWh);
const pack=(await req({op:"read",view:"fuels"})).ui.energyCashTrace;
assert.ok(Math.abs(pack.cash.delta)<1e-7);
console.log("RECONCILIATION "+JSON.stringify({tick:pack.at,step:pack.stepMinutes,electricity:pack.electricity,loads:pack.loads,cash:pack.cash}));
const model3D=(await call("/api/aix-parc",undefined,token)).j;
console.log("AIX3D "+JSON.stringify(model3D).slice(0,3800));


assert.equal(pack.at,949);
assert.equal(end.chia.kw,.062);
const map=(await req({op:"read",view:"map"})).ui;
const markers=map.mapAssets.filter(x=>x.kind==="chia");
const before=process.env.BASELINE==="1";
console.log("CHIA_B1 "+JSON.stringify({tick:pack.at,chiaW:end.chia.kw*1000,plotCount:end.chia.plots,cumulativeImportEUR:end.chia.importEUR,
  gridMiningMW:pack.loads.miningGrid.power,chiaLoad:pack.loads.miningChia??null,chiaSpot:pack.spotUsage.miningChia??null,
  otherSpotMW:pack.spotUsage.other.power,totalSpotMW:pack.electricity.importSpot.power,spotTariff:pack.electricity.importSpot.rate,
  markers, cashDeltaEUR:pack.cash.delta,fuelDeltaEUR:pack.cash.fuelDelta}));
if(before){
 assert.equal(pack.loads.miningGrid.power,0);
 assert.equal(pack.spotUsage.other.power,.000062);
 assert.equal(markers.length,0);
}else{
 const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,actual+" != "+expected);
 close(pack.loads.miningGrid.power,.000062);
 close(pack.loads.miningChia.power,.000062);
 close(pack.spotUsage.miningChia.power,.000062);
 close(pack.spotUsage.miningChia.amountEUR,.0007729333333333334);
 close(pack.spotUsage.other.power,0);
 close(Object.values(pack.spotUsage).reduce((sum,x)=>sum+x.energy,0),pack.electricity.importSpot.energy);
 close(pack.cash.fuelDelta,0);
 const farm=(await req({op:"read",view:"mining"})).ui.workshop.chia.farm;
 assert.deepEqual(markers,[{id:farm.id,kind:"chia",k:"chia",z:farm.site,title:"Ferme Chia #"+farm.id,out:0,loadMW:.000062,ready:"on",reason:null}]);
}
