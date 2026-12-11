import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const make=path=>worker.fetch(new Request('https://play.example'+path),{});
const root=await make('/'),version=root.headers.get('x-volt-version'),html=await root.text();
assert.match(version??'',/^[a-f0-9]{16}$/);
assert.match(html,new RegExp('name="volt-version" content="'+version+'"'));
for(const name of ['client.js','style.css','qrcode.js']){
 assert.ok(html.includes('/assets/'+name+'?v='+version));
 const r=await make('/assets/'+name+'?v='+version);assert.equal(r.status,200);
 assert.equal(r.headers.get('x-volt-version'),version);
}
assert.equal(root.headers.get('cache-control'),'no-store');
const r=await make('/assets/client.js?v='+version);
assert.match(html,/Une mise à jour est disponible/);
assert.match(html,/id="volt-update-dismiss"/);
assert.match(html,/data-volt-edition="(?:audit|campaign)"/);
assert.ok((html.match(new RegExp('data-volt-build[^>]*>[^<]*Version '+version.slice(0,8),'g'))??[]).length>=2);
assert.ok(!html.includes("__VOLT_BUILD__"));
assert.match(await r.text(),new RegExp('const VOLT_CLIENT_VERSION="'+version+'"'));
const check=await make('/api/version?check=nonce');
assert.equal(check.headers.get('x-volt-version'),version);
assert.equal(check.headers.get('cache-control'),'no-store');
assert.equal((await check.json()).version,version);
console.log('PASS : versions cohérentes pour HTML / JavaScript / CSS, nouvelles URLs et notification');
