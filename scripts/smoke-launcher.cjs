"use strict";
/* Contrôles statiques du lanceur — prototype web (non publié) : les trois
   flux sont séparés (Reprendre / Créer une première campagne / Réinitialiser
   la campagne existante), le prototype n'existe que par les API officielles
   du Worker, sans calcul TOTP local, sans persistance locale de secrets,
   sans bouton « Nouvelle partie » destructeur, sans faux multijoueur ni
   fausse bascule solo. */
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
for(const s of ["screen-boot","screen-offline","screen-setup","screen-login","screen-home","screen-reset","screen-settings","screen-recap"])
  ok(html.includes('id="'+s+'"'),"écran "+s);
ok(html.includes('/assets/qrcode.js'),"QR rendu par l'actif officiel du Worker");
ok(!/<script[^>]+src="https?:/.test(html),"aucun script externe");

/* API officielles uniquement */
for(const s of ["/api/status","/api/setup","/api/login","/api/reset","EFFACER"])
  ok(js.includes(s),"launcher.js référence "+s);
ok(js.includes('op:"speed"')&&js.includes('op:"clockPolicy"'),"réglages via les ops validés du Worker");

/* Aperçu sans prolongation : les lectures d'aperçu du lanceur portent refresh:false ;
   le renouvellement du bail est réservé au chemin « Reprendre » (navigation vers /). */
ok(/op:"read",view:"overview",refresh:false/.test(js),"lectures d'aperçu (accueil et récapitulatif) portent refresh:false");
ok(!/op:"read",view:"overview"\}/.test(js),"aucune lecture d'aperçu ne prolonge le bail (refresh absent)");

/* Aucun calcul TOTP local, aucun contournement du QR */
ok(!/createHmac|subtle\.sign|writeBigUInt64|readUInt32BE|hotp|totp\(/i.test(js),"aucun calcul TOTP local");
ok(!/localStorage|sessionStorage|document\.cookie/.test(js),"aucune persistance locale de secrets");
ok(js.includes("otpauth://totp/")&&js.includes("algorithm=SHA1")&&js.includes("digits=6")&&js.includes("period=30"),"URI otpauth identique au jeu");

/* Trois flux séparés */
ok(!/id="home-new"/.test(html),"aucun bouton « Nouvelle partie » destructeur sur l'accueil");
ok(!/home-new/.test(js),"launcher.js ne référence plus de flux « Nouvelle partie »");
ok(/id="home-reset"/.test(html),"entrée explicite « Réinitialiser la campagne existante »");
ok(/Hors parcours normal/.test(html),"réinitialisation signalée hors parcours normal");
ok(/Créer ta première campagne/.test(html),"flux « Créer une première campagne » sur l'écran de configuration");
ok(/une seule sauvegarde par joueur/.test(html),"limite de sauvegarde unique indiquée");
ok(/id="setup-cancel"/.test(html)&&/\$\("setup-cancel"\)/.test(js),"annulation de la configuration disponible");
ok(/id="login-to-setup"/.test(html),"retour à la configuration QR possible depuis la connexion");

/* QR d'enrôlement distinct de la connexion : pas de QR sur l'écran de connexion */
const loginSection=(html.match(/<section id="screen-login"[\s\S]*?<\/section>/)||[""])[0];
ok(loginSection.length>0,"écran de connexion présent");
ok(!/qrbox|otpauth|setup-qr/.test(loginSection),"aucun QR sur l'écran de connexion");
ok(!/makeSeed|openSetup\(/.test((js.match(/function openLogin\(\)\{[\s\S]*?\n\}/)||[""])[0]),"la connexion ne régénère ni clé ni QR");

/* Réinitialisation : confirmations et garde fous */
ok(/id="reset-submit"[^>]*disabled/.test(html),"bouton de réinitialisation désactivé tant qu'aucun mode n'est choisi");
ok(/id="reset-mode-normal"/.test(html)&&/id="reset-mode-souple"/.test(html),"modes normal/souple du flux de réinitialisation");
ok(/confirm!=="EFFACER"/.test(js),"effacement conditionné à la saisie EFFACER");
ok(/pattern="\[0-9\]\{6\}"/.test(html),"codes saisis en 6 chiffres");

/* Modes honnêtes : solo libre et multijoueur « À venir », aucune bascule de règle */
ok(!/id="mode-solo"/.test(html)&&!/id="mode-multi"/.test(html),"aucun bouton de mode trompeur");
ok(/Solo libre[\s\S]{0,120}?À venir/.test(html),"solo libre affiché « À venir »");
ok(/Multijoueur[\s\S]{0,120}?À venir/.test(html),"multijoueur affiché « À venir »");
ok(!/op:"rule"/.test(js),"aucune bascule de règle refusée par le Worker");
ok(html.includes("À venir"),"étiquettes « À venir » présentes");

/* Vocabulaire honnête : prototype web, pas « installateur PC terminé » */
ok(/Prototype web/.test(html),"livrable nommé « prototype web »");
ok(!/installateur/i.test(html+js),"aucune promesse d'installateur");
ok(!/8\.4a/.test(html),"aucune référence 8.4a dans l'interface");
ok(/prototype web du lanceur/.test(js),"en-tête launcher.js : prototype web du lanceur");
ok(css.includes("--volt")&&css.includes("--bg"),"style présent");

console.log("smoke-launcher PASS — "+n+" assertions");