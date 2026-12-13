"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src="engine/lot7-research-mix.js";
a.ok(fs.existsSync(src),"Le portefeuille R&D et ses bancs doivent exister");
const R=vm.runInNewContext(fs.readFileSync(src,"utf8")+"\nRESEARCH7");
const near=(x,y)=>a.ok(Math.abs(x-y)<1e-8,JSON.stringify({x,y}));
const request=(s,k,z,t,seed=7)=>R.quote(s,{k,z,t,eligible:true,seed});
const phase=(s,id,k,t)=>R.command(s,{id,k,t});
let s=R.create(), t=0;
const invalid=R.quote(s,{k:"wave",z:1,t,eligible:false});a.equal(invalid.allowed,false);a.equal(R.start(s,invalid,t),s);
for(const [i,k] of Object.keys(R.specs).entries()){
 const offer=request(s,k,i,t);
 a.equal(offer.allowed,true);a.ok(offer.costK>0);a.equal(Number.isSafeInteger(offer.due),true);
 const next=R.start(s,offer,t);
 a.equal(next.pilots.length,s.pilots.length+1);a.equal(R.start(next,offer,t),next);s=next;
}
const weather={estuary:.6,wave:.7,sun:.8,geothermal:.9,whiteSurvey:.8};
const plan=()=>R.plan(s,{t,dt:1/12,weather});
const ids=Object.fromEntries(s.pilots.map(p=>[p.k,p.id]));
a.equal(phase(s,ids.wave,"run",t),s);a.equal(phase(s,ids.wave,"validate",t),s);
const overallocated=i=>Object.fromEntries(s.pilots.map(p=>[p.id,i]));
let p=plan(), res=R.tick(s,p,{auxByPilot:overallocated(1e6),outputByPilot:overallocated(1e6)});
a.ok(p.rows.every(x=>x.maxAuxMW===0&&x.maxOutputMW===0));
a.ok(res.flows.every(x=>x.auxMWh===0&&x.outputMWh===0&&x.whiteProducedMWh===0));
s=res.portfolio;a.equal(R.tick(s,p).portfolio,s,"Un tick ne doit être appliqué qu’une fois");
t=Math.max(...s.pilots.map(p=>p.due))+1;
for(let i=0;i<100;i++,t++)s=R.tick(s,plan()).portfolio;
for(const name of Object.keys(ids)){
 const row=s.pilots.find(x=>x.id===ids[name]);a.equal(row.stage,"review",JSON.stringify(row));
 a.equal(phase(s,ids[name],"run",t),s);
 s=phase(s,ids[name],"validate",t);
}
a.equal(phase(s,ids.fusion,"run",t),s);
a.equal(phase(s,ids.orbital,"run",t),s);
for(const name of ["osmosis","wave","tandem","geothermal","whiteH2"]){
 if(s.pilots.find(x=>x.id===ids[name]).stage==="failed")continue;
 s=phase(s,ids[name],"run",t);
}
a.ok(s.pilots.some(x=>x.k==="whiteH2"&&x.stage==="running"),"Le scénario de référence doit autoriser un test d’extraction");
let produced=0,aux=0,out=0,operated=0;
for(let i=0;i<4000;i++,t++){
 p=plan();
 const white=p.rows.find(x=>x.id===ids.whiteH2);
 a.equal(white.maxOutputMW,0);
 const prior=s.pilots.find(x=>x.id===ids.whiteH2);
 res=R.tick(s,p,{auxByPilot:overallocated(white.maxAuxMW),outputByPilot:overallocated(1e6)});s=res.portfolio;
 a.equal(R.tick(s,p).portfolio,s);
 const applied=res.flows.find(x=>x.id===ids.whiteH2), after=s.pilots.find(x=>x.id===ids.whiteH2);
 if(applied.whiteProducedMWh>0)operated++;
 near(prior.whiteRemainingMWh-after.whiteRemainingMWh,applied.whiteProducedMWh);
 near(after.whiteStockMWh-prior.whiteStockMWh,applied.whiteProducedMWh);
 near(applied.whiteProducedMWh,applied.auxMWh*R.specs.whiteH2.pciPerAuxMWh);
 a.ok(res.flows.every(f=>![ids.fusion,ids.orbital].includes(f.id)||!f.outputMWh));
 produced+=applied.whiteProducedMWh;aux+=applied.auxMWh;out+=res.flows.reduce((acc,f)=>acc+f.outputMWh,0);
}
a.ok(produced>0&&aux>0&&out>0&&operated>0);
a.equal(s.pilots.find(x=>x.id===ids.whiteH2).stage,"complete");
p=plan();a.ok(p.rows.every(x=>x.maxAuxMW===0&&x.maxOutputMW===0));
a.equal(R.fromTonnes(3),100);near(R.toTonnes(produced)*100/3,produced);
for(let seed=0,dry=false;seed<256;seed++){
 let q=R.create(),at=0, dryOffer=request(q,"whiteH2",1,at,seed);
 q=R.start(q,dryOffer,at);const id=q.pilots[0].id;
 at=dryOffer.due;
 for(let i=0;i<100;i++,at++)q=R.tick(q,R.plan(q,{t:at,dt:1/12,weather})).portfolio;
 q=phase(q,id,"validate",at);
 if(q.pilots[0].stage==="failed"){
  a.equal(phase(q,id,"run",at),q);a.equal(request(q,"whiteH2",1,at,seed+1).allowed,false);
  dry=true;break;
 }
 if(seed===255)a.fail("Le risque déterministe doit comprendre une campagne sèche");
}
console.log(JSON.stringify({ticks:4000,whiteProducedMWhPCI:produced,auxMWh:aux,testOutputMWh:out,operatingTicks:operated}));
