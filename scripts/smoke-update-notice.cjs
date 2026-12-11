const {readFileSync}=require("node:fs"), vm=require("node:vm"), assert=require("node:assert/strict");
const a="a".repeat(16),b="b".repeat(16),c="c".repeat(16),source=readFileSync("web/client.js","utf8");
const begin=source.indexOf("let voltUpdatePending"), end=source.indexOf("async function api",begin);
const events=new Map(),memory=new Map(),notice={hidden:true},navigations=[];
let ts=1000,expected=a,checks=0;
const ctx={$:id=>id==="volt-update"?notice:null,document:{querySelector:()=>({content:a}),addEventListener:(key,f)=>events.set(key,f)},
 VOLT_CLIENT_VERSION:a,URL,location:{href:"https://example.test/?keep=1#poste-map",assign:x=>navigations.push(x)},
 sessionStorage:{getItem:key=>memory.get(key),setItem:(k,v)=>memory.set(k,v)},
 Date:{now:()=>ts},fetch:async()=>{checks++;return {ok:true,headers:{get:()=>expected},json:async()=>({version:expected})};}};
vm.createContext(ctx);vm.runInContext(source.slice(begin,end),ctx);
const seen=version=>vm.runInContext(`checkVoltVersion("${version}")`,ctx);
(async()=>{
 await seen(b);assert.equal(notice.hidden,true,"Une réponse de jeu ancienne ne déclenche pas seule l’alerte");
 assert.equal(checks,1,"La version doit être confirmée sur le point de contrôle");
 ts+=16000;expected=b;await seen(b);assert.equal(notice.hidden,false,"Une vraie version est proposée");
 vm.runInContext("dismissVoltUpdate()",ctx);
 assert.equal(notice.hidden,true);
 ts+=16000;await seen(b);assert.equal(notice.hidden,true,"Ignorer une version ne doit pas laisser les polls la réafficher");
 ts+=16000;expected=c;await seen(c);assert.equal(notice.hidden,false,"Une autre version reste proposée");
 vm.runInContext("reloadVoltUpdate()",ctx);
 const next=new URL(navigations[0]);assert.equal(next.searchParams.get("keep"),"1");assert.equal(next.hash,"#poste-map");
 assert.ok(next.searchParams.get("volt-actualiser")?.includes(c));assert.equal(notice.hidden,true);
 ts+=16000;await seen(c);assert.equal(notice.hidden,true,"Une version déjà demandée ne doit pas forcer un deuxième rechargement dans cet onglet");
 console.log("PASS : versions confirmées, rejet des faux positifs, plus tard, cache contourné sans perdre le poste.");
})().catch(e=>{console.error(e);process.exitCode=1;});
