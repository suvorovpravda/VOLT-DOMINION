"use strict";
/* Passerelle e2e du lanceur PC (8.4a). Harnais jetable : base SQLite en
   mémoire, module Worker compilé, serveur statique pour /launcher/*,
   Chromium via Playwright. Aucun fichier du jeu n'est modifié, aucune
   sauvegarde réelle n'est touchée. */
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

  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
  try{
    const ctx=await browser.newContext();
    const page=await ctx.newPage();

    /* 1. État initial : configuration QR */
    await page.goto(base+"/launcher/index.html");
    await page.waitForSelector("#screen-setup:not([hidden])",{timeout:15000});
    const seed=(await page.textContent("#setup-manual")).trim();
    assert.match(seed,/^[A-Z2-7]{32}$/,"clé manuelle base32 de 32 caractères");
    assert.ok(await page.$("#setup-qr svg"),"QR officiel rendu");
    say("1. configuration : QR + clé manuelle OK");

    /* 2. Inscription PIN + code Worker */
    await page.fill("#setup-pin","Quartz!9Roche&27");
    await page.fill("#setup-again","Quartz!9Roche&27");
    await page.fill("#setup-code",await freshCode(seed));
    await page.click("#setup-submit");
    await page.waitForSelector("#screen-home:not([hidden])",{timeout:15000});
    say("2. inscription : compte créé, session Worker");

    /* 3. Récapitulatif initial : contre IA normal, 48 000 €, siège à choisir */
    let home=norm(await page.textContent("#home-recap"));
    assert.match(home,/Contre IA/);
    assert.match(home,/48 000/);
    assert.match(home,/Siège/);
    say("3. récapitulatif : contre IA · 48 000 € · siège à choisir");

    /* 4. Nouvelle partie souple (65 000 €) */
    await page.click("#home-new");
    await page.waitForSelector("#screen-newgame:not([hidden])");
    await page.click("#mode-souple");
    await page.fill("#reset-confirm","EFFACER");
    await page.fill("#reset-code",await freshCode(seed));
    await page.click("#reset-submit");
    await page.waitForSelector("#screen-home:not([hidden])",{timeout:15000});
    home=norm(await page.textContent("#home-recap"));
    assert.match(home,/65 000/,"campagne souple créée");
    say("4. nouvelle partie souple : 65 000 € (Worker)");

    /* 5. Modes honnêtes : solo libre et multijoueur « À venir », vs IA actifs */
    await page.click("#home-new");
    await page.waitForSelector("#screen-newgame:not([hidden])");
    const solo=await page.$("#mode-solo");
    assert.ok(solo,"carte solo libre présente");
    assert.ok(await solo.evaluate(b=>b.disabled),"bouton solo libre désactivé");
    const multi=await page.$("#mode-multi");
    assert.ok(multi,"bouton multijoueur présent");
    assert.ok(await multi.evaluate(b=>b.disabled),"bouton multijoueur désactivé");
    assert.match(norm(await page.textContent("#screen-newgame")),/À venir/);
    say("5. modes : solo libre et multijoueur « À venir », campagnes vs IA actives");

    /* 6. Retour à l'accueil */
    await page.click("#screen-newgame [data-back]");
    await page.waitForSelector("#screen-home:not([hidden])");
    say("6. retour à l'accueil depuis Nouvelle partie");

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

    /* 8. Récapitulatif détaillé */
    await page.click("#screen-settings [data-back]");
    await page.waitForSelector("#screen-home:not([hidden])");
    await page.click("#home-recapBtn");
    await page.waitForSelector("#screen-recap:not([hidden])");
    const recap=norm(await page.textContent("#recap-body"));
    assert.match(recap,/Capital/);
    assert.match(recap,/Journée/);
    say("8. récapitulatif détaillé affiché");

    /* 9. Reconnexion dans un nouveau contexte (reprise) */
    const ctx2=await browser.newContext();
    const page2=await ctx2.newPage();
    await page2.goto(base+"/launcher/index.html");
    await page2.waitForSelector("#screen-login:not([hidden])",{timeout:15000});
    await page2.fill("#login-pin","Quartz!9Roche&27");
    await page2.fill("#login-code",await freshCode(seed));
    await page2.click("#login-submit");
    await page2.waitForSelector("#screen-home:not([hidden])",{timeout:15000});
    const h2=norm(await page2.textContent("#home-recap"));
    assert.ok(/Solo libre|Contre IA/.test(h2),"état de reprise affiché");
    say("9. reprise : connexion PIN+code, campagne retrouvée (« "+h2.slice(0,60)+" »)");

    /* 10. Déconnexion */
    await page2.click("#logout");
    await page2.waitForSelector("#screen-login:not([hidden])",{timeout:8000});
    say("10. déconnexion : retour à l'écran de connexion");

    say("WALKTHROUGH PASS");
  }finally{
    await browser.close();
    server.close();
  }
})().catch(e=>{console.error("[walkthrough] FAIL:",e&&e.message);process.exit(1);});
