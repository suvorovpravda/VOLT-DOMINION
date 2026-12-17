// J1-Extraction — filière amont pétrolière : construction du bassin → mise en service → extraction continue → stock dépôt → vente.
// Banc local, campagne jetable (DB fichier temporaire), worker bundlé dist/server/index.js.
// Parcours attendus (docs/PLAN-SUITE.md §2.2 point 4) :
//  A · Devis & gardes : vue amont (seul le littoral d'Aix, secteur 1 « Étang de Berre », est eligible) ; location du
//      terminal fioul (secteur 1, loyer 90, bail 8640) ; construction hors littoral / devis périmé / formation déjà
//      construite → refus exacts sans débit ; activation trop tôt / vue erronée / corps invalide → 400 exacts ;
//      référence réutilisée pour un autre ordre → 409 exact ; trésorerie insuffisante → refus sans débit.
//  B · Construction → mise en service : 864 ticks de chantier (zéro écriture amont hormis le capex), activation
//      idempotente (rejeu même reçu, état déjà atteint refusé), arrêt/redémarrage.
//  C · Extraction continue → stock : réplique déterministe tick par tick (miroir de engine/upstream-fuels.js +
//      upstream-campaign.js) ; comptage exact brut/traité/produit/pertes/expédié, stock dépôt = Σ expédié/1000 ;
//      torture : incident déterministe (gel 36 ticks, 42 k€ au relevé, coût unique), saturation de stock
//      (room=0, brut au plafond 96 000, produit au plafond 64 000, gel financier complet), faillite
//      (trésorerie négative : coûts continuent d'être postés, comptabilité exacte, pas d'arrêt automatique).
//  D · Vente : 120 barils → fret débité une fois, recette encaissée une seule fois, fulfillment settled,
//      rejeu sans double encaissement ; prix du fioul structurellement positifs (« prix négatif » hors périmètre amont).
//  E · Invariants : conservation extract = brut + produit + expédié + pertes ; zéro écriture orpheline ;
//      relectures sans écriture ; registre des reçus exact (10 entrées ; les 400/409 n'écrivent aucun reçu).
// Graine mondiale pré-chirurgicale : première « J1X<i> » dont le hash FNV-1a (geoSeed du moteur) déclenche
// l'incident déterministe (hash %4093) sur la fenêtre de production [865,1600] — l'incident est donc prouvé, pas subi.
// SHA du banc et preuves : docs/SUIVI-J1-EXTRACTION.md. Usage : node scripts/e2e/j1-extraction.mjs
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createHmac,randomUUID} from "node:crypto";
import os from "node:os";
import path from "node:path";
let worker=(await import("../../dist/server/index.js")).default;
const origin="https://test.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",pin="Quartz!9Roche&27";
const clock={ms:1796800000000};
Date.now=()=>clock.ms;
function otp(key="12345678901234567890"){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(clock.ms/30000)));const h=createHmac("sha1",key).update(b).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");}
const tmp=mkdtempSync(path.join(os.tmpdir(),"volt-j1-extraction-"));
const sqlite=new DatabaseSync(path.join(tmp,"partie.db"));
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const r=[];for(const x of fns)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
async function call(p,body,cookie){const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=origin;}if(cookie)headers.Cookie=cookie;const r=await worker.fetch(new Request(origin+p,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const t=await r.text();const j=r.headers.get("content-type")?.startsWith("application/json")?JSON.parse(t):null;return {status:r.status,text:t,j,json:j,headers:r.headers};}
const reload=async(q)=>{worker=(await import("../../dist/server/index.js"+q)).default;};

// ——— Réplique déterministe de la filière amont (miroir strict de engine/upstream-fuels.js et upstream-campaign.js) ———
const OIL={extract:4800,treat:4000,haul:3200,rawCap:96000,productCap:64000,yieldPermille:800,extractCost:1520,treatCost:830,haulCost:410,incidentCost:4200000,repairTicks:36};
const DEPOT_CAPACITY=5000;
const fnv1a=s=>[...s].reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,2166136261);
const incidentHit=(g,id,t)=>((Math.imul(g|0,17)+Math.imul(id|0,43)+Math.imul(t|0,101))>>>0)%4093===0;
function stepOil(rep,room){
 const o={raw:rep.raw,product:rep.product,extract:0,treated:0,produced:0,loss:0,shipped:0,costCents:0};
 o.shipped=Math.min(o.product,OIL.haul,Math.max(0,Math.floor(room)));o.product-=o.shipped;
 o.treated=Math.min(o.raw,OIL.treat,Math.floor(Math.max(0,OIL.productCap-o.product)*1000/OIL.yieldPermille));
 o.produced=Math.floor(o.treated*OIL.yieldPermille/1000);o.loss=o.treated-o.produced;
 o.raw-=o.treated;o.product+=o.produced;
 o.extract=Math.min(OIL.extract,Math.max(0,OIL.rawCap-o.raw));o.raw+=o.extract;
 o.costCents=Math.round((o.extract*OIL.extractCost+o.treated*OIL.treatCost+o.shipped*OIL.haulCost)/1000);
 return o;
}
// Graine mondiale : première « J1X<i> » dont le geoSeed FNV-1a déclenche l'incident sur [865,1600] (site id 1, seul site).
let geoSeed=null,worldSeed=null,tHit=null;
for(let i=1;i<=5000&&!worldSeed;i++){
 const cand="J1X"+i,g=fnv1a(cand);
 for(let t=865;t<=1600;t++)if(incidentHit(g,1,t)){worldSeed=cand;geoSeed=g;tHit=t;break;}
}
assert.ok(worldSeed,"graine mondiale avec incident déterministe trouvé");

