"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const env={e:s=>String(s).replaceAll("<","&lt;"),money:n=>n+" k€",unit:(n,u)=>n+" "+u,
 caseMoment:t=>"Date "+t,card:(h,b)=>"<h2>"+h+"</h2>"+b,row:(l,v)=>"<p>"+l+": "+v+"</p>",
 button:(id,label)=>"<button>"+label+"</button>"};
const {status,offers}=vm.runInNewContext(fs.readFileSync("web/atlas/bank-portal.js","utf8")+"\n;({status:vdCreditStatus,offers:vdBankPortalProviders})",env);
const open={available:10000,authorized:10000,status:{},termBank:{loans:[]}};
const external={atBank:32,otherDebt:50000,committed:455,breakdown:[],offers:[{id:"neon",name:"Néon",term:60,amount:500,rate:.05,payment:9,ratio:.7,minimum:1.1,ok:false,check:"income",reason:"Revenus insuffisants"}]};
const g={t:20,cash:300};
const a=status(g,{credit:open,multiCredit:external});
assert.match(a,/Tranche mobilisable.*10000 k€/s);assert.match(a,/Aucune offre ouverte/);
assert.match(a,/Chaque banque réévalue/);
const suspended={...open,available:0,status:{reason:"cash",label:"Trésorerie négative",reviewAt:32,minCash:1000,cashOk:false,auditOk:true}};
const b=status(g,{credit:suspended,multiCredit:external});
assert.match(b,/Tirage suspendu/);assert.match(b,/Date 32/);assert.match(b,/700 k€/);
const c=status(g,{credit:{...suspended,status:{},termBank:{arrears:true,loans:[{id:3,lenderName:"Boréale",balance:20,lateSince:10,next:{total:500}}]}},multiCredit:external});
assert.match(c,/Boréale/);assert.match(c,/200 k€/);assert.match(c,/prélevée automatiquement/);
const noDraw=status(g,{credit:{...open,available:0,authorized:0},multiCredit:{offers:[{ok:true}]}});
assert.match(noDraw,/Aucun tirage disponible/);assert.match(noDraw,/1 offre ouverte/);
const d=offers(g,{multiCredit:external});
assert.match(d,/Couverture estimée/);assert.match(d,/0\.7 ×/);assert.match(d,/1\.1 ×/);assert.doesNotMatch(d,/Examiner le prêt/);
assert.match(offers(g,{multiCredit:{...external,offers:[{...external.offers[0],ok:true,check:"",reason:""}]}}),/Examiner le prêt/);
console.log("PASS : tirage, impayé, suspension, seuils et conditions des offres extérieures distingués.");
