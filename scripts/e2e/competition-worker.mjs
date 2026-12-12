import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {createHash,createHmac,randomUUID} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";

const workerURL=process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../../dist/server/index.js",import.meta.url);
const {default:worker}=await import(workerURL);
const sqlite=new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const s=sqlite.prepare(sql);return {
 first:async()=>s.get(...args)??null,run:async()=>s.run(...args),all:async()=>({results:s.all(...args)})};}};},
 async batch(q){sqlite.exec("BEGIN");try{const r=[];for(const f of q)r.push(await f.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const origin="https://offshore-fixture.invalid",env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
let now=1796800000000;Date.now=()=>now;
const nonce=Buffer.alloc(8);nonce.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const otp=createHmac("sha1","12345678901234567890").update(nonce).digest();
const code=String((otp.readUInt32BE(otp.at(-1)&15)&0x7fffffff)%1000000).padStart(6,"0");
const call=(body,cookie,path="/api/play")=>worker.fetch(new Request(origin+path,{
 method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)
}),env);
const setup=await call({pin:"Quartz!9Roche&27",seed:"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",code},null,"/api/setup");
assert.equal(setup.status,200);
const cookie=setup.headers.get("set-cookie").split(";")[0];
const hq=await call({op:"hq",hub:"aix",view:"offshore",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"},cookie);
assert.equal(hq.status,200);assert.equal((await hq.json()).game.hq,"aix");
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
{
 const s=current();s.cash=220000;s.t=101;
 s.owned=[0,1,3];s.linked=[0,1,3];s.plants=[];s.marketOn=false;s.gridRoutes={3:{capacityMW:1,voltage:"standard"}};
 s.bankLedger={start:s.t,opening:s.cash,clipped:false,rows:[]};
 sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
}
const update=(s)=>sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));
const get=async(body={})=>{const r=await call({op:"read",view:"offshore",...body},cookie);return {status:r.status,j:await r.json()};};
const run=async body=>{const {status,j}=await get(body);assert.equal(status,200,JSON.stringify(j));assert.equal(j.ok,true);return j;};
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,JSON.stringify({actual:a,expected:b}));
const cents=x=>Math.round(x*100000);
const quote=async (data)=>{const snapshot=row(),j=await run({op:"lot4Quote",quote:data});assert.deepEqual(row(),snapshot,"Un devis ne doit rien écrire");return j.ui.lot4Quote;};
const supply=(j)=>j.ui.offshore.power.find(x=>x.site==="var");
const maintenance=s=>s.bankLedger.rows.filter(r=>/entretien portuaire et naval/.test(r.label));
const quiet=async()=>{const j=await run();assert.equal(j.game.speed,0);return j;};
const tick=async n=>{
 const before=current().t;
 assert.equal((await run({op:"speed",speed:16})).game.speed,16);
 now+=n*312.5; const j=await run();
 assert.equal(j.game.t,before+n);
 await run({op:"speed",speed:0});
 return quiet();
};
const sim=await run({op:"clockPolicy",policy:"notify"});
const views=async()=>Promise.all(["map","rivals","ops","tenders"].map(view=>run({view})));
const active=async()=>{const r=await run({view:"rivals"});return r.ui.competition;};
const spin=async(t)=>{const s=current();s.t=t-1;update(s);await tick(1);};
const seed=current();seed.clockPolicy="notify";seed.cash=120000;seed.owned=[0,1,3];seed.linked=[0,1,3];seed.plants=[];seed.marketOn=false;
seed.rule="rivals";seed.competition=undefined;update(seed);
await spin(216);
const tender=current().tenderRivalJobs?.[0];assert(tender,"Un rival doit signer l’appel d’offres disponible");
const announced=(await active()).entries.find(x=>x.kind==="marché public"&&x.headline.startsWith("Marché signé"));
assert(announced&&announced.amountCents<0);
assert(!(await run({view:"tenders"})).ui.offers.some(x=>x.id===tender.offer.id));
await spin(tender.at);
const delivered=(await active()).entries.find(x=>x.kind==="marché public"&&x.headline.startsWith("Livraison confirmée"));
assert(delivered&&delivered.amountCents>0);
assert.equal(current().rivals[tender.index].tendersDelivered,1);
console.log(JSON.stringify({tender:{id:tender.offer.id,authority:tender.offer.buyer,claimedAt:216,deliveredAt:tender.at,lockedCents:-announced.amountCents,releasedCents:delivered.amountCents},disappearedFromPlayerOffers:true}));

let beforeIndex, chosen, lease, record, cancelled=0;
for(let d=3;d<=31;d+=4){
 await spin(d*288+72);
 chosen=(await active()).positions.find(q=>q.state==="reserved");
 if(!chosen)continue;
 const blocked=await run({op:"lot4Quote",view:"offshore",quote:{type:"offshoreApply",site:chosen.site,foundation:"floating",units:1}});
 assert.equal(blocked.ui.lot4Quote.ok,false);assert(blocked.ui.lot4Quote.reason.includes(chosen.rivalName));
 const rstate=current();
 record=rstate.competition.positions[chosen.site];
 assert(rstate.competition.journal.find(x=>x.site===chosen.site&&x.amountCents===-record.optionCostCents));
 await spin(record.readyAt);
 lease=(await active()).positions.find(x=>x.site===chosen.site&&x.state==="pilot");
 if(lease){beforeIndex=d;break;}
 assert(current().competition.journal.some(x=>x.site===chosen.site&&x.headline.includes("Option rendue")));
 cancelled++;
}
assert(lease?.powerMW>0,"Le concurrent doit mobiliser le pilote lorsque son dossier et le prix le permettent");
const [map,rivals,ops,tenders]=await views();
assert.deepEqual(map.ui.competition,rivals.ui.competition,"Atlas et Marchés doivent afficher la même lecture concurrentielle");
const quoteWith=rivals.ui.competition.zones[0];
const state=current();
const no=structuredClone(state);no.competition=undefined;update(no);
const noPrice=await run({view:"rivals"}), noOps=await run({view:"ops"});
update(state);
assert(quoteWith.deltaEURPerMWh<0);
close(quoteWith.priceEURPerMWh,Math.round((noPrice.ui.competition.zones[0].priceEURPerMWh+quoteWith.deltaEURPerMWh)*100)/100,.011);
assert.deepEqual(ops.ui.sectorTransport,noOps.ui.sectorTransport,"Le MW du concurrent ne doit jamais être compté dans l’énergie du joueur");
assert(ops.game.output===noOps.game.output);
let offers;
for(let d=beforeIndex+3;d<beforeIndex+15;d++){
 await spin(d*288+72);
 offers=(await active()).offers;
 if(offers.some(x=>x.kind==="partnership")&&offers.some(x=>x.kind==="buyout"))break;
}
assert(offers.some(x=>x.kind==="partnership")&&offers.some(x=>x.kind==="buyout"),JSON.stringify(offers));
const seedUi=current();
const exportFixture=s=>{const gameJson=JSON.stringify(s);return JSON.stringify({format:"volt-campaign-copy/v2",gameJson,bytes:Buffer.byteLength(gameJson),sha256:createHash("sha256").update(gameJson).digest("hex")});};
if(process.env.VD_COMPETITION_FIXTURE)writeFileSync(process.env.VD_COMPETITION_FIXTURE,exportFixture(seedUi));
const settle=async (terms,type="action")=>run({view:"rivals",op:type,action:terms});
const q=offers.find(x=>x.kind==="partnership");
const request={type:"competitionAccept",id:q.id,quote:q.token,requestRef:randomUUID()};
const pre=current(),offer=pre.competition.offers.find(x=>x.id===q.id);
const receipt=(await settle(request)).marketReceipt, after=current(), saved=row();
assert.equal(receipt.status,"completed");assert.equal(receipt.amountCents,-q.amountCents);
assert.equal(cents(after.cash-pre.cash),-q.amountCents);
assert.equal(cents(after.rivals[offer.i].cash-pre.rivals[offer.i].cash),q.amountCents-offer.payoutCents);
assert.equal(after.competition.pacts[0].escrowCents,offer.payoutCents);
assert.deepEqual((await settle(request)).marketReceipt,receipt);assert.deepEqual(row(),saved);
const duplicate=await get({view:"rivals",op:"action",action:{...request,id:q.id+1}});assert.equal(duplicate.status,409);assert.deepEqual(row(),saved);
const book=after.competition.pacts[0];await spin(book.due);
assert.equal(current().competition.pacts.length,0);
const payout=current().bankLedger.rows.find(x=>x.label==="Échéance · partenariat concurrent");
assert(payout);assert.equal(cents(payout.amount),offer.payoutCents);
const settled=row();await active();assert.deepEqual(row(),settled);
update(seedUi);const buy=offers.find(x=>x.kind==="buyout"), payBuy={type:"competitionAccept",id:buy.id,quote:buy.token,requestRef:randomUUID()};
const r2=(await settle(payBuy)).marketReceipt;assert.equal(r2.status,"completed");assert.equal(r2.amountCents,-buy.amountCents);
const b=current(), gained=Object.keys(b.competition.rights)[0];assert(gained);assert.equal(b.competition.positions[gained],undefined);
assert.deepEqual((await settle(payBuy)).marketReceipt,r2);
const entry=seedUi.competition.offers.find(x=>x.id===buy.id);
const normal=(await run({view:"offshore"})).ui.offshore.sites.find(s=>s.id===gained);
const unlocked=await run({op:"lot4Quote",view:"offshore",quote:{type:"offshoreApply",site:gained,foundation:normal.foundations[0],units:1}});
assert(unlocked.ui.lot4Quote.ok);
assert(!current().offshoreProjects?.[gained],"Le rachat de droit ne crée pas de parc joueur");
assert.equal(sqlite.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log(JSON.stringify({optionsAnnulees:cancelled,option:{site:chosen.site,rival:chosen.rivalName,day:beforeIndex,amountCents:record.optionCostCents},lease,pilotCostCents:record.pilotCostCents,hubBefore:noPrice.ui.competition.zones[0].priceEURPerMWh,hubAfter:quoteWith.priceEURPerMWh,hubDelta:quoteWith.deltaEURPerMWh,local:rivals.ui.competition.zones[lease.site==='var'?3:1],partnership:{amountCents:q.amountCents,payoutCents:cents(payout.amount)},buyout:{amountCents:buy.amountCents,site:gained},noPublicChange:true,idempotence:true,sqlite:'ok'}));
sqlite.close();
