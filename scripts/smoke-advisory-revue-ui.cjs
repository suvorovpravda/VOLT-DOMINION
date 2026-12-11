const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
let modalHtml="";
const ctx=vm.createContext({e:v=>String(v??"").replaceAll("<","&lt;").replaceAll('"',"&quot;"),
 unit:(n,s)=>n+" "+s,money:n=>n+" k€",row:(a,b)=>a+b,venue:(a,b)=>a+b,card:(a,b)=>a+b,button:(a,t,d)=>'<button data-a="'+a+'" '+d+'>'+t+'</button>',modal:v=>modalHtml=v});
vm.runInContext(fs.readFileSync("web/atlas/terminals.js","utf8"),ctx);
const r={id:12,scope:"France",title:"Audit réseau",fee:180,at:100,facts:[["Ligne","Saturée"]],reading:"Dépassement",limit:"Sans prévision",
 options:[{key:"meter",token:'snow"safe',label:"Étude réseau",description:"Réduit le coût du dossier",price:51.5,enabled:true},
 {key:"maintenance",label:"Analyser l’usure",description:"À travers le poste",view:"plant",price:null,enabled:true},
 {key:"other",label:"Mandat alternatif",price:4,enabled:false,reason:"Réserve insuffisante"}],
 done:[{key:"closed",at:101,price:30}]};
Object.assign(ctx,{r,g:{cash:100},u:{offers:[{key:"bank",fee:160,label:"Financement"}],consulting:{total:180,reports:[r,{scope:"Historique",title:"Rapport ancien",fee:20,at:0,facts:[]}]}}});
let html=vm.runInContext("advisoryScreen(g,u)",ctx);
assert.match(html,/Conseil et audit/);
assert.match(html,/Audit réseau/);assert.match(html,/Rapport ancien/);assert.match(html,/Sans prévision/);
assert.match(html,/data-a="audit-fix-review" data-id="12" data-k="meter"/);
assert.match(html,/data-a="view" data-v="plant"/);assert.match(html,/Réserve insuffisante/);
assert.match(html,/data-a="view" data-v="market"/);
vm.runInContext("openAuditFix(r,'meter')",ctx);
assert.match(modalHtml,/51500 €/);assert.match(modalHtml,/Réduit le coût du dossier/);
assert.match(modalHtml,/data-a="audit-fix-confirm" data-id="12" data-k="meter" data-token="snow&quot;safe"/);
console.log("PASS : audit et rapports historiques, options avec prix, navigation gratuite, conformité séparée et confirmation.");
