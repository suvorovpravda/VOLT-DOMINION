import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
import {createFixture,createServer} from './telemetry.mjs';
const fixture=await createFixture(process.env.VOLT_FIXTURE_WORKER,{run:'pose-aix',skipTicks:30});
const server=await createServer(fixture);
const dir=await mkdtemp(join(tmpdir(),'volt-topologie-'));
const godot=spawn(process.env.GODOT??'godot',['--headless','--path',fileURLToPath(new URL('..',import.meta.url)),'--script','tests/topology_integration.gd','--','--volt-readonly-port='+server.address().port],{env:{...process.env,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir},stdio:['ignore','pipe','pipe']});
let errors='';
godot.stderr.on('data',b=>{errors+=b;});
const exited=new Promise((resolve,reject)=>{godot.once('error',reject);godot.once('exit',resolve);});
const timer=setTimeout(()=>godot.kill(),12500);
try{
 const seen=[];
 for await(const l of createInterface({input:godot.stdout})){
  if(!l.startsWith('GODOT_TOPOLOGY '))continue;
  const e=JSON.parse(l.slice('GODOT_TOPOLOGY '.length));
  seen.push(e.kind);
  if(e.kind==='appeared'){
   assert.equal(e.value.id,2);
   assert(Math.abs(e.value.mw-fixture.engineValues().gas)<1e-9);
   fixture.setFixturePose('gas',{xM:1420.5,zM:-830,yawDeg:90});
  }else if(e.kind==='moved'){
   assert(Math.abs(e.value.xKm-1.4205)<1e-5);
   assert(Math.abs(e.value.zKm+.8300)<1e-5);
   fixture.removeFixtureAsset('gas');
  }
 }
 assert.equal(await exited,0,errors);
 assert.doesNotMatch(errors,/SCRIPT ERROR|Parse Error|ERROR:/);
 assert.deepEqual(seen,['appeared','moved','removed']);
 console.log('PASS : vrai Node → HTTP → Godot, apparition, déplacement 1,4205/-0,8300 km, rotation 90°, clic et retrait sans toucher au décor.');
}finally{
 clearTimeout(timer);
 if(godot.exitCode===null)godot.kill();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
 await rm(dir,{recursive:true,force:true});
}
