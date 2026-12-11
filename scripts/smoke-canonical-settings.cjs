"use strict";
const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const fp="web/atlas/preferences-desk.js",cssf="web/atlas/preferences-desk.css";
const c=vm.createContext({e:String,document:{documentElement:{dataset:{}},addEventListener(){}},localStorage:new Map(),
 voltReadingControls:()=>'<fieldset>Taille du texte</fieldset>',defaults:{},fullDisplayLabel:()=>"Plein écran",button:(k,l,d="")=>`<button data-a="${k}" ${d}>${l}</button>`,
 voltThemes:{mac:["Bureau macOS","Dock"],ubuntu:["Bureau Ubuntu","Ambiance aubergine"]}});
c.localStorage.getItem=k=>c.localStorage.get(k);c.localStorage.setItem=(k,v)=>c.localStorage.set(k,v);
vm.runInContext(fs.existsSync(fp)?fs.readFileSync(fp,"utf8"):"",c);
a.equal(typeof c.voltPreferencesDesk,"function","Les réglages doivent avoir une page permanente.");
const h=c.voltPreferencesDesk();for(const x of ["Taille du texte","Bureau macOS","Dock","Sommaire","Animations","Rappels","Plein écran","Console opérateur"])a.ok(h.includes(x),x);
a.doesNotMatch(h,/Position du menu|À gauche|Panneau permanent/);
a.equal(c.voltSavePreference("reminders","urgent"),true);a.equal(c.document.documentElement.dataset.voltReminders,"urgent");
a.equal(c.voltSavePreference("reminders","bogus"),false);a.equal(c.document.documentElement.dataset.voltReminders,"urgent");
const css=fs.readFileSync(cssf,"utf8");a.match(css,/data-workspace=on[\s\S]{0,500}#nav[\s\S]{0,100}display:none/);
a.match(css,/--vd-left:0px/);
a.match(fs.readFileSync("web/atlas/operator-desk.js","utf8"),/Réglages du jeu/);
console.log("PASS : page unique, préférences qui s’appliquent et panneau latéral retiré.");
