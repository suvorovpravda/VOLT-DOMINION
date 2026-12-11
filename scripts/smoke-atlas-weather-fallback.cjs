"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({document:{addEventListener(){}},e:String,unit:(n,u)=>n+" "+u,euCoordLabel:p=>p.join(", ")});
const render=vm.runInContext(fs.readFileSync("web/atlas/observatory.js","utf8")+"\n;({set:(fallback,pending)=>{eoCampaignPoint=fallback;eoPendingPoint=pending;},markup:eoMiniReading})",ctx);
render.set({point:[4,5],name:"Madrid",wind:7,solar:240},null);
assert.match(render.markup(),/4, 5/);assert.match(render.markup(),/Campagne · Madrid/);assert.match(render.markup(),/7 m\/s/);assert.match(render.markup(),/240 W\/m²/);assert.match(render.markup(),/pas une mesure à ce point/);
render.set({point:[4,5],name:"Madrid",wind:7,solar:240},[4,5]);
assert.match(render.markup(),/Chargement/);
console.log("PASS : point conservé, résultats réels distingués du repère de campagne.");