// Garde d'authentification : lecture sans cookie → 401.
assert.equal((await call("/api/play",{op:"read",view:"upstream"})).status,401,"lecture sans cookie : 401");

const setup=await call("/api/setup",{pin,code:otp(),seed});
assert.equal(setup.status,200,setup.text);
const token=setup.headers.get("Set-Cookie").split(";")[0];
const play=(x,v="map")=>call("/api/play",{view:v,...x},token);
const rowSql="SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1";
const row=()=>sqlite.prepare(rowSql).get();
const state=()=>JSON.parse(row().game);
const site0=()=>state().upstream?.sites?.[0]??null;
const depot1=()=>(state().fuelInfrastructure??[]).find(d=>d.key==="oilDepot"&&d.z===1);
const amontRows=()=>state().bankLedger.rows.filter(r=>r.label.startsWith("Amont"));
const receipts=()=>state().marketOrderReceipts??{};
const cents=x=>Math.round(x*100000);
async function setSpeed(v){const r=await play({op:"speed",speed:v});assert.ok(r.j?.ok,"vitesse "+v+" : "+r.text);return r;}
// Avance l'horloge par pas de 60 s (rattrapage ~48 ticks/appel) jusqu'à t≥cible ; garde 60 par fenêtre.
// Une menace publique concurrente peut mettre la partie en pause (safeFlag) et exiger un acquittement
// (portail resumeReview) avant toute reprise : on accuse réception puis on relance la vitesse.
async function advanceTo(target){
 let guard=0;
 await setSpeed(4);
 while(true){
  const p=await play({op:"presence",background:true});
  assert.ok(p.j?.ok,"presence : "+p.text);
  const r=await play({op:"read"});
  assert.ok(r.status<400,"rattrapage "+r.status+" : "+r.text);
  if(r.j?.game?.t>=target)return r;
  if(r.j?.game?.speed===0){
   let res=await play({op:"speed",speed:4});
   if(res.j?.resumeReview?.key)res=await play({op:"speed",speed:4,competitionAck:res.j.resumeReview.key});
   assert.ok(res.j?.ok&&!res.j?.rejected,"reprise après pause (cible "+target+") : "+res.text);
  }
  if(++guard>60)throw new Error("advanceTo sans fin (cible "+target+")");
  clock.ms+=60000;
 }
}

// ——— Campagne : siège d'Aix, niveau réaliste, producteur, graine mondiale pré-chirurgicale ———
const hq=await play({op:"hq",hub:"aix",level:"realistic",business:"producer",guide:false,worldSeed},"connections");
assert.ok(hq.j?.ok&&!hq.j.rejected,"création du siège : "+hq.text);
const f0=state();
assert.equal(f0.worldSeed,worldSeed.toUpperCase(),"worldSeed normalisé en majuscules");
assert.equal(f0.geoSeed,geoSeed,"geoSeed = FNV-1a(worldSeed)");
assert.equal(f0.t,0,"campagne neuve à t=0");

// ——— Fixture : trésorerie, secteurs, relevé prérempli 400 lignes ———
const f=state();
f.cash=200000;
f.owned=[0,1,2];
for(const p of f.plants)p.on=false;
const ledger=f.bankLedger??={start:f.t,opening:f.cash,clipped:false,rows:[]};
ledger.rows=Array.from({length:400},(_,i)=>({id:i+1,at:f.t,amount:-1,balance:f.cash+399-i,label:"Historique de test"}));
ledger.next=400;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(f));
await reload("?j1x="+clock.ms);
assert.equal(state().t,f.t,"fixture rechargée, horloge identique");
assert.equal(state().cash,200000,"trésorerie fixture");
assert.equal(state().upstream,undefined,"aucun site amont au départ");
assert.equal(depot1(),undefined,"pas de dépôt fioul au départ");

