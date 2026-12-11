const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=["hub-retours.js","station.js"].map(f=>fs.readFileSync("web/atlas/"+f,"utf8")).join("\n");
const ctx=vm.createContext({e:x=>String(x),unit:(n,k)=>n+" "+k,money:n=>n+" k€",caseMoment:t=>"J2 · "+t,document:{addEventListener(){}},button:(a,label,d)=>'<button data-a="'+a+'" '+d+'>'+label+'</button>'});
const fn=vm.runInContext(src+"\n;({stationAnswer,stationProposedQuestions,stationReplyButton});",ctx);
const snapshot={game:{cash:1470,t:144},ui:{debt:49400,limit:45000,difficulty:"medium",credit:{available:0,authorized:0,room:8500,termBank:{legacy:49400,loans:[]}},financeGuide:{projects:[{seq:18,name:"Centrale hydroélectrique",gap:1900,aid:[{key:"state",amount:1500}]}],missions:[{name:"Stock de gaz",bond:140,award:440,hours:24}],missionActive:false}}};
let r=fn.stationAnswer("market","jai un porjet a financer jai besoin du plus de credit",snapshot,0);assert.match(r.text,/plafond.*45000 k€/s);assert.match(r.text,/1900000 €/);assert.match(r.text,/aide/i);assert.ok(r.links.length>=3);
assert.doesNotMatch(r.text,/demande de crédit.*disponible/i);
r=fn.stationAnswer("market","jai besoin de faire un appel doffre pour Tranche mobilisable maintenant : 0 k€. comment faire ?",snapshot,0);
assert.match(r.text,/ne relève pas ton plafond/);assert.match(r.text,/caution/);assert.match(r.text,/Stock de gaz/);
assert.ok(r.links.some(l=>l.v==="tenders"));assert.ok(r.links.some(l=>l.v==="projects"));
r=fn.stationAnswer("market","Est-ce que je peux faire jouer les banques ?",snapshot,0);assert.match(r.text,/changer de banque.*dette/s);
assert.ok(fn.stationProposedQuestions("market").length>=9);
const partial={...snapshot,ui:{...snapshot.ui,credit:{...snapshot.ui.credit,available:750}}};
const after=fn.stationAnswer("market","mon porjet demande du credit",partial,0);
assert.match(after.text,/1150000 €/);assert.doesNotMatch(after.text,/tirage indisponible/);

for(const l of r.links)assert.doesNotMatch(fn.stationReplyButton(l),/data-a="(?:loan|repay|tender|term-sign|applyLoan)"/);
console.log("PASS : deux phrases réelles reconnues, plafond exact, aides, caution, choix lisibles et aucune dépense.");
