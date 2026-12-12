const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=process.env.VOLT_SOURCE??process.cwd();
const file=x=>fs.readFileSync(path.join(root,x),"utf8");
const client=file("web/client.js");
let listeners={},apiNext,readNext;
const body={name:"body"};
const navHeading={isConnected:true,setAttribute(){},focus(){document.activeElement=this;}};
const opener={isConnected:true,focus(){document.activeElement=this;}};
const document={activeElement:opener,body,addEventListener(){}};
const dialog={open:false,innerHTML:"",contains(el){return el===this;},showModal(){this.open=true;document.activeElement=this;},
 close(){this.open=false;document.activeElement=body;},
 dispatchClose(){for(const fn of listeners.close??[])fn();},
 addEventListener(k,fn){(listeners[k]??=[]).push(fn);},replaceChildren(){this.innerHTML="";}};
const warnings=[], state=new Map();
const ctx=vm.createContext({document,window:{addEventListener(){}},sessionStorage:{setItem:(k,v)=>state.set(k,v),getItem:k=>state.get(k),removeItem:k=>state.delete(k)},
 location:{hash:"#poste-fuels/depot"},tab:"fuels",hubScreen:"game",active:true,pcDirectory:null,
 pcPart:tab=>tab==="market"?"statement":"depot",
 $:id=>id==="modal"?dialog:id==="terminal-title"?navHeading:null,
 api:(...a)=>apiNext(...a),read:()=>readNext?.(),show(){},toast:t=>warnings.push(t),
 row:(l,t)=>l+": "+t,e:String,unit:(n,u)=>n+" "+u,caseMoment:n=>"t="+n,button:(a,l)=>`<button>${l}</button>`});
const start=client.indexOf("let voltDialogSession=");
const modalCore=client.slice(start<0?client.indexOf("function modal(mark)"):start,client.indexOf("function openRotate()"));
const closeHook=client.slice(client.indexOf('$("modal").addEventListener("close"'),client.indexOf("function openPassword()"));
vm.runInContext("let rotateSeed=null;"+modalCore+closeHook+";this.open=modal;",ctx);
vm.runInContext(file("web/atlas/gas-infrastructure.js")+";this.resolve=gasResolveReceipt;this.issue=gasIssueMarket;this.pending=gasPending;",ctx);
vm.runInContext(file("web/atlas/bank-portal.js"),ctx);
const hold=()=>{let resolve,reject;const wait=new Promise((r,j)=>{resolve=r;reject=j;});return {wait,resolve,reject};};
const id="gm-"+"1".repeat(32);
const q={id,status:"completed",family:"gas-market",fuel:"oil",units:100,unit:"barils",chargedAt:45,totalCents:12000,
 assetId:2,z:0,cost:1,amount:100,quantity:100,freightCents:2000,goodsCents:10000,site:"Aix",at:55,dueAt:55};
const payload={order:q,fulfillment:{state:"received",at:55}};
const reset=(tab="fuels")=>{dialog.close();dialog.dispatchClose();document.activeElement=opener;ctx.tab=tab;ctx.location.hash=tab==="fuels"?"#poste-fuels/depot":"#poste-market/statement";warnings.length=0;};
(async()=>{
 let d=hold();apiNext=()=>d.wait;
 let p=ctx.resolve(id);ctx.open("<h2>Pause</h2>");d.resolve(payload);await p;
 assert.match(dialog.innerHTML,/Pause/,"Un reçu de Dépôts tardif ne doit pas remplacer Pause.");
 reset();d=hold();apiNext=()=>d.wait;
 ctx.open("<h2>Devis</h2>");p=ctx.resolve(id,true);assert.equal(ctx.pending(),id);
 dialog.close();dialog.dispatchClose();ctx.open("<h2>Pause</h2>");d.resolve(payload);await p;
 assert.equal(ctx.pending(),null);assert.match(dialog.innerHTML,/Pause/);
 reset();d=hold();apiNext=()=>d.wait;
 ctx.open("<h2>Devis</h2>");p=ctx.resolve(id,true);dialog.close();dialog.dispatchClose();ctx.open("<h2>Pause</h2>");
 d.reject(Error("coupure"));await p;assert.equal(ctx.pending(),id);assert.equal(dialog.open,true);assert.match(dialog.innerHTML,/Pause/);
 reset();d=hold();apiNext=()=>d.wait;p=ctx.resolve(id);
 d.resolve(payload);await p;assert.doesNotMatch(dialog.innerHTML,/Pause/);assert.match(dialog.innerHTML,/Réception enregistrée/);
 dialog.close();dialog.dispatchClose();assert.equal(document.activeElement,opener);
 reset();d=hold();apiNext=()=>d.wait;p=ctx.resolve(id);opener.isConnected=false;
 d.resolve(payload);await p;dialog.close();dialog.dispatchClose();assert.equal(document.activeElement,navHeading);opener.isConnected=true;
 reset();d=hold();apiNext=()=>d.wait;p=ctx.issue(2,100,"oil");ctx.open("<h2>Pause</h2>");
 d.resolve({order:{...q,status:"issued"}});await p;assert.match(dialog.innerHTML,/Pause/);
 reset();d=hold();apiNext=()=>d.wait;p=ctx.resolve(id);ctx.location.hash="#poste-fuels/h2";
 d.resolve(payload);await p;assert.equal(dialog.open,false);
 reset();d=hold();apiNext=()=>d.wait;p=ctx.resolve(id);ctx.voltInvalidateDialogRoute();ctx.voltInvalidateDialogRoute();
 d.resolve(payload);await p;assert.equal(dialog.open,false,"Un aller-retour à la même route invalide la demande.");
 reset();d=hold();apiNext=()=>d.wait;p=ctx.resolve(id,true);
 ctx.voltDialogNewSession();d.resolve(payload);await p;assert.equal(ctx.pending(),id,"Une autre session ne réconcilie pas un ancien ordre.");assert.equal(dialog.open,false);state.clear();
 reset("market");
 ctx.snapshot={ui:{bankStatement:{rows:[{id:7,deliveryReceiptRef:id,deliveryReceiptFamily:q.family,deliveryReceiptAssetId:q.assetId,
   deliveryReceiptZone:q.z,deliveryReceiptFuel:q.fuel,deliveryReceiptUnit:q.unit,at:q.chargedAt,deliveryReceiptCents:q.totalCents,amount:-q.totalCents/100000}]}}};
 d=hold();apiNext=()=>d.wait;p=ctx.vdBankDeliveryReceipt(7,id);ctx.open("<h2>Pause</h2>");d.resolve(payload);await p;assert.match(dialog.innerHTML,/Pause/);
 reset("market");
 const a=hold(),b=hold();let n=0;apiNext=()=>n++===0?a.wait:b.wait;
 const old=ctx.vdBankDeliveryReceipt(7,id),recent=ctx.vdBankDeliveryReceipt(7,id);
 a.resolve(payload);await old;assert.equal(dialog.open,false);
 b.resolve(payload);await recent;assert.match(dialog.innerHTML,/Réception enregistrée/);
 reset();ctx.open("<h2>Première fenêtre</h2>");dialog.close();ctx.open("<h2>Pause</h2>");dialog.dispatchClose();
 assert.match(dialog.innerHTML,/Pause/,"Un événement close en retard ne vide pas une nouvelle fenêtre.");
 console.log("PASS : reçu et devis tardifs, confirmation et référence sauvegardée, panne, navigation, session et Banque ; dernier clic gagnant, focus de retour et close retardé.");
})().catch(e=>{console.error(e);process.exitCode=1;});
