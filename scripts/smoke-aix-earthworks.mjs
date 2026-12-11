import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const script=readFileSync(new URL('../web/scenarios/aix.mjs',import.meta.url),'utf8');
const models=readFileSync(new URL('../web/atlas/installation-models.js',import.meta.url),'utf8');
const height=readFileSync(new URL('../web/scenarios/relief-height.base64',import.meta.url),'utf8').trim();
const terrain=script.slice(script.indexOf('const raw=atob('),script.indexOf('function geometry('));
const helpers=script.slice(script.indexOf('const clamp='),script.indexOf('const initial='));
const {lotGrade,siteEarthworks,mesh}=vm.runInNewContext(helpers+models+terrain+';({lotGrade,siteEarthworks,mesh:voltModels.mesh})',{atob,AIX_HEIGHT:height,ownPark:false});
for(const [x,z] of [[0,0],[-12,9],[20,-16]]){
 const grade=lotGrade(x,z,.31),values=siteEarthworks(x,grade,z,.31);
 assert.equal(values.length%30,0);
 assert.equal(values.length,1500);
 assert(values.every(Number.isFinite));
 for(let i=0;i<values.length;i+=10)assert(values[i+4]>=0,'faces upward');
}
const full=mesh('battery'), placed=mesh('battery',{diorama:false});
assert.equal(full.length-placed.length,720,'remove only the two shared base boxes');
assert(placed.length>1000,'battery containers remain');
console.log('PASS : raccord du relief et socle retiré du parc, diorama conservé au catalogue.');
