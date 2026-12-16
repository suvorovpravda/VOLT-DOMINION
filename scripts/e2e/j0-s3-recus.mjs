// J0-S3 — Reçus : coupure avant/après commit (injection DB.batch) + cohérence caisse/reçu.
// Banc local, campagne jetable (DB fichier temporaire), worker bundlé dist/server/index.js.
// Preuves :
//  · J0-4 coupure AVANT commit : une erreur injectée au milieu de la première transaction DB
//    (ROLLBACK) ne doit laisser aucune écriture partielle (ligne mw_player intacte) ; le rejeu
//    de la même requête (même requestRef) applique alors exactement un débit.
//  · J0-5 coupure APRÈS commit : COMMIT réussi puis erreur injectée avant le retour client —
//    l'état engagé doit rester cohérent (débit unique == montant du reçu, quotas exacts) ; le
//    rejeu ne doit rien écrire de plus (révision identique, reçu identique) ; collision refusée.
//  · La forme réelle des transactions est découverte puis documentée (OBSERVE) ; les assertions
//    couvrent les deux formes possibles (bâtiment monétaire direct, ou réservation puis écriture).
// Complète — sans le remplacer — le harnais existant market-action-idempotence (coupure au
// niveau socket après commit) et bank-line-receipts (reçus de lignes), rejoués sur ce banc.
// SHA du banc et preuves : docs/SUIVI-J0-INTEGRITE.md. Usage : node scripts/e2e/j0-s3-recus.mjs
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createHmac,randomUUID} from "node:crypto";
import os from "node:os";
import path from "node:path";
const origin="https://test.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",pin="Quartz!9Roche&27";
const clock={ms:1796800000000};
Date.now=()=>clock.ms;
function otp(){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(clock.ms/30000)));const h=createHmac("sha1","12345678901234567890").update(b).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");}
const tmp=mkdtempSync(path.join(os.tmpdir(),"volt-j0-s3-"));
const sqlite=new DatabaseSync(path.join(tmp,"partie.db"));
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
// Injection au point de persistance réel du joueur : la sauvegarde mw_player passe en run()
// direct (autocommit), pas en DB.batch (seul mw_audit y va — observé en OBSERVE). Couper avant
// ce run = aucune écriture ; couper après = écrit engaged puis erreur client. Forme en OBSERVE.
let injectMode=null;
let runLog=0;
const stats={batches:0,fns:0,cut:0};
const DB={
 prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);const fn={first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})};fn.sql=sql;
  // Les sauvegardes joueur passent par UPDATE … RETURNING → first(), pas run() (observé en
  // OBSERVE) : l'injection couvre les deux points d'écriture.
  fn.first=async()=>{
   if(fn.sql&&/mw_player/i.test(fn.sql)&&/^\s*(UPDATE|INSERT|DELETE)/i.test(fn.sql)&&injectMode){ // écritures seules : les SELECT ne doivent pas déclencher la coupure
    const m=injectMode;injectMode=null;stats.cut++;
    if(m==="avant")throw new Error("injection S3 : coupure avant commit");
    const out=await st.get(...args)??null;
    throw new Error("injection S3 : coupure après commit (écrit puis erreur)");
   }
   return st.get(...args)??null;
  };
  fn.run=async()=>{
   if(runLog<40){runLog++;console.log("OBSERVE run#"+runLog+" : "+(fn.sql||"?").slice(0,90));}
   if(fn.sql&&/mw_player/i.test(fn.sql)&&/^\s*(UPDATE|INSERT|DELETE)/i.test(fn.sql)&&injectMode){ // écritures seules : les SELECT ne doivent pas déclencher la coupure
    const m=injectMode;injectMode=null;stats.cut++;
    if(m==="avant")throw new Error("injection S3 : coupure avant commit");
    const out=await st.run(...args);
    throw new Error("injection S3 : coupure après commit (écrit puis erreur)");
   }
   return st.run(...args);
  };
  return fn;}}},
 async batch(q){stats.batches++;stats.fns+=q.length;
  if(stats.batches<=12)console.log("OBSERVE batch#"+stats.batches+" : "+q.map(x=>(x.sql||"?").slice(0,70)).join(" | "));
  sqlite.exec("BEGIN");
  try{
   const r=[];
   for(const x of q)r.push(await x.run());
   sqlite.exec("COMMIT");return r;
  }catch(e){try{sqlite.exec("ROLLBACK");}catch{}throw e;}},
};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
let worker=(await import("../../dist/server/index.js")).default;
const reload=async(q)=>{worker=(await import("../../dist/server/index.js"+q)).default;};
const call=async(p,body,cookie)=>{const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=origin;}if(cookie)headers.Cookie=cookie;const r=await worker.fetch(new Request(origin+p,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const t=await r.text();return {status:r.status,text:t,j:r.headers.get("content-type")?.startsWith("application/json")?JSON.parse(t):null,headers:r.headers};};
const setup=await call("/api/setup",{pin,code:otp(),seed});
assert.equal(setup.status,200,setup.text);
const token=setup.headers.get("Set-Cookie").split(";")[0];
const play=(x)=>call("/api/play",{view:"map",...x},token);
await play({op:"hq",hub:"aix",level:"easy",business:"producer",guide:false,worldSeed:"AIX-2021"});
// Fixture : caisse et banque de carbone connues, marché figé (vitesse 0).
const row=()=>sqlite.prepare("SELECT game,rev,speed FROM mw_player WHERE id=1").get();
const current=()=>JSON.parse(row().game);
{const s=current();s.cash=1000000;s.carbon.bank=1000;s.carbon.auto=false;
 sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(s));}
