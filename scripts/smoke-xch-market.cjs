const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("engine/xch-market.js","utf8");
const x=vm.runInThisContext("(()=>{"+src+"\nreturn {xchReferencePriceCents,xchMarketBook,xchSellQuote,xchScheduleStep,xchAtomsFromBalance,xchBalanceFromAtoms}})()");
const t=168902,farmId=5;
const book=x.xchMarketBook(t);
assert.deepEqual(book,x.xchMarketBook(t));
assert.equal(book.referencePriceCents,x.xchReferencePriceCents(t));
assert.notEqual(x.xchReferencePriceCents(t),x.xchReferencePriceCents(t+12));
assert.equal(book.bids.length,book.maxLots);assert.equal(book.asks.length,book.maxLots);
assert.ok(book.bids.every((l,i)=>l.priceCents<book.referencePriceCents&&l.xchAtoms>0&&(!i||l.priceCents<book.bids[i-1].priceCents)));
assert.ok(book.asks.every((l,i)=>l.priceCents>book.referencePriceCents&&l.xchAtoms>0&&(!i||l.priceCents>book.asks[i-1].priceCents)));
assert.equal(x.xchMarketBook(-1),null);
assert.equal(x.xchMarketBook(Infinity),null);
assert.equal(x.xchMarketBook(t,-1),null);
assert.equal(x.xchReferencePriceCents(192.5),null);

for(const atoms of [0,1,10_000_001,54_000_001,123_456_789,999_999_999_999_999,1_000_000_000_000_000]){
 const balance=x.xchBalanceFromAtoms(atoms);
 assert.equal(x.xchAtomsFromBalance(balance),atoms);
}
assert.equal(x.xchAtomsFromBalance(.1023456789),10_234_567);
assert.equal(x.xchAtomsFromBalance(-1),null);
assert.equal(x.xchAtomsFromBalance("1"),null);
assert.equal(x.xchBalanceFromAtoms(1.5),null);

const n=book.bids[0].xchAtoms+4_321_999;
const order={tick:t,farmId,balanceXchAtoms:2_000_000_000,xchAtoms:n};
const trade=x.xchSellQuote(order);
assert.ok(trade.ok);
assert.deepEqual(trade,x.xchSellQuote(order));
assert.equal(trade.fills.length,2);
assert.equal(trade.fills[0].xchAtoms,book.bids[0].xchAtoms);
assert.equal(trade.fills[1].xchAtoms,4_321_999);
assert.equal(trade.fills.reduce((a,f)=>a+f.xchAtoms,0),n);
const gross=Math.floor(trade.fills.reduce((a,f)=>a+f.priceCents*f.xchAtoms,0)/100_000_000);
assert.equal(trade.grossCents,gross);
assert.equal(trade.feeCents,Math.ceil(gross/100));
assert.equal(trade.amountCents,trade.grossCents-trade.feeCents);
assert.notEqual(x.xchSellQuote({...order,farmId:6}).token,trade.token);
assert.notEqual(x.xchSellQuote({...order,tick:t+1}).token,trade.token);
assert.equal(x.xchSellQuote({...order,balanceXchAtoms:n-1}).reason,"insufficient-settled-balance");
assert.equal(x.xchSellQuote({...order,limitPriceCents:book.bids[0].priceCents}).reason,"limit-price");
assert.equal(x.xchSellQuote({...order,xchAtoms:order.balanceXchAtoms}).reason,"insufficient-depth");
assert.equal(x.xchSellQuote({...order,xchAtoms:1}).reason,"below-cent");
assert.equal(x.xchSellQuote({...order,xchAtoms:-1}).reason,"invalid");
assert.equal(x.xchSellQuote({...order,limitPriceCents:12.5}).reason,"invalid");
assert.equal(x.xchSellQuote(null).reason,"invalid");
const aggregate=b=>b.bids.reduce((sum,a)=>sum+a.xchAtoms,0);
const bookAfter=x.xchMarketBook(t,n);
assert.equal(aggregate(bookAfter)+n,aggregate(book),"la liquidité commune ne se recrée pas au même tick");
assert.equal(bookAfter.bids[0].priceCents,book.bids[1].priceCents);
assert.deepEqual(bookAfter.asks,book.asks);
assert.deepEqual(x.xchMarketBook(t),book,"le carnet original est pur et inchangé");
for(let i=0;i<180;i++){
 const tick=t+i*109, first=x.xchMarketBook(tick), depth=aggregate(first);
 const a=Math.floor(depth/3), b=Math.floor(depth/4);
 const firstSale=x.xchSellQuote({tick,farmId:1,balanceXchAtoms:a,xchAtoms:a});
 const secondSale=x.xchSellQuote({tick,farmId:2,balanceXchAtoms:b,xchAtoms:b,consumedXchAtoms:a});
 assert.ok(firstSale.ok&&secondSale.ok);
 assert.equal(aggregate(x.xchMarketBook(tick,a+b))+a+b,depth);
 assert.equal(firstSale.fills.reduce((n,l)=>n+l.xchAtoms,0)+secondSale.fills.reduce((n,l)=>n+l.xchAtoms,0),a+b);
 assert.ok(secondSale.fills[0].priceCents<=firstSale.fills.at(-1).priceCents);
 assert.equal(x.xchSellQuote({tick,farmId:3,balanceXchAtoms:depth,xchAtoms:depth,consumedXchAtoms:a+b}).reason,"insufficient-depth");
}

const plan={tick:191,lastAttemptTick:null,cadence:"daily",xchAtoms:4_000_000,limitPriceCents:3450};
const first=x.xchScheduleStep(plan,3_000_000);
assert.deepEqual(first,{due:true,tick:191,xchAtoms:3_000_000,limitPriceCents:3450,lastAttemptTick:191});
const next=x.xchScheduleStep({...plan,tick:192,lastAttemptTick:191},3_000_000); // minuit affiché
assert.equal(next.due,true);
assert.equal(x.xchScheduleStep({...plan,tick:193,lastAttemptTick:192},3_000_000).due,false);
assert.equal(x.xchScheduleStep({...plan,tick:192,lastAttemptTick:192,cadence:"tick"},1).due,false);
assert.equal(x.xchScheduleStep({...plan,tick:193,lastAttemptTick:192,cadence:"tick"},1).xchAtoms,1);
assert.deepEqual(x.xchScheduleStep(plan,0),{due:true,tick:191,xchAtoms:0,limitPriceCents:3450,lastAttemptTick:191});
assert.equal(x.xchScheduleStep({...plan,tick:190,lastAttemptTick:191},3_000_000).reason,"invalid");
assert.equal(x.xchScheduleStep({...plan,cadence:"hourly"},3_000_000).reason,"invalid");
console.log(JSON.stringify({test:"marché XCH pur",ok:true,tick:t,referencePriceCents:book.referencePriceCents,levels:book.maxLots,
 xchAtoms:n,grossCents:trade.grossCents,feeCents:trade.feeCents,amountCents:trade.amountCents,orderFills:trade.fills.length,singleAttempt:true}));
