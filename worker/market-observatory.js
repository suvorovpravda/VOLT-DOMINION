// Public, read-only publications. The campaign and its instruments never consume this endpoint.
const MARKET_REFERENCE_ZONES={FR:"France",BE:"Belgique","DE-LU":"Allemagne–Luxembourg",ES:"Espagne"};
const MARKET_REFERENCE_COINS={btc:"Bitcoin",eth:"Ethereum",bch:"Bitcoin Cash",ltc:"Litecoin",doge:"Dogecoin",xmr:"Monero"};
const MARKET_REFERENCE_SOURCE={
 crypto:{name:"Coin Metrics Community",link:"https://docs.coinmetrics.io/access-our-data/api",license:"CC BY-NC 4.0"},
 equity:{name:"Réserve fédérale des États-Unis · données Z.1 via FRED",link:"https://fred.stlouisfed.org/series/BOGZ1LM103164115Q",license:"Domaine public · attribution demandée"},
 energy:{name:"Fraunhofer ISE · Energy-Charts",link:"https://api.energy-charts.info/"},
 carbon:{name:"EEX · enchères primaires de quotas EUA",link:"https://www.eex.com/en/markets/environmentals/eu-ets1-eu-ets2-auctions/eu-ets1-auctions"}
};
const marketReferenceCache=new Map(),marketReferenceInflight=new Map();
const marketDay=86400000, marketISO=ts=>new Date(ts).toISOString().slice(0,10);
async function marketReferenceFetch(base,params,format="json"){
 const url=new URL(base);for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));
 try{
  const response=await fetch(url,{headers:{Accept:format==="text"?"text/csv":"application/json"},signal:AbortSignal.timeout(5500)});
  if(!response.ok)return null;
  return format==="text"?await response.text():await response.json();
 }catch{return null;}
}
function marketReferenceCrypto(data,now){
 const out={};
 for(const sample of Array.isArray(data?.data)?data.data:[]){
  if(!sample||!Object.hasOwn(MARKET_REFERENCE_COINS,sample.asset)||typeof sample.time!=="string"||typeof sample.PriceUSD!=="string"||!sample.PriceUSD.trim())continue;
  const date=Date.parse(sample.time),value=Number(sample.PriceUSD);
  if(!Number.isFinite(date)||date>now||!Number.isFinite(value)||value<=0)continue;
  (out[sample.asset]??=[]).push({date,value});
 }
 return Object.entries(MARKET_REFERENCE_COINS).map(([id,name])=>{
  const history=(out[id]??[]).sort((a,b)=>a.date-b.date),latest=history.at(-1)??null,prev=history.findLast(p=>p.date<(latest?.date??0));
  return {id,name,latest,change:prev&&latest?100*(latest.value/prev.value-1):null,aged:latest?now-latest.date>2*marketDay:false};
 });
}
function marketReferenceEquity(csv,now){
 if(typeof csv!=="string"||!/^observation_date,BOGZ1LM103164115Q\r?\n/.test(csv))return null;
 const rows=csv.split(/\r?\n/).slice(1).map(line=>{
  const [day,amt]=line.split(","), date=/^\d{4}-\d{2}-01$/.test(day??"")?Date.parse(day+"T00:00:00Z"):NaN,value=/^\d+(?:\.\d+)?$/.test(amt??"")?Number(amt)/1000:NaN;
  return {date,value};
 }).filter(x=>Number.isFinite(x.date)&&x.date<=now&&Number.isFinite(x.value)&&x.value>0).sort((a,b)=>a.date-b.date);
 const latest=rows.at(-1),prev=rows.at(-2);
 return latest?{...latest,change:prev?100*(latest.value/prev.value-1):null,aged:now-latest.date>240*marketDay}:null;
}
function marketReferenceEnergy(apiResult,now){
 const times=apiResult?.unix_seconds,prices=apiResult?.price;
 // Data from other market-data providers can have different reuse terms. Only redistribute explicit open series.
 const license=typeof apiResult?.license_info==="string"?apiResult.license_info:null;
 if(!license||!/\bCC BY 4\.0\b/i.test(license)||!Array.isArray(times)||!Array.isArray(prices))return null;
 let latest=null;
 for(let i=0;i<times.length;i++){
  const date=times[i]*1000,value=prices[i];
  if(!Number.isFinite(times[i])||date>now||typeof value!=="number"||!Number.isFinite(value)||date<now-7*marketDay)continue;
  if(!latest||date>latest.date)latest={date,value};
 }
 return latest?{...latest,aged:now-latest.date>3*3600000,credit:license.slice(0,240)}:null;
}
async function readMarketObservation(db,input,now){
 const zone=typeof input.zone==="string"&&Object.hasOwn(MARKET_REFERENCE_ZONES,input.zone)?input.zone:null;
 if(!zone)return failure("Zone de prix inconnue.",400);
 const existing=marketReferenceCache.get(zone);
 if(existing&&now-existing.checked<5*60000)return json({ok:true,...existing});
 const pending=marketReferenceInflight.get(zone);
 if(pending)return json({ok:true,...await pending});
 if(!await budget(db,"market-observation",now,60000,8))return failure("Attends un instant avant de demander un nouveau relevé.",429);
 const load=(async()=>{
  const day=marketISO(now),start=marketISO(now-3*marketDay),cryptoBegin=marketISO(now-6*marketDay);
  const [market,coins,capital]=await Promise.all([
   marketReferenceFetch("https://api.energy-charts.info/price",{bzn:zone,start,end:day}),
   marketReferenceFetch("https://community-api.coinmetrics.io/v4/timeseries/asset-metrics",{assets:Object.keys(MARKET_REFERENCE_COINS).join(","),metrics:"PriceUSD",frequency:"1d",start_time:cryptoBegin,end_time:day,page_size:100}),
   marketReferenceFetch("https://fred.stlouisfed.org/graph/fredgraph.csv",{id:"BOGZ1LM103164115Q",cosd:String(new Date(now).getUTCFullYear()-2)+"-01-01",coed:day},"text")
  ]);
  const result={checked:now,zone,energy:marketReferenceEnergy(market,now),crypto:marketReferenceCrypto(coins,now),equity:marketReferenceEquity(capital,now),sources:MARKET_REFERENCE_SOURCE};
  if(result.energy||result.equity||result.crypto.some(c=>c.latest))marketReferenceCache.set(zone,result);
  return result;
 })();
 marketReferenceInflight.set(zone,load);
 try{return json({ok:true,...await load});}
 finally{marketReferenceInflight.delete(zone);}
}
