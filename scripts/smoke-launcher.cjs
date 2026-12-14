"use strict";
/* Contrôles statiques du lanceur PC (8.4a) : le prototype n'existe que par
   les API officielles du Worker, sans calcul TOTP local, sans persistance
   locale de secrets, sans faux bouton multijoueur. */
const fs=require("fs"),path=require("path"),assert=require("assert");
const root=path.join(__dirname,"..");
const dir=path.join(root,"launcher");
const html=fs.readFileSync(path.join(dir,"index.html"),"utf8");
const js=fs.readFileSync(path.join(dir,"launcher.js"),"utf8");
const css=fs.readFileSync(path.join(dir,"launcher.css"),"utf8");
let n=0;
function ok(cond,msg){assert.ok(cond,msg);n++;}

/* Présence et écrans */
for(const f of ["index.html","launcher.css","launcher.js"])ok(fs.existsSync(path.join(dir,f)),"fichier "+f);
for(const s of ["screen-boot","screen-offline","screen-setup","screen-login","screen-home","screen-newgame","screen-settings","screen-recap"])
  ok(html.includes('id="'+s+'"'),"écran "+s);
ok(html.includes('/assets/qrcode.js'),"QR rendu par l'actif officiel du Worker");
ok(!/<script[^>]+src="https?:/.test(html),"aucun script externe");

/* API officielles uniquement */
for(const s of ["/api/status","/api/setup","/api/login","/api/reset","EFFACER"])
  ok(js.includes(s),"launcher.js référence "+s);
ok(js.includes('op:"speed"')&&js.includes('op:"clockPolicy"'),"réglages via les ops validés du Worker");

/* Aucun calcul TOTP local, aucun contournement du QR */
ok(!/createHmac|subtle\.sign|writeBigUInt64|readUInt32BE|hotp|totp\(/i.test(js),"aucun calcul TOTP local");
ok(!/localStorage|sessionStorage|document\.cookie/.test(js),"aucune persistance locale de secrets");
ok(js.includes("otpauth://totp/")&&js.includes("algorithm=SHA1")&&js.includes("digits=6")&&js.includes("period=30"),"URI otpauth identique au jeu");

/* Confirmation d'effacement obligatoire */
ok(html.includes("EFFACER")&&js.includes('confirm!=="EFFACER"'),"effacement conditionné à la saisie EFFACER");
ok(/pattern="\[0-9\]\{6\}"/.test(html),"codes saisis en 6 chiffres");

/* Modes honnêtes : pas de faux multijoueur ni de fausse bascule solo */
ok(/id="mode-multi"[^>]*disabled/.test(html),"bouton multijoueur désactivé");
ok(/id="mode-solo"[^>]*disabled/.test(html),"bouton solo libre désactivé");
ok(!/op:"rule"/.test(js),"aucune bascule de règle refusée par le Worker");
ok(html.includes("À venir"),"étiquettes « À venir » présentes");
ok(css.includes("--volt")&&css.includes("--bg"),"style présent");

console.log("smoke-launcher PASS — "+n+" assertions");
