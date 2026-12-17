// J1-Lignes privées — raccordement secteur/machines : cotation → construction → réception → relevé.
// Banc local, campagne jetable (DB fichier temporaire), worker bundlé dist/server/index.js.
// Parcours attendus (docs/PLAN-SUITE.md §2.2) :
//  A · Cotation : devis câble machine (2 machines homonymes, même coût), devis liaison z=1, forfait clé en main z=2 (secteur à créer).
//  B · Gardes : action directe wirePlant → 409 ; mauvais expectedCost → refus sans débit ni commande ;
//      référence inconnue → missing ; aucune commande fantôme après les gardes.
//  C · Construction : émission idempotente (même devis → même commande), 2 câbles homonymes + liaison + forfait
//      confirmés ; 4 débits exacts au relevé plein (400 lignes) ; rejeu de confirmation idempotent ;
//      ré-émission après réception refusée (le câble est raccordé, le devis n'existe plus).
//  D · Relevé : 4 reçus bancaires univoques (famille/secteur/machine), /api/line/status identique,
//      relectures et rejeux sans écriture ; ligne historique sans reçu.
//  E · Réception : horloge avancée jusqu'aux arrivées → câbles raccordés, secteurs 0/1/2 liés une seule
//      fois, zéro lien fantôme ; projection « raccordée » ; démarrage manuel de la machine raccordée.
// SHA du banc et preuves : docs/SUIVI-J1-LIGNES.md. Usage : node scripts/e2e/j1-lignes-privees.mjs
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
const tmp=mkdtempSync(path.join(os.tmpdir(),"volt-j1-lignes-"));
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
const plant=(id)=>state().plants.find(x=>x.id===id);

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

// ——— Fixture : campagne jetable réaliste, machines raccordables, relevé bancaire plein ———
const hq=await play({op:"hq",hub:"aix",level:"realistic",business:"producer",guide:false},"connections");
assert.ok(hq.j?.ok&&!hq.j.rejected,"création du siège : "+hq.text);
const f=state();
f.cash=200000;
f.owned=[0,1,2];
const solar=f.plants.find(x=>x.k==="solar");
assert.ok(solar,"parc solaire présent dans la campagne");
assert.equal(solar.z,0,"solaire au secteur 0 (déjà lié)");
Object.assign(solar,{readyAt:0,wireAt:null,on:false});
const cloneA={...solar,id:702};        // homonyme : même modèle, même zone 0, même coût de câble
const cloneC={...solar,id:703,z:2};    // secteur non lié → forfait clé en main (needsSector)
f.plants.push(cloneA,cloneC);
for(const p of f.plants)if(p.id!==solar.id&&p.id!==702&&p.id!==703)p.on=false; // pas de revenu dérivant
const ledger=f.bankLedger??={start:f.t,opening:f.cash,clipped:false,rows:[]};
ledger.rows=Array.from({length:400},(_,i)=>({id:i+1,at:f.t,amount:-1,balance:f.cash+399-i,label:"Historique de test"}));
ledger.next=400;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(f));
await reload("?j1l="+clock.ms); // fixture visible par le worker (réimport à froid)
assert.equal(state().t,f.t,"fixture rechargée, horloge identique");

// ——— A · Cotation ———
const connView=async()=>{const r=await play({op:"read"},"connections");if(!r.j)throw Error("connView lecture non-JSON : status="+r.status+" body="+String(r.text).slice(0,600));return r.json.ui;};
const u0=await connView();
const assetOf=(id)=>u0.assets.find(x=>x.id===id);
const costA=assetOf(solar.id).wireCost;
assert.ok(costA>0,"devis câble machine A chiffré");
assert.equal(assetOf(702).wireCost,costA,"2 machines homonymes : même coût de câble");
assert.equal(assetOf(solar.id).wired,false,"machine A non raccordée avant travaux");
assert.equal(assetOf(solar.id).needsWire,true,"machine A : raccordement requis");
const route={z:1,voltage:"standard",points:[]};
const lineQuote=(await play({op:"lineQuote",route},"connections")).json.ui.lineQuote;
assert.equal(lineQuote.valid,true,"devis liaison z=1 valide : "+(lineQuote.reason??""));
assert.ok(lineQuote.cost>0,"devis liaison chiffré");
const turnkeyC=assetOf(703).turnkey;
assert.ok(turnkeyC&&turnkeyC.needsSector===true,"forfait clé en main z=2 : secteur à créer");
assert.ok(turnkeyC.total>0,"forfait clé en main chiffré");

// ——— B · Gardes ———
const cashG=state().cash;assert.equal(cashG,200000,"trésorerie fixture avant gardes");
const direct=await play({op:"action",action:{type:"wirePlant",id:solar.id}},"connections");
assert.equal(direct.status,409,"action directe wirePlant : 409");
assert.match(direct.j?.error,/Confirme la référence du devis de liaison/,"garde action directe exacte");
assert.equal(state().cash,cashG,"action directe refusée : aucun débit");

