/*
 * Rejoue des campagnes neuves en mémoire. Aucun accès réseau, aucune sauvegarde réelle.
 * Les valeurs monétaires du moteur sont en k€ ; seuls les tarifs marginaux sont en €/MWh.
 */
"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const sources=["history-2025","hubs","region-archive","mining-history","mining","climate-2025","campaign-setup","consulting","line-plans","grid"];
const G=vm.runInNewContext(sources.map(x=>fs.readFileSync(path.join(root,"engine",x+".js"),"utf8")).join("\n")+"\n;GRID");
const T=1/G.STEP;
const clone=x=>JSON.parse(JSON.stringify(x));
const n2=n=>Math.round(n*100)/100;
const newGame=(level="medium",scene="winter",hq="aix",business="producer")=>{
 const s=G.configure(G.campaign("normal","solo"),hq,level,business,{scenario:scene,guide:false});
 assert.ok(s,"configuration fictive disponible");return s;
};
function run(label,s,days,{prepare,mutate}={}){
 if(prepare)prepare(s);
 const cash=s.cash,debt=s.debt;
 const acc={weatherHours:0,gross:0,fuel:0,overhead:0,shortageCash:0,carbon:0,interest:0,net:0,demand:0,served:0,production:0,imports:0,exports:0,spots:0,spotsMin:Infinity,spotsMax:-Infinity,negative:0,below:0,critical:0,residualMax:0,importBreach:0,negativeCashHours:0,gasMW:0,priceInterval:0,thermalCost:0};
 for(let i=0;i<days*24*T;i++){
  if(mutate)mutate(s,i);
  const p=G.preview(s);
  assert.ok(p.w.archive,"archives historiques obligatoires");
  acc.gross+=p.gross;acc.fuel+=p.fuel;acc.overhead+=p.overhead;acc.shortageCash+=p.fine;acc.carbon+=p.carbonCost;acc.interest+=p.interest;acc.net+=p.net;
  acc.demand+=G.STEP*p.demand;acc.served+=G.STEP*p.served;acc.production+=G.STEP*p.output;acc.imports+=G.STEP*p.imported;acc.exports+=G.STEP*p.spot;
  if(p.w.geo)acc.weatherHours+=G.STEP;acc.spots+=p.powerPrice;acc.spotsMin=Math.min(acc.spotsMin,p.powerPrice);acc.spotsMax=Math.max(acc.spotsMax,p.powerPrice);
  acc.thermalCost+=p.marginal;acc.gasMW+=p.powers[2]??0;
  acc.negative+=p.powerPrice<0;acc.below+=p.shortage>1e-7;acc.critical+=p.client.critical.unserved>1e-7;
  acc.residualMax=Math.max(acc.residualMax,Math.abs(p.output+p.imported+p.discharged-p.served-p.spot-p.charged-p.mineMW-p.h2MW));
  acc.importBreach=Math.max(acc.importBreach,p.imported-p.exchange);
  if(s.cash<0)acc.negativeCashHours+=G.STEP;
  // Audit économique hors pauses UI : le serveur est testé séparément par ses smokes.
  G.tick(s);
 }
 assert.ok(acc.residualMax<1e-7,label+" : bilan physique déséquilibré "+acc.residualMax);
 assert.ok(acc.importBreach<1e-7,label+" : capacité d’import dépassée "+acc.importBreach);
 const t=days*24*T;
 return {label,days,cashStartK:n2(cash),cashEndK:n2(s.cash),debtStartK:n2(debt),debtEndK:n2(s.debt),nominalCreditK:n2(G.creditDecision(s).available),opsK:n2(acc.net),otherCashK:n2(s.cash-cash-acc.net),grossK:n2(acc.gross),energyK:n2(acc.fuel),carbonK:n2(acc.carbon),interestK:n2(acc.interest),penaltiesK:n2(acc.shortageCash),
  demandMWh:n2(acc.demand),outputMWh:n2(acc.production),importsMWh:n2(acc.imports),exportsMWh:n2(acc.exports),coveragePct:acc.demand?n2(100*acc.served/acc.demand):null,lossHours:n2(acc.below/T),criticalHours:n2(acc.critical/T),
  avgSpot:n2(acc.spots/t),minSpot:n2(acc.spotsMin),maxSpot:n2(acc.spotsMax),negativeSpotHours:n2(acc.negative/T),avgGasMarginal:n2(acc.thermalCost/t),avgGasMW:n2(acc.gasMW/t),
  negativeCashHours:n2(acc.negativeCashHours),carbonDeficitT:n2(Math.max(0,-s.carbon.bank)),lastCarbonPenaltyK:n2(s.carbon.lastPenalty??0),wear:s.plants.map(x=>[x.k,n2(x.wear)]),residualMaxMW:acc.residualMax};
}
const winter=newGame();
const supervised={mutate:s=>{
 for(const x of s.plants)if(!x.on&&!x.inspection&&x.nextInspectionAt>s.t&&x.wear<100){
  const [next,msg]=G.act(s,{type:"toggle",id:x.id});
  assert.notEqual(next,s,msg);
  Object.assign(s,next);
 }
}};
const scenarios=[
 run("Aix moyen · départ hiver",clone(winter),30),
 run("Aix moyen · redémarrages après contrôle",clone(winter),30,supervised),
 run("Aix moyen · démarrage prix négatifs",newGame("medium","negative"),30),
 run("Berlin moyen · départ hiver",newGame("medium","winter","berlin"),30),
 run("Aix réaliste · départ hiver",newGame("realistic"),30),
 run("Aix moyen · imports seuls",clone(winter),14,{prepare:s=>s.plants.forEach(x=>{x.on=false;})}),
 run("Aix moyen · gaz seul et pas d’import",clone(winter),14,{prepare:s=>{s.marketOn=false;s.plants.forEach(x=>{x.on=x.k==="gas";});}}),
 run("Aix moyen · panne totale, caisse de 1 M€",clone(winter),7,{prepare:s=>{s.cash=1000;s.marketOn=false;s.plants.forEach(x=>{x.on=false;});}}),
];
const credit=newGame("realistic");
const quote=(term)=>G.creditQuote(credit,{amount:5000,term,use:"investment",docs:["accounts","budget"]});
const baseQuote=quote(60), shortQuote=quote(24);
const loaded=clone(winter);loaded.debt=20000;
const study=G.creditQuote(loaded,{amount:5000,term:60,use:"investment",docs:["accounts","budget"]});
const loan=run("Aix moyen · dette initiale 20 M€",loaded,30);
assert.equal(loan.debtStartK,loan.debtEndK,"la dette ne s’amortit pas actuellement à travers tick");
const startup=newGame("medium","winter","aix","miner");
function runHedge(scene){
 const raw=newGame("medium",scene), cover=G.fixedOffer();
 let [insured,msg]=G.act(raw,{type:"hedge"});assert.notEqual(insured,raw,msg);
 let savings=0,hoursCovered=0,coveredMWh=0,gainCash=0;
 for(let i=0;i<cover.ticks;i++){
  const a=G.preview(raw),b=G.preview(insured);
  savings+=a.fuel-b.fuel;
  if(b.fixedMW>1e-7)hoursCovered+=G.STEP;
  coveredMWh+=b.fixedMW*G.STEP;
  gainCash+=b.net-a.net;
  G.tick(raw);G.tick(insured);
 }
 return {scene,coveredMWh:n2(coveredMWh),hoursCovered:n2(hoursCovered),energySavingsK:n2(savings),grossEffectK:n2(gainCash),premiumK:cover.fee,netAfterPremiumK:n2(gainCash-cover.fee)};
}
function mining(host,deal,term,plan){
 const quote={asset:"BTC",machine:"pro",host,term,plan,deal,settle:"sell",site:0,source:"grid",building:0,rigs:50,cooling:"air",profile:"normal"};
 const initial=G.fleetComparison(startup,G.preview(startup),quote)?.main;
 const [s,m]=G.act(startup,{type:"fleetOrder",...quote});
 assert.notEqual(s,startup,m);
 const lot=s.mining.fleet[0];s.t=lot.at;
 const [z,started]=G.act(s,{type:"fleetPause",id:lot.id});assert.notEqual(z,s,started);
 let value=0,bill=0,mineH=0,lossH=0,offH=0;
 const days=lot.days;
 for(let i=0;i<days*24*T;i++){
  const a=G.preview(z).fleetRows[0];assert.ok(a&&Number.isFinite(a.runningCostPerHour));
  const flow=a.valuePerHour-a.runningCostPerHour-(a.opportunityHour??0);
  value+=a.valuePerHour*G.STEP;bill+=a.runningCostPerHour*G.STEP;
  if(a.mw>0){mineH+=G.STEP;if(flow<0)lossH+=G.STEP;}else offH+=G.STEP;
  G.tick(z);
 }
 return {host,deal,term,plan,quoteKMise:n2(initial.upfront),quoteNet24hK:n2(initial.daily),daysObserved:days,valueEur:n2(value),directCostsEur:n2(bill),netEur:n2(value-bill),netAfterUpfrontEur:n2(value-bill-initial.upfront*1000),minedHours:n2(mineH),lossHours:n2(lossH),offHours:n2(offH)};
}
const miningCases=[mining("boreal","lease","medium","margin"),mining("boreal","lease","medium","growth"),mining("sla","lease","medium","margin"),mining("sla","lease","medium","growth")];
const carbonCases=[true,false].map(auto=>run("Gaz seul · quota auto "+auto,clone(winter),30,{prepare:s=>{s.carbon.auto=auto;s.carbon.bank=0;s.marketOn=false;s.plants.forEach(x=>{x.on=x.k==="gas";});}}));
const hedgeCases=["winter","negative","peak"].map(runHedge);
console.log(JSON.stringify({scenarios,carbonCases,hedgeCases,credit:{baseQuote,shortQuote,debtLoadedQuote:study,loan},miningCases},null,2));
