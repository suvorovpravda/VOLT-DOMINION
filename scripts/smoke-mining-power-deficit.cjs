const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const network=fs.readFileSync("web/atlas/compute-network.js","utf8");
const render=vm.runInNewContext(network.slice(network.indexOf("function minePowerDeficit("),network.indexOf("function minePowerPanel("))+"\nminePowerDeficit",{
 mineCalcFmt:(n,u,p)=>n.toFixed(p)+" "+u,
 button:(_type,label,attrs)=>`<button ${attrs}>${label}</button>`,
});
const legacy=render({priorityShortageMW:8.5});
assert.match(legacy,/8\.500000 MW.*sur le réseau après imports et stockage/);
assert.match(legacy,/data-v="ops"/);
assert.doesNotMatch(legacy,/secteur choisi/i);
const local=render({priorityShortageMW:8.5,sectorPriorityShortageMW:2.1});
assert.match(local,/Secteur choisi : 2\.100000 MW \(2100\.000 kW\) non servis/);
const elsewhere=render({priorityShortageMW:8.5,sectorPriorityShortageMW:0});
assert.match(elsewhere,/Signature indisponible/);
assert.match(elsewhere,/Aucun déficit dans le secteur choisi/);
assert.equal(render({priorityShortageMW:0,sectorPriorityShortageMW:0}),"");
const client=fs.readFileSync("web/client.js","utf8");
assert.match(client,/minePowerDeficit\(Number\.isFinite\(q\.priorityShortageMW\)\?q:site\)/);
assert.match(client,/deficit\|\|button\("mine-power-commit","Signer et payer le premier mois"/);
console.log("PASS : déficit réseau chiffré, secteur local distinct (y compris zéro), lien Conduite et priorité conservée.");
