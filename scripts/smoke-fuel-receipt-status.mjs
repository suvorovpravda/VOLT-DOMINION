import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {tmpdir} from "node:os";
import {createHmac} from "node:crypto";
const baseline=process.env.VD_FUEL_BASELINE==="1";
const checkout=process.env.VD_FUEL_CHECKOUT?pathToFileURL(resolve(process.env.VD_FUEL_CHECKOUT)+"/"):new URL("../",import.meta.url);
const bundle=new URL("dist/server/index.js",checkout);
const worker=(await import(bundle)).default;
const dir=mkdtempSync(join(tmpdir(),"vd-recu-"));
const sqlite=new DatabaseSync(join(dir,"sandbox.sqlite"));
sqlite.exec(readFileSync(new URL("drizzle/0000_player.sql",checkout),"utf8"));
process.on("exit",()=>{sqlite.close();rmSync(dir,{recursive:true,force:true});});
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
const play=x=>call("/api/play",{view:"fuels",...x},token);
const loaded=await play({op:"hq",hub:"aix",level:"easy",business:"producer"});
assert.equal(loaded.status,200,loaded.text);
const row=()=>sqlite.prepare("SELECT game,rev FROM mw_player WHERE id=1").get();
const mutate=f=>{const s=JSON.parse(row().game);f(s);sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));};
const act=a=>play({op:"action",action:a});

