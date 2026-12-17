// J1-Carburant — terminal fioul : location → achat de barils → réception → vente → encaissement.
// Banc local, campagne jetable (DB fichier temporaire), worker bundlé dist/server/index.js.
// Parcours attendus (docs/PLAN-SUITE.md §2.3) :
//  A · Location & cotation : gasRent (loyer 90, immédiat, bail 30 jours simulés) ; double location refusée ;
//      devis achat 350 barils idempotent (aucun débit) ; volume > capacité refusé ; vente sans stock refusée.
//  B · Gardes : gasFill/gasSell/gasRenew/gasExtend directs → 409 exacts « devis et reçu » ;
//      référence inconnue → missing ; confirmation hors vue « fuels » → 400 ;
//      après les gardes : aucun débit, aucune commande fantôme ni complétée.
//  C · Achat : confirmation → débit exact au relevé plein (ref unique, montant = total du devis),
//      livraison programmée, fulfillment pending ; réponse perdue après commit → rejeu idempotent
//      (aucun double débit, aucune livraison dupliquée) ; relectures sans écriture.
//  D · Réception : horloge avancée → stock 350 barils, incoming vide, fulfillment received ;
//      relecture après réception sans écriture.
//  E · Vente & encaissement : devis vente (recette > fret) → confirmation (fret débité une fois,
//      stock expédié 350−120, fulfillment pending) → horloge avancée → recette exacte unique au relevé,
//      fulfillment settled, expédition réglée ; reçu lisible dans la vue fuels ;
//      torture : rejeu de confirmation après règlement → pas de double encaissement.
// SHA du banc et preuves : docs/SUIVI-J1-CARBURANT.md. Usage : node scripts/e2e/j1-carburant.mjs
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createHmac} from "node:crypto";
import os from "node:os";
import path from "node:path";
let worker=(await import("../../dist/server/index.js")).default;
const origin="https://test.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",pin="Quartz!9Roche&27";
const clock={ms:1796800000000};
Date.now=()=>clock.ms;
function otp(key="12345678901234567890"){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(clock.ms/30000)));const h=createHmac("sha1",key).update(b).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");}
const tmp=mkdtempSync(path.join(os.tmpdir(),"volt-j1-carburant-"));
const sqlite=new DatabaseSync(path.join(tmp,"partie.db"));
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const r=[];for(const x of fns)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
async function call(p,body,cookie){const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=origin;}if(cookie)headers.Cookie=cookie;const r=await worker.fetch(new Request(origin+p,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const t=await r.text();const j=r.headers.get("content-type")?.startsWith("application/json")?JSON.parse(t):null;return {status:r.status,text:t,j,json:j,headers:r.headers};}
const reload=async(q)=>{worker=(await import("../../dist/server/index.js"+q)).default;};

// Garde d'authentification : lecture sans cookie → 401.
assert.equal((await call("/api/play",{op:"read",view:"map"})).status,401,"lecture sans cookie : 401");

const setup=await call("/api/setup",{pin,code:otp(),seed});
assert.equal(setup.status,200,setup.text);
const token=setup.headers.get("Set-Cookie").split(";")[0];
const play=(x,v="map")=>call("/api/play",{view:v,...x},token);
const rowSql="SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1";
const row=()=>sqlite.prepare(rowSql).get();
const state=()=>JSON.parse(row().game);
const depot=()=>(state().fuelInfrastructure??[]).find(d=>d.key==="oilDepot"&&d.z===0);
const orders=()=>state().gasMarketOrders??[];
const cents=x=>Math.round(x*100000); // montants « cents » du worker (1/100 000 d'unité monétaire)

// Vitesse avec garde resumeReview (offensive concurrente éventuelle).
async function setSpeed(v){let r=await play({op:"speed",speed:v});if(r.j?.resumeReview?.key)r=await play({op:"speed",speed:v,competitionAck:r.j.resumeReview.key});assert.ok(r.status<400&&r.j?.ok,"vitesse "+v+" : "+r.text);return r;}
// Avance l'horloge simulée jusqu'à t cible. Gaps de 60 s falsifiées + presence background
// (renouvelle le bail de présence au-delà de LIVE=7 s) → rattrapage en ticks live (~48-76/appel),
// sans shift ni pause automatique, et total de temps falsifié faible (< SESSION_MS=12 h).
async function advanceTo(target){
 await setSpeed(4);
 let guard=0;
 for(;;){
  const pres=await play({op:"presence",background:true});
  assert.ok(pres.status<400&&pres.j?.ok,"presence : "+pres.text);
  const r=await play({op:"read"});
  assert.ok(r.status<400&&r.j?.ok,"read : "+r.text);
  if(r.j.game.t>=target)return r;
  clock.ms+=60000;
  if(++guard>400)throw Error("advanceTo("+target+") : garde dépassée, t="+r.j.game.t);
 }
}

// ——— Fixture : campagne jetable réaliste, toutes machines à l'arrêt, relevé bancaire plein ———
const hq=await play({op:"hq",hub:"aix",level:"realistic",business:"producer",guide:false},"connections");
assert.ok(hq.j?.ok&&!hq.j.rejected,"création du siège : "+hq.text);
const f=state();
f.cash=200000;
f.owned=[0,1,2];
for(const p of f.plants)p.on=false; // aucune machine en service : pas de revenu dérivant ni de consommation
const ledger=f.bankLedger??={start:f.t,opening:f.cash,clipped:false,rows:[]};
ledger.rows=Array.from({length:400},(_,i)=>({id:i+1,at:f.t,amount:-1,balance:f.cash+399-i,label:"Historique de test"}));
ledger.next=400;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(f));
await reload("?j1c="+clock.ms); // fixture visible par le worker (réimport à froid)
assert.equal(state().t,f.t,"fixture rechargée, horloge identique");
assert.equal(depot(),undefined,"pas de dépôt fioul au départ");

