"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const fp="web/atlas/post-rooms.js";
const c=vm.createContext({e:String,money:x=>x+" k€",unit:(x,u)=>x+" "+u,caseMoment:x=>"J"+x, button:(k,l,x="")=>`<button data-a="${k}" ${x}>${l}</button>`});
vm.runInContext(fs.existsSync(fp)?fs.readFileSync(fp,"utf8"):"",c);
a.equal(typeof c.voltPostRoom,"function","Les postes doivent avoir une interface interne réellement distincte.");
const match=fs.readFileSync("web/client.js","utf8").match(/const views=(\{overview:"Accueil"[^\n]+\});/)[1];
c.views=vm.runInNewContext("("+match+")");
const g={cash:532.3,t:50,production:30,demand:37,price:65,agenda:{unread:2},commandBar:{credit:0,due7:160,reserved:52,index:[{kind:"project",id:17,label:"Rocher · relais solaire",view:"projects",part:"files",detail:"Permis accordé"}]},inbox:{projects:1,wire:2},post:{projects:3,plants:6,linked:2,rivals:9}};
for(const v of Object.keys(c.views)){
 const h=c.voltPostRoom(v,null,g,{});a.ok(h.includes("volt-post-room"),v);a.match(h,/data-a="post-room-route"/);
}
const p=c.voltPostRoom("projects","files",g,{});
a.ok(/Dossier à reprendre/.test(p)&&/Rocher · relais solaire/.test(p)&&/data-id="17"/.test(p));
a.doesNotMatch(c.voltPostRoom("market","credit",g,{}),/undefined|NaN/);
a.doesNotMatch(c.voltPostRoom("market","credit",g,{}),/data-a="loan"/);
a.match(c.voltPostRoom("map","local",g,{}),/Mes secteurs/);
a.match(c.voltPostRoom("connections",null,g,{}),/secteurs raccordés.*2/is);
console.log("PASS : un poste par vue, données et dossier réel, routes sans ordre financier.");
