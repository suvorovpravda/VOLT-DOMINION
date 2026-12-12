const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("web/atlas/market-retours.js","utf8"), branch=source.slice(source.indexOf("const marketPendingKey="));
const client=fs.readFileSync("web/client.js","utf8");
assert.match(client,/if\(type==="crypto-trade-confirm"\)\{await marketOrderUi\("confirm",b,a\);return;\}/);
const local=new Map(),calls=[],dialogs=[],notes=[];
const id="a1111111-1111-1111-1111-111111111111", ticker="ORV", quote="ct:test";
let failed=false,current=true,pauseFirst;
const makeReceipt={id,type:"cryptoBuy",status:"completed",at:168902,amountCents:-1_000_000,quantity:.10739584,unit:ticker,message:"Achat"};
const ctx=vm.createContext({
 Intl,JSON,localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},
 navigator:{locks:{request:async(_k,fn)=>fn()}},crypto:{randomUUID:()=>id},busy:false,tab:"cryptomarket",snapshot:{game:{marketOrderScope:"legacy"}},
 voltBeginDialogIntent:()=>({}),voltUseDialogIntent:(_i,f)=>{if(!current)return false;f();return true;},
 e:String,row:(a,b)=>a+" "+b,button:(_a,b)=>b,modal:s=>dialogs.push(s),caseMoment:String,toast:s=>notes.push(s),
 api:async(route,body)=>{
  calls.push({route,body});
  if(!failed){failed=true;await new Promise(r=>pauseFirst=r);throw Error("HTTP interrompu");}
  if(route.endsWith("/status"))return{ok:true,marketReceipt:makeReceipt};
  return{ok:true,marketReceipt:makeReceipt};
 }
});
const {marketOrderUi,marketPending,marketPendingPanel}=vm.runInContext(branch+"\n({marketOrderUi,marketPending,marketPendingPanel})",ctx);
(async()=>{
 const btn={disabled:false,isConnected:true},pick={k:ticker,q:quote,size:"10",side:"buy"};
 const first=marketOrderUi("confirm",btn,pick);
 assert.equal(btn.disabled,true);
 assert.deepEqual(JSON.parse(JSON.stringify(marketPending())),{type:"cryptoBuy",k:"ORV",quote,amount:10,requestRef:id,scope:"legacy"});
 await marketOrderUi("confirm",btn,pick);
 assert.equal(calls.length,1);
 pauseFirst();await first;assert.equal(btn.disabled,false);
 assert.match(dialogs.at(-1),/Reprendre la même référence/);
 assert.match(marketPendingPanel("cryptomarket"),/Achat crypto · ORV/);
 await marketOrderUi("status",btn,{});
 assert.equal(calls[1].route,"/api/market-order/status");
 assert.equal(calls[1].body.id,id);
 assert.match(dialogs.at(-1),/Ordre enregistré/);
 assert.match(dialogs.at(-1),/0,10739584 ORV/);
 assert.equal(marketPending(),null);
 current=false;const shown=dialogs.length;
 await marketOrderUi("confirm",btn,{k:ticker,q:quote,size:"25",side:"sell"});
 assert.equal(calls[2].body.action.percent,25);
 assert.equal(calls[2].body.view,"cryptomarket");
 assert.equal(dialogs.length,shown);
 assert.match(notes.at(-1),/Ordre enregistré/);
 console.log("PASS Crypto : bouton verrouillé, même référence après coupure, recherche du reçu, précision ORV, intention de dialogue protégée.");
})().catch(err=>{console.error(err);process.exitCode=1});
