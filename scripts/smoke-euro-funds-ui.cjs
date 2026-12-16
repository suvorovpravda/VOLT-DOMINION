const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('web/client.js','utf8');
const context={
 e:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;'),
 row:(label,val)=>'<p>'+label+' : '+val+'</p>',
 money:n=>n.toLocaleString('fr-FR')+' k€',
 unit:(n,u)=>n+' '+u,
 button:(id,label)=>'<button data-test="'+id+'">'+label+'</button>',
 caseMoment:()=>'J72 · 13:00'
};
const render=vm.runInNewContext(src.slice(src.indexOf('function euroDealDialog('),src.indexOf('function euroCompanyDialog('))+';euroDealDialog',context);
const deal={name:'Nordhavn Énergie',country:'Danemark',city:'Copenhague',progress:{ready:true},stage:'accepted',bid:20544,share:51,price:20544,fee:450,total:20994,expires:99,company:{name:'Holding',formName:'Holding',countryName:'Espagne',regimeName:'Réinvestissement'}};
const quote=(cash,reason='')=>render({...deal,funds:{declared:cash,auxiliary:40000,hasAuxiliary:true},reason});
const negative=quote(-827.3,'Fonds propres insuffisants : il manque 21821.3 k€.');
assert.match(negative,/Disponible pour le rachat : 0 k€/);
assert.match(negative,/Caisse à rétablir : 827,3 k€/);
assert.match(negative,/Trésorerie supplémentaire nécessaire : 21[\s\u202f]821,3 k€/);
assert.match(negative,/Aucun paiement effectué/);
assert.doesNotMatch(negative,/21821\.3|data-test="euro-sign"/);
const positiveShort=quote(10000,'Fonds propres insuffisants : il manque 10994 k€.');
assert.match(positiveShort,/10[\s\u202f]994 k€/);
assert.doesNotMatch(positiveShort,/Caisse à rétablir|data-test="euro-sign"/);
const other=quote(-827.3,'Contrôle bancaire en cours.');
assert.match(other,/Contrôle bancaire en cours/);
assert.doesNotMatch(other,/Trésorerie supplémentaire nécessaire|data-test="euro-sign"/);
assert.match(quote(21000),/data-test="euro-sign"/);
console.log('PASS : Nordhavn, caisse négative, écart positif, refus bancaire et signature admissible ; aucun changement métier.');
