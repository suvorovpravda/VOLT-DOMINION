'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('web/atlas/hub-retours.js','utf8').split('const castBook=')[0];
const js=fs.readFileSync('web/client.js','utf8');
const env={VOLT_CLIENT_VERSION:'version-canary-01',button:(a,t,d='')=>'<button data-a="'+a+'" '+d+'>'+t+'</button>',e:String,time:()=> 'J470 09:45',lastSpeed:1};
const ctx=vm.createContext(env);vm.runInContext(html,ctx);
const pause=vm.runInContext('hubPause({clock:{},speed:0})',ctx);
assert.match(pause,/data-a="hub-roadmap"[^>]*>Feuille de route/);
const roadmap=vm.runInContext('hubRoadmap()',ctx);
for(const s of ['Feuille de route','Disponible dans cette version web','Portefeuille et matériel Chia','version-','11 décembre 2026','Testé sur copie','non publié','À faire','Chia','VD-N24','Godot','hub-roadmap-back'])assert.ok(roadmap.includes(s),s);
for(const type of ['hub-roadmap','hub-roadmap-back']){
 const start=js.indexOf('if(type==="'+type+'")');
 assert.ok(start>=0,type);
 const branch=js.slice(start,js.indexOf('\n }',start)+3);
 assert.doesNotMatch(branch,/\b(?:command|fetch|read|ownerExport)\s*\(/);
}
assert.match(js,/ev\.key==="Escape"[\s\S]{0,450}vd-roadmap/);
console.log('PASS : menu, statuts distincts, retour et Échap sans commande de campagne.');
