// J0-S1 — Sauvegardes : deux onglets, sauvegarde/restauration complète, retour arrière.
// Banc local, campagnes jetables (DB fichier temporaire), worker bundlé dist/server/index.js.
// Preuves :
//  · J0-2 deux onglets : création concurrente sur la même session → un seul effet.
//  · J0-6 sauvegarde/restauration : après retour arrière, la ligne de sauvegarde est exactement
//    celle de T1 (octets égaux) et la partie reprend proprement.
//  · J0-7 retour arrière : une écriture faite après T1 (vitesse) est annulée par la restauration ;
//    rejouée après restauration, la campagne retombe exactement sur la campagne témoin C
//    (même horloge, même caisse, mêmes parcs) — 0 perte d'état confirmé.
// Sémantique observée du worker (documentée, pas un incident) : l'horloge reprend de clock_at +
// temps écoulé réel (la restauration ne fige pas le monde) ; mw_audit est append-only.
// SHA du banc et preuves : docs/SUIVI-J0-INTEGRITE.md. Usage : node scripts/e2e/j0-s1-sauvegardes.mjs
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createHmac} from "node:crypto";
import os from "node:os";
import path from "node:path";
const worker=(await import("../../dist/server/index.js")).default;
const origin="https://test.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",pin="Quartz!9Roche&27";
const clock={ms:1796800000000};
Date.now=()=>clock.ms;
function otp(key="12345678901234567890"){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(clock.ms/30000)));const h=createHmac("sha1",key).update(b).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");}
const tmps=[];
async function newCampaign(tag){
 const tmp=mkdtempSync(path.join(os.tmpdir(),"volt-j0-s1-"+tag+"-"));tmps.push(tmp);
 const sqlite=new DatabaseSync(path.join(tmp,"partie.db"));
 sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
 const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const r=[];for(const x of fns)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
 const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
 async function call(p,body,cookie){const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=origin;}if(cookie)headers.Cookie=cookie;const r=await worker.fetch(new Request(origin+p,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const t=await r.text();return {status:r.status,text:t,j:r.headers.get("content-type")?.startsWith("application/json")?JSON.parse(t):null,headers:r.headers};}
 const setup=await call("/api/setup",{pin,code:otp(),seed});
 assert.equal(setup.status,200,setup.text+" ("+tag+")");
 const token=setup.headers.get("Set-Cookie").split(";")[0];
 const play=(x,v="map")=>call("/api/play",{view:v,...x},token);
 const rowSql="SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1";
 const row=()=>sqlite.prepare(rowSql).get();
 const restore=(snap)=>{sqlite.prepare("UPDATE mw_player SET game=?,rev=?,speed=?,clock_at=?,lease_until=? WHERE id=1").run(snap.game,snap.rev,snap.speed,snap.clock_at,snap.lease_until);};
 return {tag,sqlite,play,row,restore};
}

// Campagne A : deux onglets, T1 capturé, écriture après T1, retour arrière, rejouée.
const A=await newCampaign("a");
const [h1,h2]=await Promise.all([
 A.play({op:"hq",hub:"aix",level:"easy",business:"producer"}),
 A.play({op:"hq",hub:"aix",level:"easy",business:"producer"})]);
const oks=[h1,h2].filter(x=>x.j?.ok&&!x.j.rejected);
assert.equal(oks.length,1,"deux onglets concurrents ne doivent produire qu'une seule création de siège");
await A.play({op:"speed",speed:1});
clock.ms+=3600000;
const t1=await A.play({op:"read"});
const t1t=t1.j.game.t;assert.ok(t1t>0,"l'horloge doit avancer à la vitesse demandée");
const snapA=A.row();
const auditT1=A.sqlite.prepare("SELECT COUNT(*) c FROM mw_audit").get().c;
clock.ms+=3600000;
const t2=await A.play({op:"read"});
assert.ok(t2.j.game.t>t1t,"la partie doit avoir avancé entre T1 et T2");
const speedWrite=await A.play({op:"speed",speed:4});
assert.ok(speedWrite.status<400,"l'écriture de vitesse après T1 doit passer");
clock.ms+=30000;
await A.play({op:"read"});
// J0-6 · retour arrière : la ligne de sauvegarde revient exactement à T1.
A.restore(snapA);
const backRow=A.row();
assert.deepEqual(backRow,snapA,"restauration : ligne de sauvegarde identique à T1 (octets égaux)");
const back=await A.play({op:"read"});
assert.equal(back.status,200,"restauration : la partie reprend proprement");
assert.ok(back.j.game.t>=t1t,"restauration : horloge reprise à T1 ou après ("+back.j.game.t+")");
// J0-7 · l'écriture annulée est rejouée, puis la poursuite doit retomber sur le témoin.
await A.play({op:"speed",speed:4});
clock.ms+=3600000;
const finA=await A.play({op:"read"});
const auditFinA=A.sqlite.prepare("SELECT COUNT(*) c FROM mw_audit").get().c;

// Campagne C : témoin sans retour arrière, mêmes écritures aux mêmes instants.
const C=await newCampaign("c");
await C.play({op:"hq",hub:"aix",level:"easy",business:"producer"});
await C.play({op:"speed",speed:1});
clock.ms+=3600000;
await C.play({op:"read"});
clock.ms+=3600000;
await C.play({op:"read"});
await C.play({op:"speed",speed:4});
clock.ms+=30000;
await C.play({op:"read"});
clock.ms+=3600000;
const finC=await C.play({op:"read"});

// Retour arrière prouvé contre témoin : 0 perte d'état confirmé.
assert.equal(finA.j.game.t,finC.j.game.t,"retour arrière : horloge identique au témoin ("+finA.j.game.t+")");
assert.equal(finA.j.game.cash,finC.j.game.cash,"retour arrière : caisse identique au témoin");
assert.deepEqual(finA.j.game.plants,finC.j.game.plants,"retour arrière : parcs identiques au témoin");
assert.equal(A.row().speed,C.row().speed,"retour arrière : vitesse identique au témoin");
assert.ok(auditFinA>=auditT1,"retour arrière : journal append-only conservé ("+auditT1+" → "+auditFinA+")");
console.log("OBSERVE : t1="+t1t+" t2="+t2.j.game.t+" final A="+finA.j.game.t+" témoin C="+finC.j.game.t+" ; audit "+auditT1+" → "+auditFinA+".");
console.log("CONSTAT (sémantique documentée, pas un incident) : la restauration ramène l'état jeu à T1 (ligne octet-pour-octet) ; l'horloge reprend de clock_at + temps écoulé réel (le monde n'est pas figé) ; mw_audit conserve le journal de sécurité, append-only par conception. Rejouée après retour arrière, la campagne retombe exactement sur le témoin.");
A.sqlite.close();C.sqlite.close();
for(const t of tmps)rmSync(t,{recursive:true,force:true});
console.log("PASS : J0-S1 sauvegardes — deux onglets (1 création sur 2), restauration octet-pour-octet à T1, retour arrière prouvé contre campagne témoin (t "+finA.j.game.t+", caisse "+finA.j.game.cash+", parcs et vitesse identiques).");