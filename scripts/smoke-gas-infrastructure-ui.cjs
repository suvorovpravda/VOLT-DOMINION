const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const modelModules=require("./test-model-modules.cjs");
let submitted=null,pauseNext=null,readCount=0;const events={},requests=[],notices=[],orders=new Map();
const client=fs.readFileSync("web/client.js","utf8");
const intent=client.slice(client.indexOf("let voltDialogSession="),client.indexOf("function openRotate()"));
assert.ok(intent.includes("voltUseDialogIntent"),"Le harnais charge la vraie clé d’intention");
const dialog={open:false,innerHTML:"",showModal(){this.open=true;},close(){this.open=false;}};
const id=(n)=>"gm-"+String(n).repeat(32);
async function api(path,body){
 requests.push({path,body});
 assert.equal(path,"/api/play");
 switch(body.op){
  case "gasMarketIssue": {
   if(pauseNext){const wait=pauseNext;pauseNext=null;await wait;}
   const q={status:"issued",family:"gas-market",id:id(1),model:"Dépôt test",fuel:"gas",assetId:88,quantity:body.amount,unit:"MWh PCI",commodityCents:4405380,freightCents:110720,totalCents:4516100,at:46,hours:3,expires:100};
   orders.set(q.id,q);return {order:q};
  }
  case "gasRenewIssue": {
   const q={status:"issued",family:"gas-renew",id:id(2),model:"Dépôt test",assetId:88,supply:"Gaz",previousEnd:8,at:8648,expires:100,totalCents:1700000};
   orders.set(q.id,q);return {order:q};
  }
  case "gasExtendIssue": {
   const q={status:"issued",family:"gas-extend",id:id(3),model:"Groupe test",assetId:89,supply:"Gaz",tier:body.tier,current:10,target:20,unit:"MW électriques",hours:18,totalCents:12000000,at:226};
   orders.set(q.id,q);return {order:q};
  }
  case "gasMarketConfirm": {
   const q=orders.get(body.id);assert.ok(q,"Le reçu et la confirmation utilisent la référence émise");
   return {order:{...q,status:"completed",chargedAt:10},fulfillment:q.family==="gas-market"?{state:"pending"}:null};
  }
  default: assert.fail("Opération inattendue : "+body.op);
 }
}
const g={t:10,cash:100000};
const design={depot:{name:"Dépôt Essai",cost:120,capacity:9000,hours:4,rent:17},group:{name:"Groupe Essai",cost:400,power:10,hours:6},feedCost:80,feedHours:2,deliveryHours:3,electricCost:90,electricHours:4};
const depot={id:88,at:0,on:true,name:"Dépôt test",capacity:9000,stock:3000,incoming:[{amount:1000,at:24}]};
const group={id:89,at:0,on:false,name:"Groupe test",power:10,feedAt:null,fuelReady:false,liveMW:0};
const infra={custody:{gas:4000},price:{gas:34},design,sites:[{z:0,label:"Aix",depot,group,transport:{depot:{km:40,hours:3,baseFee:.12,unitFee:.8}}},{z:1,label:"Littoral",depot:null,group:null}]};
const ctx=vm.createContext({document:{addEventListener(n,fn){events[n]=fn;}},e:String,f:String,unit:(x,u)=>x+" "+u,money:n=>n+" k€",remain:(n,t)=>n-t+"t",
 card:(a,b)=>a+b,row:(a,b)=>'<div>'+a+b+'</div>',button:(t,n,a)=>'<button data-a="'+t+'" '+a+'>'+n+'</button>',toast:message=>notices.push(message),
 command:async p=>{submitted=p;return {ok:true};},$:key=>key==="modal"?dialog:null,
 window:{addEventListener(){}},location:{hash:"#poste-fuels/depot"},hubScreen:"game",tab:"fuels",active:true,pcDirectory:null,pcPart:()=> "depot",
 api,read:async()=>{readCount++;},caseMoment:t=>"t="+t,show(){},snapshot:{game:g,ui:{gasInfra:infra}}});