// ——— A · Location & cotation ———
const cash0=state().cash;assert.equal(cash0,200000,"trésorerie fixture avant location");
const rent=await play({op:"action",action:{type:"gasRent",k:"oilDepot",z:0}},"fuels");
assert.ok(rent.j?.ok&&!rent.j.rejected,"location du terminal : "+rent.text);
assert.match(rent.j?.msg??"",/Location confirmée/,"feedback location");
const dep=depot();
assert.ok(dep,"dépôt fioul créé au secteur 0");
assert.equal(dep.kind,"leased");
assert.equal(dep.on,true,"location immédiate : dépôt en service");
assert.equal(dep.capacity,5000,"capacité terminal : 5000 barils");
assert.equal(dep.stock,0,"stock départ : 0");
assert.equal(dep.incoming.length,0,"aucune livraison au départ");
assert.ok(dep.leaseEnd>=state().t+8600,"bail 30 jours simulés (8640 ticks), leaseEnd="+dep.leaseEnd);
assert.ok(Math.abs(state().cash-(cash0-90))<1e-9,"location : 90 débités (loyer terminal)");
// A2 · Double location → refus exact, pas de doublon, pas de débit.
const rent2=await play({op:"action",action:{type:"gasRent",k:"oilDepot",z:0}},"fuels");
assert.equal(rent2.j?.rejected,true,"double location refusée");
assert.match(rent2.j?.msg??"",/Infrastructure déjà présente/,"refus exact");
assert.equal((state().fuelInfrastructure??[]).filter(d=>d.key==="oilDepot"&&d.z===0).length,1,"un seul dépôt fioul");
assert.ok(Math.abs(state().cash-(cash0-90))<1e-9,"double location : aucun débit");
// A3 · Devis achat 350 barils (aucun débit).
const cashA=state().cash;
const issue=await play({op:"gasMarketIssue",id:dep.id,amount:350},"fuels");
const buy=issue.json?.order;
assert.ok(buy,"réponse d'émission avec commande");
assert.equal(buy.status,"issued","devis achat émis");
assert.ok(/^gm-/.test(buy.id),"identifiant gm-");
assert.equal(buy.family,"gas-market");
assert.equal(buy.fuel,"oil");
assert.equal(buy.unit,"barils");
assert.equal(buy.quantity,350);
assert.ok(buy.cost>0,"devis chiffré : "+buy.cost);
assert.equal(cents(buy.cost),buy.totalCents,"coût = total du devis (cents)");
assert.equal(buy.totalCents,buy.freightCents+buy.commodityCents,"total = fret + marchandise");
assert.ok(buy.freightCents>0&&buy.commodityCents>0,"fret et marchandise chiffrés");
assert.ok(buy.hours>=4,"délai de livraison ≥ 4 h simulées");
assert.equal(buy.at,null,"pas d'arrivée avant confirmation");
assert.equal(orders().length,1,"1 commande émise, aucun débit");
assert.ok(Math.abs(state().cash-cashA)<1e-9,"émission : aucun débit");
// A4 · Ré-émission du même devis → même commande (idempotence), pas de doublon.
const issue2=await play({op:"gasMarketIssue",id:dep.id,amount:350},"fuels");
assert.equal(issue2.json?.order?.id,buy.id,"même devis → même commande");
assert.equal(orders().length,1,"ré-émission : pas de doublon");
assert.ok(Math.abs(state().cash-cashA)<1e-9,"ré-émission : aucun débit");
// A5 · Volume > capacité → refus exact, aucune commande créée, aucun débit.
const over=await play({op:"gasMarketIssue",id:dep.id,amount:5001},"fuels");
assert.equal(over.json?.order?.status,"refused","volume > capacité : refusé");
assert.match(over.json.order.message??"",/Dépôt, place disponible, prix ou trésorerie insuffisants/,"refus exact");
assert.equal(orders().length,1,"refus capacité : aucune commande créée");
assert.ok(Math.abs(state().cash-cashA)<1e-9,"refus capacité : aucun débit");
// A6 · Vente sans stock → refus exact, aucune commande créée, aucun débit.
const sale0=await play({op:"gasSaleIssue",id:dep.id,amount:100},"fuels");
assert.equal(sale0.json?.order?.status,"refused","vente sans stock : refusée");
assert.match(sale0.json.order.message??"",/Dépôt, place disponible, prix ou trésorerie insuffisants/,"refus exact");
assert.equal(orders().length,1,"refus vente : aucune commande créée");

