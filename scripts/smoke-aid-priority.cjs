const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const G=vm.runInNewContext(["hubs.js","mining.js","campaign-setup.js","grid.js"].map(n=>fs.readFileSync("engine/"+n,"utf8")).join("\n")+"\nGRID");
const read=s=>G.publicProjects(s).projects.find(p=>p.seq===1);
const s=G.fresh();s.cash=90000;
for(let day=0;day<60;day++){
 s.t=day*288;
 const offers=G.projectAidOffer(s,"solar",0);
 for(const key of ["intercommunal","department","region"]){
  const x=offers[key];a.equal(x.reopensAt-x.closesAt,288,key+" : une seule journée de fermeture");
 }
}
s.t=0;
const [normal]=G.act(s,{type:"build",k:"hydro",z:0,aid:["department","state"]});
const before=read(normal), soon=before.aidPriority.find(x=>x.key==="department");
a.ok(soon.at<soon.from);a.equal(read(normal).aids.department.status,"pending");
a.equal(G.act(normal,{type:"projectAidPriority",id:1,k:"region"})[0],normal);
const empty=structuredClone(normal);empty.cash=0;
a.equal(G.act(empty,{type:"projectAidPriority",id:1,k:"department"})[0],empty);
const [fast]=G.act(normal,{type:"projectAidPriority",id:1,k:"department",amount:soon.fee});
a.equal(normal.cash-fast.cash,soon.fee);
a.equal(read(fast).aids.department.at,soon.at);
a.equal(read(fast).aids.state.at,before.aids.state.at);
a.equal(read(fast).at,before.aids.state.at);
a.equal(G.act(fast,{type:"projectAidPriority",id:1,k:"department",amount:soon.fee})[0],fast);
normal.t=before.at-1;fast.t=before.at-1;G.tick(normal);G.tick(fast);
a.equal(read(fast).aids.department.status,read(normal).aids.department.status,"le paiement ne change pas la décision");
const ui=vm.runInNewContext(fs.readFileSync("web/atlas/project-dossier.js","utf8")+"\n({dossierAidCards})",{e:String,button:(action,label)=>action+":"+label,row:()=>"",money:String,liveDisclosures:new Set()});
const html=ui.dossierAidCards({seq:7,aidOptions:[{key:"department",open:false,reopensAt:288,reason:"Guichet fermé."},{key:"state",open:true,reason:"Filière exclue",availability:"criteria"}]}, {t:0});
a.match(html,/Aucun dépôt possible maintenant/);a.match(html,/Rouvre dans 1 j/);a.match(html,/Voir les aides non accessibles/);
console.log("PASS : rotation, fermeture réduite, diagnostic lisible, accélération payante sans changement de décision.");
