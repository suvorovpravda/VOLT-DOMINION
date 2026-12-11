const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
let modalHtml="";
const ctx=vm.createContext({
 e:s=>String(s??"").replaceAll("<","&lt;").replaceAll("\"","&quot;"),
 unit:(n,s)=>n==null?"—":n+" "+s,money:n=>n+" k€",remain:()=>"8 h",
 row:(k,v)=>'<div>'+k+': '+v+'</div>',
 button:(a,t,attrs)=>'<button data-a="'+a+'" '+attrs+'>'+t+'</button>',
 venue:()=>"",card:(k,v)=>'<section>'+k+v+'</section>', modal:v=>{modalHtml=v;},liveDisclosures:new Set()
});
vm.runInContext(fs.readFileSync("web/atlas/project-dossier.js","utf8"),ctx);
const quote={key:"test-quote",depositRefund:60,reserveRefund:500,depositLoss:60,reserveLoss:200,repay:400,cashBack:160,creditLeft:100,progress:31};
const p={name:"Éolienne 3",stage:"build",seq:2,place:"Pays d’Aix",cost:950,caseRecord:{build:12},at:100,cancelOffer:quote};
Object.assign(ctx,{p,g:{t:50},u:{offers:[],projects:[p,{...p,seq:3,stage:"cancelled",name:"Ancien chantier",cancellation:{...quote,at:25}},{...p,seq:4,stage:"done",name:"Installation livrée"}]}});
let html=vm.runInContext("projectBoard(g,u)",ctx);
assert.equal((html.match(/data-a="project-cancel-review"/g)??[]).length,1);
assert.match(html,/data-a="project-cancel-review" data-id="2"/);
assert.match(html,/Dossiers annulés/);
assert.match(html,/Ancien chantier/);
assert.doesNotMatch(html,/data-id="3"/);
vm.runInContext("openProjectCancel(p)",ctx);
assert.match(modalHtml,/Trésorerie récupérée[^<]*160000/);
assert.match(modalHtml,/Crédit restant dû[^<]*100000/);
assert.match(modalHtml,/data-a="project-cancel-confirm" data-id="2" data-k="test-quote"/);
assert.match(modalHtml,/irréversible/);
assert.match(modalHtml,/retirée du parc/);
console.log("PASS : annulation explicite, confirmation détaillée, reçu d’archive et aucun bouton sur les ouvrages livrés.");