// ——— A · Devis & gardes ———
const cash0=state().cash;
const vA=(await play({op:"read"},"upstream")).json?.ui?.upstream;
assert.ok(vA,"vue amont exposée sur la vue « upstream »");
assert.equal(vA.sites.length,1,"seul le littoral d'Aix (secteur 1) est eligible");
assert.equal(vA.sites[0].z,1);
assert.equal(vA.sites[0].place,"Étang de Berre","secteur littoral libellé");
assert.deepEqual(vA.assets,[],"aucun site amont au départ");
const qO=vA.sites[0].quotes[0],qG=vA.sites[0].quotes[1];
assert.equal(qO.formation,"oil");assert.equal(qO.z,1);
assert.equal(qO.label,"Bassin côtier pétrolier");assert.equal(qO.unit,"baril");assert.equal(qO.output,"Fioul");assert.equal(qO.logistics,"Évacuation portuaire");
assert.equal(qO.capexCents,360000000);assert.equal(qO.ticks,864);assert.equal(qO.yieldPermille,800);
assert.equal(qO.extractMilliPerTick,4800);assert.equal(qO.treatMilliPerTick,4000);assert.equal(qO.haulMilliPerTick,3200);
assert.equal(qO.rawCapacityMilli,96000);assert.equal(qO.productCapacityMilli,64000);
assert.equal(qO.extractionCentsPerUnit,1520);assert.equal(qO.treatmentCentsPerUnit,830);assert.equal(qO.haulCentsPerUnit,410);
assert.equal(qO.incidentCents,4200000);assert.equal(qO.repairTicks,36);
assert.equal(qO.token,"upstream:oil:1:360000000:864","token de devis oil:1");
assert.equal(qG.formation,"gas");assert.equal(qG.z,1);assert.equal(qG.label,"Bassin côtier gazier");assert.equal(qG.unit,"MWh PCI");
assert.equal(qG.capexCents,290000000);assert.equal(qG.ticks,720);assert.equal(qG.yieldPermille,900);
assert.equal(qG.rawCapacityMilli,360000);assert.equal(qG.productCapacityMilli,300000);
assert.equal(qG.incidentCents,2850000);assert.equal(qG.repairTicks,24);
assert.equal(qG.token,"upstream:gas:1:290000000:720","token de devis gas:1");

// A1 · Location du terminal fioul au secteur 1 (dépôt compatible avec le futur site amont).
const rent=await play({op:"action",action:{type:"gasRent",k:"oilDepot",z:1}},"fuels");
assert.ok(rent.j?.ok&&!rent.j.rejected,"location du terminal : "+rent.text);
assert.match(rent.j?.msg??"",/Location confirmée/,"feedback de location");
const dep=depot1();
assert.ok(dep,"dépôt fioul créé au secteur 1");
assert.equal(dep.kind,"leased");assert.equal(dep.on,true);assert.equal(dep.capacity,5000);assert.equal(dep.stock,0);
assert.ok(dep.leaseEnd>=state().t+8600,"bail 8640 ticks");
assert.ok(Math.abs(state().cash-(cash0-90))<1e-9,"location : loyer 90 débité");

// Les 12 références univoques du parcours (les 400/409 n'en consommeront que 10).
const U=Array.from({length:12},()=>randomUUID());

// A2 · Construction hors littoral (secteur 0 « rolling ») → refus exact, aucun débit.
const g2=await play({op:"action",action:{type:"upstreamBuild",formation:"oil",z:0,quote:qO.token,requestRef:U[0]}},"upstream");
assert.ok(g2.j&&!g2.j.rejected===false,"construction hors littoral refusée : "+g2.text);
assert.match(g2.j?.msg??"",/Devis indisponible ou secteur non côtier/,"refus exact hors littoral");
assert.equal(site0(),null,"aucun site construit hors littoral");
assert.ok(Math.abs(state().cash-(cash0-90))<1e-9,"aucun débit hors littoral");
assert.equal(receipts()[U[0]].rejected,true,"reçu refusé consigné");

// A3 · Devis périmé (capex falsifié) → refus exact, aucun débit.
const g3=await play({op:"action",action:{type:"upstreamBuild",formation:"oil",z:1,quote:"upstream:oil:1:999:864",requestRef:U[1]}},"upstream");
assert.equal(g3.j.rejected,true,"devis périmé refusé : "+g3.text);
assert.match(g3.j?.msg??"",/Devis indisponible ou secteur non côtier/,"refus exact devis périmé");
assert.equal(site0(),null,"aucun site sur devis périmé");
assert.ok(Math.abs(state().cash-(cash0-90))<1e-9,"aucun débit sur devis périmé");
assert.equal(receipts()[U[1]].rejected,true,"reçu refusé consigné");

