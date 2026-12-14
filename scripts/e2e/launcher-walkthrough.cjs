"use strict";
/* Passerelle e2e du lanceur — prototype web (non publié). Harnais jetable :
   base SQLite en mémoire, module Worker compilé, serveur statique pour
   /launcher/*, Chromium via Playwright. Aucune sauvegarde réelle n'est
   touchée. Deux preuves exigées :
   A. ouvrir le lanceur et annuler la configuration ne modifie rien
      (aucun appel /api/setup, aucune ligne mw_player) ;
   B. avec une campagne existante, le parcours normal (réglages, récapitulatif,
      ouverture/fermeture de l'écran de réinitialisation) n'appelle jamais
      /api/reset et laisse la campagne intacte. */
const assert=require("node:assert/strict");
const {DatabaseSync}=require("node:sqlite");
const {createHmac}=require("node:crypto");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const ROOT=path.join(__dirname,"..","..");
const LAUNCHER=path.join(ROOT,"launcher");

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
const norm=(s)=>String(s||"").replace(/[\s\u00A0\u202F]+/g," ");
let lastStep=0;
async function freshCode(seed){
  while(Math.floor(Date.now()/30000)<=lastStep)await new Promise(r=>setTimeout(r,400));
  const c=otp(seed);
  lastStep=Math.floor(Date.now()/30000);
  return c;
}
async function waitHome(page,timeout){
  try{await page.waitForSelector("#screen-home:not([hidden])",{timeout:timeout||15000});}
  catch{throw new Error("retour accueil non obtenu — erreur affichée : "+norm(await page.textContent("#reset-error"))+" | "+norm(await page.textContent("#setup-error"))+" | "+norm(await page.textContent("#login-error")));}
}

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
  const say=(m)=>console.log("[walkthrough] "+m);

  /* Instrumentation réseau : aucun appel destructif ne doit passer inaperçu. */
  const calls={setup:0,reset:0,login:0,logout:0};
  const watch=(page)=>page.on("request",(r)=>{
    const u=r.url();
    if(r.method()!=="POST")return;
    if(u.endsWith("/api/setup"))calls.setup++;
    else if(u.endsWith("/api/reset"))calls.reset++;
    else if(u.endsWith("/api/login"))calls.login++;
    else if(u.endsWith("/api/logout"))calls.logout++;
  });
  /* État directement en base : la preuve ne dépend pas de l'affichage. */
  const dbCount=()=>sqlite.prepare("SELECT COUNT(*) AS c FROM mw_player").get().c;
  const campaign=()=>{
    const row=sqlite.prepare("SELECT game FROM mw_player").get();
    if(!row||!row.game)return null;
    try{const g=JSON.parse(row.game);return {cash:g.cash,rule:g.rule,hq:g.hq??null};}catch{return null;}
  };

  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
  try{
    const ctx=await browser.newContext();
    const page=await ctx.newPage();
    watch(page);

    /* 1. État initial : configuration QR, puis PREUVE A — annuler ne change rien */
    await page.goto(base+"/launcher/index.html");
    await page.waitForSelector("#screen-setup:not([hidden])",{timeout:15000});
    const seed0=(await page.textContent("#setup-manual")).trim();
    assert.match(seed0,/^[A-Z2-7]{32}$/,"clé manuelle base32 de 32 caractères");
    assert.ok(await page.$("#setup-qr svg"),"QR officiel rendu");
    assert.strictEqual(dbCount(),0,"aucune ligne mw_player avant configuration");
    await page.click("#setup-cancel");
    await page.waitForSelector("#screen-login:not([hidden])",{timeout:8000});
    assert.strictEqual(calls.setup,0,"PREUVE A : annuler n'appelle jamais /api/setup");
    assert.strictEqual(dbCount(),0,"PREUVE A : annuler ne crée aucune sauvegarde");
    const l2s=await page.$("#login-to-setup");
    assert.ok(l2s&&!(await l2s.isHidden()),"retour à la configuration proposé après annulation");
    say("1. configuration QR affichée ; PREUVE A : « Annuler pour l'instant » ⇒ 0 appel /api/setup, 0 sauvegarde");

    /* 2. Retour à la configuration et inscription PIN + code Worker */
    await page.click("#login-to-setup");
    await page.waitForSelector("#screen-setup:not([hidden])",{timeout:8000});
    const seed=(await page.textContent("#setup-manual")).trim();
    assert.match(seed,/^[A-Z2-7]{32}$/,"nouvelle clé affichée après retour à la configuration");
    await page.fill("#setup-pin","Quartz!9Roche&27");
    await page.fill("#setup-again","Quartz!9Roche&27");
    await page.fill("#setup-code",await freshCode(seed));
    await page.click("#setup-submit");
    await waitHome(page);
    assert.strictEqual(calls.setup,1,"un seul appel /api/setup sur toute la session");
    say("2. inscription : compte créé, première campagne contre IA · normal (48 000 €)");

    /* 3. Récapitulatif initial : contre IA normal, 48 000 €, siège à choisir */
    let home=norm(await page.textContent("#home-recap"));
    assert.match(home,/Contre IA/);
    assert.match(home,/48 000/);
    assert.match(home,/Siège/);
    const camp0=campaign();
    assert.ok(camp0,"campagne présente en base après configuration");
    assert.strictEqual(camp0.cash,48000,"capital initial normal = 48 000");
    assert.strictEqual(camp0.rule,"rivals","règle imposée par le Worker = Contre IA");
    say("3. récapitulatif : contre IA · 48 000 € · siège à choisir (base vérifiée)");

    /* 4. PREUVE B — le parcours normal ne déclenche aucun reset */
    assert.strictEqual(await page.$("#home-new"),null,"aucun bouton « Nouvelle partie » sur l'accueil");
    await page.click("#home-settings");
    await page.waitForSelector("#screen-settings:not([hidden])");
    await page.click("#settings-back");
    await waitHome(page);
    await page.click("#home-recapBtn");
    await page.waitForSelector("#screen-recap:not([hidden])");
    await page.click("#recap-back");
    await waitHome(page);
    await page.click("#home-reset");
    await page.waitForSelector("#screen-reset:not([hidden])");
    const rsLocked=await page.$("#reset-submit");
    assert.ok(rsLocked&&await rsLocked.isDisabled(),"réinitialisation verrouillée tant qu'aucun mode n'est choisi");
    await page.click("#reset-back");
    await waitHome(page);
    assert.strictEqual(calls.reset,0,"PREUVE B : parcours normal ⇒ 0 appel /api/reset");
    const campB=campaign();
    assert.deepStrictEqual(campB,camp0,"PREUVE B : campagne inchangée après navigation");
    say("4. PREUVE B : réglages, récapitulatif, ouverture/fermeture de l'écran destructif ⇒ 0 /api/reset, campagne intacte");

    /* 5. Réinitialisation explicite : garde EFFACER, puis campagne souple 65 000 € */
    await page.click("#home-reset");
    await page.waitForSelector("#screen-reset:not([hidden])");
    await page.click("#reset-mode-souple");
    const rsUnlocked=await page.$("#reset-submit");
    assert.ok(rsUnlocked&&!(await rsUnlocked.isDisabled()),"bouton déverrouillé après choix du mode");
    await page.fill("#reset-confirm","effacer");
    await page.fill("#reset-code",await freshCode(seed));
    await page.click("#reset-submit");
    await page.waitForFunction(()=>document.getElementById("reset-error").textContent.trim()!=="",{timeout:8000});
    const err1=norm(await page.textContent("#reset-error"));
    assert.match(err1,/EFFACER/,"minuscules refusées par la garde");
    assert.strictEqual(calls.reset,0,"garde EFFACER : aucun appel réseau");
    await page.fill("#reset-confirm","EFFACER");
    await page.fill("#reset-code",await freshCode(seed));
    await page.click("#reset-submit");
    await waitHome(page);
    assert.strictEqual(calls.reset,1,"un seul /api/reset, explicitement confirmé");
    home=norm(await page.textContent("#home-recap"));
    assert.match(home,/65 000/,"campagne souple créée");
    const camp1=campaign();
    assert.strictEqual(camp1.cash,65000,"base : campagne souple 65 000 €");
    say("5. réinitialisation explicite : « effacer » refusé sans réseau, puis EFFACER+code ⇒ souple 65 000 €");

    /* 6. Modes honnêtes : deuxième campagne, solo libre, multijoueur « À venir » */
    const limit=norm(await page.textContent("#screen-home .limit-note"));
    assert.match(limit,/une seule sauvegarde par joueur/);
    assert.match(limit,/deuxième campagne/);
    assert.match(limit,/Solo libre/);
    assert.match(limit,/Multijoueur/);
    assert.match(limit,/À venir/);
    assert.strictEqual(await page.$("#mode-solo"),null,"aucun bouton solo trompeur");
    assert.strictEqual(await page.$("#mode-multi"),null,"aucun bouton multijoueur trompeur");
    say("6. limites honnêtes : 2e campagne, solo libre, multijoueur « À venir »");

    /* 7. Réglages : vitesse sans siège refusée honnêtement, horloge validée */
    await page.click("#home-settings");
    await page.waitForSelector("#screen-settings:not([hidden])");
    const tBefore=norm(await page.textContent("#toast"));
    await page.click('[data-speed="4"]');
    await page.waitForFunction((b)=>{const t=document.getElementById("toast");return !t.hidden&&t.textContent.replace(/[\s\u00A0\u202F]+/g," ").trim()!==b;},tBefore.trim(),{timeout:8000}).catch(()=>null);
    const t7=norm(await page.textContent("#toast"));
    assert.ok(t7.length>4,"retour du Worker affiché pour la vitesse");
    say("7. vitesse sans siège : « "+t7.slice(0,80)+" »");
    const t7b=norm(await page.textContent("#toast"));
    await page.click('[data-policy="notify"]');
    await page.waitForFunction((b)=>{const t=document.getElementById("toast");return !t.hidden&&t.textContent.replace(/[\s\u00A0\u202F]+/g," ").trim()!==b;},t7b.trim(),{timeout:8000}).catch(()=>null);
    say("   horloge : « "+norm(await page.textContent("#toast")).slice(0,80)+" »");
    await page.click("#settings-back");
    await waitHome(page);

    /* 8. Récapitulatif détaillé */
    await page.click("#home-recapBtn");
    await page.waitForSelector("#screen-recap:not([hidden])");
    const recap=norm(await page.textContent("#recap-body"));
    assert.match(recap,/Capital/);
    assert.match(recap,/Journée/);
    assert.match(recap,/65 000/);
    say("8. récapitulatif détaillé affiché (souple 65 000 €)");
    await page.click("#recap-back");
    await waitHome(page);

    /* 9. Reconnexion dans un nouveau contexte : PIN+code, aucun QR régénéré */
    await page.click("#logout");
    await page.waitForSelector("#screen-login:not([hidden])",{timeout:8000});
    const ctx2=await browser.newContext();
    const page2=await ctx2.newPage();
    watch(page2);
    await page2.goto(base+"/launcher/index.html");
    await page2.waitForSelector("#screen-login:not([hidden])",{timeout:15000});
    assert.strictEqual(await page2.$("#screen-login svg"),null,"aucun QR sur l'écran de connexion");
    assert.strictEqual(await page2.$("#screen-login .qrbox"),null,"aucune boîte QR sur l'écran de connexion");
    await page2.fill("#login-pin","Quartz!9Roche&27");
    await page2.fill("#login-code",await freshCode(seed));
    await page2.click("#login-submit");
    await waitHome(page2);
    const h2=norm(await page2.textContent("#home-recap"));
    assert.match(h2,/Contre IA/,"campagne reprise après reconnexion");
    assert.strictEqual(calls.setup,1,"PREUVE B : la reconnexion n'a régénéré ni QR ni clé (toujours 1 /api/setup)");
    assert.strictEqual(calls.reset,1,"toujours un seul /api/reset sur toute la session");
    say("9. reprise : connexion PIN+code sans QR, campagne souple retrouvée (« "+h2.slice(0,60)+" »)");

    /* 10. Déconnexion */
    await page2.click("#logout");
    await page2.waitForSelector("#screen-login:not([hidden])",{timeout:8000});
    say("10. déconnexion : retour à l'écran de connexion");

    say("WALKTHROUGH PASS — preuve A (annuler ⇒ rien) et preuve B (parcours normal ⇒ 0 reset) vérifiées en base et réseau");
  }finally{
    await browser.close();
    server.close();
  }
})().catch(e=>{console.error("[walkthrough] FAIL:",e&&e.message);process.exit(1);});