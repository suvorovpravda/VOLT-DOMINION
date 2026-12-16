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

// ── Couche émergente expérimentale — drapeau XCH_MARKET_EMERGENT ─────────────
// La formule ci-dessus devient la fondamentale lente ; seize agents (mineurs,
// acheteurs, spéculateurs) y ajoutent une personnalité propre et des oscillations.
// 100 % déterministe : même graine de campagne + même tick → même prix, quel que
// soit l'ordre des appels. Rien n'est persisté : la mémoire ne survit pas au
// redémarrage du Worker, le prix est recalculé à l'identique. Garde-fou : l'écart
// reste borné à ±10 % de la fondamentale.
// Drapeau éteint (défaut) → aucune de ces fonctions n'est appelée ; comportement
// strictement identique à la formule seule, sans surcoût.
const XCH_MARKET_EMERGENT=false;
const XCH_EMERGENT_AGENTS=16;
const XCH_EMERGENT_GAMMA=0.006;
const XCH_EMERGENT_LIMITE=0.10;
const _xchEmergentMemo=new Map();
function xchEmergentActif(){
 return XCH_MARKET_EMERGENT===true||(typeof globalThis==="object"&&globalThis.VOLT_XCH_MARKET_EMERGENT===true);
}
function xchEmergentPRNG(graine){
 let seed=(graine>>>0)||1;
 return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
}
function xchEmergentInitialiser(graine){
 const rnd=xchEmergentPRNG(graine),agents=[];
 for(let i=0;i<XCH_EMERGENT_AGENTS;i++){
  const role=i<8?"mineur":(i<12?"acheteur":"speculateur");
  agents.push({role,v:1+(rnd()-0.5)*0.04,biais:(rnd()-0.5)*0.02});
 }
 return {rnd,agents,dernierTick:-1,r:1,hist:[]};
}
function xchEmergentAvancer(m,jusqu){
 const {rnd,agents}=m;
 while(m.dernierTick<jusqu){
  m.dernierTick++;
  const t=m.dernierTick,fondamentale=xchReferencePriceCents(t);
  for(const a of agents){
   a.biais=Math.max(-0.05,Math.min(0.05,a.biais+(rnd()-0.5)*0.0006));
   a.v+=(1+a.biais-a.v)*0.008+(rnd()-0.5)*0.0014;
  }
  let achat=0,vente=0;
  for(const a of agents){
   const ecart=a.v-m.r;
   if(ecart>0)achat+=ecart*100*(a.role==="speculateur"?1.3:1);
   else vente+=(-ecart)*100*(a.role==="mineur"?1.2:1);
  }
  const total=achat+vente;
  if(total>1e-9)m.r*=1+((achat-vente)/total)*XCH_EMERGENT_GAMMA;
  m.r=Math.max(1-XCH_EMERGENT_LIMITE,Math.min(1+XCH_EMERGENT_LIMITE,m.r));
  m.hist[t]=Math.round(fondamentale*m.r);
 }
 return m.hist[jusqu];
}
/** Prix émergent en centimes par XCH, déterministe pour (tick, graine). */
function xchPrixEmergentCents(tick,graine=0){
 if(!xchSafeInt(tick,0)||!xchSafeInt(graine,0))return null;
 const cle=graine>>>0;
 let m=_xchEmergentMemo.get(cle);
 if(!m){
  if(_xchEmergentMemo.size>=16)_xchEmergentMemo.delete(_xchEmergentMemo.keys().next().value);
  m=xchEmergentInitialiser(cle);
  _xchEmergentMemo.set(cle,m);
 }
 return xchEmergentAvancer(m,tick);
}
/** Prix praticable : la formule seule (drapeau éteint) ou la couche émergente (allumée). */
function xchPrixMarcheCents(tick,graine=0){
 const reference=xchReferencePriceCents(tick);
 if(reference===null)return null;
 if(!xchEmergentActif())return reference;
 const emergent=xchPrixEmergentCents(tick,graine);
 return emergent===null?reference:emergent;
}

/**
 * The cursor is cumulative bid depth used at the current tick. It must be
 * reset by the caller on a new tick. Asks are informational; this is sell-only.
 */
function xchMarketBook(tick,consumedXchAtoms=0,graine=0){
 const referencePriceCents=xchReferencePriceCents(tick);
 if(referencePriceCents===null||!xchValidAtoms(consumedXchAtoms))return null;
 const marcheCents=xchPrixMarcheCents(tick,graine);
 let used=consumedXchAtoms;
 const depths=XCH_MARKET_DEPTH.map((base,i)=>base+100_000*((Math.floor(tick/12)%11+i)%7));
 const bids=[],asks=[];
 for(let i=0;i<depths.length;i++){
  const priceStep=14+13*i+3*i*i;
  const available=depths[i]-Math.min(depths[i],used);
  used-=depths[i]-available;
  if(available)bids.push({priceCents:marcheCents-priceStep,xchAtoms:available});
  asks.push({priceCents:marcheCents+priceStep,xchAtoms:depths[i]});
 }
 return {tick,referencePriceCents,marcheCents,feeBps:XCH_MARKET_FEE_BPS,maxLots:XCH_MARKET_MAX_LOTS,bids,asks};
}

/** Atomic, all-or-none sell quote. Bid limits are gross cents per 1 XCH. */
function xchSellQuote(input){
 const {tick,farmId,balanceXchAtoms,xchAtoms,limitPriceCents=0,consumedXchAtoms=0,graine=0}=input??{};
 const book=xchMarketBook(tick,consumedXchAtoms,graine);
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