// A4 · Construction réelle : bassin pétrolier secteur 1 → capex exact au relevé, chantier 864 ticks.
const built=await play({op:"action",action:{type:"upstreamBuild",formation:"oil",z:1,quote:qO.token,requestRef:U[2]}},"upstream");
assert.ok(built.j?.ok&&!built.j.rejected,"construction commandée : "+built.text);
assert.match(built.j?.msg??"",/Chantier amont commandé/,"feedback de chantier");
assert.equal(built.j.marketReceipt.id,U[2],"reçu lié à la référence");
assert.equal(built.j.marketReceipt.type,"upstreamBuild");
assert.equal(built.j.marketReceipt.target,"oil:1","cible du reçu = formation:secteur");
assert.equal(built.j.marketReceipt.status,"completed");
assert.equal(built.j.marketReceipt.amountCents,-360000000,"reçu : capex 3600 € en centimes");
assert.equal(built.j.marketReceipt.quantity,0,"reçu : pas de position marché");
assert.equal(built.j.marketReceipt.unit,"opération","reçu : unité opération");
const pA=site0();
assert.ok(pA,"site amont créé");
assert.equal(pA.id,1);assert.equal(pA.formation,"oil");assert.equal(pA.z,1);
assert.equal(pA.readyAt,state().t+864,"chantier 864 ticks");
assert.equal(pA.on,false,"mise en service manuelle");
assert.equal(pA.raw,0);assert.equal(pA.product,0);assert.equal(pA.repairUntil,0);
assert.deepEqual(pA.totals,{extract:0,treated:0,produced:0,loss:0,shipped:0,costCents:0,incidentCents:0},"totaux initiaux nuls");
assert.ok(Math.abs(state().cash-(cash0-90-3600))<1e-9,"capex exact : 3600 € débités");
const capexRows=state().bankLedger.rows.filter(r=>r.ref===U[2]);
assert.equal(capexRows.length,1,"capex au relevé : ligne unique");
assert.ok(Math.abs(capexRows[0].amount+3600)<1e-9,"capex : −3600 au relevé");
assert.equal(capexRows[0].label,"Amont de combustible · investissement","libellé du capex");
assert.equal(state().bankLedger.clipped,true,"relevé plein : clipping actif");
const lastLedgerId0=state().bankLedger.next-1;

// A5 · Rejeu de la même référence → reçu identique, aucun second chantier, aucun second débit.
const cashA5=state().cash;
const replay=await play({op:"action",action:{type:"upstreamBuild",formation:"oil",z:1,quote:qO.token,requestRef:U[2]}},"upstream");
assert.deepEqual(replay.j?.marketReceipt,built.j.marketReceipt,"rejeu : reçu strictement identique");
assert.equal(state().bankLedger.rows.filter(r=>r.ref===U[2]).length,1,"rejeu : capex unique");
assert.equal(site0().id,1,"rejeu : un seul site");
assert.ok(Math.abs(state().cash-cashA5)<1e-9,"rejeu : pas de double débit");

// A6 · Même référence pour un autre ordre (gaz au lieu de pétrole) → 409 exact.
const g6=await play({op:"action",action:{type:"upstreamBuild",formation:"gas",z:1,quote:qG.token,requestRef:U[2]}},"upstream");
assert.equal(g6.status,409,"référence réutilisée : 409");
assert.match(g6.j?.error??"",/Référence déjà utilisée pour un autre ordre/,"409 exact");
assert.equal((state().upstream?.sites??[]).length,1,"409 : aucun site gazier créé");
assert.ok(Math.abs(state().cash-cashA5)<1e-9,"409 : pas de débit");

// A7 · Reconstruction de la même formation au même secteur → refus exact (formation déjà construite).
const g7=await play({op:"action",action:{type:"upstreamBuild",formation:"oil",z:1,quote:qO.token,requestRef:U[3]}},"upstream");
assert.equal(g7.j.rejected,true,"reconstruction refusée : "+g7.text);
assert.equal((state().upstream?.sites??[]).length,1,"reconstruction : aucun second site");
assert.equal(receipts()[U[3]].rejected,true,"reçu refusé consigné");

// A8 · Activation trop tôt (chantier en cours) → refus exact, aucune mise en service.
const g8=await play({op:"action",action:{type:"upstreamActivate",id:1,on:true,requestRef:U[4]}},"upstream");
assert.equal(g8.j.rejected,true,"activation trop tôt refusée : "+g8.text);
assert.match(g8.j?.msg??"",/Installation indisponible ou déjà dans cet état/,"refus exact activation");
assert.equal(site0().on,false,"site toujours en chantier");
assert.equal(receipts()[U[4]].rejected,true,"reçu refusé consigné");

// A9 · Activation hors vue amont → 400 exact, aucun reçu.
const g9=await play({op:"action",action:{type:"upstreamActivate",id:1,on:true,requestRef:U[5]}},"fuels");
assert.equal(g9.status,400,"activation hors vue : 400");
assert.match(g9.j?.error??"",/Ouvre le chantier concerné pour confirmer/,"400 exact vue");
assert.equal(receipts()[U[5]],undefined,"hors vue : aucun reçu consigné");