vm.runInContext(intent+"\n"+modelModules+fs.readFileSync("web/atlas/gas-infrastructure.js","utf8")+";this.desk=gasInfrastructureDesk;",ctx);
const html=ctx.desk(g,infra);
assert.match(html,/Garde de marché/);assert.match(html,/3.?000 MWh PCI/);assert.match(html,/1.?000 MWh PCI/);
assert.match(html,/Créer la liaison gaz/);assert.match(html,/name="quantity"/);
assert.match(html,/max="5000"/);
const click=events.click;
group.on=true;group.telemetry={outputMW:0.00015,fuelPerHour:0.000625,fuelCostPerHour:0.02,carbonCostPerHour:0.02,serviceCostPerHour:0.01,totalCostPerHour:0.05,unitCost:333.33,reason:"Le groupe alimente les lots actifs.",lots:[{id:4,outputMW:.00015,fuelPerHour:.000625,state:"En production"}]};
const live=ctx.desk(g,infra);assert.match(live,/0.15 kW/);assert.match(live,/0.05 €\/h/);assert.match(live,/Ouvrir le lot/);
const ev=(data)=>({target:{closest(){return {dataset:data,disabled:false};}}});
(async()=>{
 const draft={value:"1234",max:"5000"},form={elements:{namedItem:()=>draft},dataset:{gasName:"fill",gasK:"market",gasId:"88"},matches:s=>s==="[data-gas-quantity-form]"};
 await events.submit({target:form,preventDefault(){}});
 assert.match(dialog.innerHTML,/1.?234 MWh PCI/);
 assert.match(dialog.innerHTML,/Confirmer la livraison/);assert.match(dialog.innerHTML,/Fret et manutention/);
 assert.match(dialog.innerHTML,/45.?161,00/);
 assert.deepEqual(requests.map(r=>JSON.stringify(r.body)),[JSON.stringify({op:"gasMarketIssue",view:"fuels",id:88,amount:1234})]);
 assert.equal(submitted,null,"Aucune mutation directe pour un devis");
 await click(ev({gasAct:"market-confirm",gasId:id(1)}));
 assert.deepEqual({...requests.at(-1).body},{op:"gasMarketConfirm",view:"fuels",id:id(1)});
 assert.equal(readCount,1);assert.match(dialog.innerHTML,/Débité/);assert.match(dialog.innerHTML,/Livraison en attente/);
 const n=requests.length;
 draft.value="9000";
 await events.submit({target:form,preventDefault(){}});
 assert.equal(requests.length,n,"Quantité hors capacité : aucun appel supplémentaire");
 assert.match(notices.at(-1),/Devis indisponible/);
 draft.value="1234";
 let release;pauseNext=new Promise(r=>{release=r;});
 const operation=events.submit({target:form,preventDefault(){}});
 ctx.modal("<h2>Pause</h2>");
 release();await operation;
 assert.match(dialog.innerHTML,/Pause/,"Un devis de Dépôts tardif n’écrase pas Pause");
 assert.equal(requests.filter(r=>r.body.op==="gasMarketConfirm").length,1);
 await click(ev({gasAct:"rent",gasK:"depot",gasZ:"1"}));
 assert.match(dialog.innerHTML,/Bail de 30 jours/);assert.match(dialog.innerHTML,/17 k€/);
 await click(ev({gasAct:"confirm",gasName:"rent",gasK:"depot",gasZ:"1"}));
 assert.equal(submitted.action.type,"gasRent");assert.equal(submitted.action.z,1);
 depot.kind="leased";depot.expired=true;depot.leaseEnd=8;
 assert.match(ctx.desk(g,infra),/stock reste immobilisé/);
 assert.doesNotMatch(ctx.desk(g,infra),/data-gas-act="fill"/);
 await click(ev({gasAct:"renew",gasId:"88"}));
 assert.match(dialog.innerHTML,/prolongé de 30 jours simulés/);
 assert.deepEqual({...requests.at(-1).body},{op:"gasRenewIssue",view:"fuels",id:88});
 await click(ev({gasAct:"market-confirm",gasId:id(2)}));
 assert.match(dialog.innerHTML,/Reçu de renouvellement/);
 group.key="group";
 group.extensionQuote={tier:1,target:20,cost:120,hours:18};
 await click(ev({gasAct:"extend",gasId:"89"}));
 assert.match(dialog.innerHTML,/Capacité à la livraison/);
 assert.match(dialog.innerHTML,/20 MW/);
 assert.match(dialog.innerHTML,/120.?000,00/);
 assert.deepEqual({...requests.at(-1).body},{op:"gasExtendIssue",view:"fuels",id:89,tier:1});
 await click(ev({gasAct:"market-confirm",gasId:id(3)}));
 assert.match(dialog.innerHTML,/Reçu d’extension/);
 assert.equal(readCount,3);
 group.extensionQuote=null;group.extension={tier:1,target:20,until:26};
 assert.match(ctx.desk(g,infra),/Extension en chantier/);
 console.log("PASS : Dépôts : capacité, devis sans débit, références, confirmation, statut et Pause protégée ; bail et extension.");
})().catch(e=>{console.error(e);process.exitCode=1;});
