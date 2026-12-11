import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from './compare.mjs';
const sample=os=>({os,profile:'aix-forward-plus-v1',engine:'4.7.2',renderer:'forward_plus',width_px:1600,height_px:900,msaa:1,render_scale:1,nominal_hz:60,frames:900,vsync_reported:0,
 summary:Object.fromEntries(['strategique','transition','inspection'].map(p=>[p,Object.fromEntries(['frame','cpu','gpu'].map(k=>[k,{valid:300,p50_ms:4,p95_ms:10,p99_ms:13,max_ms:20}]))]))});
test('alignement des profils et détection des mesures incomplètes',()=>{
 const w=sample('Windows'),m=sample('macOS');
 assert.equal(compare(w,m).length,9);
 assert.equal(compare(w,m)[0].delta_mac_pct,0);
 for(const bad of [{width_px:1280},{os:'Linux'},{vsync_reported:1},{frames:899},{renderer:'gl_compatibility'}])assert.throws(()=>compare(w,{...m,...bad}));
 m.summary.inspection.gpu.valid=0;
 assert.throws(()=>compare(w,m),/incomplètes/);
});
