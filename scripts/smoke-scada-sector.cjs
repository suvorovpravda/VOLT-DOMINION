const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../web/ui/scada.js','utf8');
const it=vm.runInNewContext(src+'\n({scadaSectorPanel,scadaBrief})',{
 e:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;'),f:(x,n)=>Number(x).toFixed(n),time:c=>'J'+c.day,button:()=>''});
const {scadaSectorPanel,scadaBrief}=it, g={t:48,clock:{day:1}};
const base={z:1,place:'Étang de Berre',capacityPowerMW:3,netExportPowerMW:3,deficitPowerMW:0,curtailedPowerMW:2.676,chargePowerMW:2.676,dischargePowerMW:0};
const assertRow=(q,regex)=>assert.match(scadaSectorPanel(g,{sectorTransport:[q]}),regex);
assertRow(base,/\+3,000 MW.*Export vers le siège/s);
assertRow({...base,netExportPowerMW:-3,deficitPowerMW:60.323878},/−3,000 MW.*Import depuis le siège.*60\.323878 MW/s);
assertRow(base,/2\.676000 MW.*2\.676000 MW/s);
assertRow({...base,capacityPowerMW:0,netExportPowerMW:0},/Aucune capacité en service/);
assertRow({...base,capacityPowerMW:null,netExportPowerMW:undefined,deficitPowerMW:1},/Non disponible/);
assert.match(scadaSectorPanel(g,{}),/non disponible/i);
assert.doesNotMatch(scadaSectorPanel(g,{sectorTransport:[{...base,z:0}]}),/Export vers le siège/);
for(const [v,k] of [['plant',''],['connections',''],['arena','market'],['powerdesk',''],['fuels','depot'],['fuels','h2'],['fuels','trace']])
 assert.match(scadaBrief(v,k,g),/class="vd-scada-brief"/,v+'/'+k);
assert.equal(scadaBrief('arena','intelligence',g),'');
assert.equal(scadaBrief('fuels','spot',g),'');
console.log('PASS : flux signé, plafond, déficit, écrêtement, batterie, absence de relevé et périmètre des huit écrans.');
