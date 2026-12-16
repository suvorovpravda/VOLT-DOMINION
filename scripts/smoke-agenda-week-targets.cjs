"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const paths=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(x=>x[1]);
const G=vm.runInNewContext(paths.map(x=>fs.readFileSync(x,"utf8")).join("\n")+"\nGRID");
const s=G.configure(G.campaign(),"aix","medium");
s.t=7*288+300;s.rule="rivals";
s.termOffer={id:7,expires:s.t+60};
s.projects=[{seq:29,k:"hydro",z:1,stage:"build",at:s.t+297}];
s.competition={offers:[{id:35,kind:"partnership",expires:s.t+50,rivalName:"Test",amountCents:20000},{id:36,expires:s.t-1}]};
s.bid={z:2,at:s.t+88};
const forecast=[
 {part:"loan",at:s.t,originalAt:s.t-500,id:123,label:"Ancienne mensualité",amount:40},
 {part:"loan",at:s.t+10,id:124,label:"Prêt imminent",amount:25},
 {part:"loan",at:s.t+50,id:"public-advance",label:"Avance publique",amount:30},
 {part:"check",at:s.t+9,id:42,label:"Contrôle installation nº42",amount:5}];
const before=JSON.stringify(s), events=JSON.parse(JSON.stringify(G.campaignAgenda(s,forecast)));
const target=(label)=>events.find(x=>x.title.includes(label)).target;
a.deepEqual(target("Prêt imminent"),{kind:"loan",id:124,at:s.t+10});
a.deepEqual(target("offre de prêt"),{kind:"credit-offer",id:7,at:s.t+60});
a.deepEqual(target("Avance publique"),{kind:"rescue",ref:"public-advance",at:s.t+50});
a.deepEqual(target("Livraison du chantier"),{kind:"project",id:29,z:1,stage:"build"});
a.deepEqual(target("Contrôle installation"),{kind:"plant",id:42,at:s.t+9,section:"inspection"});
a.deepEqual(target("partenariat"),{kind:"competition-offer",id:35,at:s.t+50});
a.deepEqual(target("Décision sur la concession"),{kind:"map",z:2});
a.equal(events.some(x=>x.target.id===36),false);
a.equal(JSON.stringify(s),before);
const nav=[],actions=[],notes=[];
const element={querySelector:()=>null,scrollIntoView:()=>actions.push("scroll"),focus:()=>actions.push("focus")};
let selector;
const mock={$:()=>({querySelector:k=>{selector=k;return element;}}),zone:0,euroGeoPicked:[0,0],toast:x=>notes.push(x),
 e:x=>String(x??"").replaceAll("<","&lt;").replaceAll('"',"&quot;"),money:x=>x+" k€",remain:()=>"délai",caseMoment:x=>"T"+x,
 button:(op,label,att)=>'<button data-a="'+op+'" '+att+'>'+label+'</button>',recordNavigation:(...x)=>nav.push(x)};
const workspace=fs.readFileSync("web/atlas/workspace-nav.js","utf8");
const UI=vm.runInNewContext(workspace+"\n"+fs.readFileSync("web/atlas/game-agenda.js","utf8")+`
workspaceGoto=recordNavigation;
;({desk:vdAgendaDesk,detail:vdAgendaDetail,go:vdAgendaFollowExact,resolve:vdAgendaResolveExact,set:(type,urg,week,day)=>{vdAgendaType=type;vdAgendaUrgency=urg;vdAgendaWeek=week;vdAgendaDay=day;}})`,mock);
const g={t:s.t},u={agenda:events};
a.match(UI.desk(g,u),/J8 à J14/);
a.equal((UI.desk(g,u).match(/data-a="agenda-day"/g)||[]).length,7);
a.match(UI.desk(g,u),/Échéances antérieures à traiter/);
a.match(UI.detail(events.find(x=>x.target.kind==="loan"),s.t),/Voir l’échéancier de ce prêt/);
UI.set("reseau","urgent",0,null);
a.match(UI.desk(g,u),/Contrôle installation nº42/);
a.doesNotMatch(UI.desk(g,u),/Avance publique/);
UI.set("all","all",1,null);
a.match(UI.desk(g,u),/J15 à J21/);
a.doesNotMatch(UI.desk(g,u),/Ancienne mensualité/);
UI.set("all","all",-8,null);
a.match(UI.desk({t:0},u),/J1 à J7/);
a.equal(UI.go(target("Livraison du chantier")),true);
a.deepEqual(nav.at(-1),["projects","files","project",29]);
a.equal(UI.go(target("Décision sur la concession")),true);a.equal(mock.zone,2);
UI.resolve({view:"map",ui:{zones:[{z:2}]}},"map");
a.equal(selector,"#euro-selection");
a.equal(UI.go(target("partenariat")),true);
UI.resolve({view:"rivals",ui:{competition:{offers:[]}}},"rivals");
a.equal(selector,'[data-competition-offer="35"]');
a.deepEqual(actions,["scroll","focus","scroll","focus"]);
a.equal(notes.length,0);
console.log("PASS agenda : calendrier simulé 7 jours, arriérés et filtres ; cibles exactes prêt/contrôle/bassin/concession/offres.");
