const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const raw=fs.readFileSync("web/atlas/market-retours.js","utf8").split("const marketPendingKey=")[1], ids=[
 "a1111111-1111-1111-1111-111111111111","b1111111-1111-1111-1111-111111111111"
];
const store=new Map(),queries=[],draw=[],notes=[];
let fail=true,current=true,epoch="legacy";
const btn={disabled:false,isConnected:true};
const ctx=vm.createContext({Intl, JSON, crypto:{randomUUID:()=>ids.shift()},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
 navigator:{locks:{request:async(_k,fn)=>fn()}},busy:false,getMarketEpoch:()=>epoch,tab:"rivals",snapshot:{game:{marketOrderScope:epoch},ui:{rivals:[{i:0,name:"Témoin"}]}},read:async()=>{},
 voltBeginDialogIntent:()=>({}),voltUseDialogIntent:(_key,fn)=>{if(!current)return false;fn();return true;},toast:x=>notes.push(x),
 e:String,row:(a,b)=>a+b,button:(_a,b)=>b,modal:x=>draw.push(x),caseMoment:String,
 api:async(route,body)=>{
  queries.push({route,body});
  if(fail){fail=false;throw Error("socket");}
  if(route.includes("status"))return {ok:true,marketReceipt:null};
  return {ok:true,marketReceipt:{id:body.action.requestRef,type:body.action.type,status:"completed",at:2,amountCents:-1234,quantity:50000,unit:"actions",message:"Validé"}};
 }});
const {marketPending,marketOrderUi,marketReviewDirect}=vm.runInContext("const marketPendingKey="+raw+"\n({marketPending,marketOrderUi,marketReviewDirect});",ctx);
(async()=>{
 marketReviewDirect("block",0);assert.match(draw.at(-1),/Confirmer l’ordre/);assert.equal(queries.length,0);
 await marketOrderUi("confirm",btn,{k:"block",id:"0"});const q=marketPending();
 assert.equal(q.requestRef,"a1111111-1111-1111-1111-111111111111");
 await marketOrderUi("confirm",btn,{k:"carbonBuy"});assert.equal(queries.length,1,"pas de nouvel ordre sur une autre famille");
 await marketOrderUi("status",btn,{});assert.equal(queries[1].route,"/api/market-order/status");assert.equal(queries[1].body.id,q.requestRef);
 current=false;const count=draw.length;
 await marketOrderUi("retry",btn,{});assert.equal(queries[2].body.action.requestRef,q.requestRef);assert.equal(draw.length,count,"ne remplace pas la modale active");
 assert.equal(marketPending(),null);assert.equal(ids.length,1);
 console.log("PASS : clic sans ordre, référence conservée après rupture, verrou entre familles Actions/CO₂, statut en lecture seule, reprise même référence, intention modale.");
})().catch(e=>{console.error(e);process.exitCode=1;});
