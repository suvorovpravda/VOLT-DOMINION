const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({e:String,button:(a,n)=>n,venue:(n)=>n,card:(n,b)=>'<h2>'+n+'</h2>'+b,f:String,unit:String});
vm.runInContext(fs.readFileSync("web/atlas/project-dossier.js","utf8")+"\nthis.view=projectBoard;this.disclosures=new Set();this.liveDisclosures=this.disclosures;",ctx);
const h=ctx.view({t:12},{projects:[],offers:[],mineProjects:[
{id:4,machine:"In progress M",place:"North",state:"En préparation",delivered:false},
{id:9,machine:"Delivered M",place:"South",state:"En veille",delivered:true}
]});
assert.match(h,/In progress M[\s\S]*<details[^>]*data-live-details="mining-archives"[^>]*>[\s\S]*Livrés · 1[\s\S]*Delivered M/);
assert.doesNotMatch(h,/<details[^>]*data-live-details="mining-archives"[^>]*\bopen/);
ctx.disclosures.add("mining-archives");
assert.match(ctx.view({t:12},{projects:[],offers:[],mineProjects:[{id:9,machine:"Delivered M",state:"En veille",delivered:true}]}),/<details[^>]*\bopen/);
console.log("PASS : dossiers de minage en préparation séparés, livrés repliés, réouverture préservée");
