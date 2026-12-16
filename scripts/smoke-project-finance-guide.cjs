const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const G=vm.runInNewContext(["history-2025","hubs","region-archive","mining-history","finance-cents","finance-ledger","xch-market","xch-campaign","chia-report","mining","mining-floor","mining-rd","climate-2025","campaign-setup","consulting","line-plans","madrid","gpu-compute","hr-tax","restructuring","capital-recovery","prospect-deals","agenda","sector-transport","competition","energy-crisis","private-links","offshore","offshore-campaign","upstream-fuels","upstream-campaign","lot4-infrastructure","lot7-compute","lot7-mix","lot7-research-mix","lot7-fission-finance","lot7-mutation","lot7-hydrogen","lot7-nuclear","lot7-infrastructure","lot7-infra-finance","forwards","diagnostic","spot-simulator","grid"].map(x=>fs.readFileSync("engine/"+x+".js","utf8")).join("\n")+"\nGRID");
function fixture(choice="cash",cash=8000){
 const s=G.fresh();Object.assign(s,{cash,difficulty:"realistic",creditLine:3000,projects:[{seq:81,z:0,k:"hydro",budget:12500,deposit:500,funded:3000,stage:"blocked",at:0,financeChoice:choice,caseRecord:{blocked:1},aids:{municipal:{status:"approved",amount:500}}}]});return s;
}
const view=s=>G.publicProjects(s).projects[0];
let s=fixture(),p=view(s);
a.equal(p.capital.needed,8500);a.equal(p.capital.gap,500);a.equal(p.capital.status,"cash-gap");a.equal(p.capital.suggestedCredit,500);
s.creditWatch={freeze:{reason:"cash",at:0,reviewAt:300}};
p=view(s);a.equal(p.capital.bankHold.reviewAt,300);a.equal(p.capital.creditAvailable,0);
s=fixture("cash",8000);s.funding={kind:"loan",at:600};a.equal(view(s).capital.bankDecisionAt,600);
s=fixture("credit",20000);a.equal(view(s).capital.status,"credit-confirmation");a.equal(view(s).capital.gap,0);
s=fixture("cash",20000);s.projects[0].aids.state={status:"pending",amount:1100,at:120};
a.equal(view(s).capital.status,"aid-pending");
a.equal(G.act(s,{type:"projectResume",id:81})[0],s);a.equal(G.act(s,{type:"projectCreditDraw",id:81,amount:100})[0],s);
s.projects[0].aids.state.status="approved";a.equal(view(s).capital.status,"ready");
const before=s.cash,[n]=G.act(s,{type:"projectResume",id:81});a.equal(n.cash,before-7400);a.equal(n.projects[0].funded,10400);
a.equal(G.act(n,{type:"projectResume",id:81})[0],n);
s=fixture("cash",20000);const [borrowing]=G.act(s,{type:"projectCreditDraw",id:81,amount:3000});a.equal(borrowing.cash,s.cash);
const [withAid]=G.act(borrowing,{type:"projectAidRequest",id:81,k:"state"});a.ok(withAid.projects[0].aids.state.amount<=view(borrowing).capital.needed);
const full=fixture("cash",20000);full.projects[0].funded=11000;const [covered]=G.act(full,{type:"projectCreditDraw",id:81,amount:500});
a.equal(view(covered).capital.needed,0);a.equal(G.act(covered,{type:"projectAidRequest",id:81,k:"state"})[0],covered);
const late=fixture();late.termLoans=[{balance:7000,lateSince:10}];a.match(view(late).capital.bankHold.label,/impayée/);
const c=vm.createContext({e:String,unit:(v,k)=>v+" "+k,money:v=>v+" k€",row:(l,v)=>l+": "+v,
 button:(a,label,attrs)=>'<button data-a="'+a+'" '+attrs+'>'+label+'</button>',remain:(at,t)=>(at-t)+" pas",card:(_a,b)=>b,venue:()=>'',liveDisclosures:new Set()});
for(const wf of ["lot7-nuclear","lot7-h2","lot7-mix7"])vm.runInContext(fs.readFileSync("web/ui/"+wf+".js","utf8"),c);
vm.runInContext(fs.readFileSync("web/atlas/project-dossier.js","utf8")+"\nthis.draw=projectBoard;this.finance=projectFinanceBrief;",c);
const model={t:0,speed:0}, gap=view(fixture()), rich=view(fixture("credit",20000));
let markup=c.finance(gap,model);a.match(markup,/Il manque 500000 €/);a.match(markup,/project-credit-open/);a.match(markup,/Voir le budget/);
markup=c.finance(rich,model);a.match(markup,/Confirmer le crédit affecté/);a.match(markup,/project-finance-review/);
a.match(c.draw(model,{projects:[gap],offers:[]}),/Il manque 500000 €/);
console.log("PASS : diagnostic de financement, confirmation ciblée, aides en attente, exactitude du débit et absence de double prélèvement.");