const state=()=>JSON.parse(row().game);
const vm=await import("node:vm");
const src=readFileSync(bundle,"utf8");
const GRID=vm.runInNewContext(src.slice(0,src.indexOf("const HTML="))+";GRID",{structuredClone});
const activate=async(type,options)=>{const r=await act({type,...options});assert.equal(r.status,200,r.text);assert.equal(r.j.rejected,false,r.text.slice(-600));return r.j;};
const depot=()=>GRID.fuelChainDepot(state(),0,"oil");
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" != "+b);
await activate("gasRent",{k:"oilDepot",z:0});
const id=depot().id;
const getOrder=async input=>{const r=await play(input);assert.equal(r.status,200,r.text);assert.ok(r.j.order,r.text);return r.j.order;};
const before=state().cash;
const quote=await getOrder({op:"gasMarketIssue",id,amount:350});eq(state().cash,before);assert.equal(quote.fuel,"oil");assert.equal(quote.unit,"barils");
const purchase=await getOrder({op:"gasMarketConfirm",id:quote.id});assert.equal(purchase.status,"completed",JSON.stringify(purchase));eq(state().cash,before-quote.cost);
const status=async id=>(await call("/api/gas-market/status",{id},token)).j;
const pendingPurchase=await status(quote.id);
const shipment=depot().incoming[0];assert.equal(depot().stock,0);assert.equal(shipment.amount,350);
const cashAfter=state().cash;
await getOrder({op:"gasMarketConfirm",id:quote.id});eq(state().cash,cashAfter);assert.equal(depot().incoming.length,1);
mutate(s=>{for(let i=0;i<59;i++) GRID.tick(s);});
assert.equal(depot().stock,0);
mutate(s=>GRID.tick(s));
assert.equal(depot().stock,350);assert.equal(depot().incoming.length,0);
mutate(s=>{s.marketOn=false;s.plants=[{id:75,k:"oil",z:0,on:false,readyAt:0,wear:0,repairUntil:0,fuelChain:true}];});
const cold=await act({type:"toggle",id:75});assert.equal(cold.j.rejected,true);
await activate("gasPlantFeed",{id:75});
mutate(s=>{s.t=s.plants[0].fuelFeedAt;});
await activate("toggle",{id:75});
const preview=GRID.preview(state()), burned=preview.physicalFuelUse[id];assert.ok(preview.powers[75]>0);assert.ok(burned>0);assert.equal(preview.oilReserveUse,0);
mutate(s=>GRID.tick(s));eq(depot().stock,350-burned);
const preSale=state().cash, preStock=depot().stock;
const offer=await getOrder({op:"gasSaleIssue",id,amount:120});assert.equal(offer.fuel,"oil");assert.equal(offer.unit,"barils");eq(state().cash,preSale);
const sell=await getOrder({op:"gasMarketConfirm",id:offer.id});assert.equal(sell.status,"completed",JSON.stringify(sell));eq(depot().stock,preStock-120);assert.ok(state().cash<preSale);
const pendingSale=await status(offer.id);
const sale=state().fuelDispatches[0];assert.equal(sale.amount,120);assert.equal(sale.ref,offer.id);
const afterSell=state().cash;
await getOrder({op:"gasMarketConfirm",id:offer.id});eq(state().cash,afterSell);eq(depot().stock,preStock-120);
mutate(s=>{for(let i=0;i<59;i++) GRID.tick(s);});
assert.equal(state().bankLedger.rows.filter(x=>x.ref===offer.id&&x.amount>0).length,0);
mutate(s=>{GRID.tick(s);GRID.tick(s);});
const paid=state().bankLedger.rows.filter(x=>x.ref===offer.id&&x.amount>0);
assert.equal(paid.length,1);eq(paid[0].amount,sale.proceeds);
assert.equal(state().fuelDispatches.length,0);
console.log(JSON.stringify({test:"PASS Worker pétrole/fioul",achatBarils:350,coutAchatEUR:quote.cost*1000,delaiAchatH:quote.hours,centraleMW:preview.powers[75],consommationBarilsEn5min:burned,venteBarils:120,fretVenteEUR:offer.cost*1000,encaissementEUR:sale.proceeds*1000,delaiVenteH:offer.hours}));
// Render the exact UI's direct depot receipt opening against the real Worker after settlement.
const html=readFileSync(new URL("web/atlas/gas-infrastructure.js",checkout),"utf8");
let modalHTML="",warning="";
const client=vm.createContext({
 document:{addEventListener(){}}, e:String, row:(a,b)=>"<div>"+a+": "+b+"</div>", button:(_a,b)=>"<button>"+b+"</button>",
 unit:(n,u)=>n+" "+u, caseMoment:n=>"t="+n, modal:v=>{modalHTML=v}, toast:v=>{warning=v},
 api:async(url,body)=>{const r=await call(url,body,token);assert.equal(r.status,200);return r.j;},
 read:async()=>{}, $:()=>null, show:()=>{}, tab:"fuels",
 voltBeginDialogIntent:()=>({}),voltDialogSameSession:()=>true,voltDialogIsCurrent:()=>true,voltUseDialogIntent:(_intent,render)=>render()
});
vm.runInContext(html+";this.resolve=gasResolveReceipt;this.panel=gasMarketPanel;",client);
await client.resolve(offer.id);
if(baseline){
 assert.match(modalHTML,/Recette brute prévue à la livraison/);assert.doesNotMatch(modalHTML,/Encaissement enregistré/);
 await client.resolve(quote.id);assert.match(modalHTML,/Arrivage prévu/);assert.doesNotMatch(modalHTML,/Réception enregistrée/);
 console.log("V181 : achat et vente termines affichés prévus dans Dépôts.");
 process.exit(0);
}
assert.equal(warning,"");assert.match(modalHTML,/Recette brute encaissée/);
assert.match(modalHTML,/Encaissement enregistré/);
await client.resolve(quote.id);
assert.match(modalHTML,/Réception enregistrée/);
assert.deepEqual(pendingPurchase.fulfillment,{state:"pending"});
assert.deepEqual(pendingSale.fulfillment,{state:"pending"});
mutate(s=>{s.fuelAgendaDone=[];s.bankLedger.rows=s.bankLedger.rows.filter(x=>x.ref!==offer.id);});
await client.resolve(quote.id);
assert.match(modalHTML,/Réception non confirmée/);assert.doesNotMatch(modalHTML,/Réception enregistrée/);
await client.resolve(offer.id);
assert.match(modalHTML,/Encaissement non confirmé/);assert.doesNotMatch(modalHTML,/Encaissement enregistré|Recette brute prévue/);
console.log("PASS état du reçu : attente / réception et encaissement attestés / historique tronqué.");
