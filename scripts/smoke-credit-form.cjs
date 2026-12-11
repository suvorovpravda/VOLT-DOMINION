const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
 const report={textContent:""}, calls=[];let closed=0;
 const H=vm.runInNewContext(fs.readFileSync("web/atlas/credit-dossier.js","utf8")+"\n;handleCreditSubmit",{
  document:{addEventListener(){}},FormData:class {constructor(f){this.f=f;}get(k){return this.f.values[k]??null;}getAll(k){return this.f.values[k]??[];}},
  command:async x=>{calls.push(x);return {ok:true};},$:()=>({contains:()=>true,close(){closed++;}})
 });
 const event=(id,values)=>({target:{id,values,dataset:{},querySelector:()=>report},submitter:{name:"send"},preventDefault(){}});
 await H(event("credit-draw",{amount:"500"}));
 assert.equal(calls.length,1,"authorized draw is sent without documents");assert.equal(calls[0].action.type,"loan");assert.equal(calls[0].action.amount,500);assert.equal(closed,1);
 await H(event("credit-file",{amount:"500",doc:["cashflow"]}));
 assert.match(report.textContent,/deux justificatifs/);assert.equal(calls.length,1);
 await H(event("credit-file",{amount:"500",doc:["cashflow","assets"]}));
 assert.equal(calls.length,2);assert.equal(calls[1].action.type,"applyLoan");
 console.log("PASS : tirage immédiat sans justificatifs, deux pièces obligatoires uniquement pour le nouveau dossier");
})().catch(err=>{console.error(err);process.exitCode=1;});
