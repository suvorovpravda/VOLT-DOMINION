const a=require('node:assert/strict'), G=require('./load-grid-for-aid.cjs');
const eq=(x,y)=>a.ok(Math.abs(x-y)<1e-7,JSON.stringify({actual:x,expected:y}));
const s=G.configure(G.campaign(),'aix','easy','producer');
Object.assign(s,{cash:1000,debt:700,t:365*288,hqPlace:{key:'domiciliation',stage:'active'},hqPending:null,hqHeld:[],owned:[0,1,2],linked:[0,1,2],
 plants:[{id:31,k:'battery',z:0,on:true,readyAt:0,wireAt:0,wear:0}],
 projects:[{seq:88,asset:31,k:'battery',z:0,budget:1000,stage:'done',caseRecord:{online:0}}],
 gridRoutes:{1:{voltage:'hvdc',capacityMW:150,cost:2000,at:0}},
 fuelInfrastructure:[{id:51,key:'depot',kind:'leased',z:0,at:0,stock:10},{id:52,key:'oilDepot',kind:'leased',z:0,at:0,stock:10}],
 upstream:{sites:[{id:61,formation:'gas',z:1,readyAt:0,raw:2000,product:3000,totals:{shipped:80000}}]},
 termLoans:[{id:71,balance:500,amount:500,term:12,rate:.06,payment:45,due:365*288+12,paid:0,collateral:{key:'BTC',units:1}}],
 mission:{bond:7}, bankLedger:{start:(365*288-2016)-1, rows:Array.from({length:168},(_,i)=>({at:365*288-2016+i*12+11,hour:(365*288-2016)/12+i,amount:3,flows:{supply:5,fuel:-1,interest:-1}})).concat([{at:365*288-12,amount:-2,label:'Prêt #71 · intérêts prélevés'}])}});
s.fuels={...s.fuels,gas:10,oil:5,h2:3,h2Plants:[]};
s.mining={...s.mining,racks:[],wallet:1,sideWallet:{BTC:2},bankCustody:{BTC:.5}};
const p=G.preview(s), raw=JSON.stringify(s);
a.equal(typeof G.patrimonyView,'function','projection patrimoniale absente');
const b=G.patrimonyView(s,p);
a.equal(JSON.stringify(s),raw);
eq(b.assets.cash,1000000);
eq(b.assets.cashRestricted,7000);
eq(b.assets.stockLines.find(q=>q.key==='gas').downstreamQuantity,20);
eq(b.assets.stockLines.find(q=>q.key==='gas').upstreamProductQuantity,3);
eq(b.assets.stockLines.find(q=>q.key==='gas').upstreamRawQuantity,2);
eq(b.assets.crypto,3*p.w.btcEUR);
eq(b.liabilities.blockedCrypto,p.w.btcEUR);
eq(b.liabilities.bankLoans,500000);
eq(b.liabilities.drawnCredit,200000);
eq(b.liabilities.financialDebt,700000);
eq(b.ratios.netAssets,b.assets.total-b.liabilities.total);
eq(b.ratios.netDebtToAssets,(-300000/b.assets.total)*100);
eq(b.ratios.interestCoverage,(168*4)/(168+2));
a.equal(G.patrimonyView({...s,bankLedger:{rows:s.bankLedger.rows.slice(1),start:s.bankLedger.start}},p).ratios.interestCoverage,null);
a.equal(G.patrimonyView({...s,bankLedger:undefined},p).ratios.interestCoverage,null);
a.ok(b.assets.fixedLines.some(q=>q.kind==='hvdc'&&q.netEUR>0&&q.netEUR<2000000));
a.ok(b.assets.fixedLines.some(q=>q.kind==='battery'&&q.netEUR>0&&q.netEUR<1000000));
eq(G.patrimonyView({...s,cash:250,debt:600,termLoans:[{...s.termLoans[0],balance:400}]},p).liabilities.bankLoans,400000);
console.log(JSON.stringify({assets:b.assets,totalDebt:b.liabilities.financialDebt,netAssets:b.ratios.netAssets,netDebtToAssets:b.ratios.netDebtToAssets,monthlyDebtService:b.ratios.monthlyDebtService,interestCoverage:b.ratios.interestCoverage}));