// ——— B · Gardes (rien ne se paie ni ne se commande à tort) ———
const cashG=state().cash;
const g1=await play({op:"action",action:{type:"gasFill",id:dep.id,k:"market",amount:350}},"fuels");
assert.equal(g1.status,409,"gasFill direct : 409");
assert.match(g1.j?.error??"",/exige un devis et un reçu\. Aucun débit effectué/,"garde gasFill exacte");
const g2=await play({op:"action",action:{type:"gasSell",id:dep.id,amount:120}},"fuels");
assert.equal(g2.status,409,"gasSell direct : 409");
assert.match(g2.j?.error??"",/exige un devis et un reçu\. Aucun débit effectué/,"garde gasSell exacte");
const g3=await play({op:"action",action:{type:"gasRenew",id:dep.id}},"fuels");
assert.equal(g3.status,409,"gasRenew direct : 409");
assert.match(g3.j?.error??"",/exige un devis et un reçu\. Aucun débit effectué/,"garde gasRenew exacte");
const g4=await play({op:"action",action:{type:"gasExtend",id:dep.id,tier:1}},"fuels");
assert.equal(g4.status,409,"gasExtend direct : 409");
assert.match(g4.j?.error??"",/cette extension exige un devis et un reçu/,"garde extension exacte");
const g5=await play({op:"gasMarketConfirm",id:"gm-"+"0".repeat(32)},"fuels");
assert.equal(g5.json?.order?.status,"missing","référence inconnue : missing");
assert.match(g5.json.order.message??"",/Référence indisponible/,"missing exact");
const g6=await play({op:"gasMarketConfirm",id:buy.id},"map");
assert.equal(g6.status,400,"confirmation hors vue fuels : 400");
assert.match(g6.j?.error??"",/gaz invalide/,"validation vue exacte");
assert.ok(Math.abs(state().cash-cashG)<1e-9,"gardes : aucun débit");
assert.equal(orders().length,1,"gardes : aucune commande fantôme");
assert.equal(orders().filter(d=>d.status!=="issued").length,0,"gardes : aucune commande complétée");

