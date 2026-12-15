"use strict";
/* Lanceur — prototype web du lanceur (non publié).
   Trois flux séparés :
   1. Reprendre la campagne existante (parcours normal).
   2. Créer une première campagne : QR d'enrôlement officiel du Worker,
      une seule fois ; le Worker crée la campagne « Contre IA · normal ».
   3. Réinitialiser la campagne existante : action destructive, hors parcours
      normal, confirmation « EFFACER » + code, choix normal/souple.
   Le Worker ne conserve qu'une seule sauvegarde par joueur : pas de « Nouvelle
   partie » dans le parcours normal. Solo libre, multijoueur et deuxième
   campagne restent « À venir ». Réglages validés par le Worker uniquement.
   Aucune vérification TOTP locale, aucun contournement du QR, aucun QR ni
   secret régénéré à chaque connexion, aucune sauvegarde effacée sans
   confirmation saisie « EFFACER » + code. */

const $=(id)=>document.getElementById(id);
const state={seed:null,snapshot:null,setupPending:false,pendingMode:null};

const MONEY=(n)=>Number(n||0).toLocaleString("fr-FR")+" €";
const DAY=(t)=>"J"+(Math.floor((Number(t||0)+96)/288)+1);
const RULE_LABEL=(r)=>r==="solo"?"Solo libre":"Contre IA";

async function api(path,body){
  const init=body===undefined
    ?{cache:"no-store",credentials:"same-origin"}
    :{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"};
  const r=await fetch(path,init);
  let x={};
  try{x=await r.json();}catch{x={ok:false,error:"Réponse illisible du serveur."};}
  return Object.assign({status:r.status},x);
}

let toastTimer=0;
function toast(msg,kind){
  const t=$("toast");
  t.textContent=String(msg||"");
  t.dataset.kind=kind||"info";
  t.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{t.hidden=true;},8000);
}

function show(name){
  document.querySelectorAll("main section").forEach(s=>{s.hidden=s.id!=="screen-"+name;});
}

function setNet(text,ok){
  $("net-dot").dataset.ok=ok?"1":"0";
  $("net-label").textContent=text;
}

/* ---- Démarrage ---- */
async function boot(){
  show("boot");
  try{
    const x=await api("/api/status");
    if(!x.ok)throw new Error(x.error||"Statut illisible.");
    setNet("Serveur joignable",true);
    state.setupPending=!!x.setup;
    if(x.authenticated)await enterHome();
    else if(x.setup)await openSetup();
    else openLogin();
  }catch(e){
    setNet("Serveur injoignable",false);
    $("offline-detail").textContent=(e&&e.message)||"Serveur injoignable.";
    show("offline");
  }
}

/* ---- Flux 2 — Créer une première campagne : QR officiel, une seule fois ---- */
const B32="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function makeSeed(){
  return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>B32[b&31]).join("");
}
function otpauthUri(seed){
  return "otpauth://totp/"+encodeURIComponent("VOLT DOMINION:Exploitant")
    +"?secret="+seed+"&issuer="+encodeURIComponent("VOLT%20DOMINION")
    +"&algorithm=SHA1&digits=6&period=30";
}
async function openSetup(){
  state.seed=makeSeed();
  $("setup-manual").textContent=state.seed;
  let markup="";
  try{
    const q=qrcode(0,"M");
    q.addData(otpauthUri(state.seed));
    q.make();
    markup=q.createSvgTag({cellSize:5,margin:20,scalable:false,alt:"QR de configuration"})||"";
  }catch{markup="";}
  $("setup-qr").innerHTML=markup
    ||'<p class="warn">Bibliothèque QR indisponible : saisis la clé manuelle ci-dessus dans ton application d’authentification.</p>';
  $("setup-form").reset();
  $("setup-error").textContent="";
  show("setup");
}
async function submitSetup(ev){
  ev.preventDefault();
  const pin=$("setup-pin").value,again=$("setup-again").value,code=$("setup-code").value.trim();
  $("setup-error").textContent="";
  if(pin!==again){$("setup-error").textContent="Les deux codes PIN ne correspondent pas.";return;}
  if(!/^\d{6}$/.test(code)){$("setup-error").textContent="Code en 6 chiffres demandé par ton application d’authentification.";return;}
  const x=await api("/api/setup",{pin,code,seed:state.seed});
  if(!x.ok){$("setup-error").textContent=x.error||"Configuration refusée par le serveur.";return;}
  state.seed=null;
  state.setupPending=false;
  toast("Compte créé — première campagne « Contre IA · normal » (48 000 €) créée par le Worker.","ok");
  await enterHome();
}

