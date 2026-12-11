const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const assert=require("node:assert/strict");
const read=p=>readFileSync(p,"utf8");
const ctx={clearTimeout(){},setTimeout(){},e:x=>String(x??"").replaceAll("<","&lt;")};
const a=runInNewContext(read("web/atlas/hub-retours.js")+`\n({agencyAdviser,castReaction,castStatus,bankAgency})`,ctx);
assert.match(a.agencyAdviser("map"),/renarde\.avif/);
assert.match(a.agencyAdviser("cryptomarket"),/panthere\.avif/);
assert.match(a.bankAgency("meridienne"),/fennec\.avif/);
assert.equal(a.castStatus("projects", {ok:true,rejected:true,msg:"<Refus>"}).mood,"warn");
a.castReaction("mining", {ok:true,msg:"Lot accepté"});
assert.match(a.agencyAdviser("mining"),/data-mood="good"/);
assert.match(a.agencyAdviser("mining"),/Lot accepté/);
assert.doesNotMatch(a.agencyAdviser("rivals"),/Lot accepté/);
a.castReaction("mining", {ok:true,rejected:true,msg:"<Refus>"});
assert.match(a.agencyAdviser("mining"),/&lt;Refus>/);
const eu=runInNewContext(read("web/atlas/europe.js")+`\n({euProject,euUnproject,euKm})`,{
  EURO_DATA:{bounds:[-26,30,46,72],towns:[]},document:{addEventListener(){}},window:{addEventListener(){}}
});
for(const p of [[5.44,43.53],[-8.1,40.2],[0,0]]){
 const back=eu.euUnproject(eu.euProject(p));
 assert.ok(back.every((x,i)=>Math.abs(x-p[i])<1e-8));
}
assert.ok(eu.euKm([0,48],[1,48])>73&&eu.euKm([0,48],[1,48])<76);
console.log("Atlas : coordonnées, distances et réactions du casting OK");
