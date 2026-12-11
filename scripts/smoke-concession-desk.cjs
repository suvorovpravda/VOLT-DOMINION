const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const paths=[...fs.readFileSync("scripts/build.py","utf8").split("\n").find(x=>x.startsWith("inputs=")).matchAll(/root\/'(engine\/[^']+)'/g)].map(x=>x[1]);
const G=vm.runInNewContext(paths.map(p=>fs.readFileSync(p,"utf8")).join("\n")+"\nGRID",{});
const fresh=()=>G.enrich(G.fresh());
const [initial]=[fresh()];
const offer=G.concessionDesk(initial).capital.find(x=>x.name==="Meseta Solaire");
a.ok(offer);a.equal(offer.hub,"madrid");a.equal(offer.scope,"europe");
const pay={type:"concessionCapital",id:offer.i,quote:offer.token};
a.equal(G.act(initial,{...pay,quote:"old"})[0],initial);
const [signed]=G.act(initial,pay);a.notEqual(signed,initial);
a.equal(signed.cash,initial.cash-offer.amount);
a.equal(signed.rivals[offer.i].cash,initial.rivals[offer.i].cash+offer.amount);
a.deepEqual(signed.owned,initial.owned);a.deepEqual(signed.linked,initial.linked);
a.equal(G.act(signed,pay)[0],signed);
a.equal(G.concessionDesk(signed).positions[0].status,"active");
const all=G.concessionDesk(signed).capital.filter(x=>x.available);
const [second]=G.act(signed,{type:"concessionCapital",id:all[0].i,quote:all[0].token});
a.notEqual(second,signed);
a.ok(G.concessionDesk(second).capital.every(x=>!x.available));
signed.t=offer.at-1;signed.rivals[offer.i].projectAt=0;signed.rivals[offer.i].lastProjectAt=offer.projectAt;
G.tick(signed);
const resolved=G.concessionDesk(signed).positions[0];
a.ok(["loss","settled"].includes(resolved.status));a.ok(resolved.paid>=0&&resolved.paid<=Math.round(offer.amount*(1+offer.upside/100)));
a.deepEqual(signed.owned,initial.owned);
let transfer=false,refund=false;
for(let k=0;k<80&&(!transfer||!refund);k++){
 const s=fresh();s.holds={1:{i:0,at:300+k}};
 const q=G.concessionDesk(s).sales[0];if(!q)continue;
 const [n]=G.act(s,{type:"concessionBuy",id:q.i,z:q.z,quote:q.token});a.notEqual(n,s);
 a.equal(s.cash-n.cash,q.amount);a.equal(n.owned.includes(q.z),false);
 a.equal(G.concessionDesk(n).pending.status,"pending");a.equal(G.concessionDesk(n).sales.length,0);
 n.t=G.concessionDesk(n).pending.at-1;const before=n.cash,net=G.preview(n).net;G.tick(n);
 const row=G.concessionDesk(n).positions[0];
 if(row.status==="transferred"){
  transfer=true;a.equal(n.owned.includes(q.z),true);a.equal(n.linked.includes(q.z),false);a.equal(n.holds[q.z],undefined);
 }else{
  refund=true;a.equal(row.status,"declined");a.equal(n.owned.includes(q.z),false);a.ok(Math.abs(n.cash-before-net-q.amount)<1e-8);
 }
}
a.ok(transfer&&refund);
a.equal(G.concessionDesk(fresh()).sales.length,0);
const ui=vm.runInNewContext(fs.readFileSync("web/atlas/concessions.js","utf8")+"\n({show:concessionAtlas,action:concessionAction})",{e:String,button:(a,l,d)=>`<button data-a="${a}" ${d}>${l}</button>`,row:(a,b)=>a+b,money:v=>v+" k€",unit:(v,u)=>v+" "+u,remain:()=>"4 jours",card:(a,b)=>a+b,toast(){}});
const data={concessions:G.concessionDesk(initial)};
a.match(ui.show(initial,data,{}, {id:"madrid",name:"Madrid"},false),/Meseta Solaire/);
a.equal(ui.action(data,{kind:"capital",id:offer.i,quote:offer.token}).type,"concessionCapital");
a.equal(ui.action(data,{kind:"capital",id:offer.i,quote:"old"}),null);
console.log("PASS : Madrid, apport et règlement, plafonds, droit non transférable à distance, cession locale et remboursement, confirmation devis.");