// A10 · Corps invalide (on non booléen) → 400 exact, aucun reçu.
const g10=await play({op:"action",action:{type:"upstreamActivate",id:1,on:"yes",requestRef:U[6]}},"upstream");
assert.equal(g10.status,400,"corps invalide : 400");
assert.match(g10.j?.error??"",/Commande invalide/,"400 exact corps");
assert.equal(receipts()[U[6]],undefined,"corps invalide : aucun reçu consigné");

// A11 · Trésorerie insuffisante → refus exact, aucun débit, aucun site gazier.
let fA11=state();fA11.cash=100;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(fA11));
await reload("?j1xa="+clock.ms);
assert.equal(state().cash,100,"trésorerie injectée à 100");
const g11=await play({op:"action",action:{type:"upstreamBuild",formation:"gas",z:1,quote:qG.token,requestRef:U[7]}},"upstream");
assert.equal(g11.j.rejected,true,"construction sans trésorerie refusée : "+g11.text);
assert.match(g11.j?.msg??"",/Trésorerie insuffisante pour la construction/,"refus exact trésorerie");
assert.equal((state().upstream?.sites??[]).length,1,"aucun site gazier sans trésorerie");
assert.equal(state().cash,100,"aucun débit sans trésorerie");
assert.equal(receipts()[U[7]].rejected,true,"reçu refusé consigné");
assert.equal(receipts()[U[7]].amountCents,0,"reçu refusé : zéro débit");
let fR=state();fR.cash=cash0-90-3600;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(fR));
await reload("?j1xb="+clock.ms);
assert.equal(state().cash,cash0-90-3600,"trésorerie restaurée après la garde");

// ——— Réplique : état au moment de la construction (t=0, site id 1, prêt à t=864) ———
const rep={on:false,readyAt:state().t+864,repairUntil:0,raw:0,product:0,stock:0,lastTick:0,
 totals:{extract:0,treated:0,produced:0,loss:0,shipped:0,costCents:0,incidentCents:0},
 incidents:0,incidentAt:0,winOp:0,winOpCents:0,winInc:0};
let modeledT=0,lastLedgerId=state().bankLedger.next,incidentChecked=false;
function modelTick(t){
 if(rep.lastTick===t)return; // le moteur déduplique par lastTick : un tick ne se modélise deux fois
 rep.lastTick=t;
 rep.last={raw:rep.raw,product:rep.product,extract:0,treated:0,produced:0,loss:0,shipped:0,costCents:0};
 if(!rep.on||rep.readyAt>t||rep.repairUntil>t)return; // chantier, attente ou incident : pas de production
 const room=Math.max(0,Math.floor((DEPOT_CAPACITY-rep.stock)*1000)); // reserved = 0 : aucune livraison entrante
 const o=stepOil(rep,room);
 if((o.extract||o.treated||o.shipped)&&incidentHit(geoSeed,1,t)){
  rep.repairUntil=t+OIL.repairTicks;rep.incidentAt=t;rep.totals.incidentCents+=OIL.incidentCost;rep.incidents++;rep.winInc++;
  return;
 }
 rep.last=o;rep.raw=o.raw;rep.product=o.product;
 if(o.shipped)rep.stock+=o.shipped/1000;
 for(const k of ["extract","treated","produced","loss","shipped","costCents"])rep.totals[k]+=o[k];
 if(o.costCents){rep.winOp++;rep.winOpCents+=o.costCents;}
}
function modelTo(tNow){for(let t=modeledT+1;t<=tNow;t++)modelTick(t);modeledT=tNow;}
function checkIncident(){
 if(rep.incidents!==1||incidentChecked)return;
 incidentChecked=true;
 const p=site0();
 assert.equal(rep.incidentAt,tHit,"incident : horodatage attendu "+tHit);
 assert.equal(p.repairUntil,tHit+36,"incident : gel de 36 ticks");
 assert.equal(p.incidentAt,tHit,"incident : incidentAt au relevé");
 assert.equal(p.totals.incidentCents,4200000,"incident : coût unique 42 k€");
}
function reconcile(label){
 const s=state();
 const p=s.upstream?.sites?.[0];
 assert.ok(p,"site amont présent");
 assert.equal(p.raw,rep.raw,label+" · brut");
 assert.equal(p.product,rep.product,label+" · produit");
 assert.equal(p.repairUntil,rep.repairUntil,label+" · repairUntil");
 assert.equal(p.lastTick,rep.lastTick,label+" · lastTick");
 assert.deepEqual(p.last,rep.last,label+" · last");
 for(const k of ["extract","treated","produced","loss","shipped","costCents"])assert.equal(p.totals[k],rep.totals[k],label+" · totals."+k);
 assert.equal(p.totals.incidentCents,rep.totals.incidentCents,label+" · incidentCents");
 assert.equal(depot1().stock,rep.stock,label+" · stock dépôt");
 assert.equal(p.totals.extract,p.raw+p.product+p.totals.shipped+p.totals.loss,label+" · conservation extract=brut+produit+expédié+pertes");
 const rows=s.bankLedger.rows.filter(r=>r.id>lastLedgerId&&r.label.startsWith("Amont"));
 const ops=rows.filter(r=>r.label.startsWith("Amont · exploitation"));
 const inc=rows.filter(r=>r.label.startsWith("Amont · incident"));
 assert.equal(rows.length,ops.length+inc.length,label+" · zéro écriture amont orpheline");
 assert.equal(ops.length,rep.winOp,label+" · lignes exploitation");
 assert.equal(inc.length,rep.winInc,label+" · lignes incident");
 assert.ok(inc.every(r=>r.amount===-42),label+" · coût incident exact (−42)");
 const sumCents=ops.reduce((a,r)=>a+r.amount,0)*100000;
 assert.ok(Math.abs(sumCents+rep.winOpCents)<1e-6,label+" · somme exploitation exacte");
 lastLedgerId=s.bankLedger.next;
 rep.winOp=0;rep.winOpCents=0;rep.winInc=0;
 checkIncident();
}