/* ---- Connexion d'un compte déjà configuré : PIN + code, pas de QR ---- */
function openLogin(){
  $("login-form").reset();
  $("login-error").textContent="";
  $("login-to-setup").hidden=!state.setupPending;
  show("login");
}
async function submitLogin(ev){
  ev.preventDefault();
  const pin=$("login-pin").value,code=$("login-code").value.trim();
  $("login-error").textContent="";
  const x=await api("/api/login",{pin,code});
  if(!x.ok){$("login-error").textContent=x.error||"Connexion refusée par le serveur.";return;}
  toast("Connecté.","ok");
  await enterHome();
}

/* ---- Flux 1 — Accueil : reprendre la campagne existante ---- */
async function enterHome(){
  const x=await api("/api/play",{op:"read",view:"overview",refresh:false});
  if(x.status===401){openLogin();toast("Session expirée — reconnecte-toi.","warn");return;}
  if(!x.ok||!x.game){
    $("home-recap").innerHTML='<p class="warn">Relevé de la campagne indisponible ('+((x&&x.error)||"erreur inconnue")+'). Relance le lanceur.</p>';
    show("home");
    return;
  }
  state.snapshot=x;
  renderHome(x.game);
  show("home");
}
function renderHome(g){
  $("home-recap").innerHTML=
    '<p class="label">Exploitation en cours</p>'
    +'<p><b>'+RULE_LABEL(g.rule)+'</b>'+(g.hq?" · "+g.hq:" · Siège à choisir dans le jeu")+'</p>'
    +'<p class="meta">'+DAY(g.t)+' · capital '+MONEY(g.cash)+(g.business?" · "+g.business:"")+'</p>';
}

/* ---- Flux 3 — Réinitialiser la campagne existante (destructif, hors parcours) ---- */
function openReset(){
  state.pendingMode=null;
  $("reset-form").reset();
  $("reset-error").textContent="";
  $("reset-submit").disabled=true;
  ["reset-mode-normal","reset-mode-souple"].forEach(id=>{
    const b=$(id);
    b.classList.remove("chosen");
    b.setAttribute("aria-pressed","false");
  });
  show("reset");
}
function pickResetMode(mode){
  state.pendingMode=mode;
  $("reset-mode-normal").classList.toggle("chosen",mode==="normal");
  $("reset-mode-normal").setAttribute("aria-pressed",mode==="normal"?"true":"false");
  $("reset-mode-souple").classList.toggle("chosen",mode==="souple");
  $("reset-mode-souple").setAttribute("aria-pressed",mode==="souple"?"true":"false");
  $("reset-submit").disabled=false;
  $("reset-confirm").focus();
}
async function submitReset(ev){
  ev.preventDefault();
  if(!state.pendingMode)return;
  const confirm=$("reset-confirm").value,code=$("reset-code").value.trim();
  $("reset-error").textContent="";
  if(confirm!=="EFFACER"){$("reset-error").textContent="Tape EFFACER en majuscules pour confirmer l’effacement.";return;}
  if(!/^\d{6}$/.test(code)){$("reset-error").textContent="Code en 6 chiffres de ton application d’authentification.";return;}
  const x=await api("/api/reset",{confirm,code,mode:state.pendingMode});
  if(!x.ok){$("reset-error").textContent=x.error||"Réinitialisation refusée par le serveur.";return;}
  toast("Campagne réinitialisée — nouvelle exploitation « Contre IA · "+state.pendingMode+" » créée par le Worker.","ok");
  await enterHome();
}

