"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const code=["empire-ui","bank-portal"].map(n=>fs.readFileSync("web/atlas/"+n+".js","utf8")).join("\n");
const storage=new Map();
const ctx=vm.createContext({document:{addEventListener(){}},sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},euCoordLabel:pt=>pt.join(", "),e:String,money:n=>n+" k€",unit:(n,u)=>n+" "+u,caseMoment:t=>"J"+t,remain:()=>"",row:(k,v)=>'<dl><dt>'+k+'</dt><dd>'+v+'</dd></dl>',card:(t,b)=>'<section><h3>'+t+'</h3>'+b+'</section>',button:(id,t,d="")=>'<button data-a="'+id+'" '+d+'>'+t+'</button>',fundingCard:()=>'<section>Financement et aides</section>',liveDisclosures:new Set()});
const U=vm.runInContext(code+"\n;({vdBankPortalOverview,vdBankPortalProperty,vdBankPortalProviders,vdBankCreditDeck,vdBankStatement,vdCryptoCollateral,atlasFinanceStudy,atlasFinanceRemember})",ctx);
const g={hq:"aix",cash:280,t:1}, horizon=days=>({days,charges:20,receivables:5,principal:14,interest:1,base:245,stress:200});
const sites=Array.from({length:5},(_,i)=>({id:"site"+i,label:"Contrat "+i,fee:i+2,rent:5,work:0}));
const u={debt:100,bankActive:"meridienne",bankBook:[{id:"meridienne",name:"Caisse Méridienne"},{id:"neon",name:"Néon"}],bankSwitch:false,
 credit:{available:25,limits:{bank:60}},loanRate:.04,limit:500,bankEvent:{type:"rebate"},propertyOptions:[...sites,sites[0]],
 propertyHeld:[{key:"freehold",label:"Atelier",rent:5},{key:"freehold",label:"Atelier",rent:5}],
 cashRunway:{reserved:12,events:[],horizons:[horizon(7),horizon(30)]},bankStatement:{rows:[],opening:12,since:0,labels:{}},
 refinance:{amount:50,offers:[{id:"selene",name:"Sélène Dette Privée",private:true,amount:50,cap:135000,minRep:33,neededRatio:.96,term:180,fee:2,rate:.07,payment:1,ok:false,reason:"Flux insuffisant"}]},
 multiCredit:{breakdown:[{id:"meridienne",amount:77}],offers:[{id:"neon",name:"Néon",cap:16000,remaining:15800,amount:500,term:60,fee:12,rate:.05,payment:9,minimum:1.10,ok:true}]},
 cryptoCollateral:{active:{id:5,units:1,ticker:"ORV",balance:13.54,value:91.02,covered:40.96},options:[{ticker:"ORV",label:"Bitcon",free:1},{ticker:"ORV",label:"Bitcon",free:1}]}};
const count=(html,re)=>(html.match(re)??[]).length;
const synth=U.vdBankPortalOverview(g,u,"meridienne");
for(const metric of ["Caisse libre","Cash réservé","Créances datées","Crédit mobilisable","Dettes à échéance","J+7","J+30"])a.ok(synth.includes(metric),metric+" absent de la synthèse");
a.doesNotMatch(synth,/Anciens biens|Choisir un contrat|Financement et aides|Projection du solde|Relevés du groupe/);
const homes=U.vdBankPortalProperty(g,u);
a.equal(count(homes,/Anciens biens conservés/g),1);
a.equal(count(homes,/Choisir un contrat immobilier/g),1);
a.equal(count(homes,/Examiner le contrat/g),5);
a.match(homes,/Atelier · 2 biens.*10 k€/s);
const lenders=U.vdBankPortalProviders(g,u);
for(const id of ["meridienne","neon","selene"])a.equal(count(lenders,new RegExp('data-bank-offer="'+id+'"',"g")),1);
a.doesNotMatch(lenders,/Financement et aides/);
a.match(lenders,/16000 k€/);a.match(lenders,/15800 k€/);a.match(lenders,/Flux insuffisant/);a.match(lenders,/Examiner le prêt/);
const credit=U.vdBankCreditDeck(g,u);a.equal(count(credit,/Financement et aides/g),1);a.doesNotMatch(credit,/Projection du solde/);
a.doesNotMatch(credit,/id="atlas-finance-study"/);
const madrid={h:{id:"madrid",name:"Madrid"},point:{pt:[-3.70,40.42],country:"ES"}};
const battery=U.atlasFinanceStudy(madrid,"battery",g.hq),solar=U.atlasFinanceStudy(madrid,"solar",g.hq);
a.notEqual(battery.id,solar.id);
U.atlasFinanceRemember(battery);
const context=U.vdBankCreditDeck(g,u);
a.match(context,/id="atlas-finance-study"[\s\S]*Stockage électrique · Madrid/);
a.ok(context.includes('data-study="'+battery.id+'"'));
a.doesNotMatch(U.vdBankCreditDeck({...g,hq:"berlin"},u),/id="atlas-finance-study"/);
U.atlasFinanceRemember(solar);
const switched=U.vdBankCreditDeck(g,u);
a.ok(switched.includes('data-study="'+solar.id+'"'));
a.ok(!switched.includes(battery.id));
U.atlasFinanceRemember(null);
a.doesNotMatch(U.vdBankCreditDeck(g,u),/id="atlas-finance-study"/);
console.log("PASS : contexte Madrid distinct par filière, isolé par campagne, fermeture sans résidu.");
const statement=U.vdBankStatement(g,u);a.equal(count(statement,/Projection du solde/g),1);
a.equal(count(statement,/À 7 jours simulés/g),1);a.equal(count(statement,/À 30 jours simulés/g),1);
const crypto=U.vdCryptoCollateral(g,u);a.equal(count(crypto,/GARANTIE ACTIVE/g),1);a.equal(count(crypto,/>Bitcon</g),1);
console.log("PASS : cinq indicateurs, vues exclusives, cartes dédupliquées, placements et montants conservés, projections uniques.");
const timers=[], handlers={}, windowHandlers={};
ctx.setTimeout=f=>timers.push(f);
const G=vm.runInContext("({vdBankBindGestures,vdBankGestureActive,vdBankReplace})",ctx);
const doc={addEventListener:(k,fn)=>handlers[k]=fn},win={addEventListener:(k,fn)=>windowHandlers[k]=fn};
G.vdBankBindGestures(doc,win);
const inside={closest:()=>true};
const panel={firstElementChild:{matches:()=>true},vdBankMarkup:"stable"};
a.equal(G.vdBankReplace(panel,"stable"),false,"Ne pas remonter une vue inchangée");
handlers.pointerdown({target:inside,button:0,pointerId:7});
a.equal(G.vdBankReplace(panel,"tick 1"),false);
handlers.pointerup({pointerId:7});
a.equal(G.vdBankReplace(panel,"tick 2"),false,"Le clic suivant le relâchement doit garder sa cible");
timers.shift()();a.equal(G.vdBankGestureActive(),false);
handlers.keydown({target:inside,code:"Space"});a.equal(G.vdBankReplace(panel,"tick 3"),false);
handlers.keyup({code:"Space"});timers.shift()();a.equal(G.vdBankGestureActive(),false);
handlers.pointerdown({target:inside,button:0,pointerId:8});handlers.pointercancel({pointerId:8});a.equal(G.vdBankGestureActive(),false);
handlers.keydown({target:inside,code:"Enter"});windowHandlers.blur();a.equal(G.vdBankGestureActive(),false);
console.log("PASS : aucun remplacement de la Banque sous clic ou touche maintenue ; reprise après relâchement, annulation et perte de focus.");