// ——— B · Chantier de 864 ticks, puis mise en service idempotente ———
const rC=await advanceTo(rep.readyAt);
assert.ok(rC.j.game.t>=864,"chantier achevé à t="+rC.j.game.t);
modelTo(rC.j.game.t);
reconcile("construction");
assert.equal(site0().on,false,"chantier : toujours en construction");
assert.equal(site0().raw,0,"chantier : aucune extraction");
assert.equal(site0().lastTick,rC.j.game.t,"chantier : le tick amont tourne sans produire");
const cashB=state().cash;

const on1=await play({op:"action",action:{type:"upstreamActivate",id:1,on:true,requestRef:U[8]}},"upstream");
assert.ok(on1.j?.ok&&!on1.j.rejected,"activation : "+on1.text);
assert.match(on1.j?.msg??"",/Installation amont démarrée/,"feedback de démarrage");
assert.equal(site0().on,true,"site en service");
assert.equal(on1.j.marketReceipt.status,"completed","reçu d'activation complété");
assert.equal(on1.j.marketReceipt.amountCents,0,"activation : aucun débit");
rep.on=true; // la réplique démarre la production

const onReplay=await play({op:"action",action:{type:"upstreamActivate",id:1,on:true,requestRef:U[8]}},"upstream");
assert.deepEqual(onReplay.j?.marketReceipt,on1.j.marketReceipt,"rejeu activation : reçu strictement identique");
assert.equal(site0().on,true,"rejeu : toujours en service");

const gOn=await play({op:"action",action:{type:"upstreamActivate",id:1,on:true,requestRef:U[9]}},"upstream");
assert.equal(gOn.j.rejected,true,"réactivation refusée : "+gOn.text);
assert.match(gOn.j?.msg??"",/Installation indisponible ou déjà dans cet état/,"refus exact état déjà atteint");
assert.equal(receipts()[U[9]].rejected,true,"reçu refusé consigné");

const off=await play({op:"action",action:{type:"upstreamActivate",id:1,on:false,requestRef:U[10]}},"upstream");
assert.ok(off.j?.ok&&!off.j.rejected,"arrêt : "+off.text);
assert.match(off.j?.msg??"",/Installation amont arrêtée/,"feedback d'arrêt");
assert.equal(site0().on,false,"site arrêté");
const on2=await play({op:"action",action:{type:"upstreamActivate",id:1,on:true,requestRef:U[11]}},"upstream");
assert.ok(on2.j?.ok&&!on2.j.rejected,"redémarrage : "+on2.text);
assert.equal(site0().on,true,"site redémarré");

// ——— C · Torture faillite (avant la longue course) : trésorerie négative, coûts toujours postés ———
const rP=await advanceTo(912); // 48 ticks de production saine (865..912)
modelTo(rP.j.game.t);
reconcile("production initiale");
const opSum=state().bankLedger.rows.filter(r=>r.label.startsWith("Amont")&&r.label.includes("exploitation")).reduce((a,r)=>a+r.amount,0);
assert.ok(-opSum<10,"production saine : coûts minimes");
const cashB2=state().cash;
let fBank=state();fBank.cash=0.05;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(fBank));
await reload("?j1xc="+clock.ms);
assert.equal(state().cash,0.05,"faillite : trésorerie injectée à 0,05");
const rF=await advanceTo(960); // 48 ticks (913..960) en trésorerie négative
modelTo(rF.j.game.t);
const winOpF=rep.winOp;
reconcile("faillite");
assert.ok(state().cash<0,"faillite : trésorerie négative acceptée par la banque");
assert.ok(winOpF>0,"faillite : coûts d'exploitation toujours postés malgré le solde négatif");
assert.equal(site0().on,true,"faillite : pas d'arrêt automatique de la filière");
let fRest=state();fRest.cash=cashB2;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(fRest));
await reload("?j1xd="+clock.ms);