const wrongCost=await play({op:"cableIssue",id:solar.id,expectedCost:costA+1},"connections");
assert.equal(wrongCost.status,200,"mauvais expectedCost : HTTP 200 (refus métier)");
assert.equal(wrongCost.j?.order?.status,"refused","mauvais expectedCost : devis refusé");
assert.match(wrongCost.j?.order?.message,/Ce devis réseau a changé/,"refus mauvais montant exact");
assert.equal(state().cash,cashG,"mauvais expectedCost : aucun débit");

const ghost=await play({op:"lineConfirm",id:"ln-"+"0".repeat(32)},"connections");
assert.equal(ghost.j?.order?.status,"missing","référence inconnue : missing");
assert.match(ghost.j?.order?.message,/Référence indisponible/,"missing exact");
assert.equal(state().cash,cashG,"référence inconnue : aucun débit");
assert.equal((state().lineOrders??[]).length,0,"gardes : aucune commande fantôme");

// ——— C · Construction (émission idempotente, débits exacts, relevé plein) ———
const cashC=state().cash;assert.equal(cashC,200000,"trésorerie fixture avant construction");
// Émission idempotente : le même devis (même machine) renvoie la même commande, pas de doublon.
const b1=(await play({op:"cableIssue",id:702,expectedCost:costA},"connections")).json.order;
assert.equal(b1.status,"issued","câble B émis");
assert.ok(/^ln-/.test(b1.id)&&b1.cost===costA,"câble B identifié (ln-) et chiffré");
const b2=(await play({op:"cableIssue",id:702,expectedCost:costA},"connections")).json.order;
assert.equal(b2.id,b1.id,"ré-émission du même câble : même commande (idempotence)");
assert.equal((state().lineOrders??[]).length,1,"ré-émission : pas de commande dupliquée");
// Câble A, liaison z=1, forfait z=2.
const a1=(await play({op:"cableIssue",id:solar.id,expectedCost:costA},"connections")).json.order;
assert.equal(a1.status,"issued","câble A émis");
assert.notEqual(a1.id,b1.id,"2 machines homonymes → 2 commandes distinctes");
const l1=(await play({op:"lineIssue",route,expectedCost:lineQuote.cost},"connections")).json.order;
assert.equal(l1.status,"issued","liaison z=1 émise");
const t1=(await play({op:"turnkeyIssue",id:703,expectedCost:turnkeyC.total},"connections")).json.order;
assert.equal(t1.status,"issued","forfait z=2 émis");
assert.equal((state().lineOrders??[]).length,4,"4 commandes émises, aucun débit");
assert.equal(state().cash,cashC,"émission : aucun débit avant confirmation");

const confirm=(id)=>play({op:"lineConfirm",id},"connections");
// Confirmations : chaque order se termine et débite exactement son coût.
const aDone=(await confirm(a1.id)).json.order;
assert.equal(aDone.status,"completed","câble A confirmé");
assert.equal(aDone.family,"cable");assert.equal(aDone.assetId,solar.id);assert.equal(aDone.z,0);
assert.equal(plant(solar.id).wireAt,state().t+72,"câble A : wireAt = t + 72 ticks (6 h simulées)");
const bDone=(await confirm(b1.id)).json.order;
assert.equal(bDone.status,"completed","câble B confirmé");
assert.equal(plant(702).wireAt,state().t+72,"câble B : wireAt = t + 72 ticks");
const lDone=(await confirm(l1.id)).json.order;
assert.equal(lDone.status,"completed","liaison z=1 confirmée");
assert.equal(lDone.family,"line");assert.equal(lDone.z,1);
assert.ok(state().links.some(x=>x.z===1),"lien z=1 programmé");
const tDone=(await confirm(t1.id)).json.order;
assert.equal(tDone.status,"completed","forfait z=2 confirmé");
assert.equal(tDone.family,"turnkey");assert.equal(tDone.assetId,703);assert.equal(tDone.z,2);
const stT=state();
assert.equal(plant(703).wireAt,stT.t+360,"forfait : wireAt = t + 360 ticks (288 lien secteur + 72 câble)");
assert.ok(stT.links.some(x=>x.z===2),"lien secteur z=2 programmé (forfait)");

// Relevé plein : les 4 débits portent chacun leur reçu, montants exacts, même horodatage.
const orders=[aDone,bDone,lDone,tDone];
const stC=state();
assert.ok(stC.bankLedger.clipped,"relevé bancaire plié (400 lignes)");
assert.equal(stC.bankLedger.rows.length,400,"relevé limité à 400 lignes");
const raw=stC.bankLedger.rows.slice(-4);
assert.deepEqual(raw.map(x=>x.ref),orders.map(x=>x.id),"4 débits : chacun son reçu, même relevé plein");
assert.deepEqual(raw.map(x=>x.amount),orders.map(x=>-x.cost),"4 débits : montants exacts");
assert.ok(raw.every(x=>x.at===f.t),"4 débits horodatés au même instant");
assert.equal(stC.cash,cashC-orders.reduce((n,x)=>n+x.cost,0),"trésorerie = fixture − Σ coûts");
assert.equal(new Set(orders.map(x=>x.id)).size,4,"4 commandes uniques");

