const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const G=require('./load-grid-for-aid.cjs');
const root=path.resolve(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
let ui, opened, selection;
const view=vm.runInNewContext(read('web/atlas/project-dossier.js')+`
 function openProjectBudget(...args){recordBudget(args)}
 ;({projectAidDeskPanel,projectAidDeskQuote,projectAidDeskSelect,openProjectAidDeskBudget})
`,{
 e:esc,money:n=>n+' k€',caseMoment:t=>'Tick '+t,
 row:(k,v)=>'<div>'+k+' : '+v+'</div>',
 button:(a,b)=>'<button data-a="'+a+'">'+b+'</button>',
 recordBudget:args=>{opened=args;},
 document:{getElementById:()=>({querySelector:selector=>({value:selector.includes('sector')?selection.z:selection.model})})}
});
const seed=G.configure(G.campaign(),"aix","easy","producer");
seed.cash=30000;
const serialized=JSON.stringify(seed);
ui={owned:seed.owned.map(z=>({z,name:G.zoneAt(seed,z).name})),projectAidDesk:G.projectAidDesk(seed)};
assert.equal(JSON.stringify(seed),serialized,'la consultation est strictement en lecture seule');
const {projectAidDesk:d}=ui, snapshot={game:seed,ui};
assert.ok(Buffer.byteLength(JSON.stringify(d))<35000,"budget brut de projection");
const fullyLinked=G.enrich(JSON.parse(serialized));
fullyLinked.owned=[0,1,2,3];fullyLinked.linked=[0,1,2,3];
assert.ok(Buffer.byteLength(JSON.stringify(G.projectAidDesk(fullyLinked)))<35000,"budget maximum, quatre secteurs en service");
const solar=d.catalog.find(a=>a.k==='solar'&&a.model==='');
const foreign=d.sectors.find(z=>!z.owned).z;
selection={z:String(foreign),model:'solar:'};
assert.equal(view.projectAidDeskSelect(snapshot),true);
const blocked=view.projectAidDeskPanel(d);
assert.match(blocked,/Concession requise/);
assert.match(blocked,/dépôt bloqué|Non mobilisable/);
assert.doesNotMatch(blocked,/data-a="project-aid-budget"/);
view.openProjectAidDeskBudget(snapshot);
assert.equal(opened,undefined);
assert.equal(G.act(seed,{type:'build',k:'solar',z:foreign})[1],view.projectAidDeskQuote(d,solar.k,solar.model,foreign).reason);
selection={z:'0',model:'solar:'};
assert.equal(view.projectAidDeskSelect(snapshot),true);
const html=view.projectAidDeskPanel(d), q=view.projectAidDeskQuote(d,solar.k,solar.model,0);
const quotedOffers=q.aids;
assert.match(html,/Aides avant dépôt/);
assert.match(html,/avant le permis/);
assert.match(html,/Commune \/ mairie/);
assert.match(html,/Cumul maximal des aides \(30 %\)/);
assert.match(html,/Réponse|Instruction/);
assert.ok(html.includes(quotedOffers.municipal.amount+' k€'));
assert.match(html,/data-a="project-aid-budget"/);
view.openProjectAidDeskBudget(snapshot);
assert.equal(opened[0],'solar');
assert.equal(opened[1],0);
assert.equal(opened[2],seed);
assert.equal(opened[3].catalog[0].quotes[0].aids.municipal.amount,quotedOffers.municipal.amount);
assert.equal(opened[4],'');
const [sol,note]=G.act(seed,{type:'build',k:'solar',z:0,quote:q.materials.token,aid:['municipal']});
assert.ok(sol!==seed,note);
const p=sol.projects.at(-1),aid=p.aids.municipal;
assert.equal(seed.cash-sol.cash,q.deposit);
assert.equal(p.stage,'finance');
assert.equal(aid.status,'pending');
assert.equal(aid.amount,Math.min(q.aidCap,quotedOffers.municipal.amount));
assert.equal(aid.at-seed.t,quotedOffers.municipal.ticks);
while(sol.t<p.at&&p.stage==='finance')G.tick(sol);
assert.equal(p.stage,'permit');
assert.equal(p.funded,p.budget-p.deposit-(aid.status==='approved'?aid.amount:0));
assert.equal(p.rewardPaid,undefined);
console.log(JSON.stringify({preuve:'avant dépôt → instruction → permis',coût:q.cost,acompte:q.deposit,aide:aid.amount,statut:aid.status,réserve:p.funded,kEUR:true,tailleDiagnostic:Buffer.byteLength(JSON.stringify(d))}));
const guarded=G.enrich(JSON.parse(serialized));guarded.rescue={kind:"public",veto:true,buffer:45000000};
const beforeGuarded=JSON.stringify(guarded), guardedDesk=G.projectAidDesk(guarded);
assert.equal(JSON.stringify(guarded),beforeGuarded);
const battery=view.projectAidDeskQuote(guardedDesk,'battery','',0);
const [denied,actualReason]=G.act(guarded,{type:'build',k:'battery',z:0});
assert.ok(denied===guarded);
assert.equal(battery.allowed,false);
assert.equal(battery.reason,actualReason);
assert.match(battery.reason,/réserve convenue/);
assert.ok(Object.values(battery.aids).some(a=>a.eligible),'conditions du guichet distinctes du veto');
console.log(JSON.stringify({preuve:'campagne jetable sous veto',veto:battery.reason,collectivités:Object.keys(battery.aids),dépôt:false}));
