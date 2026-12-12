"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const file=x=>fs.readFileSync(x,"utf8");
const readManifests=dir=>fs.readdirSync(dir).filter(f=>f.endsWith(".json")).map(f=>JSON.parse(file(dir+"/"+f)));
const elements=Object.fromEntries(["os-search","os-app-grid","os-section-results","os-empty"].map(id=>[id,{}]));
const m=vm.createContext({e:String,$:id=>elements[id],button:(k,l,d="")=>`<button data-a="${k}" ${d}>${l}</button>`,
 document:{documentElement:{dataset:{uiShell:"os"}},addEventListener(){}},
 VOLT_UI_MANIFEST:{apps:readManifests("ui/apps"),modules:readManifests("ui/modules")},
 workspacePoles:[{id:"projects",label:"Projets & contrats",tabs:[["calendar","Agenda",[["agenda","","Agenda et calendrier"]]]]}]});
elements.main={dataset:{workspace:"on"}};
vm.runInContext(["web/atlas/command-menu.js","web/ui/registry.js","web/ui/shell.js","web/atlas/os-desktop.js"].map(file).join("\n"),m);
const h=m.voltCommandMenu("agenda","",4);
for(const txt of ["Navigation des postes","Agenda","Atlas","Paramètres","Recherche","4 rappels",'aria-current="page"'])a.ok(h.includes(txt),txt);
a.match(h,/data-a=command-route[^>]*data-v="agenda"[^>]*aria-current="page"/);
a.match(h,/data-a="command-tool"[^>]*data-k="search"/);
a.doesNotMatch(h,/data-a=(?:"(?:new|reset|logout)"|(?:new|reset|logout)\b)/);
a.equal(m.voltNavIndex(0,4,"down"),1);a.equal(m.voltNavIndex(0,4,"left"),3);a.equal(m.voltNavIndex(1,4,"End"),3);
let focused=-1,prevented=0;
const items=Array.from({length:4},(_,i)=>({getClientRects:()=>[{}],focus(){focused=i;},scrollIntoView(){},closest(){return list;}}));
const list={querySelectorAll:()=>items};
a.equal(m.voltCommandKeyboard({key:"ArrowLeft",target:{closest:()=>items[0]},preventDefault(){prevented++;}}),true);
a.equal(focused,3);a.equal(prevented,1);
a.equal(m.voltCommandKeyboard({key:"ArrowLeft",ctrlKey:true}),false);
const search=(value)=>{elements["os-search"].value=value;m.osFilter();return elements["os-section-results"];};
const result=search("depots");a.equal(result.hidden,false);a.equal(elements["os-app-grid"].hidden,true);
a.match(result.innerHTML,/data-ui-module="scada\.fuels-depot"/);
a.equal((result.innerHTML.match(/data-ui-module="scada\.fuels-depot"/g)??[]).length,1);
a.doesNotMatch(result.innerHTML,/data-a=|reset|logout/);
const statement=search("releve du compte");a.equal(statement.hidden,false);
a.match(statement.innerHTML,/data-ui-module="bank\.market-statement"/);
a.equal(search("introuvablexyz").hidden,true);a.equal(elements["os-empty"].hidden,false);
a.equal(search("").hidden,true);a.equal(elements["os-app-grid"].hidden,false);a.equal(elements["os-empty"].hidden,true);
console.log("PASS : palette héritée, état courant, flèches avec bouclage ; Spotlight réel via registre (Dépôts, Relevé Banque, état vide), aucune action destructive.");
