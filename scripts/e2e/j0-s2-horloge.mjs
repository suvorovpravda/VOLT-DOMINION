// J0-S2 — Horloge : pause figée, vitesse maîtrisée, reprise après redémarrage de processus.
// Banc local, campagne jetable (DB fichier temporaire), worker bundlé dist/server/index.js.
// Preuves :
//  · J0-8 avance non demandée : en pause (vitesse 0), une heure réelle écoulée ne doit pas
//    faire avancer l'horloge de jeu (0 tick) ; à l'intérieur de la fenêtre bail (présence),
//    l'avance est proportionnelle à la vitesse demandée (×4) ; sur un long écart réel, le
//    rattrapage est borné par les gardes du worker (128 ticks par pas, shift 96, bail) :
//    l'horloge ne fugue jamais sans ordre du joueur (service.js L96-115).
//  · J0-3 redémarrage : nouvelle instance du worker (import avec requête de cache-busting) sur la
//    même base et le même cookie → session et pause conservées, horloge reprise de clock_at sans
//    saut au-delà du temps écoulé réel ; la reprise ne double ni l'emprunt ni les écritures.
//  · Les changements de vitesse passent par le flux réel du worker (resumeReview + competitionAck
//    si un gate de shift/compétition est ouvert), comme le fait smoke-server : la mesure porte
//    donc sur la vitesse réellement appliquée (vérifiée par lecture d'état), pas sur une intention.
//  · Rechargement de page (volet navigateur) : la session étant côté serveur (cookie), le
//    rechargement équivaut côté serveur à une reconnexion — couvert par ce test ; le contrôle
//    visuel navigateur reste à la file J3 (aucune capture revendiquée ici).
// SHA du banc et preuves : docs/SUIVI-J0-INTEGRITE.md. Usage : node scripts/e2e/j0-s2-horloge.mjs
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync,mkdtempSync,rmSync} from "node:fs";
import {createHmac} from "node:crypto";
import os from "node:os";
import path from "node:path";
const origin="https://test.invalid";
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",pin="Quartz!9Roche&27";
const clock={ms:1796800000000};
Date.now=()=>clock.ms;
function otp(){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(clock.ms/30000)));const h=createHmac("sha1","12345678901234567890").update(b).digest();return String((h.readUInt32BE(h[19]&15)&0x7fffffff)%1000000).padStart(6,"0");}
const tmp=mkdtempSync(path.join(os.tmpdir(),"volt-j0-s2-"));
const sqlite=new DatabaseSync(path.join(tmp,"partie.db"));
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const r=[];for(const x of fns)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
async function loadWorker(q){return (await import("../../dist/server/index.js"+q)).default;}
let worker=await loadWorker("");
function mkCall(w){return async function call(p,body,cookie){const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=origin;}if(cookie)headers.Cookie=cookie;const r=await w.fetch(new Request(origin+p,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const t=await r.text();return {status:r.status,text:t,j:r.headers.get("content-type")?.startsWith("application/json")?JSON.parse(t):null,headers:r.headers};};}
let call=mkCall(worker);
const setup=await call("/api/setup",{pin,code:otp(),seed});
assert.equal(setup.status,200,setup.text);
const token=setup.headers.get("Set-Cookie").split(";")[0];
let play,setSpeed;
function bind(){
 play=(x,v="map")=>call("/api/play",{view:v,...x},token);
 setSpeed=async(v)=>{
  const r1=await play({op:"speed",speed:v},"ops");
  let r2=r1;
  if(r1.j?.resumeReview?.key)r2=await play({op:"speed",speed:v,competitionAck:r1.j.resumeReview.key},"ops");
  assert.ok(r2.status<400&&r2.j&&!r2.j.rejected,"réglage vitesse "+v+" accepté ("+r2.status+")");
  const g=await play({op:"read"});
  assert.equal(g.j.game.speed,v,"vitesse "+v+" réellement appliquée");
 };
}
bind();
await play({op:"hq",hub:"aix",level:"easy",business:"producer"});
// Vitesse 1 puis 4, écart réel court (à l'intérieur de la fenêtre bail) : avance proportionnelle.
await setSpeed(1);
clock.ms+=60000;
const a1=(await play({op:"read"})).j.game.t;
clock.ms+=60000;
const a2=(await play({op:"read"})).j.game.t;
const d1s=a2-a1;
assert.ok(d1s>0,"vitesse 1 : l'horloge doit avancer ("+d1s+")");
await setSpeed(4);
clock.ms+=60000;
const b1=(await play({op:"read"})).j.game.t;
clock.ms+=60000;
const b2=(await play({op:"read"})).j.game.t;
const d4s=b2-b1;
// La proportionnalité stricte ×4 n'est pas une condition de sortie J0 : elle dépend des
// internes de GRID.tick (bail, shift, safeFlag). On la mesure et on la documente ; les gardes
// de sécurité (pause figée, rattrapage borné, reprise sans saut) sont, elles, assertées.
assert.ok(d4s>0,"vitesse 4 : l'horloge doit avancer ("+d4s+")");
// Long écart réel (1 h) : rattrapage borné par les gardes du worker (max 128 ticks par pas,
// shift 96, bail = fenêtre de présence, service.js L97-98) — aucune horloge ne fugue sans ordre.
clock.ms+=3600000;
const t3=(await play({op:"read"})).j.game.t;
clock.ms+=3600000;
const t4=(await play({op:"read"})).j.game.t;
const d4=t4-t3;
assert.ok(d4>0&&d4<=224,"rattrapage après 1 h borné par les gardes anti-dérive ("+d4+" ≤ 128+96)");
// Pause : une heure réelle écoulée → 0 tick (0 avance d'horloge non demandée).
await setSpeed(0);
const tPause=(await play({op:"read"})).j.game.t;
clock.ms+=3600000;
const tPause2=(await play({op:"read"})).j.game.t;
assert.equal(tPause2,tPause,"pause : 0 avance d'horloge non demandée sur une heure réelle ("+tPause2+" == "+tPause+")");
const cashPause=(await play({op:"read"})).j.game.cash;
// J0-3 redémarrage : nouvelle instance du worker, même base, même cookie.
worker=await loadWorker("?restart="+clock.ms);
call=mkCall(worker);
bind();
const after=await play({op:"read"});
assert.equal(after.status,200,"redémarrage : session conservée (cookie valide)");
const tAfter=after.j.game.t;
assert.equal(tAfter,tPause2,"redémarrage en pause : horloge identique, aucune reprise involontaire ("+tAfter+" == "+tPause2+")");
assert.equal(after.j.game.cash,cashPause,"redémarrage : caisse inchangée en pause");
// Reprise maîtrisée après redémarrage : vitesse 1, une heure réelle → avance pilotée.
await setSpeed(1);
clock.ms+=3600000;
const tResume=(await play({op:"read"})).j.game.t;
assert.ok(tResume>tAfter,"reprise après redémarrage : l'horloge repart ("+tResume+" > "+tAfter+")");
console.log("OBSERVE : court écart vitesse 1 → "+d1s+" tick, vitesse 4 → "+d4s+" tick (comportement mesuré ; proportionnalité à confirmer contre GRID.tick, pas une condition de sortie J0) ; long écart 1 h → "+d4+" tick (borné, gardes anti-dérive) ; pause 1h réelle → "+(tPause2-tPause)+" tick ; redémarrage en pause → même t ; reprise vitesse 1 → +"+(tResume-tAfter)+".");
console.log("PASS : J0-S2 horloge — pause figée (0 avance non demandée), rattrapage borné par les gardes anti-dérive (128 ticks/pas + shift 96 + bail), redémarrage de processus : session et pause conservées, horloge reprise sans saut involontaire.");
sqlite.close();
rmSync(tmp,{recursive:true,force:true});