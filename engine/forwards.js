// Financial forwards only: no delivery, nominations or changes to the dispatch.
// Each 5-minute interval is powerKW / 12000 MWh. Carry the fractional cent
// through the contract so fixed-price settlement is not biased by tick rounding.
const FORWARDS=(()=>{
 const day=288, denom=12000, maxPrice=500000, maxKW=1000000;
 const bad=reason=>({ok:false,reason});
 const integer=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
 const okId=id=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(id);
 const get=s=>s.forwards;
 const schedule=s=>get(s)?.contracts??[];
 const fresh=s=>s.forwards??={contracts:[],receipts:[]};
 const receipt=(s,r)=>get(s)?.receipts.find(x=>x.requestId===r);
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const marketKey=x=>x.product==="gas"?"gasBuy":x.side==="buy"?"electricityBuy":"electricitySell";
 const price=(ctx,x)=>ctx?.prices?.[x.product==="gas"?"gas":marketKey(x)];
 const validTick=ctx=>integer(ctx?.tick,0,Number.MAX_SAFE_INTEGER-60*day);
 function normalize(input){
  const {product,side,powerMW,delayDays,durationDays}=input??{};
  if((product!=="electricity"&&product!=="gas")||(side!=="buy"&&side!=="sell")||(product==="gas"&&side!=="buy"))
   return bad("Produits disponibles : achat/vente d’électricité et achat de gaz PCI.");
  const powerKW=typeof powerMW==="number"?Math.round(powerMW*1000):NaN;
  if(!integer(powerKW,1,maxKW)||Math.abs(powerMW*1000-powerKW)>1e-6||
     !integer(delayDays,1,30)||!integer(durationDays,1,30))
   return bad("Puissance positive au kW près (1 000 MW maximum) et délai/durée de 1 à 30 jours.");
  return {ok:true,product,side,powerKW,delayDays,durationDays};
 }
 function quote(s,ctx,input){
  const n=normalize(input);if(!n.ok)return n;
  if(!validTick(ctx))return bad("Date de simulation indisponible.");
  const key=marketKey(n), spot=price(ctx,n), capacity=ctx.capacityKW?.[key];
  if(!integer(spot,-maxPrice,maxPrice)||!integer(capacity,1,Number.MAX_SAFE_INTEGER))
   return bad("Cotation ou capacité de couverture indisponible.");
  if(schedule(s).filter(c=>c.status==="open").length>=24)return bad("Le portefeuille est limité à 24 positions actives.");
  const startTick=ctx.tick+n.delayDays*day,endTick=startTick+n.durationDays*day;
  const points=[[startTick,n.powerKW],[endTick,-n.powerKW]];
  for(const c of schedule(s)){
   if(c.status!=="open"||marketKey(c)!==key||c.startTick>=endTick||c.endTick<=startTick)continue;
   points.push([Math.max(startTick,c.startTick),c.powerKW],[Math.min(endTick,c.endTick),-c.powerKW]);
  }
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  let booked=0;
  for(const [,delta] of points){booked+=delta;if(booked>capacity)return bad("Capacité de couverture dépassée sur un créneau commun.");}
  // A simple observable forward mark: current benchmark plus/minus 1 €/MWh
  // bid/offer. Margin is 30% of strike magnitude, floor 20 €/MWh of notional.
  // It is collateral, not a cap on losses; negative cash remains possible.
  const fixedPriceCents=spot+(n.side==="buy"?100:-100);
  const totalMWh=n.powerKW*(endTick-startTick)/denom;
  const marginCents=Math.ceil(Math.max(2000,Math.ceil(Math.abs(fixedPriceCents)*0.3))*n.powerKW*(endTick-startTick)/denom);
  if(!integer(ctx.cashCents,marginCents,Number.MAX_SAFE_INTEGER))return bad("Trésorerie insuffisante pour immobiliser la marge initiale.");
  const already=schedule(s).reduce((a,c)=>a+(c.marginReleased?0:c.marginCents),0);
  if(already+marginCents>Math.floor((ctx.cashCents+already)/2))return bad("La marge cumulée ne peut pas immobiliser plus de la moitié de la caisse et des marges existantes.");
  const token=["fw","o",ctx.tick,n.product,n.side,n.powerKW,n.delayDays,n.durationDays,fixedPriceCents,marginCents].join(":");
  return {...n,startTick,endTick,totalMWh,fixedPriceCents,marginCents,markPriceCents:spot,capacityKW:capacity,token};
 }
 const round=x=>Math.sign(x)*Math.floor((Math.abs(x)+denom/2)/denom)||0;
 const diff=(c,p)=>(c.side==="buy"?1:-1)*(p-c.fixedPriceCents)*c.powerKW;
 const roundedWith=(c,n)=>round(c.settlementNumerator+n)-c.settledCents;
 function closeQuote(s,ctx,id){
  const c=schedule(s).find(x=>x.id===id);
  if(!c||c.status!=="open")return bad("Contrat non ouvert.");
  if(!validTick(ctx)||ctx.tick<c.createdTick||ctx.tick>=c.endTick)return bad("Date de clôture hors contrat.");
  if(ctx.tick>c.startTick&&c.lastSettledTick<ctx.tick-1)return bad("Rapprochement des pas précédents requis.");
  const markPriceCents=price(ctx,c);
  if(!integer(markPriceCents,-maxPrice,maxPrice))return bad("Cotation indisponible.");
  const remainingTicks=Math.max(0,c.endTick-Math.max(ctx.tick,c.startTick,c.lastSettledTick+1));
  const settlementCents=roundedWith(c,diff(c,markPriceCents)*remainingTicks);
  const token=["fw","c",ctx.tick,id,markPriceCents,remainingTicks,settlementCents,c.marginCents].join(":");
  return {ok:true,id,markPriceCents,remainingTicks,settlementCents,marginCents:c.marginCents,cashDeltaCents:settlementCents+c.marginCents,token};
 }
 function replay(s,requestId,action,payload){
  const r=receipt(s,requestId);if(!r)return null;
  return r.action===action&&same(payload,r.payload)?{...r.result,replayed:true}:bad("Référence déjà utilisée pour un autre ordre à terme.");
 }
 const cash=(post,c,amount,kind,tick)=>{if(amount)post(amount,{kind,contractId:c.id,tick,product:c.product,side:c.side});};
 function open(s,ctx,input,requestId,post,expectedToken){
  if(!okId(requestId)||typeof post!=="function")return bad("Ordre à terme sans référence valide.");
  const payload=normalize(input);if(!payload.ok)return payload;
  const again=replay(s,requestId,"open",payload);if(again)return again;
  if((get(s)?.receipts.length??0)>=512)return bad("Registre à terme plein : aucune nouvelle souscription.");
  const q=quote(s,ctx,input);if(!q.ok)return q;
  if(expectedToken!==undefined&&q.token!==expectedToken)return bad("Le devis à terme a changé. Recalcule la cotation.");
  const state=fresh(s), c={...q,id:requestId,status:"open",createdTick:ctx.tick,lastSettledTick:q.startTick-1,settlementNumerator:0,settledCents:0,marginReleased:false};
  cash(post,c,-c.marginCents,"forward-margin",ctx.tick);
  state.contracts.push(c);
  const result={...q,id:c.id,status:c.status,requestId};
  state.receipts.push({requestId,action:"open",payload,result:{...result}});
  return result;
 }
 function finalize(c,ctx,post,status){
  if(c.marginReleased)return;
  cash(post,c,c.marginCents,"forward-release",ctx.tick);
  c.marginReleased=true;c.status=status;c.closedTick=status==="expired"?c.endTick:ctx.tick;
 }
 function close(s,ctx,id,requestId,post,expectedToken){
  if(!okId(requestId)||!okId(id)||typeof post!=="function")return bad("Ordre à terme sans référence valide.");
  const again=replay(s,requestId,"close",id);if(again)return again;
  const q=closeQuote(s,ctx,id);if(!q.ok)return q;
  if(expectedToken!==undefined&&q.token!==expectedToken)return bad("La valeur de dénouement a changé. Recalcule le devis.");
  const c=schedule(s).find(x=>x.id===id);
  cash(post,c,q.settlementCents,"forward-close",ctx.tick);
  c.settlementNumerator+=diff(c,q.markPriceCents)*q.remainingTicks;c.settledCents+=q.settlementCents;
  finalize(c,ctx,post,"closed");
  const result={...q,status:c.status,requestId,product:c.product,side:c.side,settledCents:c.settledCents,closedTick:c.closedTick};
  get(s).receipts.push({requestId,action:"close",payload:id,result:{...result}});
  return result;
 }
 function tick(s,ctx,post){
  if(!get(s))return;
  if(!validTick(ctx)||typeof post!=="function")throw new Error("Pas des contrats à terme invalide");
  const due=schedule(s).filter(c=>c.status==="open"&&ctx.tick>=c.startTick&&ctx.tick>c.lastSettledTick);
  // Validate all due contracts before touching cash or state.
  for(const c of due){
   if(ctx.tick>=c.endTick||ctx.tick!==c.lastSettledTick+1||!integer(price(ctx,c),-maxPrice,maxPrice))
    throw new Error("Pas de règlement à terme manquant ou cotation indisponible");
  }
  for(const c of due){
   const n=diff(c,price(ctx,c)),settlement=roundedWith(c,n);
   cash(post,c,settlement,"forward-difference",ctx.tick);
   c.settlementNumerator+=n;c.settledCents+=settlement;c.lastSettledTick=ctx.tick;
   if(ctx.tick+1===c.endTick)finalize(c,ctx,post,"expired");
  }
 }
 function view(s,ctx){
  const contracts=schedule(s).map(c=>{
   const {settlementNumerator,...record}=c;
   return {...record,marginBlockedCents:c.marginReleased?0:c.marginCents,closeQuote:c.status==="open"?closeQuote(s,ctx,c.id):null};
  });
  const marks=contracts.filter(c=>c.closeQuote?.ok).map(c=>c.closeQuote.settlementCents);
  return {contracts,marginBlockedCents:contracts.reduce((a,c)=>a+c.marginBlockedCents,0),
   markCents:marks.reduce((a,x)=>a+x,0),assetCents:marks.reduce((a,x)=>a+Math.max(0,x),0),liabilityCents:marks.reduce((a,x)=>a+Math.max(0,-x),0),
   receipts:(get(s)?.receipts??[]).slice(-6).reverse().map(r=>({...r.result,action:r.action}))};
 }
 return {normalize,quote,closeQuote,open,close,tick,view};
})();