// ——— C · Extraction continue → stock : réplique fenêtre par fenêtre jusqu'à saturation ———
let rRun;
while(modeledT<864+1760){
 rRun=await advanceTo(modeledT+48);
 modelTo(rRun.j.game.t);
 reconcile("course t="+modeledT);
}
const pEnd=site0(),depEnd=depot1();
assert.equal(pEnd.product,OIL.productCap,"saturation : produit au plafond 64 000");
assert.equal(pEnd.raw,OIL.rawCap,"saturation : brut au plafond 96 000");
assert.ok(depEnd.stock>4999.9&&depEnd.stock<=5000.0000001,"saturation : stock dépôt plein (5000)");
assert.equal(rep.incidents,1,"course : un seul incident déterministe");
assert.equal(pEnd.totals.incidentCents,4200000,"course : coût d'incident unique");
assert.ok(pEnd.totals.extract>0,"course : extraction cumulée positive");

// Gel post-saturation : 50 ticks sans aucune écriture financière (room=0, plafonds atteints).
const totalsFrozen=JSON.parse(JSON.stringify(pEnd.totals));
const stockFrozen=depEnd.stock;
const rowsBefore=amontRows().length;
const rI=await advanceTo(modeledT+50);
modelTo(rI.j.game.t);
reconcile("gel post-saturation");
assert.deepEqual(site0().totals,totalsFrozen,"gel : totaux financiers inchangés");
assert.equal(depot1().stock,stockFrozen,"gel : stock inchangé");
assert.equal(site0().lastTick,rI.j.game.t,"gel : le tick continue mais zéro écriture financière");
assert.equal(rep.winOp,0,"gel : aucune ligne exploitation postée");

// ——— D · Vente : 120 barils du terminal → fret débité une fois, recette encaissée une seule fois ———
const depId=depot1().id;
const cashD=state().cash;
const saleIssue=await play({op:"gasSaleIssue",id:depId,amount:120},"fuels");
const sale=saleIssue.json?.order;
assert.ok(sale,"émission de vente : "+saleIssue.text);
assert.equal(sale.status,"issued");assert.equal(sale.family,"gas-sale");assert.equal(sale.fuel,"oil");assert.equal(sale.quantity,120);
assert.ok(sale.proceedsCents>0&&sale.freightCents>0,"prix du fioul structurellement positifs : recette et fret > 0");
assert.equal(sale.netCents,sale.proceedsCents-sale.freightCents,"net = recette − fret");
assert.equal(cents(sale.cost),sale.freightCents,"coût affiché = fret");
assert.equal(sale.at,null,"vente non programmée avant confirmation");
assert.ok(Math.abs(state().cash-cashD)<1e-9,"émission : aucun débit");
assert.equal(depot1().stock,rep.stock,"émission : stock intact");
assert.equal(depot1().stock,rep.stock,"réplique alignée avant expédition");

const saleDone=await play({op:"gasMarketConfirm",id:sale.id},"fuels");
const sold=saleDone.json?.order;
assert.equal(sold.status,"completed","vente confirmée");
assert.ok(sold.at>state().t,"arrivée programmée dans le futur");
const stC=state();
const saleRows=stC.bankLedger.rows.filter(r=>r.ref===sale.id);
assert.equal(saleRows.length,1,"fret : débit unique");
assert.ok(saleRows[0].amount<0,"fret : débit");
assert.equal(cents(-saleRows[0].amount),sold.freightCents,"fret exact au relevé");
assert.ok(Math.abs(stC.cash-(cashD-sold.cost))<1e-9,"trésorerie = avant − fret");
rep.stock-=120; // la réplique modélise l'expédition confirmée
assert.equal(depot1().stock,rep.stock,"stock expédié : plein − 120 (réplique alignée)");
const dispatch=stC.fuelDispatches.find(d=>d.ref===sale.id);
assert.ok(dispatch,"expédition programmée");
assert.equal(dispatch.amount,120);assert.equal(dispatch.key,"oil");assert.equal(dispatch.at,sold.at);
assert.equal(cents(dispatch.proceeds),sold.proceedsCents,"recette attendue au règlement");

const cashR=state().cash;
const saleReplay=await play({op:"gasMarketConfirm",id:sale.id},"fuels");
assert.deepEqual(saleReplay.json?.order,sold,"rejeu confirmation : même commande");
assert.ok(Math.abs(state().cash-cashR)<1e-9,"rejeu : pas de double fret");
assert.equal(state().bankLedger.rows.filter(r=>r.ref===sale.id).length,1,"rejeu : fret unique");
assert.equal(state().fuelDispatches.filter(d=>d.ref===sale.id).length,1,"rejeu : une seule expédition");

