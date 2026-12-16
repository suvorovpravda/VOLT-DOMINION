// J1-Conduite — poste de conduite / chaîne de combustible : feedback immédiat exact, débits exacts, zéro dérive.
// Banc local, campagne jetable (DB fichier temporaire), worker bundlé dist/server/index.js.
// Parcours attendus (docs/PLAN-SUITE.md §2) :
//  A · Chaîne de conduite : location dépôt → chantier groupe → conduite refusée avant livraison →
//      conduite commandée (débit exact 80) → démarrage refusé avant essais → groupe en service →
//      devis gaz (gasMarketIssue) → confirmation (débit exact, incoming) → réception (stock exact).
//  B · Exercice du poste : exercice accepté (feedback immédiat) → second exercice refusé →
//      astreinte (intervene) accélère → rétablissement → nouvel exercice en cooldown.
//  C · Zéro dérive : 0 tick non demandé en pause ; 30 lectures en bascules rapides sans écriture ;
//      saut d'horloge 1 h en pause sans tick ; redémarrage à froid (réimport worker) sans dérive.
//  D · Gardes H₂ : h2Build accepté ; h2Toggle avant livraison refusé ; h2Mode invalide → 400.
// SHA du banc et preuves : docs/SUIVI-J1-CONDUITE.md. Usage : node scripts/e2e/j1-conduite.mjs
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
const tmp=mkdtempSync(path.join(os.tmpdir(),"volt-j1-conduite-"));
const sqlite=new DatabaseSync(path.join(tmp,"partie.db"));
sqlite.exec(readFileSync(new URL("../../drizzle/0000_player.sql",import.meta.url),"utf8"));
const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const r=[];for(const x of fns)r.push(await x.run());sqlite.exec("COMMIT");return r;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
async function call(p,body,cookie){const headers={};if(body!==undefined){headers["Content-Type"]="application/json";headers.Origin=origin;}if(cookie)headers.Cookie=cookie;const r=await worker.fetch(new Request(origin+p,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)}),env);const t=await r.text();return {status:r.status,text:t,j:r.headers.get("content-type")?.startsWith("application/json")?JSON.parse(t):null,headers:r.headers};}
const reload=async(q)=>{worker=(await import("../../dist/server/index.js"+q)).default;};

const setup=await call("/api/setup",{pin,code:otp(),seed});
assert.equal(setup.status,200,setup.text);
const token=setup.headers.get("Set-Cookie").split(";")[0];
const play=(x,v="map")=>call("/api/play",{view:v,...x},token);
const rowSql="SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1";
const row=()=>sqlite.prepare(rowSql).get();
const state=()=>JSON.parse(row().game);
const infra=(key)=>state().fuelInfrastructure?.find(x=>x.key===key);

// Campagne jetable, fixture de trésorerie avant toute action économique.
const hq=await play({op:"hq",hub:"aix",level:"easy",business:"producer"});
assert.ok(hq.j?.ok&&!hq.j.rejected,"création du siège : "+hq.text);
const fix=state();fix.cash=200000;
sqlite.prepare("UPDATE mw_player SET game=? WHERE id=1").run(JSON.stringify(fix));
await reload("?j1c="+clock.ms); // fixture visible par le worker (réimport à froid)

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

