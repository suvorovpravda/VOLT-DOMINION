const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../web/ui/admin.js','utf8');
const e=s=>String(s).replaceAll('<','&lt;');
const {adminAidTimeline,adminCaseTimeline,adminBrief}=vm.runInNewContext(src+'\n({adminAidTimeline,adminCaseTimeline,adminBrief})',{e,caseMoment:t=>'T'+t,projectEuro:x=>x+' k€',dossierAidName:k=>k,button:()=>''});
const g={t:432}, p={seq:1,stage:'build',at:1260,caseRecord:{finance:0,permit:144,approved:432,build:432},aids:{municipal:{status:'approved',decided:144,amount:2111},region:{status:'pending',at:500}},reward:180};
const aids=adminAidTimeline(p,g);
assert.match(aids,/Accordée.*T144.*Affectée au chantier.*T144/s);
assert.doesNotMatch(aids,/Encaissée/);
assert.match(aids,/En instruction.*T500.*prévue/s);
assert.match(adminAidTimeline({...p,rewardPaid:true,rewardPaidAt:432},g),/Prime municipale.*Encaissée.*T432/s);
assert.match(adminAidTimeline({...p,rewardPaid:true},g),/Encaissée.*Date non consignée/s);
const timeline=adminCaseTimeline(p,g);
assert.match(timeline,/T0.*T144.*T432.*T1260.*prévu/s);
assert.doesNotMatch(adminCaseTimeline({...p,seq:-1,caseRecord:{done:30}},g),/Réception du chantier/);
for(const [v,k] of [['projects','files'],['projects','mining'],['projects','opportunities'],['projects','municipal'],['tenders',''],['market','property'],['market','people']])
 assert.match(adminBrief(v,k),/vd-admin-brief/,v+'/'+k);
assert.equal(adminBrief('market','statement'),'');
console.log('PASS : sept guichets, dates serveur, instruction ≠ accord ≠ affectation ≠ prime encaissée.');