const arrivedS=await advanceTo(sold.at); // règlement + reprise de production dans la même fenêtre
modelTo(arrivedS.j.game.t);
reconcile("règlement vente");
const stS=state();
const credits=stS.bankLedger.rows.filter(r=>r.ref===sale.id&&r.amount>0);
assert.equal(credits.length,1,"recette unique au relevé");
assert.equal(cents(credits[0].amount),sold.proceedsCents,"recette exacte encaissée une seule fois");
assert.equal(stS.fuelDispatches.filter(d=>d.ref===sale.id).length,0,"expédition réglée");
const st3=await call("/api/gas-market/status",{id:sale.id},token);
assert.equal(st3.json?.fulfillment?.state,"settled","fulfillment réglé");

const cashS=state().cash;
const replayS=await play({op:"gasMarketConfirm",id:sale.id},"fuels");
assert.deepEqual(replayS.json?.order,sold,"rejeu après règlement : même commande");
assert.ok(Math.abs(state().cash-cashS)<1e-9,"rejeu : pas de double encaissement");
assert.equal(state().bankLedger.rows.filter(r=>r.ref===sale.id&&r.amount>0).length,1,"rejeu : recette unique");

// Relectures sans écriture (rattrapage terminé, vitesse inchangée).
const beforeReads=row();
await play({op:"read"},"upstream");
await play({op:"read"},"fuels");
assert.deepEqual(row(),beforeReads,"relectures : aucune écriture");

// ——— E · Invariants finaux ———
const pF=site0();
assert.equal(pF.totals.extract,pF.raw+pF.product+pF.totals.shipped+pF.totals.loss,"conservation finale : extract = brut + produit + expédié + pertes");
assert.ok(Math.abs(depot1().stock+120-pF.totals.shipped/1000)<1e-6,"conservation dépôt : stock + vente = Σ expédié/1000");
assert.equal(receipts()[U[2]].rejected,false,"reçu de construction conservé");
assert.equal(receipts()[U[8]].rejected,false,"reçu d'activation conservé");
assert.equal(receipts()[U[10]].rejected,false,"reçu d'arrêt conservé");
assert.equal(receipts()[U[11]].rejected,false,"reçu de redémarrage conservé");
for(const u of [U[0],U[1],U[3],U[4],U[7],U[9]])assert.equal(receipts()[u].rejected,true,"reçus de garde refusés");
assert.equal(receipts()[U[5]],undefined,"400 hors vue : pas de reçu");
assert.equal(receipts()[U[6]],undefined,"400 corps invalide : pas de reçu");
assert.equal(Object.keys(receipts()).length,10,"registre des reçus : exactement 10 entrées");
const vF=(await play({op:"read"},"upstream")).json?.ui?.upstream;
const aF=vF.assets[0];
assert.equal(aF.stage,"active","vue amont : site actif");
assert.equal(aF.depot.stock,depot1().stock,"vue amont : stock du dépôt");
assert.equal(aF.depot.capacity,5000,"vue amont : capacité du dépôt");
assert.equal(aF.depot.reserved,0,"vue amont : aucune livraison entrante");
assert.equal(aF.totals.shipped,pF.totals.shipped,"vue amont : totaux cohérents");

const eur=x=>(x/100000).toFixed(2);
console.log("OBSERVE : bassin pétrolier d'Aix secteur 1 « Étang de Berre » (capex "+eur(360000000)+" €, chantier 864 ticks, token "+qO.token+") ; mise en service idempotente (rejeu même reçu, état déjà atteint refusé, arrêt/redémarrage OK) ; extraction continue répliquée tick par tick : brut extrait "+pF.totals.extract+" → traité "+pF.totals.treated+" → produit "+pF.totals.produced+" (pertes "+pF.totals.loss+", expédié "+pF.totals.shipped+", coût "+eur(pF.totals.costCents)+" €) ; saturation : brut au plafond 96000, produit au plafond 64000, stock dépôt 5000, gel financier complet ; incident déterministe t="+tHit+" (gel 36 ticks, "+eur(4200000)+" € au relevé, coût unique) ; faillite : coûts postés en trésorerie négative, comptabilité exacte, pas d'arrêt automatique ; vente 120 barils : fret "+eur(sold.freightCents)+" € débité une fois, recette "+eur(sold.proceedsCents)+" € encaissée une seule fois, fulfillment settled ; conservation extract = brut + produit + expédié + pertes ; 10 reçus univoques (6 refus, 4 complétés), relectures sans écriture.");
sqlite.close();
try{rmSync(tmp,{recursive:true,force:true});}catch{}
console.log("PASS : J1-Extraction — construction → mise en service → extraction continue → stock → vente déterministes ; réplique moteur identique au tick, débits/recettes exacts au relevé, saturation + incident + faillite sous contrôle, zéro écriture orpheline, zéro double encaissement.");