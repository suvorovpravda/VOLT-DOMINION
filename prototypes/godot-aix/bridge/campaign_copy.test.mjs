import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer, createFixture, createCampaignInspector } from './telemetry.mjs';

const worker=process.env.VOLT_FIXTURE_WORKER;
test('une copie au format web reste figée et aucun ordre ne passe',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'volt-copy-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=join(dir,'export.json');
 const base=await createFixture(worker,{skipTicks:30});
 const state=base.sampleState();state.fixtureLabel="Aix 🏭";
 const gameJson=JSON.stringify(state);
 const original=JSON.stringify({format:"volt-campaign-copy/v2",encoding:"utf-8",revision:11,savedSpeed:4,
  bytes:Buffer.byteLength(gameJson),sha256:createHash("sha256").update(gameJson).digest("hex"),gameJson});
 await writeFile(file,original,{mode:0o400});
 const copy=await createCampaignInspector(worker,file);
 const server=await createServer(copy);
 t.after(()=>{server.closeAllConnections();server.close();});
 const url="http://127.0.0.1:"+server.address().port+"/v1/telemetry";
 const before=await(await fetch(url)).json();
 assert.equal(before.mode,"campaign_copy");
 assert.equal(before.tick,state.t);
 assert.deepEqual(before.exchange,base.engineExchange());
 assert.deepEqual(before.nodes,{});
 assert.equal((await fetch(url,{method:"POST",body:'{"type":"stop_generator"}'})).status,405);
 assert.deepEqual(await(await fetch(url)).json(),before);
 const result=await promisify(execFile)(process.env.GODOT??'godot',[
   '--headless','--path',fileURLToPath(new URL('..',import.meta.url)),
   '--script','tests/campaign_copy_integration.gd','--','--volt-readonly-port='+server.address().port
 ],{timeout:12000,env:{...process.env,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}});
 assert.match(result.stdout,new RegExp('VOLT_CAMPAIGN_COPY_VIEW_OK '+state.t+'\\b'));
 assert.doesNotMatch(result.stderr,/SCRIPT ERROR|ERROR:/);
 assert.equal(await readFile(file,"utf8"),original);
 await assert.rejects(createCampaignInspector(worker,join(dir,'absent.json')));
 const invalid=join(dir,'bad.json');
 await writeFile(invalid,original.replace(/"sha256":"[a-f0-9]{64}"/,'"sha256":"'+'0'.repeat(64)+'"'));
 await assert.rejects(createCampaignInspector(worker,invalid),/empreinte/i);
 const modified=JSON.parse(original);
 modified.gameJson=modified.gameJson.replace("Aix 🏭","Aix 🏗");
 assert.equal(Buffer.byteLength(modified.gameJson),modified.bytes);
 const corrupt=join(dir,"contenu-altere-meme-longueur.json");
 const corruptBytes=JSON.stringify(modified);
 await writeFile(corrupt,corruptBytes,{mode:0o400});
 await assert.rejects(createCampaignInspector(worker,corrupt),/empreinte/i);
 assert.equal(await readFile(file,"utf8"),original);
 assert.equal(await readFile(corrupt,"utf8"),corruptBytes);

});
