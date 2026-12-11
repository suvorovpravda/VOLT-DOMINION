"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const file="web/atlas/command-menu.js";
const m=vm.createContext({e:String,button:(k,l,d="")=>`<button data-a="${k}" ${d}>${l}</button>`,
 workspacePoles:[{id:"projects",label:"Projets & contrats",tabs:[["calendar","Agenda",[["agenda","","Agenda et calendrier"]]]]}]});
vm.runInContext(fs.existsSync(file)?fs.readFileSync(file,"utf8"):"",m);
a.equal(typeof m.voltCommandMenu,"function","Le menu doit utiliser les routes jouables.");
let h=m.voltCommandMenu("agenda","",4);
for(const txt of ["Menu de campagne","Agenda","Atlas","Paramètres","Recherche","4 rappels",'aria-current="page"'])a.ok(h.includes(txt),txt);
a.match(h,/data-a="command-route"[^>]*data-v="agenda"/);
a.doesNotMatch(h,/data-a="new"|data-a="reset"|data-a="logout"/);
a.equal(m.voltNavIndex(0,4,"down"),1);a.equal(m.voltNavIndex(0,4,"left"),3);a.equal(m.voltNavIndex(1,4,"End"),3);
const html=fs.readFileSync("web/client.js","utf8");
a.match(html,/data-a="\$\{a\}"/);
console.log("PASS : accès réels et état courant, pas de commande destructive en accès rapide, navigation clavier.");
