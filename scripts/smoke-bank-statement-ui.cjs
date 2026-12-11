"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({
 e:s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;"), caseMoment:x=>"Date "+x,
 money:n=>n+" k€", unit:(n,u)=>n+" "+u, card:(head,body)=>"<h2>"+head+"</h2>"+body,
 row:(label,v)=>"<div>"+label+": <strong>"+v+"</strong></div>",
 button:(id,label,attrs="")=>"<button "+attrs+">"+label+"</button>", liveDisclosures:new Set()
});
const render=vm.runInContext(fs.readFileSync("web/atlas/bank-portal.js","utf8")+"\n;vdBankStatement",ctx);
const u={bankStatement:{opening:10,since:0,clipped:false,labels:{supply:"Fourniture",fuel:"Énergie",running:"Entretien"},rows:[
 {id:3,at:590,label:"Retrait",amount:-5,balance:50},
 {id:2,at:580,label:"Flux",amount:15,income:25,expense:10,balance:55,flows:{supply:25,fuel:-9,running:-1}},
 {id:1,at:200,label:"Ancien achat",amount:-25,balance:40}
]}};
const g={cash:50,t:600};
const normalized=s=>s.replace(/[\u202f\u00a0]/g," ");
const html=normalized(render(g,u));
assert.match(html,/Entré<\/span><strong[^>]*>25 000,00 €/);
assert.match(html,/Sorti<\/span><strong[^>]*>15 000,00 €/);
assert.match(html,/Variation de caisse comptabilisée<\/span><strong[^>]*>\+10 000,00 €/);
assert.match(html,/Énergie: <strong>9 000,00 €/);
assert.match(html,/Réduire la facture d’énergie/);
assert.match(html,/Chiffrer un investissement/);
assert.match(html,/data-v="projects"/);
assert.match(html,/Détail des opérations/);
assert.doesNotMatch(html,/<details[^>]*\bopen\b/);
assert.match(html.slice(html.indexOf("<details")),/Ancien achat/);
assert.doesNotMatch(html.slice(0,html.indexOf("<details")),/Ancien achat/);
ctx.liveDisclosures.add("bank-statement-operations");
assert.match(render(g,u),/<details[^>]*\bopen\b/);
const blocked=render({...g,cash:-15},{...u,credit:{termBank:{arrears:true}}});
assert.match(blocked,/Sécuriser la trésorerie/);assert.doesNotMatch(blocked,/Chiffrer un investissement/);
assert.match(render(g,{...u,bankStatement:{...u.bankStatement,clipped:true,rows:u.bankStatement.rows.slice(0,2)}}),/comptabilisés depuis Date 580/);
assert.match(render(g,{...u,bankStatement:{...u.bankStatement,rows:[]}}),/Aucune opération/);
console.log("PASS : relevé court, budget non assimilé au bénéfice, pistes contextuelles et historique repliable.");
