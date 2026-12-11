const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const file=f=>fs.readFileSync("web/atlas/"+f,"utf8");
let dialog="";
const ctx=vm.createContext({
 e:x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),unit:(x,u)=>x+" "+u,money:n=>n+" k€",remain:(to,from)=>to-from+" pas",caseMoment:n=>"J · "+n,
 card:(t,b)=>"<h3>"+t+"</h3>"+b,row:(t,v)=>"<p>"+t+" "+v+"</p>",
 button:(action,label,d="")=>`<button data-a="${action}" ${d}>${label}</button>`,
 modal:html=>{dialog=html;},
});
const A=vm.runInContext(file("bank-portal.js")+"\n"+file("market-retours.js")+"\n;({integrityBank,openIntegrityMandate,openRivalReport,integrityRivalDesk,vdIntelRival});",ctx);
const m={stake:210,payout:480,hours:24,ready:true,success:.55,control:.3};
const l={id:7,key:"permits",rival:2,title:"Un rapport <contesté>",description:"Dossier <ouvert>",strength:.7,fee:85,canReport:true,until:400};
const x={game:{t:12},ui:{integrity:{mandate:m,player:[{at:3,name:"Ancien mandat",status:"lost",result:"Mise perdue."}],leads:[l],reports:[{rival:2,at:5,state:"pending",summary:"En cours."}]}}};
let h=A.integrityBank(x.game,x.ui.integrity);
assert.match(h,/Ancien mandat/);assert.match(h,/data-a="integrity-mandate-review"/);assert.doesNotMatch(h,/data-a="integrity-mandate-confirm"/);assert.match(h,/En cours/);
A.openIntegrityMandate(x);
assert.match(dialog,/210 k€/);assert.match(dialog,/480 k€/);assert.match(dialog,/55 %/);assert.match(dialog,/30 %/);assert.match(dialog,/data-a="integrity-mandate-confirm"/);
dialog="";A.openIntegrityMandate({ui:{integrity:{mandate:{...m,ready:false,reason:"Dossier interdit"}}}});
assert.doesNotMatch(dialog,/data-a="integrity-mandate-confirm"/);
h=A.integrityRivalDesk({i:2,name:"Faux Rival",scope:"local"},12,x.ui.integrity);
assert.match(h,/&lt;contesté&gt;/);assert.doesNotMatch(h,/<ouvert>/);assert.match(h,/data-id="7" data-k="permits"/);
assert.doesNotMatch(A.integrityRivalDesk({i:1,name:"Autre",scope:"local"},12,x.ui.integrity),/data-a="rival-report-review"/);
dialog="";A.openRivalReport(l);
assert.match(dialog,/85 k€/);assert.match(dialog,/data-a="rival-report-confirm" data-id="7" data-k="permits"/);
dialog="";A.openRivalReport({...l,canReport:false});assert.doesNotMatch(dialog,/data-a="rival-report-confirm"/);
console.log("PASS : mandat et signalement abstraits dans les vues, revues sans exécution, frais/risques, rival ciblé et données échappées.");