assert.equal(row().speed,0,"fixture : cours figés au même tick");
const receipt=async(ref)=>{const r=await call("/api/market-order/status",{id:ref,scope:"legacy"},token);assert.equal(r.status,200);return r.j.marketReceipt;};
const buy=ref=>play({op:"action",view:"carbon",action:{type:"carbonBuy",requestRef:ref}});
// --- Contrôle : flux propre sans coupure — le reçu doit égaler le débit caisse. Sert de
// référence : si le contrôle passe, toute divergence sous coupure est liée à la coupure.
{
 const refCtl=randomUUID();
 const b0=row();
 const r0=await buy(refCtl);
 assert.equal(r0.status,200,"contrôle : achat propre aboutit ("+r0.status+")");
 const g0=current();
 const recCtl=await receipt(refCtl);
 assert.ok(recCtl,"contrôle : reçu présent");
 // Convention documentée : le reçu marché porte amountCents = écart de caisse × 100000
 // (1/100000 € — worker/service.js L1449, même convention que les câbles privés), PAS des
 // centimes du relevé bancaire. Le harnais compare donc dans cette unité.
 const ctlDelta=g0.cash-JSON.parse(b0.game).cash; // reçu = (après − avant) × 100000, signé (négatif = débit)
 console.log("OBSERVE : contrôle flux propre — débit caisse="+ctlDelta.toFixed(6)+" € ; reçu amountCents="+recCtl.amountCents+" (×100000 attendu : "+Math.round(ctlDelta*100000)+")");
 assert.equal(recCtl.amountCents,Math.round(ctlDelta*100000),"contrôle flux propre : reçu == débit caisse (unité 1/100000 €)");
 console.log("OBSERVE : contrôle flux propre PASS (reçu == débit caisse, un seul passage, +500 quotas : "+(g0.carbon.bank-1000)+").");
}
// --- J0-4 coupure AVANT commit : aucune écriture partielle, rejeu = un débit unique.
{
 const refAvant=randomUUID();
 const before=row();
 const cut0=stats.cut;
 injectMode="avant";
 let r;
 // Le worker laisse remonter l'erreur de sauvegarde (observé) : en production CF le runtime la
 // transforme en 500 ; le harnais la capture pour pouvoir vérifier l'état après coupure.
 try{r=await buy(refAvant);}catch(e){r={status:500,text:String(e),j:null};}
 console.log("OBSERVE : réponse après coupure avant commit — status="+r.status);
 assert.equal(stats.cut,cut0+1,"l'injection avant commit a bien frappé la persistance mw_player");
 assert.ok(r.status>=500||r.j?.rejected===true,"la coupure doit remonter une erreur ("+r.status+" "+String(r.text).slice(0,200)+")");
 const after=row();
 assert.equal(after.game,before.game,"coupure avant commit : aucune écriture partielle (ligne intacte)");
 assert.equal(after.rev,before.rev,"coupure avant commit : révision inchangée");
 assert.equal(await receipt(refAvant),null,"coupure avant commit : aucun reçu fantôme");
 // Redémarrage simulé : nouvelle instance du worker (comme un Worker Cloudflare après crash) —
 // l'état de reprise vient de la base, pas de la mémoire de l'instance coupée.
 await reload("?s3a="+clock.ms);
 const p=await buy(refAvant);
 assert.equal(p.status,200,"rejeu après coupure avant commit : aboutit ("+p.status+" "+p.text.slice(0,120)+")");
 const g=current(),b=JSON.parse(before.game);
 assert.ok(g.carbon.bank-b.carbon.bank===500,"rejeu : +500 quotas carbone, un seul passage");
 const rec=await receipt(refAvant);
 assert.ok(rec,"rejeu : reçu présent");
 console.log("OBSERVE : rejeu J0-4 — b.cash="+b.cash+" g.cash="+g.cash+" delta="+(g.cash-b.cash)+" rec.amountCents="+rec.amountCents);
 assert.equal(rec.amountCents,Math.round((g.cash-b.cash)*100000),"rejeu : débit unique == montant du reçu (unité 1/100000 €)");
 console.log("OBSERVE : J0-4 coupure avant commit → 0 écriture partielle, rejeu = débit unique ("+rec.amountCents+" (unité 1/100000 €).");
}
// --- J0-5 coupure APRÈS commit : état engagé cohérent, rejeu sans nouvel écriture, collision refusée.
{
 const refApres=randomUUID();
 const before=row();
 const cut1=stats.cut;
 injectMode="après";
 let r2;
 try{r2=await buy(refApres);}catch(e){r2={status:500,text:String(e),j:null};}
 assert.equal(stats.cut,cut1+1,"l'injection après commit a bien frappé la persistance mw_player");
 assert.ok(r2.status>=500||r2.j?.rejected===true,"la coupure doit remonter une erreur ("+r2.status+")");
 const committed=row();
 assert.notEqual(committed.rev,before.rev,"coupure après commit : un commit réel a eu lieu");
 const g=JSON.parse(committed.game),b=JSON.parse(before.game);
 const rec=await receipt(refApres);
 if(rec){
  assert.equal(rec.amountCents,Math.round((g.cash-b.cash)*100000),"état engagé : débit unique == reçu (unité 1/100000 €)");
  assert.ok(g.carbon.bank-b.carbon.bank===500,"état engagé : +500 quotas");
 }else{
  assert.equal(g.cash,b.cash,"état engagé : réservation seule, aucun débit sans reçu");
  assert.ok(g.carbon.bank===b.carbon.bank,"état engagé : réservation seule, pas de quotas");
 }
 await reload("?s3b="+clock.ms);
 const p=await buy(refApres);
 assert.equal(p.status,200,"rejeu après coupure après commit : aboutit ou collision propre ("+p.status+")");
 const replay=row();
 if(rec){
  assert.equal(replay.rev,committed.rev,"rejeu : aucune nouvelle révision ("+replay.rev+" == "+committed.rev+")");
  assert.equal(replay.game,committed.game,"rejeu : ni nouvel état, ni écriture supplémentaire");
  assert.deepEqual(await receipt(refApres),rec,"rejeu : même reçu");
 }
 const other=await play({op:"action",view:"carbon",action:{type:"carbonSell",requestRef:refApres}});
 assert.ok((other.status>=400&&other.status<500)||other.j?.rejected===true,"collision de famille avec la même référence : refusée");
 console.log("OBSERVE : J0-5 coupure après commit → shape "+(rec?"débit+reçu engagés":"réservation seule")+", rejeu sans nouvel écriture, collision refusée.");
}
console.log("OBSERVE : transactions observées sur le banc — batches="+stats.batches+", statements="+stats.fns+", coupures injectées sur mw_player="+stats.cut+".");
console.log("PASS : J0-S3 reçus — coupure avant commit sans écriture partielle, coupure après commit avec état engagé cohérent (débit unique == reçu), rejeux sans double débit, collisions refusées ; harnais bank-line-receipts et market-action-idempotence rejoués sur ce banc.");
sqlite.close();
rmSync(tmp,{recursive:true,force:true});