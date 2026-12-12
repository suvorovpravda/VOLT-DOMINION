import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const bundle=fs.readFileSync(new URL("../dist/server/index.js",import.meta.url),"utf8");
const G=vm.runInNewContext(bundle.slice(0,bundle.indexOf("const HTML="))+"\nGRID",{structuredClone});
const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
assert.equal(s.uiTickHistory,undefined);
let tick0=s.t;
for(let i=0;i<30;i++){
 const p=G.preview(s),t=s.t;
 G.tick(s);
 const a=s.uiTickHistory?.at(-1);
 assert.ok(a,"tick exposé après validation Worker");
 assert.equal(a[0],t);assert.equal(a[1],p.demand);assert.equal(a[2],p.output);
 assert.equal(a[3],p.powerPrice);assert.equal(a[4],p.prices.co2);assert.equal(a[5],p.mineMW);
 assert.equal(a[6],p.chia.rows.reduce((n,r)=>n+r.kw,0)*1000);
}
assert.equal(s.uiTickHistory.length,24);
assert.equal(s.uiTickHistory[0][0],tick0+6);
assert.equal(s.uiTickHistory.at(-1)[0],s.t-1);
console.log("PASS : série de 24 pas réellement joués, unités exactes, historique borné, aucun changement de calcul.");
