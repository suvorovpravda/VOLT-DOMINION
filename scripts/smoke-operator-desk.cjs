"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const p="web/atlas/operator-desk.js";
const c=vm.createContext({e:String,money:x=>x+" k€",when:String,caseMoment:String,
 button:(k,l,d="")=>`<button data-a="${k}" ${d}>${l}</button>`});
vm.runInContext(fs.existsSync(p)?fs.readFileSync(p,"utf8"):"",c);
a.equal(typeof c.voltOperatorDesk,"function","Le mode opérateur doit être un poste, pas un menu flottant.");
const h=c.voltOperatorDesk({agenda:{unread:3},speed:1,t:10,cash:450},{operator:{plants:3,links:1,projects:2,heat:0,lots:7,manual:null,version:"abc",alerts:2}});
for(const x of ["Console opérateur","Accès sécurisé","3 rappels","Télécharger la sauvegarde","Point de reprise","Contrôler la connexion","Aucune commande automatique"])a.ok(h.includes(x),x);
a.doesNotMatch(h,/data-a="logout"|data-a="new"|pin_hash|totp_enc/);
const web=fs.readFileSync("web/client.js","utf8"),worker=fs.readFileSync("worker/service.js","utf8");
a.match(web,/operator:voltOperatorDesk/);
a.match(worker,/const VIEW=.*"operator"/);
a.match(fs.readFileSync("web/atlas/workspace-nav.js","utf8"),/data-a=operator-open/);
console.log("PASS : écran opérateur permanent, raccourcis réels et aucune élévation de droits.");
