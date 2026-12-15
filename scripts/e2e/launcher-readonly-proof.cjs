"use strict";
/* Preuve « lecture sans écriture » du lanceur — prototype web (non publié).
   Harnais jetable : SQLite en mémoire, module Worker compilé, serveur statique
   pour /launcher/*, Chromium via Playwright. Aucune sauvegarde réelle n'est
   touchée. Deux essais séparés, exigés avant tout branchement de compte :

   ESSAI 1 — campagne en pause (speed=0, lease=0, état d'une partie fraîche) :
     l'appel de lecture du lanceur (launcher.js : {op:"read",view:"overview",refresh:false})
     ne doit rien modifier — empreinte SHA-256 de la sauvegarde, tick (s.t),
     rev, speed, clock_at et lease_until identiques, y compris après avoir
     attendu la fenêtre LIVE complète (7 000 ms, worker/service.js L1).

   ESSAI 2 — campagne active (speed=1) : deux lectures, deux effets distincts.
     Règle du serveur (service.js L1495) : un op:read sans refresh:false étend
     le bail à now+LIVE uniquement si speed>0, pas de bail d'arrière-plan, et
     bail restant < LIVE-2300 ms (soit < 4 700 ms).
     2a — aperçu du lanceur (refresh:false, launcher.js L129) : la règle est
     court-circuitée, le bail ne bouge pas, aucune écriture (rev et empreinte
     inchangés) — c'est la lecture réellement émise par le lanceur.
     2b — lecture « jeu » brute (sans drapeau) : la règle s'applique, le bail
     saute à ≈ now+7000 (rev +1, sauvegarde inchangée, aucun tick tant que
     clock_at est frais). Une seconde lecture jeu, bail plein, doit être un pur
     non-événement (aucune écriture).
     Prérequis de l'essai 2 : op:hq (siège aix) — la règle L1410 interdit
     speed et toute commande tant que le siège est vide ; read y est excepté.
     Interdits sur les deux essais : aucun /api/reset, aucune commande métier
     parasite — tous les POST tracés doivent être lecture ou les réglages
     explicites du test (hq, speed) ; mw_audit ne doit contenir aucune ligne
     « reset » ; une seule ligne mw_player. */
const assert=require("node:assert/strict");
const {DatabaseSync}=require("node:sqlite");
const {createHmac,createHash}=require("node:crypto");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const ROOT=path.join(__dirname,"..","..");
const LAUNCHER=path.join(ROOT,"launcher");
const LIVE=7000;

