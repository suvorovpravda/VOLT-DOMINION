// Synthetic XCH order book. This module only quotes: it does not touch a farm,
// a wallet, the order book cursor, the campaign clock, or the cash ledger.
const XCH_ATOMS_PER_XCH=100_000_000;
const XCH_MARKET_MAX_ATOMS=1_000_000_000_000_000;
const XCH_MARKET_MAX_LOTS=6;
const XCH_MARKET_FEE_BPS=100;
const XCH_MARKET_TICKS_PER_DAY=288;
const XCH_MARKET_DEPTH=[5_000_000,15_000_000,35_000_000,100_000_000,300_000_000,800_000_000];
const xchSafeInt=(x,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const xchValidAtoms=(n,min=0)=>xchSafeInt(n,min,XCH_MARKET_MAX_ATOMS);

/** Convert a legacy balance without granting extra assets by rounding up. */
function xchAtomsFromBalance(xch){
 if(!Number.isFinite(xch)||xch<0||xch>XCH_MARKET_MAX_ATOMS/XCH_ATOMS_PER_XCH)return null;
 const product=xch*XCH_ATOMS_PER_XCH,nearest=Math.round(product);
 // Exact values on the atom grid must survive a roundtrip even when the
 // multiplication rounds one binary ULP below or above the decimal value.
 if(nearest/XCH_ATOMS_PER_XCH<=xch)return nearest;
 return Math.floor(product)-(Math.floor(product)===nearest?1:0);
}
function xchBalanceFromAtoms(xchAtoms){
 return xchValidAtoms(xchAtoms)?xchAtoms/XCH_ATOMS_PER_XCH:null;
}

/** Deterministic reference in cents per 1 XCH, not an executable price. */
function xchReferencePriceCents(tick){
 if(!xchSafeInt(tick,0))return null;
 const triangle=(phase,half)=>Math.min(phase,half*2-phase);
 const slow=triangle(Math.floor(tick/XCH_MARKET_TICKS_PER_DAY)%28,14)*23-161;
 const fast=triangle(Math.floor(tick/12)%24,12)*9-54;
 return 3500+slow+fast;
}

/**
 * The cursor is cumulative bid depth used at the current tick. It must be
 * reset by the caller on a new tick. Asks are informational; this is sell-only.
 */
function xchMarketBook(tick,consumedXchAtoms=0){
 const referencePriceCents=xchReferencePriceCents(tick);
 if(referencePriceCents===null||!xchValidAtoms(consumedXchAtoms))return null;
 let used=consumedXchAtoms;
 const depths=XCH_MARKET_DEPTH.map((base,i)=>base+100_000*((Math.floor(tick/12)%11+i)%7));
 const bids=[],asks=[];
 for(let i=0;i<depths.length;i++){
  const priceStep=14+13*i+3*i*i;
  const available=depths[i]-Math.min(depths[i],used);
  used-=depths[i]-available;
  if(available)bids.push({priceCents:referencePriceCents-priceStep,xchAtoms:available});
  asks.push({priceCents:referencePriceCents+priceStep,xchAtoms:depths[i]});
 }
 return {tick,referencePriceCents,feeBps:XCH_MARKET_FEE_BPS,maxLots:XCH_MARKET_MAX_LOTS,bids,asks};
}

/** Atomic, all-or-none sell quote. Bid limits are gross cents per 1 XCH. */
function xchSellQuote(input){
 const {tick,farmId,balanceXchAtoms,xchAtoms,limitPriceCents=0,consumedXchAtoms=0}=input??{};
 const book=xchMarketBook(tick,consumedXchAtoms);
 if(!book||!xchSafeInt(farmId,1)||!xchValidAtoms(balanceXchAtoms)||!xchValidAtoms(xchAtoms,1)||
  !xchSafeInt(limitPriceCents,0))return {ok:false,reason:"invalid"};
 if(xchAtoms>balanceXchAtoms)return {ok:false,reason:"insufficient-settled-balance"};
 let left=xchAtoms,numerator=0n;
 const fills=[];
 for(const level of book.bids){
  if(level.priceCents<limitPriceCents)break;
  const size=Math.min(left,level.xchAtoms);
  if(!size)break;
  numerator+=BigInt(size)*BigInt(level.priceCents);
  fills.push({priceCents:level.priceCents,xchAtoms:size});
  left-=size;
 }
 if(left>0)return {ok:false,reason:limitPriceCents>0&&book.bids.some(b=>b.priceCents<limitPriceCents)?"limit-price":"insufficient-depth"};
 // Settle in cents once per whole order. Floor the aggregate gross so the
 // transaction cannot create fractional cash; round the fee upward once.
 const gross=numerator/BigInt(XCH_ATOMS_PER_XCH);
 const fee=(gross*BigInt(XCH_MARKET_FEE_BPS)+9999n)/10000n;
 if(gross<=fee)return {ok:false,reason:"below-cent"};
 const grossCents=Number(gross),feeCents=Number(fee),amountCents=Number(gross-fee);
 const token=["xch1",tick,farmId,xchAtoms,limitPriceCents,consumedXchAtoms,grossCents,feeCents].join(":");
 return {ok:true,tick,farmId,xchAtoms,grossCents,feeCents,amountCents,fills,token};
}

/**
 * One attempt per simulated day or per tick; no catch-up sales. The day is
 * the campaign day shown in the UI (start offset: 8 simulated hours).
 * Persist returned lastAttemptTick even when nothing sells.
 */
function xchScheduleStep(plan,balanceXchAtoms){
 const {tick,lastAttemptTick=null,cadence,xchAtoms,limitPriceCents=0}=plan??{};
 if(!xchSafeInt(tick,0)||(lastAttemptTick!==null&&!xchSafeInt(lastAttemptTick,0,tick))||
  !["daily","tick"].includes(cadence)||!xchValidAtoms(xchAtoms,1)||!xchValidAtoms(balanceXchAtoms)||!xchSafeInt(limitPriceCents,0)){
  return {due:false,reason:"invalid"};
 }
 const day=t=>Math.floor(t/XCH_MARKET_TICKS_PER_DAY)+(t%XCH_MARKET_TICKS_PER_DAY+96>=XCH_MARKET_TICKS_PER_DAY?1:0);
 const due=lastAttemptTick===null||(cadence==="daily"?day(tick)>day(lastAttemptTick):tick>lastAttemptTick);
 return {due,tick,xchAtoms:due?Math.min(xchAtoms,balanceXchAtoms):0,limitPriceCents,lastAttemptTick:due?tick:lastAttemptTick};
}