// Rejeu de confirmation : même commande terminée, pas de double débit.
const replay=(await confirm(a1.id)).json.order;
assert.deepEqual(replay,aDone,"rejeu de confirmation : même commande terminée");
assert.equal(state().cash,stC.cash,"rejeu : aucun double débit");
// Ré-émission après réception : le câble est raccordé, le devis n'existe plus.
const reissue=await play({op:"cableIssue",id:solar.id,expectedCost:costA},"connections");
assert.equal(reissue.j?.order?.status,"refused","ré-émission câble raccordé : refusé");
assert.match(reissue.j?.order?.message,/Ce devis réseau a changé/,"ré-émission refus exacte");
assert.equal(state().cash,stC.cash,"ré-émission refusée : aucun débit");

// ——— D · Relevé bancaire et reçus (horloge fixe, déterministe) ———
const stE=state();const beforeReads=row();
const bankRows=(await play({op:"read"},"market")).json.ui.bankStatement.rows;
for(const q of orders){
 const entries=bankRows.filter(x=>x.lineReceiptRef===q.id);
 assert.equal(entries.length,1,"reçu bancaire unique pour "+q.id);
 const [r]=entries;
 assert.equal(r.lineReceiptFamily,q.family);
 assert.equal(r.lineReceiptZone,q.z);
 assert.equal(r.lineReceiptAssetId,q.family==="line"?null:q.assetId);
 assert.deepEqual((await call("/api/line/status",{id:q.id},token)).json.order,q,"/api/line/status identique");
 assert.deepEqual((await confirm(q.id)).json.order,q,"rejeu lineConfirm : même commande");
}
assert.equal(bankRows.find(x=>x.id===400).lineReceiptRef,undefined,"ligne historique sans reçu");
assert.deepEqual(row(),beforeReads,"lectures du relevé : aucune écriture");

// ——— E · Réception : horloge avancée jusqu'aux arrivées ———
const stR=state();
const arrivals=[...stR.plants.filter(p=>p.wireAt!=null).map(p=>p.wireAt),...stR.links.map(x=>x.at)];
assert.ok(arrivals.length>=5,"au moins 3 câbles + 2 liens à réceptionner");
const target=Math.max(...arrivals);
const arrived=await advanceTo(target);
assert.ok(arrived.j.game.t>=target,"horloge avancée jusqu'aux arrivées (t="+arrived.j.game.t+" ≥ "+target+")");
const stD=state();
assert.ok(stD.plants.find(p=>p.id===solar.id).wireAt<=stD.t,"câble A : raccordement arrivé");
assert.ok(stD.plants.find(p=>p.id===702).wireAt<=stD.t,"câble B : raccordement arrivé");
assert.ok(stD.plants.find(p=>p.id===703).wireAt<=stD.t,"forfait z=2 : raccordement arrivé");
assert.ok(stD.linked.includes(0)&&stD.linked.includes(1)&&stD.linked.includes(2),"secteurs 0/1/2 liés");
assert.equal(new Set(stD.linked).size,stD.linked.length,"chaque secteur lié une seule fois");
assert.equal(stD.links.length,0,"zéro lien fantôme : tous les liens arrivés");
// Projection : machines raccordées.
const uD=(await connView()).assets;
const aSolar=uD.find(x=>x.id===solar.id);
assert.equal(aSolar.wired,true,"machine A raccordée (projection)");
assert.equal(aSolar.needsWire,false,"machine A : plus de raccordement requis");
assert.equal(uD.find(x=>x.id===703).wired,true,"forfait z=2 raccordé (projection)");
// Démarrage manuel après essais réseau.
const cashT=state().cash;
const tog=await play({op:"action",action:{type:"toggle",id:solar.id}},"energy");
assert.ok(tog.j?.ok&&!tog.j.rejected,"démarrage manuel machine A : "+tog.text);
assert.match(tog.j?.msg,/en service/,"feedback démarrage manuel");
assert.equal(plant(solar.id).on,true,"machine A en service après démarrage");
assert.equal(state().cash,cashT,"démarrage manuel : aucun débit");

console.log("OBSERVE : 2 câbles homonymes ("+costA+") + liaison z=1 ("+lineQuote.cost+") + forfait z=2 ("+turnkeyC.total+") = Σ "+orders.reduce((n,x)=>n+x.cost,0)+" débités, relevé plein 400 lignes, 4 reçus univoques, réception à t+"+target+" (secteurs 0/1/2 liés, 0 lien fantôme), démarrage manuel sans débit ; gardes 409/refus/missing exactes, idempotence émission+confirmation, relectures sans écriture.");
sqlite.close();
rmSync(tmp,{recursive:true,force:true});
console.log("PASS : J1-Lignes privées — cotation → construction → réception → relevé déterministes ; débits exacts au relevé plein, idempotence, gardes réseau exactes, zéro lien fantôme, démarrage manuel après raccordement.");