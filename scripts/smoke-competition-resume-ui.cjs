"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("web/client.js","utf8");
const methods=source.slice(source.indexOf("let competitionResumePending=null;"),source.indexOf("let exportBusy=false;"));
const sent=[],display=[],quote={key:"q",title:"Contestation",name:"Rivage <Solaire>",at:728,cost:295,risk:1180};
const sandbox=vm.createContext({busy:false,active:true,tab:"market",snapshot:null,stationReview:()=>false,
 e:s=>String(s).replaceAll("<","&lt;"),caseMoment:x=>"Date "+x,money:n=>n+" k€",row:(l,v)=>l+" : "+v,
 button:(k,l)=>'<button data-a="'+k+'">'+l+'</button>',show:()=>{},api:async(path,payload)=>{sent.push(payload);return {ok:true,resumeReview:quote,rejected:true};},modal:html=>display.push(html)});
vm.runInContext(methods,sandbox);
(async()=>{
 await vm.runInContext('command({op:"speed",speed:16})',sandbox);
 assert.equal(sent.length,1);assert.equal(sent[0].competitionAck,undefined);
 assert.equal(vm.runInContext("competitionResumePending.competitionAck",sandbox),"q");
 assert.match(display[0],/Rivage &lt;Solaire>/);assert.match(display[0],/295 k€/);assert.match(display[0],/1180 k€/);
 for(const label of ["Voir l’offensive","Reprendre sans répondre","Rester en pause"])assert.ok(display[0].includes(label));
 await vm.runInContext('command({op:"shift",enabled:true,hours:24})',sandbox);
 assert.match(display[1],/Activer la veille sans répondre/);
 assert.equal(sent.length,2);
 assert.match(source,/open&&snapshot&&!x\?\.resumeReview/);
 assert.match(source,/type==="competition-resume-confirm"[\s\S]{0,180}await command\(pending\)/);
 console.log("PASS : la reprise et la veille proposent une décision chiffrée ; aucun accord envoyé sans clic.");
})().catch(e=>{console.error(e);process.exitCode=1;});
