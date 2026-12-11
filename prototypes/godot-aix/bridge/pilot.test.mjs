import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixture, createServer} from './telemetry.mjs';

const worker=process.env.VOLT_FIXTURE_WORKER;
test('perte d’un vrai reçu, rejeu exact sans seconde bascule, puis redémarrage',async t=>{
 const f=await createFixture(worker,{pilot:true,skipTicks:30});
 let lose=true;
 const server=await createServer(f,{dropReceipt(receipt){if(!lose||receipt.status!==200)return false;lose=false;return true;}});
 t.after(()=>{server.closeAllConnections();server.close();});
 const url='http://127.0.0.1:'+server.address().port+'/v1/command';
 const req=(payload,token=f.pilotToken)=>fetch(url,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(payload)});
 const initial=f.latest();
 assert.equal(initial.nodes.gas.state,'on');
 assert(initial.nodes.gas.costEURh>0);
 assert(initial.nodes.gas.marginalEURMWh>0);
 assert.equal(initial.nodes.solar.marginalEURMWh,null);
 const stop={id:'a'.repeat(32),run:initial.run,node:'gas',desired:'off'};
 assert.equal((await req(stop,'invalid')).status,403);
 assert.equal(f.latest().seq,initial.seq);
 await assert.rejects(req(stop));
 assert.equal(f.latest().nodes.gas.state,'off');
 assert.equal(f.latest().nodes.gas.mw,0);
 assert(f.latest().nodes.gas.costEURh>0);
 assert(f.latest().nodes.gas.costEURh<initial.nodes.gas.costEURh);
 assert.equal(f.latest().nodes.gas.marginalEURMWh,null);
 const seq=f.latest().seq;
 const same=await req(stop);
 assert.equal(same.status,200);
 assert.deepEqual(await same.json(),{id:stop.id,accepted:true,seq,tick:initial.tick});
 assert.equal(f.latest().seq,seq);
 assert.equal((await req({...stop,desired:'on'})).status,409);
 assert.equal((await req({...stop,id:'b'.repeat(32),run:'different'})).status,400);
 assert.equal((await req({...stop,id:'c'.repeat(32),desired:'on'})).status,200);
 assert.equal(f.latest().nodes.gas.state,'on');
});

test('vrais clics Godot : réessai, reçu et redémarrage',async t=>{
 const {execFile}=await import('node:child_process');
 const {promisify}=await import('node:util');
 const {fileURLToPath}=await import('node:url');
 const {mkdtemp,rm}=await import('node:fs/promises');
 const {join}=await import('node:path');
 const {tmpdir}=await import('node:os');
 const dir=await mkdtemp(join(tmpdir(),'volt-pilot-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const f=await createFixture(worker,{pilot:true,skipTicks:30});
 const initial=f.latest();
 let lose=true;
 const server=await createServer(f,{dropReceipt(receipt){if(!lose||receipt.status!==200)return false;lose=false;return true;}});
 t.after(()=>{server.closeAllConnections();server.close();});
 const port=server.address().port;
 const result=await promisify(execFile)(process.env.GODOT??'godot',[
  '--headless','--path',fileURLToPath(new URL('..',import.meta.url)),
  '--script','tests/pilot_integration.gd','--','--volt-readonly-port='+port
 ],{timeout:22000,env:{...process.env,VOLT_NATIVE_PILOT_TOKEN:f.pilotToken,
  XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir}});
 assert.match(result.stdout,/VOLT_PILOT_RETRY_OK/);
 assert.doesNotMatch(result.stderr,/SCRIPT ERROR|ERROR:/);
 assert.equal(f.latest().seq,initial.seq+2);
 assert.equal(f.latest().nodes.gas.state,"on");
});
