// A compressed stress scenario, not a historical price series. Gas inputs use
// the thermal MWh convention of the simple gas turbine reference (41%).
const ENERGY_CRISIS=(()=>{
 const hours=28*24, profiles={moderate:.65,reference:1,severe:1.25};
 const stages=[[0,.08],[48,.34],[168,1],[264,.86],[336,.58],[504,.24],[hours,0]];
 const value=(profile,tick)=>{
  if(!Number.isSafeInteger(tick))return 0;
  const h=tick/12;
  if(h<0||h>=hours||!Object.hasOwn(profiles,profile))return 0;
  const i=stages.findIndex(([at])=>at>h), [a,x]=stages[i-1], [b,y]=stages[i];
  return profiles[profile]*(x+(y-x)*(h-a)/(b-a));
 };
 function curve(event,t){
  const f=value(event?.profile,t-event?.startTick);
  const gasDeltaEURPerMWhThermal=180*f, thermalDeltaEURPerMWh=gasDeltaEURPerMWhThermal/.41;
  return {active:f>0,phase:!f?"Hors choc":t-event.startTick<168*12?"Montée":t-event.startTick<264*12?"Pic":"Reflux",
   gasDeltaEURPerMWhThermal,thermalDeltaEURPerMWh,spotPremiumEURPerMWh:thermalDeltaEURPerMWh*.82,
   capacityDerate:Math.min(.35,.24*f),endsAtTick:f?event.startTick+hours*12:null};
 }
 const choices=["sleep","storage","market"], reserveTargets=["battery","fuel","private"];
 function activePolicy(s){
  const q=s.crisisPolicy;
  return choices.includes(q?.k)&&s.t<q.until&&s.t>=q.at?q.k:null;
 }
 const policy=(s,k,target)=>{
  if(k==="sleep")return {...s,mining:{...s.mining,mode:"off",
   fleet:s.mining.fleet.map(x=>x.host==="local"?{...x,paused:true}:x),
   chia:s.mining.chia?{...s.mining.chia,paused:true}:null,chiaAdditional:s.mining.chiaAdditional?.map(x=>({...x,paused:true}))}};
  if(k==="storage"&&target==="fuel")return {...s,plants:s.plants.map(a=>a.fuelChain&&["gas","oil"].includes(a.k)?{...a,on:true}:a)};
  if(k==="storage"&&target==="private")return {...s,fuelInfrastructure:(s.fuelInfrastructure??[]).map(a=>a.key==="group"&&
   (s.privateLinks??[]).some(l=>l.sourceKey==="group:"+a.id&&l.readyAt<=s.t)?{...a,on:true}:a)};
  if(k==="storage")return {...s,storageArbitrage:true,batteryModes:Object.fromEntries(s.plants.filter(a=>a.k==="battery").map(x=>[x.id,"discharge"]))};
  if(k==="market")return {...s,marketOn:true};
  return s;
 };
 const worseService=(before,after)=>before.some((r,z)=>r.servedByPriority.some((x,i)=>after[z].servedByPriority[i]<x-1e-7));
 function token(k,t,baseline,alternative){
  // Compare-and-swap at the Worker; this checksum is not an authentication token.
  const payload=JSON.stringify([baseline,alternative]);let checksum=2166136261;
  for(let i=0;i<payload.length;i++)checksum=Math.imul(checksum^payload.charCodeAt(i),16777619);
  return "ec1:"+k+":"+t+":"+(checksum>>>0).toString(16).padStart(8,"0");
 }
 const cents=eur=>Math.round(eur*100);
 return {profiles,choices,reserveTargets,curve,activePolicy,policy,worseService,token,cents,policyTicks:12};
})();
