const a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({e:String,money:String,unit:String,remain:String,row:(n,v)=>`<p>${n}: ${v}</p>`,button:(k,n,x='')=>`<button data-action=${k} ${x}>${n}</button>`,venue:n=>n,card:(n,b)=>`<h2>${n}</h2>${b}`,projectOpportunityBoard:()=>'<p>Offre nouvelle</p>'});
vm.runInContext(fs.readFileSync('web/atlas/project-dossier.js','utf8')+'\nthis.view=projectBoard;this.liveDisclosures=new Set();',ctx);
const common={k:'solar',place:'Aix',cost:900,detail:'État du chantier',at:0};
const u={offers:[],mineProjects:[],projects:[
 {...common,seq:1,stage:'approved',name:'Chantier ouvert'},
 {...common,seq:2,stage:'done',name:'Chantier réceptionné',caseRecord:{done:7},connection:{id:8,wireAt:null,affordable:true,linked:true,price:12},measuredMW:0},
 {...common,seq:3,stage:'refused',name:'Chantier refusé',caseRecord:{refused:5}},
 {...common,seq:4,stage:'cancelled',name:'Chantier annulé'}]};
const g={t:12,speed:0};const html=ctx.view(g,u),i=html.indexOf('data-live-details="energy-project-archive"');
a.ok(i>0);a.match(html.slice(0,i),/Offre nouvelle[\s\S]*Chantier ouvert/);a.doesNotMatch(html.slice(0,i),/Chantier (réceptionné|refusé|annulé)/);
a.match(html.slice(i),/^data-live-details="energy-project-archive"><summary>Archives énergétiques · 2/);
a.match(html.slice(i),/Chantier réceptionné[\s\S]*Voir le devis de raccordement[\s\S]*Voir la télémétrie[\s\S]*Chantier refusé[\s\S]*Dossiers annulés · 1[\s\S]*Chantier annulé/);
const archive=html.slice(i);
a.match(archive,/data-action=line-wire-review data-id="8" data-cost="12"/);
a.match(archive,/data-action=asset-live data-id="8"/);
a.doesNotMatch(archive,/data-action=(?:wirePlant|line-wire-confirm)/);
ctx.liveDisclosures.add('energy-project-archive');a.match(ctx.view(g,u),/data-live-details="energy-project-archive" open>/);
console.log('PASS : dossiers clos archivés automatiquement, pièces et raccordement manuel conservés.');