// ——— Parcours A · chaîne de conduite ———
const cashFix=state().cash;assert.equal(cashFix,200000,"fixture de trésorerie");
const rent=await play({op:"action",view:"energy",action:{type:"gasRent",k:"depot",z:0}});
assert.ok(rent.j?.ok&&!rent.j.rejected,"location dépôt : "+rent.text);
assert.match(rent.j.msg,/Location confirmée/,"feedback location dépôt");
assert.equal(state().cash,cashFix-145,"débit location exact (rent 145)");
const depot=infra("depot");assert.ok(depot,"dépôt gaz présent");assert.equal(depot.on,true,"dépôt loué en service");assert.equal(depot.stock,0);
const build=await play({op:"action",view:"energy",action:{type:"gasBuild",k:"group",z:0}});
assert.ok(build.j?.ok&&!build.j.rejected,"chantier groupe : "+build.text);
assert.match(build.j.msg,/Chantier commandé/,"feedback chantier groupe");
assert.equal(state().cash,cashFix-145-360,"débit chantier exact (cost 360)");
const group=infra("group");assert.ok(group,"groupe présent");assert.equal(group.on,false,"groupe pas encore en service");assert.equal(group.feedAt,null);
const feedEarly=await play({op:"action",view:"energy",action:{type:"gasFeed",id:group.id}});
assert.equal(feedEarly.j?.rejected,true,"conduite avant livraison du groupe : refusée");
assert.equal(feedEarly.j.msg,"Livre le groupe et mets le dépôt du même secteur en service avant de commander la conduite.","feedback refus anticipé exact");
assert.equal(state().cash,cashFix-145-360,"refus anticipé : aucun débit");
const arrived=await advanceTo(group.at);
const cashA=state().cash; // capture juste avant l'action : zéro tick entre les deux
const feed=await play({op:"action",view:"energy",action:{type:"gasFeed",id:group.id}});
assert.ok(feed.j?.ok&&!feed.j.rejected,"conduite après livraison : "+feed.text);
assert.match(feed.j.msg,/Conduite commandée/,"feedback conduite commandée");
const afterFeed=state();
assert.equal(afterFeed.cash,cashA-80,"débit conduite exact (feedCost 80)");
assert.equal(afterFeed.fuelInfrastructure.find(x=>x.id===group.id).feedAt,arrived.j.game.t+72,"feedAt = t + 6 h simulées");
const toggleEarly=await play({op:"action",view:"energy",action:{type:"gasToggle",id:group.id,k:"group"}});
assert.equal(toggleEarly.j?.rejected,true,"démarrage groupe avant essais : refusé");
assert.equal(toggleEarly.j.msg,"Le dépôt et la conduite doivent être opérationnels avant le démarrage.","feedback refus démarrage exact");
assert.equal(state().fuelInfrastructure.find(x=>x.id===group.id).on,false);
const feedReady=await advanceTo(afterFeed.fuelInfrastructure.find(x=>x.id===group.id).feedAt);
const toggle=await play({op:"action",view:"energy",action:{type:"gasToggle",id:group.id,k:"group"}});
assert.ok(toggle.j?.ok&&!toggle.j.rejected,"démarrage après essais : "+toggle.text);
assert.match(toggle.j.msg,/en service/,"feedback groupe en service");
assert.equal(state().fuelInfrastructure.find(x=>x.id===group.id).on,true);
// Devis gaz → confirmation → réception (débits exacts, stock exact).
const cashPre=state().cash;
const issue=await call("/api/play",{op:"gasMarketIssue",view:"fuels",id:depot.id,k:"market",amount:100},token);
assert.equal(issue.status,200,"devis gaz : "+issue.text);
assert.equal(issue.j?.order?.status,"issued","devis émis");
const orderId=issue.j.order.id,cost=issue.j.order.cost;
assert.ok(/^gm-/.test(orderId)&&cost>0,"devis identifié et chiffré");
const confirm=await call("/api/play",{op:"gasMarketConfirm",view:"fuels",id:orderId},token);
assert.equal(confirm.status,200,"confirmation devis : "+confirm.text);
assert.equal(confirm.j?.order?.status,"completed","devis confirmé");
const afterConfirm=state();
assert.equal(afterConfirm.cash,cashPre-cost,"débit gaz exact (devis)");
const dep1=afterConfirm.fuelInfrastructure.find(x=>x.id===depot.id);
assert.equal(dep1.incoming?.reduce((n,j)=>n+j.amount,0),100,"100 MWh en transit");
const delivered=await advanceTo(dep1.incoming[0].at);
const dep2=state().fuelInfrastructure.find(x=>x.id===depot.id);
assert.equal(dep2.stock,100,"réception : stock exact 100 MWh");
assert.equal(delivered.j.game.t>=dep1.incoming[0].at,true);