function seedBytes(s){
  const A="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let acc=0,bits=0;const out=[];
  for(const c of s.toUpperCase()){
    const v=A.indexOf(c);
    if(v<0)continue;
    acc=(acc<<5)|v;bits+=5;
    if(bits>=8){bits-=8;out.push((acc>>>bits)&0xff);}
  }
  return Buffer.from(out);
}
function otp(seed){
  const b=Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
  const h=createHmac("sha1",seedBytes(seed)).update(b).digest();
  const o=h[19]&15;
  return String((((h[o]&127)*16777216)+(h[o+1]<<16)+(h[o+2]<<8)+h[o+3])%1000000).padStart(6,"0");
}
let lastStep=0;
async function freshCode(seed){
  while(Math.floor(Date.now()/30000)<=lastStep)await new Promise(r=>setTimeout(r,400));
  const c=otp(seed);
  lastStep=Math.floor(Date.now()/30000);
  return c;
}
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  const sqlite=new DatabaseSync(":memory:");
  sqlite.exec(fs.readFileSync(path.join(ROOT,"drizzle","0000_player.sql"),"utf8"));
  const DB={prepare(sql){return {bind(...args){const st=sqlite.prepare(sql);return {first:async()=>st.get(...args)??null,run:async()=>st.run(...args),all:async()=>({results:st.all(...args)})}}}},async batch(fns){sqlite.exec("BEGIN");try{const result=[];for(const x of fns)result.push(await x.run());sqlite.exec("COMMIT");return result;}catch(e){sqlite.exec("ROLLBACK");throw e;}}};
  const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};
  const worker=(await import(pathToFileURL(path.join(ROOT,"dist","server","index.js")).href)).default;

  const TYPES={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
  const server=http.createServer(async(req,res)=>{
    try{
      const u=new URL(req.url,"http://127.0.0.1");
      if(u.pathname.startsWith("/launcher/")){
        let rel=u.pathname.slice("/launcher/".length);
        if(rel==="")rel="index.html";
        const file=path.join(LAUNCHER,rel);
        if(!file.startsWith(LAUNCHER)){res.writeHead(403);res.end();return;}
        const data=fs.readFileSync(file);
        res.writeHead(200,{"Content-Type":TYPES[path.extname(file)]||"application/octet-stream","Content-Length":data.length});
        res.end(data);
        return;
      }
      let body;
      if(req.method!=="GET"&&req.method!=="HEAD"){
        body=await new Promise((ok)=>{const ch=[];req.on("data",c=>ch.push(c));req.on("end",()=>ok(Buffer.concat(ch)));});
      }
      const headers={origin:"https://test.invalid"};
      if(req.headers["content-type"])headers["content-type"]=req.headers["content-type"];
      if(req.headers.cookie)headers.cookie=req.headers.cookie;
      const r=await worker.fetch(new Request("https://test.invalid"+req.url,{method:req.method,headers,body:req.method==="GET"?undefined:body}),env);
      const out=Buffer.from(await r.arrayBuffer());
      const hh={};r.headers.forEach((v,k)=>{hh[k]=v;});
      res.writeHead(r.status,hh);
      res.end(out);
    }catch(e){try{res.writeHead(500);res.end(String(e));}catch{}}
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const base="http://127.0.0.1:"+server.address().port;
  const say=(m)=>console.log("[readonly-proof] "+m);

  /* Instrumentation réseau : tout POST est tracé avec son op. */
  const posts=[];
  const count=(p,op)=>posts.filter(x=>x.path===p&&(op===undefined||x.op===op)).length;

  /* État directement en base : la preuve ne dépend pas de l'affichage. */
  const row=()=>sqlite.prepare("SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").get();
  const fingerprint=(r)=>({
    sha:createHash("sha256").update(r.game,"utf8").digest("hex").slice(0,16),
    tick:JSON.parse(r.game).t,
    rev:r.rev,speed:r.speed,clockAt:r.clock_at,lease:r.lease_until
  });
  const rel=(lease,now)=>"now"+(lease>now?"+":"")+((lease-now)/1000).toFixed(1).replace(".",",")+" s";

  /* Lecture exacte du lanceur (launcher.js : api("/api/play",{op:"read",view:"overview",refresh:false})).
     Aperçu passif : la règle L1495 est court-circuitée (refresh:false), aucune écriture. */
  const readOp=async(page)=>{
    const r=await page.evaluate(async()=>{
      const res=await fetch("/api/play",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({op:"read",view:"overview",refresh:false})});
      let j=null;try{j=await res.json();}catch{}
      return {status:res.status,ok:j&&j.ok===true};
    });
    assert.strictEqual(r.status,200,"op:read ⇒ HTTP 200 (status "+r.status+")");
    assert.ok(r.ok,"op:read ⇒ réponse ok:true");
  };
  /* Lecture « jeu » brute (sans refresh:false) : seule forme qui déclenche le renouvellement du bail (L1495).
     Construct du harnais — le lanceur, lui, n'émet que des lectures avec refresh:false. */
  const readOpGame=async(page)=>{
    const r=await page.evaluate(async()=>{
      const res=await fetch("/api/play",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({op:"read",view:"overview"})});
      let j=null;try{j=await res.json();}catch{}
      return {status:res.status,ok:j&&j.ok===true};
    });
    assert.strictEqual(r.status,200,"op:read ⇒ HTTP 200 (status "+r.status+")");
    assert.ok(r.ok,"op:read ⇒ réponse ok:true");
  };
  const controlOp=async(page,op)=>{
    const r=await page.evaluate(async(o)=>{
      const res=await fetch("/api/play",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(o)});
      let j=null;try{j=await res.json();}catch{}
      return {status:res.status,ok:j&&j.ok===true};
    },op);
    assert.strictEqual(r.status,200,"réglage de contrôle ⇒ HTTP 200 (status "+r.status+")");
    assert.ok(r.ok,"réglage de contrôle ⇒ ok:true");
  };

  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
  try{
    const ctx=await browser.newContext();
    const page=await ctx.newPage();
    page.on("request",(r)=>{
      if(r.method()!=="POST")return;
      const u=new URL(r.url()).pathname;
      let op=null;
      try{op=JSON.parse(r.postData()||"{}").op||null;}catch{}
      posts.push({path:u,op});
    });

    /* Enrôlement : même parcours que la passerelle e2e, pour obtenir une session. */
    await page.goto(base+"/launcher/index.html");
    await page.waitForSelector("#screen-setup:not([hidden])",{timeout:15000});
    const seed=(await page.textContent("#setup-manual")).trim();
    assert.match(seed,/^[A-Z2-7]{32}$/,"clé base32 affichée");
    await page.fill("#setup-pin","Quartz!9Roche&27");
    await page.fill("#setup-again","Quartz!9Roche&27");
    await page.fill("#setup-code",await freshCode(seed));
    await page.click("#setup-submit");
    await page.waitForSelector("#screen-home:not([hidden])",{timeout:15000});
    say("0. enrôlement : campagne fraîche créée, session ouverte");

    /* ============================ ESSAI 1 — PAUSE ============================ */
    const r0=row();
    assert.ok(r0,"ligne mw_player présente");
    const f0=fingerprint(r0);
    assert.strictEqual(r0.speed,0,"campagne fraîche en pause (speed=0, défaut du schéma)");
    assert.strictEqual(r0.lease_until,0,"aucun bail (lease_until=0, défaut du schéma)");
    say("ESSAI 1 · emp­reinte initiale : sha="+f0.sha+" tick="+f0.tick+" rev="+f0.rev+" speed="+f0.speed+" clock_at="+f0.clockAt+" lease="+f0.lease);

    await sleep(LIVE+600); /* fenêtre LIVE complète : toute horlogerie aurait dû agir si speed>0 */
    say("ESSAI 1 · attente "+(LIVE+600)+" ms (fenêtre LIVE complète)");
    for(let i=1;i<=3;i++){await readOp(page);await sleep(700);}
    const r1=row();
    const f1=fingerprint(r1);
    say("ESSAI 1 · après 3 lectures : sha="+f1.sha+" tick="+f1.tick+" rev="+f1.rev+" speed="+f1.speed+" clock_at="+f1.clockAt+" lease="+f1.lease);
    assert.strictEqual(f1.sha,f0.sha,"ESSAI 1 : empreinte de sauvegarde inchangée");
    assert.strictEqual(f1.tick,f0.tick,"ESSAI 1 : tick inchangé");
    assert.strictEqual(f1.rev,f0.rev,"ESSAI 1 : révision inchangée (aucune écriture)");
    assert.strictEqual(f1.speed,f0.speed,"ESSAI 1 : speed inchangé");
    assert.strictEqual(f1.clockAt,f0.clockAt,"ESSAI 1 : clock_at inchangé");
    assert.strictEqual(f1.lease,f0.lease,"ESSAI 1 : bail inchangé");
    say("ESSAI 1 PASS : lecture sans écriture sur campagne en pause");

    /* ============================ ESSAI 2 — ACTIF ============================ */
    /* Contrôle explicite : la règle L1410 interdit tout op autre que read/presence/hq
       tant que le siège est vide ; on ouvre donc le groupe (siège aix, facile, producteur). */
    await controlOp(page,{op:"hq",hub:"aix",level:"easy",business:"producer"});
    const rHq=row();
    assert.ok(JSON.parse(rHq.game).hq==="aix","contrôle : siège aix ouvert");
    say("ESSAI 2 · contrôle hq : siège « aix » ouvert (op:hq, réglage explicite du test)");
    await controlOp(page,{op:"speed",speed:1});
    const rS=row();
    assert.strictEqual(rS.speed,1,"contrôle : speed=1");
    const leaseSet=rS.lease_until;
    assert.ok(leaseSet>Date.now()-2000&&leaseSet<=Date.now()+LIVE+2000,"contrôle : bail posé à ≈ now+LIVE par op:speed (L1488)");
    say("ESSAI 2 · campagne active : speed=1, bail initial "+rel(leaseSet,Date.now())+" (epoch "+leaseSet+")");

    /* Réglage du harnais (jetable) : bail entamé, reste 2 000 ms < seuil 4 700 ms. */
    const leaseLow=Date.now()+2000;
    sqlite.prepare("UPDATE mw_player SET lease_until=? WHERE id=1").run(leaseLow);
    say("ESSAI 2 · harnais : bail ramené à "+rel(leaseLow,Date.now())+" (sous le seuil L1495 : reste < 4 700 ms)");

    /* 2a — aperçu du lanceur (refresh:false) : la règle L1495 est court-circuitée,
       aucune écriture n'est attendue (bail, rev et empreinte inchangés). */
    const beforeA=row();
    const tA=Date.now();
    await readOp(page);
    const afterA=row();
    assert.strictEqual(afterA.lease_until,beforeA.lease_until,"ESSAI 2a : aperçu refresh:false ⇒ bail non renouvelé");
    assert.strictEqual(afterA.rev,beforeA.rev,"ESSAI 2a : aperçu ⇒ aucune écriture (rev inchangé)");
    assert.strictEqual(fingerprint(afterA).sha,fingerprint(beforeA).sha,"ESSAI 2a : aperçu ⇒ sauvegarde inchangée");
    say("ESSAI 2a PASS · aperçu du lanceur (refresh:false) : bail inchangé ("+rel(afterA.lease_until,tA)+"), rev et empreinte inchangés");

    /* 2b — lecture « jeu » brute (sans drapeau) : la règle s'applique, le bail saute à ≈ now+LIVE. */
    const before=row();
    const tRead=Date.now();
    await readOpGame(page);
    const after=row();
    const leaseAfter=after.lease_until;
    assert.ok(leaseAfter>leaseLow+3000,"ESSAI 2b : bail étendu par la lecture jeu ("+rel(leaseLow,tRead)+" → "+rel(leaseAfter,tRead)+")");
    assert.ok(leaseAfter<=tRead+LIVE+2500,"ESSAI 2b : bail étendu à ≈ now+LIVE ("+rel(leaseAfter,tRead)+")");
    assert.strictEqual(after.rev,before.rev+1,"ESSAI 2b : exactement une écriture (rev +1)");
    assert.strictEqual(after.speed,1,"ESSAI 2b : speed inchangé par la lecture");
    assert.strictEqual(fingerprint(after).sha,fingerprint(before).sha,"ESSAI 2b : sauvegarde inchangée (aucun tick : clock_at frais, due=0)");
    say("ESSAI 2b PASS · effet du bail relevé : "+rel(leaseLow,tRead)+" → "+rel(leaseAfter,tRead)+" (Δ ≈ +"+((leaseAfter-leaseLow)/1000).toFixed(1).replace(".",",")+" s), rev +1, sauvegarde intacte");

    /* Seconde lecture jeu, bail plein : non-événement attendu. */
    await sleep(1100);
    const before2=row();
    await readOpGame(page);
    const after2=row();
    assert.strictEqual(after2.lease_until,before2.lease_until,"ESSAI 2b : seconde lecture, bail déjà plein ⇒ non modifié");
    assert.strictEqual(after2.rev,before2.rev,"ESSAI 2b : seconde lecture ⇒ aucune écriture (rev inchangé)");
    assert.strictEqual(fingerprint(after2).sha,fingerprint(before2).sha,"ESSAI 2b : seconde lecture ⇒ sauvegarde inchangée");
    say("ESSAI 2b · seconde lecture (bail plein) : aucun effet, aucune écriture");

    /* Remise en pause (contrôle tracé). */
    await controlOp(page,{op:"speed",speed:0});
    const rEnd=row();
    assert.strictEqual(rEnd.speed,0,"contrôle final : remise en pause");
    assert.strictEqual(rEnd.lease_until,0,"contrôle final : bail libéré (L1488 : speed=0 ⇒ lease=0)");

    /* ============================ Interdits globaux ============================ */
    assert.strictEqual(count("/api/reset"),0,"INTERDIT : aucun appel /api/reset sur les deux essais");
    const auditReset=sqlite.prepare("SELECT COUNT(*) AS c FROM mw_audit WHERE kind='reset'").get().c;
    assert.strictEqual(auditReset,0,"INTERDIT : aucune ligne mw_audit kind='reset'");
    assert.strictEqual(sqlite.prepare("SELECT COUNT(*) AS c FROM mw_player").get().c,1,"une seule campagne mw_player");
    const tally={};
    for(const x of posts.filter(x=>x.path==="/api/play"))tally[x.op]=(tally[x.op]||0)+1;
    /* read:7 = 1 (rendu de l'accueil du lanceur à l'enrôlement, launcher.js L129)
       + 3 (essai 1) + 3 (essai 2 : 2a aperçu + 2b lecture jeu + seconde lecture jeu).
       hq/speed : contrôles explicites du test. */
    assert.deepEqual(tally,{hq:1,read:7,speed:2},"INTERDIT : seuls read (lanceur), hq et speed (contrôles explicites du test) — aucune commande métier parasite (ni action, ni rule, ni aucune autre)");
    assert.strictEqual(count("/api/setup"),1,"un seul /api/setup (enrôlement)");
    say("Interdits vérifiés : 0 reset (réseau+audit), ops play = read (aperçus lanceur + lectures jeu du harnais) + hq/speed (contrôles explicites du test), 1 seule sauvegarde");
    say("READONLY-PROOF PASS — essai 1 (pause : empreinte+tick inchangés) et essai 2 (actif : 2a aperçu sans effet, 2b lecture jeu étend le bail, aucun reset, aucune commande parasite)");
  }finally{
    await browser.close();
    server.close();
  }
})().catch(e=>{console.error("[readonly-proof] FAIL:",e&&e.message);process.exit(1);});