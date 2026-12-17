'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
require('node:child_process').execFileSync(process.execPath,[require('node:path').join(__dirname,'generate-roadmap.cjs'),'--check'],{stdio:'inherit'});
const html=fs.readFileSync('web/atlas/hub-retours.js','utf8').split('const castBook=')[0];
const js=fs.readFileSync('web/client.js','utf8');
const env={VOLT_CLIENT_VERSION:'version-canary-01',button:(a,t,d='')=>'<button data-a="'+a+'" '+d+'>'+t+'</button>',e:String,time:()=> 'J470 09:45',lastSpeed:1};
const ctx=vm.createContext(env);vm.runInContext(html,ctx);
const pause=vm.runInContext('hubPause({clock:{},speed:0})',ctx);
assert.match(pause,/data-a="hub-roadmap"[^>]*>Feuille de route/);
const roadmap=vm.runInContext('hubRoadmap()',ctx);
const md=fs.readFileSync('ROADMAP.md','utf8');
const meta=JSON.parse(fs.readFileSync('docs/roadmap.json','utf8'));
assert.match(roadmap,/Version chargée : <code>version-<\/code>/);
assert.match(roadmap,/data-a="hub-roadmap-back"/);
assert.ok(roadmap.includes(meta.live));
assert.equal(JSON.stringify(vm.runInContext('vdRoadmap',ctx)),JSON.stringify(meta.lanes));
for(const [heading,id,rows] of meta.lanes){
 const lane=roadmap.split('data-status="'+id+'">')[1]?.split('</section>')[0]??'';
 assert.ok(lane.includes('<h3>'+heading+'</h3>'),heading);
 for(const [name,status,detail,link] of rows){
  assert.ok(lane.includes('<strong>'+name+'</strong> <span class="vd-roadmap-status">'+status+'</span><p>'+detail),name);
  assert.ok(lane.includes(link),name);
  assert.ok(md.includes('| '+name+' | '+status+' | '+detail+' | [Dossier]('+link+') |'),name);
 }
}
assert.equal(meta.lanes.find(x=>x[1]==='lot8')[2].length,8);
assert.doesNotMatch(roadmap,/Choc énergétique 2022|Lot [567] · Livré/);
for(const type of ['hub-roadmap','hub-roadmap-back']){
 const start=js.indexOf('if(type==="'+type+'")');
 assert.ok(start>=0,type);
 const branch=js.slice(start,js.indexOf('\n }',start)+3);
 assert.doesNotMatch(branch,/\b(?:command|fetch|read|ownerExport)\s*\(/);
}
assert.match(js,/ev\.key==="Escape"[\s\S]{0,450}vd-roadmap/);
console.log('PASS : menu, statuts distincts, retour et Échap sans commande de campagne.');