// ——— C · Achat : confirmation, débit exact, réponse perdue ———
const cashC=state().cash;
const done=await play({op:"gasMarketConfirm",id:buy.id},"fuels");
const ord=done.json?.order;
assert.ok(ord,"réponse de confirmation avec commande");
assert.equal(ord.status,"completed","achat confirmé");
assert.equal(ord.family,"gas-market");
assert.equal(ord.z,0);
assert.equal(ord.assetId,dep.id);
assert.ok(Number.isSafeInteger(ord.at)&&ord.at>state().t,"arrivée programmée à t="+ord.at);
assert.ok(Number.isSafeInteger(ord.chargedAt),"débit horodaté");
assert.ok(ord.message,"message de confirmation");
const stC=state();
assert.equal(stC.bankLedger.clipped,true,"relevé bancaire plié (400 lignes)");
const debit=stC.bankLedger.rows.filter(r=>r.ref===buy.id);
assert.equal(debit.length,1,"débit unique pour l'achat");
assert.equal(cents(-debit[0].amount),ord.totalCents,"débit = total du devis");
assert.equal(debit[0].at,ord.chargedAt,"débit horodaté à la confirmation");
assert.ok(Math.abs(stC.cash-(cashC-ord.cost))<1e-9,"trésorerie = avant − coût exact");
const depC=depot();
assert.equal(depC.incoming.length,1,"1 livraison programmée");
assert.equal(depC.incoming[0].amount,350);
assert.equal(depC.incoming[0].at,ord.at);
assert.equal(depC.incoming[0].ref,buy.id);
assert.equal(depC.stock,0,"stock inchangé avant réception");
const st1=await call("/api/gas-market/status",{id:buy.id},token);
assert.equal(st1.json?.order?.id,buy.id);
assert.deepEqual(st1.json.order,ord,"/api/gas-market/status identique à la confirmation");
assert.equal(st1.json?.fulfillment?.state,"pending","fulfillment pending avant réception");
// Réponse perdue après commit → rejeu de la même confirmation.
const cashR=state().cash;
const replay=await play({op:"gasMarketConfirm",id:buy.id},"fuels");
assert.deepEqual(replay.json?.order,ord,"rejeu : même commande terminée");
assert.ok(Math.abs(state().cash-cashR)<1e-9,"rejeu : aucun double débit");
assert.equal(state().bankLedger.rows.filter(r=>r.ref===buy.id).length,1,"rejeu : débit unique");
assert.equal(depot().incoming.length,1,"rejeu : pas de doublon de livraison");
// Relectures sans écriture (vitesse 0 : aucun rafraîchissement de bail possible).
const beforeReads=row();
await call("/api/gas-market/status",{id:buy.id},token);
await play({op:"read"},"fuels");
assert.deepEqual(row(),beforeReads,"relectures : aucune écriture");

// ——— D · Réception ———
const arrived=await advanceTo(ord.at);
assert.ok(arrived.j.game.t>=ord.at,"horloge avancée à l'arrivée (t="+arrived.j.game.t+")");
const depD=depot();
assert.equal(depD.stock,350,"stock reçu : 350 barils");
assert.equal(depD.incoming.length,0,"livraison arrivée : incoming vide");
const st2=await call("/api/gas-market/status",{id:buy.id},token);
assert.equal(st2.json?.fulfillment?.state,"received","fulfillment received");
assert.ok(st2.json?.fulfillment?.at>=ord.at,"réception horodatée à/après l'arrivée");
const beforeD2=row();
await call("/api/gas-market/status",{id:buy.id},token);
assert.deepEqual(row(),beforeD2,"relecture après réception : aucune écriture");

