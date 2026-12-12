'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('web/atlas/hub-retours.js','utf8').split('const castBook=')[0];
const js=fs.readFileSync('web/client.js','utf8');
const env={VOLT_CLIENT_VERSION:'version-canary-01',button:(a,t,d='')=>'<button data-a="'+a+'" '+d+'>'+t+'</button>',e:String,time:()=> 'J470 09:45',lastSpeed:1};
const ctx=vm.createContext(env);vm.runInContext(html,ctx);
const pause=vm.runInContext('hubPause({clock:{},speed:0})',ctx);
assert.match(pause,/data-a="hub-roadmap"[^>]*>Feuille de route/);
const roadmap=vm.runInContext('hubRoadmap()',ctx);
for(const s of ['Feuille de route','Disponible dans cette version web','Portefeuille et matériel Chia','version-','12 décembre 2026','Testé sur copie','non publié','À faire','Chia','VD-N24','Godot','hub-roadmap-back'])assert.ok(roadmap.includes(s),s);
const lane=(k)=>roadmap.match(new RegExp('<section class="vd-roadmap-lane" data-status="'+k+'"><h3>([\\s\\S]*?)</section>'))?.[1]??'';
const lot4=lane('delivered-lot4'),lot5=lane('delivered-lot5'),lot6=lane('delivered-lot6');
assert.match(lot4,/Lot 4 · Livré/);
for(const label of ['Offshore','Amont gaz et pétrole','Câbles privés'])assert.ok(lot4.includes(label),label);
assert.match(lot5,/Lot 5 · Livré/);
for(const label of ['Concurrence IA','Choc énergétique 2022','Ruban vital','Agenda 7 jours','Multi-banques','Aides avant dépôt'])assert.ok(lot5.includes(label),label);
assert.match(lot6,/Lot 6 · Livré/);
for(const name of ['Infrastructures avancées','PPA industriels et préséance','Dette et patrimoine']){
 const entry=lot6.split('</li>').find(x=>x.includes(name));
 assert.ok(entry,name);assert.match(entry,/<span class="vd-roadmap-status">Livré<\/span>/);
}
assert.doesNotMatch(lot6,/non publié|En cours/);
for(const name of ['CCGT','HVDC','longue durée','Remboursement anticipé','seuils d’effacement'])assert.ok(lot6.includes(name),name);
for(const type of ['hub-roadmap','hub-roadmap-back']){
 const start=js.indexOf('if(type==="'+type+'")');
 assert.ok(start>=0,type);
 const branch=js.slice(start,js.indexOf('\n }',start)+3);
 assert.doesNotMatch(branch,/\b(?:command|fetch|read|ownerExport)\s*\(/);
}
assert.match(js,/ev\.key==="Escape"[\s\S]{0,450}vd-roadmap/);
console.log('PASS : menu, statuts distincts, retour et Échap sans commande de campagne.');
