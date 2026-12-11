"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const c=vm.createContext({e:String,button:(k,l,d="")=>`<button data-a="${k}" ${d}>${l}</button>`,document:{documentElement:{dataset:{}},addEventListener(){}},localStorage:{getItem(){return null}},voltThemes:{mac:["macOS","Dock"],ubuntu:["Ubuntu","Aubergine"]},fullDisplayLabel:()=>"Plein écran"});
vm.runInContext(fs.readFileSync("web/atlas/os-desktop.js","utf8")+"\n"+fs.readFileSync("web/atlas/preferences-desk.js","utf8"),c);
a.equal(typeof c.voltAppIcon,"function","Les applications ont besoin d’icônes vectorielles cohérentes.");
for(const app of ["agenda","map","market","connections","operator","search"]){const i=c.voltAppIcon(app);a.match(i,/<svg/);a.match(i,/aria-hidden="true"/);}
a.equal(c.document.documentElement.dataset.voltChrome,"essential");
const h=c.voltPreferencesDesk();a.match(h,/volt-pref-row/);a.match(h,/select[^>]*name="volt-pref-chrome"/);
const cli=fs.readFileSync("web/client.js","utf8");a.match(cli,/voltShowMarketBrief\(tab\)/);
console.log("PASS : pictogrammes vectoriels, barre essentielle et réglages en lignes compactes.");
