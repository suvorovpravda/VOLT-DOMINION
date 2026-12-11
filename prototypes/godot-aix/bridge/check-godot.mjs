import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline';
import {createFixture,createServer} from './telemetry.mjs';
const worker=process.env.VOLT_FIXTURE_WORKER;
const first=await createFixture(worker,{run:'essai-a',skipTicks:30});
const second=await createFixture(worker,{run:'essai-b',skipTicks:170});
const dir=await mkdtemp(join(tmpdir(),'volt-native-telemetry-'));
let server=await createServer(first);
const port=server.address().port;
const game=spawn(process.env.GODOT??'godot',['--headless','--path',fileURLToPath(new URL('..',import.meta.url)),'--script','tests/telemetry_integration.gd','--','--volt-readonly-port='+port],{env:{...process.env,XDG_DATA_HOME:dir,XDG_CONFIG_HOME:dir,XDG_CACHE_HOME:dir},stdio:['ignore','pipe','pipe']});
let errors='';
game.stderr.on('data',chunk=>{errors+=chunk;});
const stopped=new Promise((resolve,reject)=>{game.once('error',reject);game.once('exit',resolve);});
const events=[];
const closeMW=(actual,want)=>assert(Math.abs(actual-want)<1e-9,`MW différents : ${actual} contre ${want}`);
const timer=setTimeout(()=>game.kill(),14000);
async function close(){if(!server)return;const s=server;server=null;s.closeAllConnections();await new Promise(resolve=>s.close(resolve));}
try{
 for await (const l of createInterface({input:game.stdout})){
  if(!l.startsWith('GODOT_TELEMETRY '))continue;
  const a=JSON.parse(l.slice('GODOT_TELEMETRY '.length));events.push(a.kind);
  if(a.kind==='first'){
   closeMW(a.value,first.engineValues().gas);
   first.setFixtureExchangeLimit(0);
  }else if(a.kind==='exchange'){
   const network=first.response('force-snapshot',-1).exchange;
   // The report is from the first snapshot, before the zero-limit change.
   const original=await createFixture(worker,{run:'comparison',skipTicks:30});
   const expected=original.engineExchange();
   assert.deepEqual(Object.keys(a.value).sort(),Object.keys(expected).sort());
   for(const name of Object.keys(expected))closeMW(a.value[name],expected[name]);
   assert.equal(network.limitMW,0);
  }else if(a.kind==='unmodeled'){assert.match(a.value,/Non simulée/);}
  else if(a.kind==='delta'){
   closeMW(a.value,first.engineValues().solar);
   await close();
  }else if(a.kind==='offline'){
   assert.match(a.value,/attente/);
   server=await createServer(second,{port});
  }else if(a.kind==='reconnected'){
   closeMW(a.value,second.engineValues().solar);
  }
 }
 const code=await stopped;
 assert.equal(code,0,errors);
 assert.doesNotMatch(errors,/SCRIPT ERROR|Parse Error|ERROR:/);
 assert.deepEqual(events,['first','exchange','unmodeled','delta','offline','reconnected']);
 console.log('PASS Godot ↔ Node sur 127.0.0.1 : valeurs exactes de GRID, zéro distinct d’absence, lecture seule, delta, coupure et resynchronisation.');
}finally{
 clearTimeout(timer);
 if(game.exitCode===null)game.kill();
 await close();
 await rm(dir,{recursive:true,force:true});
}