/* ---- Réglages validés par le Worker ---- */
async function openSettings(){
  const g=state.snapshot&&state.snapshot.game;
  document.querySelectorAll("#screen-settings [data-speed]").forEach(b=>{
    const on=!!g&&Number(b.dataset.speed)===Number(g.speed||0);
    b.classList.toggle("primary",on);
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  document.querySelectorAll("#screen-settings [data-policy]").forEach(b=>{
    const on=!!g&&b.dataset.policy===(g.clockPolicy||"protect");
    b.classList.toggle("primary",on);
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  show("settings");
}
async function setSpeed(n){
  const x=await api("/api/play",{op:"speed",speed:n});
  if(!x.ok){toast(x.error||"Vitesse refusée par le Worker.","warn");return;}
  if(state.snapshot&&state.snapshot.game)state.snapshot.game.speed=n;
  document.querySelectorAll("#screen-settings [data-speed]").forEach(b=>{
    const on=Number(b.dataset.speed)===n;
    b.classList.toggle("primary",on);
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  toast("Vitesse ×"+n+" validée par le Worker.","ok");
}
async function setPolicy(p){
  const x=await api("/api/play",{op:"clockPolicy",policy:p});
  if(!x.ok){toast(x.error||"Réglage refusé par le Worker.","warn");return;}
  if(state.snapshot&&state.snapshot.game)state.snapshot.game.clockPolicy=p;
  document.querySelectorAll("#screen-settings [data-policy]").forEach(b=>{
    const on=b.dataset.policy===p;
    b.classList.toggle("primary",on);
    b.setAttribute("aria-pressed",on?"true":"false");
  });
  toast(x.msg||("Réaction aux alertes : "+(p==="protect"?"protection":"notification")+" validée par le Worker."),"ok");
}

/* ---- Récapitulatif ---- */
async function openRecap(){
  const x=await api("/api/play",{op:"read",view:"overview",refresh:false});
  if(!x.ok||!x.game){toast(x.error||"Relevé indisponible.","warn");return;}
  state.snapshot=x;
  const g=x.game;
  const row=(k,v)=>'<p class="recap-row"><span>'+k+'</span><b>'+v+'</b></p>';
  $("recap-body").innerHTML=
    row("Règle",RULE_LABEL(g.rule))
    +row("Siège",g.hq||"à choisir dans le jeu")
    +row("Capital",MONEY(g.cash))
    +(g.worth!==undefined?row("Groupe",MONEY(g.worth)):"")
    +row("Journée",DAY(g.t))
    +(g.level!==undefined?row("Niveau",String(g.level)):"")
    +(g.business?row("Activité",String(g.business)):"")
    +(g.listing&&g.listing.ticker?row("Place",String(g.listing.ticker)+(g.listing.place?" · "+g.listing.place:"")):"")
    +(g.speed!==undefined?row("Vitesse","×"+g.speed):"")
    +row("Alertes",g.clockPolicy==="notify"?"notification seule":"protection");
  show("recap");
}

/* ---- Divers ---- */
async function logout(){
  await api("/api/logout",{}).catch(()=>null);
  state.snapshot=null;
  openLogin();
  toast("Déconnecté.","info");
}

document.addEventListener("DOMContentLoaded",()=>{
  $("setup-form").addEventListener("submit",submitSetup);
  $("setup-cancel").addEventListener("click",()=>{show("login");$("login-to-setup").hidden=false;});
  $("login-to-setup").addEventListener("click",openSetup);
  $("login-form").addEventListener("submit",submitLogin);
  $("reset-form").addEventListener("submit",submitReset);
  $("home-reset").addEventListener("click",openReset);
  $("home-settings").addEventListener("click",openSettings);
  $("home-recapBtn").addEventListener("click",openRecap);
  $("home-resume").addEventListener("click",()=>{location.href="/";});
  $("logout").addEventListener("click",logout);
  $("retry").addEventListener("click",boot);
  $("reset-mode-normal").addEventListener("click",()=>pickResetMode("normal"));
  $("reset-mode-souple").addEventListener("click",()=>pickResetMode("souple"));
  document.querySelectorAll("#screen-settings [data-speed]").forEach(b=>{
    b.addEventListener("click",()=>setSpeed(Number(b.dataset.speed)));
  });
  document.querySelectorAll("#screen-settings [data-policy]").forEach(b=>{
    b.addEventListener("click",()=>setPolicy(b.dataset.policy));
  });
  document.querySelectorAll("[data-back]").forEach(b=>{
    b.addEventListener("click",()=>{enterHome();});
  });
  boot();
});