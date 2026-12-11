const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),p=require('node:path');
const src=(file)=>fs.readFileSync(p.join(__dirname,'..',file),'utf8');
const library=vm.runInNewContext(src('web/atlas/installation-models.js')+'\nvoltModels');
const kinds=['solar','wind','gas','oil','hydro','nuclear','battery','heat','hydrogen','grid','mining','depot'];
const meshes=new Set();
for(const kind of kinds){
 const item=library.catalog[kind], mesh=library.mesh(kind);
 assert(item.name&&item.parts.length>=3);
 assert(mesh instanceof Object || mesh.length);
 assert(mesh.length >= 1800 && mesh.length < 2000000 && mesh.length%30===0);
 assert(mesh.every(Number.isFinite));
 const sig=Array.from(mesh).join(',');
 assert(!meshes.has(sig),kind+' reuses another asset');
 meshes.add(sig);
 for(let i=0;i<mesh.length;i+=10) assert(Math.abs(Math.hypot(...mesh.slice(i+3,i+6))-1)<.0001);
}
assert.equal(library.mesh('unknown'),null);
assert.match(src('web/client.js'),/voltModelAction\(x\.k/);
assert.match(src('web/atlas/europe.js'),/voltModelAction\(a\.k/);
assert.match(src('scripts/build.py'),/installation-models.js/);
console.log('12 modèles uniques; normales unitaires; branchements Parc et Atlas');
