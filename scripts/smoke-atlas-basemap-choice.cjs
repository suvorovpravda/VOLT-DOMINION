"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("web/atlas/europe.js","utf8");
const stored=new Map(), localStorage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
function browser(storage=localStorage){
 return vm.runInNewContext(source+`
 ({get:()=>euroBackground,set:euroSetBackground,
 camera:(key,mode)=>euroInit(euroCameraKey(key,mode),"local",[{z:0,geo:[5.4,43.5]}])})`,{
  window:{addEventListener(){}},document:{addEventListener(){}}, EURO_DATA:{bounds:[-25,30,45,75],towns:[]},localStorage:storage});
}
const first=browser(); a.equal(first.get(),"auto");a.equal(first.set("relief"),true);
const reload=browser();a.equal(reload.get(),"relief");a.equal(reload.set("other"),false);a.equal(reload.get(),"relief");
const ign=reload.camera("game-local-aix",true), relief=reload.camera("game-local-aix",false);
a.notStrictEqual(ign,relief);relief.w=88;a.equal(reload.camera("game-local-aix",false).w,88);a.notEqual(ign.w,88);
a.equal(reload.set("ign"),true);a.equal(browser().get(),"ign");
const denied=browser({getItem(){throw Error("disabled")},setItem(){throw Error("disabled")}});
a.equal(denied.get(),"auto");a.equal(denied.set("relief"),true);a.equal(denied.get(),"relief");
console.log("PASS : choix conservé après rechargement ; cadrages IGN/Relief séparés.");
