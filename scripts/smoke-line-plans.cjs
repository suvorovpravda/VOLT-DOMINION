const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const modelModules=require("./test-model-modules.cjs");
const game={hq:"fr",t:10,cash:121},ui={sectors:[{z:0,name:"Siège",geo:[2,44],owned:true,linked:true},{z:1,name:"Plateau",geo:[2,45.5],owned:true},{z:2,name:"Zone non concédée",geo:[2,46]}],assets:[{id:7,z:0,name:"Installation",readyAt:1,needsWire:true,wireCost:10}]};
const calls=[],messages=[],notices=[];
const quote={valid:true,cost:120,stationCost:50,lineCost:70,ticks:10,capacityMW:20};
let mode="issued", issued=null, serial=0, receipt=null, reads=0;
const reference=()=> "ln-"+(++serial).toString(16).padStart(32,"0");
const api=async(url,p)=>{
 calls.push({url,...p});
 if(p.op==="lineQuote")return {ok:true,ui:{lineQuote:quote}};
 if(p.op==="lineIssue"){
  assert.equal(p.expectedCost,quote.cost);
  if(mode==="refused")return {order:{status:"refused",message:"Refus du banc. Aucun débit."}};
  issued={id:reference(),status:"issued",family:"line",cost:quote.cost,model:"Plateau",z:p.route.z,at:20};
  return {order:issued};
 }
 if(p.op==="lineConfirm"){
  assert.equal(p.id,issued.id);
  receipt={...issued,status:mode==="expired"?"expired":"completed"};
  if(mode==="lost")throw new Error("Réponse coupée");
  return {order:receipt};
 }
 if(url==="/api/line/status"){assert.equal(p.id,receipt.id);return {order:receipt};}
 if(p.op==="cableIssue"){
  assert.equal(p.id,7);assert.equal(p.expectedCost,10);
  return {order:{id:reference(),status:"issued",family:"cable",assetId:7,cost:10,model:"Installation",supply:"Siège",hours:6}};
 }
 assert.fail("Appel inattendu : "+JSON.stringify(p));
};
const ctx=vm.createContext({e:String,unit:(n,u)=>n.toFixed(1)+" "+u,money:n=>n+" k€",remain:(a,b)=>a-b+" h",caseMoment:t=>"J"+t,card:(h,c)=>"<h2>"+h+"</h2>"+c,row:(l,v)=>l+" "+v,button:(a,l,d)=>`<button data-a="${a}" ${d||""}>${l}</button>`,tab:"connections",snapshot:{game,ui},toast:s=>notices.push(s),show:()=>{},modal:s=>messages.push(s),document:{getElementById:()=>null},read:async()=>reads++,api});
const {render,state,dist,proj,handle,desk,receiptPanel}=vm.runInContext(modelModules+["connections","line-plans"].map(x=>fs.readFileSync("web/atlas/"+x+".js","utf8")).join("\n")+";({render:linePlanner,state:lineDesign,dist:lineKm,proj:lineProjection,handle:lineHandle,desk:connectionsDesk,receiptPanel:lineReceiptPanel})",ctx);
(async()=>{
 const source={lat:44,lon:2},target={lat:45.5,lon:2},geo=proj([source,target]);
 assert.ok(Math.abs(dist(source,target)-166.8)<.2);
 const roundTrip=geo.inverse(...Object.values(geo(target)));
 assert.ok(Math.abs(roundTrip.lat-target.lat)<1e-8&&Math.abs(roundTrip.lon-target.lon)<1e-8);
 const initial=desk(game,ui);
 assert.match(initial,/Sélectionne d’abord/);assert.doesNotMatch(initial,/data-a="(link|wirePlant|line-quote|line-build)"/);
 assert.match(initial,/data-a="line-open" data-z="1"/);assert.doesNotMatch(initial,/data-a="line-target" data-z="2"/);
 handle("line-open",{z:"1"});assert.match(render(game,ui),/Choisis le type de ligne/);
 handle("line-voltage",{k:"standard"});assert.match(render(game,ui),/Hors limite/);
 handle("line-voltage",{k:"high"});assert.doesNotMatch(render(game,ui),/>Hors limite</);
 handle("line-voltage",{k:"standard"});state.points.push({lat:44.75,lon:2});
 const withPost=render(game,ui);assert.match(withPost,/Poste 1/);assert.match(withPost,/Tronçon 2/);assert.doesNotMatch(withPost,/>Hors limite</);
 const settle=()=>new Promise(setImmediate), act=async(k,p={})=>{handle(k,p);await settle();};
 const ops=()=>calls.map(c=>c.op??c.url);
 await act("line-quote");
 assert.deepEqual(ops(),["lineQuote"]);assert.match(render({...game,cash:100},ui),/Trésorerie insuffisante/);
 assert.match(render(game,ui),/data-a="line-review"/);assert.doesNotMatch(render(game,ui),/data-a="line-build"/);
 await act("line-build");assert.equal(calls.length,1);
 await act("line-review");assert.match(render(game,ui),/Confirmer et payer/);assert.deepEqual(ops(),["lineQuote","lineIssue"]);
 const first=issued.id;
 await act("line-cancel");await act("line-build");assert.equal(calls.length,2);
 await act("line-review");assert.notEqual(issued.id,first);assert.deepEqual(JSON.parse(JSON.stringify(calls[1].route)),JSON.parse(JSON.stringify(calls[2].route)));
 await act("line-remove",{id:"0"});await act("line-build");assert.deepEqual(ops(),["lineQuote","lineIssue","lineIssue"]);
 await act("line-voltage",{k:"high"});await act("line-quote");
 mode="refused";
 await act("line-review");await act("line-build");
 assert.match(notices.at(-1),/Refus du banc/);assert.equal(calls.filter(c=>c.op==="lineConfirm").length,0);
 mode="expired";
 await act("line-review");await act("line-build");
 assert.match(receiptPanel(game),/Devis expiré/);assert.equal(reads,0);
 mode="lost";
 await act("line-review");const unknown=issued.id;
 assert.equal(calls.at(-1).route.voltage,"high");
 await act("line-build");assert.match(receiptPanel(game),/Statut inconnu/);
 const n=calls.length;
 await act("line-build");await act("line-review");assert.equal(calls.length,n,"Ne pas émettre ni repayer pendant un statut inconnu");
 await act("line-receipt-status",{id:unknown});
 assert.equal(calls.at(-1).id,unknown);assert.equal(calls.at(-1).url,"/api/line/status");
 assert.match(receiptPanel(game),/Chantier commandé/);assert.equal(reads,1);
 assert.match(render(game,{sectors:[ui.sectors[0],{...ui.sectors[1],at:20}]}),/chantier en cours/);
 assert.match(render(game,{sectors:[ui.sectors[0],ui.sectors[2]]}),/Ouvrir l’Atlas/);
 const count=calls.filter(c=>c.op==="lineConfirm").length;
 await act("line-wire-review",{id:"7",cost:"10"});
 assert.match(messages.at(-1),/Installation · nº 7/);
 assert.match(messages.at(-1),/Aucun débit avant confirmation/);
 assert.equal(calls.at(-1).op,"cableIssue");
 assert.equal(calls.filter(c=>c.op==="lineConfirm").length,count);
 console.log("PASS : géométrie, devis gratuit, clé de tracé, refus, expiration, statut inconnu, reprise du même reçu, câble nº7 sans confirmation.");
})().catch(e=>{console.error(e);process.exitCode=1});
