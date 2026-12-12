const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const s=fs.readFileSync("web/client.js","utf8");
const branch=s.slice(s.indexOf(' if(type==="crypto-trade-confirm"){'),s.indexOf(' if(type==="cryptoBuy"){'));
const make=(result,current)=>{
 let close=0,review=0,command=0;
 const ctx={busy:false,uiVisibleShell:()=>true,voltBeginDialogIntent:()=>({}),voltDialogIsCurrent:()=>current,
  voltUseDialogIntent:(_i,f)=>current?f():false,vdCryptoTradeReview:()=>review++,
  $:()=>({open:true,close:()=>close++}),command:async()=>{command++;return result;}};
 const handle=vm.runInNewContext("(async(type,a,b)=>{"+branch+"})",ctx);
 return {handle,result:()=>({close,review,command})};
};
(async()=>{
 for(const [r,current,out] of [
  [{ok:true},false,{close:0,review:0,command:1}],[{ok:true,rejected:true},false,{close:0,review:0,command:1}],
  [{ok:true},true,{close:1,review:0,command:1}],[{ok:true,rejected:true},true,{close:0,review:1,command:1}]
 ]){
  const f=make(r,current),b={isConnected:true,disabled:false},x={side:"buy",q:"t",size:"50",k:"BTC"};
  await Promise.all([f.handle("crypto-trade-confirm",x,b),f.handle("crypto-trade-confirm",x,b)]);
  a.deepEqual(f.result(),out);
 }
 console.log("PASS : une confirmation en vol, réponse crypto tardive sans effet sur la modale courante.");
})().catch(e=>{console.error(e);process.exitCode=1;});
