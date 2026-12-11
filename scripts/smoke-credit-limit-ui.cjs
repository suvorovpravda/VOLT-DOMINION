"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const out={textContent:""};
const env={document:{addEventListener(){}},$:()=>out,snapshot:{ui:{loanRate:.042}},e:String,money:n=>n+" k€",unit:(n,u)=>n+u,
 row:(l,v)=>l+": "+v+"\n",card:(h,b)=>h+"\n"+b,button:()=>"",remain:()=>""};
const ctx=vm.createContext(env);
const H=vm.runInContext(fs.readFileSync("web/atlas/credit-dossier.js","utf8")+"\n;refreshDrawInterest",ctx);
H({valueAsNumber:10000,min:100,max:10000});assert.equal(out.textContent,"35 k€");
H({valueAsNumber:10001,min:100,max:10000});assert.equal(out.textContent,"saisis un montant");
const F=vm.runInContext(fs.readFileSync("web/atlas/empire-ui.js","utf8")+"\n;fundingCard",ctx);
for(const [limits,expected] of [
 [{operation:10000,bank:49968,group:23660},"Plafond par tirage"],
 [{operation:10000,bank:2000,group:23660},"Marge restante à la banque du compte"],
 [{operation:10000,bank:49968,group:2500},"Marge d’endettement du groupe"]
]){
 const html=F({t:10,cash:4000},{credit:{available:Math.min(...Object.values(limits)),limits,status:{},termBank:{legacy:0}},difficulty:"legacy",limit:50000,debt:50032,loanRate:.042});
 assert.ok(html.includes("Ce qui limite le prochain tirage: "+expected),html);
}
console.log("PASS : facteur limitant affiché et intérêts recalculés sans signer.");