// ——— Parcours B · exercice du poste de conduite ———
const ex=await play({op:"action",view:"ops",action:{type:"exercise"}});
assert.ok(ex.j?.ok&&!ex.j.rejected,"exercice : "+ex.text);
assert.match(ex.j.msg,/Exercice : interconnexion dégradée/,"feedback exercice immédiat");
const opsView=await play({op:"read",view:"ops"});
assert.equal(opsView.j?.ui?.incident?.exercise,true,"incident d'exercice visible dans la vue ops");
const ex2=await play({op:"action",view:"ops",action:{type:"exercise"}});
assert.equal(ex2.j?.rejected,true,"second exercice pendant intervention : refusé");
assert.equal(ex2.j.msg,"Une intervention est déjà en cours.","feedback refus exercice exact");
const cashI=state().cash;
const interv=await play({op:"action",view:"ops",action:{type:"intervene"}});
assert.ok(interv.j?.ok&&!interv.j.rejected,"astreinte : "+interv.text);
assert.match(interv.j.msg,/Équipe d’astreinte mobilisée/,"feedback astreinte");
assert.equal(state().cash,cashI-135,"débit astreinte exact (INTERVENTION 135)");
const st=state();const inc=st.incident;assert.equal(inc.expedite,true);assert.equal(inc.at,st.t+36,"rétablissement avancé à 3 h");
await advanceTo(inc.at+1);
const opsAfter=await play({op:"read",view:"ops"});
assert.equal(opsAfter.j?.ui?.incident?.exercise!==true,true,"exercice rétabli (incident résolu ou non-exercice)");
const ex3=await play({op:"action",view:"ops",action:{type:"exercise"}});
assert.equal(ex3.j?.rejected,true,"exercice trop tôt après rétablissement : refusé");
assert.match(ex3.j.msg,/24 h simulées|déjà en cours/,"feedback cooldown exercice");

// ——— Parcours C · zéro dérive / stress ———
await setSpeed(0);
const snap=state();const snapRow=row();
let reads=0;
for(let i=0;i<30;i++){const v=["ops","energy","market","mining","map","carbon"][i%6];const r=await play({op:"read",view:v});assert.ok(r.status<400&&r.j?.ok,"bascule "+v+" : "+r.text);reads++;}
const afterReads=state();
assert.equal(afterReads.t,snap.t,"30 lectures en bascules rapides : 0 tick non demandé");
assert.equal(afterReads.cash,snap.cash,"30 lectures : caisse inchangée");
assert.equal(row().rev,snapRow.rev,"30 lectures : aucune écriture (rev inchangé)");
clock.ms+=3600000;
const afterJump=await play({op:"read"});
assert.equal(afterJump.status,200,"lecture après saut d'horloge : "+afterJump.text);
assert.ok(afterJump.j?.game,"réponse avec état jeu après saut d'horloge");
assert.equal(afterJump.j.game.t,snap.t,"saut d'horloge 1 h en pause : 0 tick");
const revBeforeRestart=row().rev;
await reload("?j1restart="+clock.ms); // redémarrage à froid, même cookie
const afterRestart=await play({op:"read"});
assert.equal(afterRestart.status,200,"redémarrage à froid : HTTP 200");
assert.equal(afterRestart.j.game.t,snap.t,"redémarrage à froid : horloge identique");
assert.equal(afterRestart.j.game.cash,snap.cash,"redémarrage à froid : caisse identique");
assert.equal(row().rev,revBeforeRestart,"redémarrage à froid : aucune écriture involontaire");
clock.ms+=3600000;
const afterJump2=await play({op:"read"});
assert.equal(afterJump2.j.game.t,snap.t,"après redémarrage en pause : toujours 0 tick non demandé");

// ——— Parcours D · gardes H₂ ———
const h2b=await play({op:"action",view:"energy",action:{type:"h2Build",z:0}});
assert.ok(h2b.j?.ok&&!h2b.j.rejected,"h2Build : "+h2b.text);
assert.match(h2b.j.msg,/Électrolyseur de 5 MW/,"feedback h2Build");
const h2t=await play({op:"action",view:"energy",action:{type:"h2Toggle",id:1}});
assert.equal(h2t.j?.rejected,true,"h2Toggle avant livraison : refusé");
assert.equal(h2t.j.msg,"Électrolyseur indisponible.","feedback h2Toggle exact");
const h2m=await play({op:"action",view:"energy",action:{type:"h2Mode",k:"bogus"}});
assert.equal(h2m.status,400,"h2Mode invalide : 400");

console.log("OBSERVE : chaîne gaz complète (loyer 145 → chantier 360 → conduite 80 → devis gaz "+cost+" → stock 100 MWh) ; exercice + astreinte (135) accélérés ; "+reads+" lectures sans écriture ; redémarrage à froid sans dérive ; gardes H₂ exactes.");
sqlite.close();
rmSync(tmp,{recursive:true,force:true});
console.log("PASS : J1-Conduite — feedback immédiat sur chaque décision (refus exacts, débits exacts 145/360/80/devis/135), chaîne de conduite déterministe, 0 dérive sous bascules rapides, pause, saut d'horloge et redémarrage à froid.");