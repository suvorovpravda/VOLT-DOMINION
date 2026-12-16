// Smoke test de la couche marché émergente (drapeau XCH_MARKET_EMERGENT).
// 1) Drapeau éteint (défaut) : le prix praticable est strictement la formule.
// 2) Drapeau allumé : déterminisme (même graine → même prix, même en arrière),
//    graines distinctes → personnalités distinctes, écart borné à ±10 %,
//    le carnet se centre sur le prix émergent, entrées invalides → null.
// Lancement : node scripts/smoke-xch-emergent.cjs  (depuis la racine du dépôt).
"use strict";
const fs=require("fs"),vm=require("vm"),assert=require("assert");
const src=fs.readFileSync("engine/xch-market.js","utf8");
const x=vm.runInThisContext("(()=>{"+src+"\nreturn {xchReferencePriceCents,xchPrixMarcheCents,xchPrixEmergentCents,xchMarketBook,xchEmergentActif};})()");

// ── 1) Drapeau éteint par défaut ────────────────────────────────────────────
assert.equal(x.xchEmergentActif(),false,"le drapeau doit être éteint par défaut");
for(let t=0;t<2000;t+=7){
 assert.equal(x.xchPrixMarcheCents(t,491),x.xchReferencePriceCents(t),"drapeau éteint : prix praticable = formule au tick "+t);
}
const bookOff=x.xchMarketBook(1500,0,491);
assert.equal(bookOff.marcheCents,bookOff.referencePriceCents,"drapeau éteint : le carnet est centré sur la formule");

// ── 2) Drapeau allumé (override paresseux via globalThis) ───────────────────
globalThis.VOLT_XCH_MARKET_EMERGENT=true;
assert.equal(x.xchEmergentActif(),true,"l'override globalThis active la couche");

// Déterminisme : même graine + même tick → même prix, y compris en arrière.
const a=x.xchPrixEmergentCents(1000,491);
const b=x.xchPrixEmergentCents(2000,491);
const c=x.xchPrixEmergentCents(1000,491);
assert.equal(a,c,"un tick déjà calculé puis redemandé en arrière renvoie le même prix");
assert.equal(a,x.xchPrixEmergentCents(1000,491),"déterminisme : même graine, même tick");
assert.ok(typeof a==="number"&&Number.isFinite(a)&&a>0,"prix émergent valide au tick 1000");
assert.ok(typeof b==="number"&&Number.isFinite(b)&&b>0,"prix émergent valide au tick 2000");

// Graines différentes → personnalités de marché différentes.
let diff=false;
for(let t=0;t<3000;t+=13){
 if(x.xchPrixEmergentCents(t,491)!==x.xchPrixEmergentCents(t,7))diff=true;
}
assert.ok(diff,"des graines différentes donnent des cours différents");

// La couche fait quelque chose : le prix émergent s'écarte de la formule.
let ecart=false;
for(let t=0;t<3000;t+=11){
 if(x.xchPrixEmergentCents(t,491)!==x.xchReferencePriceCents(t))ecart=true;
}
assert.ok(ecart,"le prix émergent diffère de la formule (la couche agit)");

// Garde-fou : l'écart reste borné à ±10 % de la fondamentale.
for(let t=0;t<5000;t+=11){
 const f=x.xchReferencePriceCents(t),e=x.xchPrixEmergentCents(t,491);
 assert.ok(Math.abs(e/f-1)<=0.10+1e-9,"écart borné à ±10 % au tick "+t);
}

// Le carnet se centre sur le prix émergent quand le drapeau est allumé.
const book=x.xchMarketBook(1500,0,491);
assert.ok(book.marcheCents<=Math.round(book.referencePriceCents*1.10)&&book.marcheCents>=Math.round(book.referencePriceCents*0.90),
 "le prix praticable du carnet reste dans la bande ±10 %");
assert.ok(book.bids.every(l=>l.priceCents<book.marcheCents),"les bids sont sous le prix praticable");
assert.ok(book.asks.every(l=>l.priceCents>book.marcheCents),"les asks sont au-dessus du prix praticable");

// Entrées invalides → null (pas de NaN, pas d'exception).
assert.equal(x.xchPrixMarcheCents(-1,491),null);
assert.equal(x.xchPrixMarcheCents(10.5,491),null);
assert.equal(x.xchPrixEmergentCents(-1,491),null);
assert.equal(x.xchPrixEmergentCents(1000,-5),null);
assert.equal(x.xchPrixEmergentCents(1000,1.5),null);

delete globalThis.VOLT_XCH_MARKET_EMERGENT;
console.log("smoke-xch-emergent : OK");