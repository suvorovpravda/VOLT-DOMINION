// Optional real-world indications. Never feed these values into the simulation clock or orders.
const observationCache=new Map(), observationFields="temperature_2m,wind_speed_80m,wind_gusts_10m,shortwave_radiation,precipitation";
const countryCodes={France:"fr",Belgique:"be",Allemagne:"de",Espagne:"es"};
const sourceNum=x=>typeof x==="number"&&Number.isFinite(x)?x:null;
async function observationFetch(base,params){
 try{
  const u=new URL(base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));
  const r=await fetch(u,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(4800)});
  return r.ok?await r.json():null;
 }catch{return null;}
}
function sourceWeather(data,now){
 const c=data?.current;if(!c||!Number.isFinite(c.time)||c.time*1000>now+900000||now-c.time*1000>4*3600000)return null;
 return {time:c.time*1000,wind:sourceNum(c.wind_speed_80m),gust:sourceNum(c.wind_gusts_10m),solar:sourceNum(c.shortwave_radiation),rain:sourceNum(c.precipitation),interval:sourceNum(c.interval),temp:sourceNum(c.temperature_2m),elevation:sourceNum(data.elevation)};
}
function sourceSeries(times,values,now,maxAge){
 if(!Array.isArray(times)||!Array.isArray(values))return null;
 for(let i=times.length-1;i>=0;i--)if(Number.isFinite(times[i])&&times[i]*1000<=now&&now-times[i]*1000<=maxAge&&Number.isFinite(values[i]))return {value:values[i],time:times[i]*1000};
 return null;
}
async function readObservation(db,input,now){
 const h=typeof input.hub==="string"&&Object.hasOwn(regionBook,input.hub)?regionBook[input.hub]:null;
 if(!h)return failure("Lieu inconnu.",400);
 const scope=input.scope, probe=scope==="point";
 if(!["point","sector","europe"].includes(scope))return failure("Périmètre inconnu.",400);
 if(probe&&(!Number.isFinite(input.lon)||!Number.isFinite(input.lat)||input.lon< -25||input.lon>48||input.lat<33||input.lat>72))return failure("Le point est hors de l’atlas.",400);
 const xy=probe?[Math.round(input.lon*500)/500,Math.round(input.lat*500)/500]:null;
 const key=input.hub+":"+scope+(xy?":"+xy.join(","):"");
 const existing=observationCache.get(key);if(existing&&now-existing.at<9*60*1000)return json({ok:true,...existing});
 if(!await budget(db,"observatory",now,60*1000,15))return failure("Attends un instant avant un nouveau relevé.",429);
 const sites=probe?[{id:"point",geo:xy}]:scope==="sector"?h.zones.map((z,id)=>({id:String(id),geo:z.geo})):Object.entries(regionBook).map(([id,d])=>({id,geo:d.geo}));
 const lat=sites.map(s=>s.geo[1]).join(","),lon=sites.map(s=>s.geo[0]).join(",");
 const day=new Date(now).toISOString().slice(0,10), yesterday=new Date(now-86400000).toISOString().slice(0,10);
 const [met,market,grid,relief]=await Promise.all([
  observationFetch("https://api.open-meteo.com/v1/forecast",{latitude:lat,longitude:lon,current:observationFields,...(probe?{cell_selection:"nearest"}:{}),wind_speed_unit:"ms",timezone:"UTC",timeformat:"unixtime"}),
  probe?null:observationFetch("https://api.energy-charts.info/price",{bzn:h.bzn,start:yesterday,end:day}),
  probe?null:observationFetch("https://api.energy-charts.info/public_power",{country:countryCodes[h.country]??"fr",start:yesterday,end:day}),
  probe?observationFetch("https://api.open-meteo.com/v1/elevation",{latitude:lat,longitude:lon}):null
 ]);
 const weathers=Array.isArray(met)?met:met?[met]:[], weather=Object.fromEntries(sites.map((s,i)=>[s.id,sourceWeather(weathers[i],now)]));
 if(probe&&weather.point&&Number.isFinite(relief?.elevation?.[0]))weather.point.elevation=relief.elevation[0];
 const load=grid?.production_types?.find(t=>typeof t.name==="string"&&/^load$/i.test(t.name));
 const data={at:now,hub:input.hub,scope,point:xy,weather,price:sourceSeries(market?.unix_seconds,market?.price,now,3*3600000),
  load:sourceSeries(grid?.unix_seconds,load?.data,now,8*3600000),bzn:h.bzn,country:h.country};
 if(Object.values(weather).some(Boolean)||data.price||data.load){
  if(observationCache.size>=32)observationCache.delete(observationCache.keys().next().value);
  observationCache.set(key,data);
 }
 return json({ok:true,...data});
}
