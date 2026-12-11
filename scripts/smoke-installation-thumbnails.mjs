import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const env={get DB(){throw Error('Un aperçu ne doit pas ouvrir la sauvegarde.');}};
const run=kind=>worker.fetch(new Request('https://qa.invalid/assets/installations/'+kind+'.webp'),env);
for(const kind of ['solar','wind','gas','oil','hydro','nuclear','battery','heat','hydrogen','grid','mining','depot']){
 const r=await run(kind);
 assert.equal(r.status,200);
 assert.equal(r.headers.get('content-type'),'image/webp');
 assert.match(r.headers.get('cache-control'),/private/);
 const bytes=Buffer.from(await r.arrayBuffer());
 assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 assert(bytes.length>3000&&bytes.length<40000);
}
assert.equal((await run('inexistant')).status,404);
console.log('PASS : 12 vignettes WebP, accès sans lire la campagne, famille inconnue refusée.');
