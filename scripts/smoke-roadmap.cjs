'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('web/atlas/hub-retours.js','utf8').split('const castBook=')[0];
const js=fs.readFileSync('web/client.js','utf8');
const env={VOLT_CLIENT_VERSION:'version-canary-01',button:(a,t,d='')=>'<button data-a="'+a+'" '+d+'>'+t+'</button>',e:String,time:()=> 'J470 09:45',lastSpeed:1};
const ctx=vm.createContext(env);vm.runInContext(html,ctx);
const pause=vm.runInContext('hubPause({clock:{},speed:0})',ctx);
assert.match(pause,/data-a="hub-roadmap"[^>]*>Feuille de route/);
const roadmap=vm.runInContext('hubRoadmap()',ctx);
const md=fs.readFileSync('ROADMAP.md','utf8');
for(const label of ['Feuille de route','version-','jeu n’est pas validé comme jouable de bout en bout','plan de reprise détaillé','hub-roadmap-back'])assert.ok(roadmap.includes(label),label);
assert.doesNotMatch(roadmap,/Lot [567] · Livré/);
assert.match(roadmap,/QR officiel/);
assert.match(roadmap,/Aucun portage Godot/);
for(const [id,title] of [['lot5','Lot 5'],['lot6','Lot 6'],['lot7','Lot 7'],['lot8','Lot 8'],['objectif','Objectif AA Steam · PC et Mac']]){
 const row=md.split('\n').map(l=>l.trim()).find(l=>l.startsWith('| '+id+' |'));
 assert.ok(row,'Ligne absente de ROADMAP.md : '+id);
 const [,key,name,status]=row.split('|').map(s=>s.trim());
 assert.equal(key,id);
 assert.equal(name,title);
 assert.match(roadmap,new RegExp('<strong>'+title+'<\\/strong> <span class="vd-roadmap-status">'+status+'<\\/span>'),'Statut en jeu différent de GitHub : '+id);
}
for(const [j,label] of ['Sauvegarde','Conduite','Économie','Expérience','Distribution'].entries())assert.ok(roadmap.includes('J'+j+' · '+label),label);
for(const type of ['hub-roadmap','hub-roadmap-back']){
 const start=js.indexOf('if(type==="'+type+'")');
 assert.ok(start>=0,type);
 const branch=js.slice(start,js.indexOf('\n }',start)+3);
 assert.doesNotMatch(branch,/\b(?:command|fetch|read|ownerExport)\s*\(/);
}
assert.match(js,/ev\.key==="Escape"[\s\S]{0,450}vd-roadmap/);
console.log('PASS : menu, parité Markdown/jeu, statuts honnêtes, retour et Échap sans commande de campagne.');

// Une réécriture des statuts ne doit pas effacer les jalons historiques.
for(const label of ["Offshore","Amont gaz et pétrole","Câbles privés","Concurrence IA","Ruban vital","Agenda 7 jours","Multi-banques","Aides avant dépôt","Chantier 1 · Infrastructures avancées","Chantier 2 · PPA industriels et préséance","Chantier 3 · Dette et patrimoine","Chantier 8.1 · Socle, Shell et diagnostic","Chantier 8.2 · Atlas 3D et WebGPU","Chantier 8.3 · Console et boucles opérationnelles","Chantier 8.4 · Application PC/Mac"]){
 assert.ok(roadmap.includes(label),'Jalon absent dans le jeu : '+label);
 assert.ok(fs.readFileSync('ROADMAP.md','utf8').includes(label),'Jalon absent de ROADMAP.md : '+label);
}
assert.match(roadmap,/Prototype · non publié/);

assert.doesNotMatch(roadmap,/Choc énergétique 2022/i);
assert.doesNotMatch(md,/Choc énergétique 2022/i);