// ——— E · Vente & encaissement ———
const cashE=state().cash;
const saleIssue=await play({op:"gasSaleIssue",id:dep.id,amount:120},"fuels");
const sale=saleIssue.json?.order;
assert.ok(sale,"réponse d'émission vente avec commande");
assert.equal(sale.status,"issued","devis vente émis");
assert.equal(sale.family,"gas-sale");
assert.equal(sale.fuel,"oil");
assert.equal(sale.quantity,120);
assert.ok(sale.proceedsCents>sale.freightCents,"recette > fret");
assert.equal(sale.netCents,sale.proceedsCents-sale.freightCents,"net = recette − fret");
assert.equal(cents(sale.cost),sale.freightCents,"coût de vente = fret");
assert.ok(sale.hours>=4,"délai d'expédition ≥ 4 h simulées");
assert.equal(orders().length,2,"2 commandes, aucun débit à l'émission");
assert.ok(Math.abs(state().cash-cashE)<1e-9,"émission vente : aucun débit");
assert.equal(depot().stock,350,"émission vente : stock intact");
const saleDone=await play({op:"gasMarketConfirm",id:sale.id},"fuels");
const sold=saleDone.json?.order;
assert.ok(sold,"réponse de confirmation vente avec commande");
assert.equal(sold.status,"completed","vente confirmée");
assert.ok(Number.isSafeInteger(sold.at)&&sold.at>state().t,"expédition programmée à t="+sold.at);
const stE=state();
const saleRows=stE.bankLedger.rows.filter(r=>r.ref===sale.id);
assert.equal(saleRows.length,1,"fret : débit unique");
assert.ok(saleRows[0].amount<0,"fret négatif");
assert.equal(cents(-saleRows[0].amount),sold.freightCents,"fret exact");
assert.ok(Math.abs(stE.cash-(cashE-sold.cost))<1e-9,"trésorerie = avant − fret");
assert.equal(depot().stock,230,"stock expédié : 350 − 120");
const dispatch=stE.fuelDispatches.find(d=>d.ref===sale.id);
assert.ok(dispatch,"expédition programmée (fuelDispatches)");
assert.equal(dispatch.amount,120);
assert.equal(dispatch.at,sold.at);
assert.equal(dispatch.key,"oil");
assert.equal(cents(dispatch.proceeds),sold.proceedsCents,"recette programmée exacte");
// Rejeu de confirmation vente → idempotent (pas de double fret, pas de doublon d'expédition).
const cashR2=state().cash;
const saleReplay=await play({op:"gasMarketConfirm",id:sale.id},"fuels");
assert.deepEqual(saleReplay.json?.order,sold,"rejeu vente : même commande");
assert.ok(Math.abs(state().cash-cashR2)<1e-9,"rejeu vente : pas de double fret");
assert.equal(depot().stock,230,"rejeu vente : stock inchangé");
assert.equal(state().fuelDispatches.filter(d=>d.ref===sale.id).length,1,"rejeu vente : 1 seule expédition");
// Reçu de vente lisible dans la vue fuels.
const uF=(await play({op:"read"},"fuels")).json?.ui;
assert.ok(uF?.gasInfra?.marketReceipts?.some(r=>r.id===sale.id&&r.status==="completed"),"reçu de vente visible dans la vue fuels");
// Règlement : horloge avancée → recette exacte unique au relevé.
const arrivedS=await advanceTo(sold.at);
assert.ok(arrivedS.j.game.t>=sold.at,"horloge avancée au règlement (t="+arrivedS.j.game.t+")");
const stS=state();
const credits=stS.bankLedger.rows.filter(r=>r.ref===sale.id&&r.amount>0);
assert.equal(credits.length,1,"recette unique au relevé");
assert.equal(cents(credits[0].amount),sold.proceedsCents,"recette exacte (encaissement)");
assert.equal(stS.fuelDispatches.filter(d=>d.ref===sale.id).length,0,"expédition réglée : plus en attente");
const st3=await call("/api/gas-market/status",{id:sale.id},token);
assert.equal(st3.json?.fulfillment?.state,"settled","fulfillment settled");
assert.ok(st3.json?.fulfillment?.at>=sold.at,"règlement horodaté après expédition");
// Torture : rejeu après règlement → pas de double encaissement.
const cashS=state().cash;
const replayS=await play({op:"gasMarketConfirm",id:sale.id},"fuels");
assert.deepEqual(replayS.json?.order,sold,"rejeu après règlement : même reçu");
assert.ok(Math.abs(state().cash-cashS)<1e-9,"rejeu : pas de double encaissement");
assert.equal(state().bankLedger.rows.filter(r=>r.ref===sale.id&&r.amount>0).length,1,"toujours 1 seule recette");

const eur=x=>(x/100000).toFixed(2);
console.log("OBSERVE : terminal fioul loué (loyer 90, bail 8640 ticks) ; achat 350 barils confirmé ("+eur(buy.totalCents)+" = fret "+eur(buy.freightCents)+" + marchandise "+eur(buy.commodityCents)+", arrivée dans "+(ord.at-stC.t)+" ticks) ; réception stock 350, incoming vide, fulfillment received ; vente 120 barils : fret "+eur(sold.freightCents)+" débité une fois, recette "+eur(sold.proceedsCents)+" encaissée après "+(sold.at-stE.t)+" ticks, fulfillment settled ; relevé plein 400 lignes : 1 débit achat + 1 fret + 1 recette, reçus univoques ; gardes 409/400/missing exactes ; idempotence émission+confirmation, rejeu après règlement sans double encaissement ; relectures sans écriture.");
sqlite.close();
rmSync(tmp,{recursive:true,force:true});
console.log("PASS : J1-Carburant — location → achat barils → réception → vente → encaissement déterministes ; débits/recettes exacts au relevé plein, idempotence complète, zéro double encaissement, zéro livraison fantôme.");