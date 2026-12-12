// Star topology: sector zero is the hub. Positive net flow leaves a sector.
// Inputs are MW at one instant; energy is recorded only over the step.
function transportSectorBalance(injection, requests, limits, exportRequest=0, stepHours=1/12){
 const remaining=injection.slice(), n=remaining.length;
 const served=Array.from({length:n},()=>[0,0,0]);
 for(let band=0;band<3;band++){
  const need=requests.map((r,z)=>{
   const amount=r[band], local=Math.min(amount,Math.max(0,remaining[z]),transportLoadRoom(remaining,limits,z));
   remaining[z]-=local;served[z][band]+=local;
   return amount-local;
  });
  // Negative balances already use some of the import budget. Positive balances can
  // serve other sectors only up to their own export budget.
  let transport=Math.max(0,remaining[0]+remaining.slice(1).reduce((sum,p,i)=>sum+Math.min(p,limits[i+1]),0));
  for(let z=0;z<n;z++){
   const inward=z?Math.max(0,limits[z]+Math.min(0,remaining[z])):Infinity;
   const added=Math.min(need[z],transport,inward);
   remaining[z]-=added;served[z][band]+=added;transport-=added;
  }
 }
 const center=remaining[0]+remaining.slice(1).reduce((sum,p,i)=>sum+Math.min(p,limits[i+1]),0);
 const exportedPowerMW=Math.min(exportRequest,Math.max(0,center));
 let outwardNeed=Math.max(0,exportedPowerMW-remaining[0]-remaining.slice(1).reduce((a,b)=>a+Math.min(b,0),0));
 const net=remaining.map((p,z)=>{
  if(!z)return 0;
  if(p<0)return p;
  const used=Math.min(p,limits[z],outwardNeed);outwardNeed-=used;return used;
 });
 net[0]=exportedPowerMW-net.slice(1).reduce((a,b)=>a+b,0);
 const sectors=remaining.map((p,z)=>{
  const servedPowerMW=served[z].reduce((a,b)=>a+b,0);
  const demandPowerMW=requests[z].reduce((a,b)=>a+b,0);
  const curtailedPowerMW=Math.max(0,p-net[z]);
  return {z,capacityPowerMW:z?limits[z]:null,injectionPowerMW:injection[z],demandPowerMW,servedPowerMW,
   servedByPriority:served[z],deficitPowerMW:Math.max(0,demandPowerMW-servedPowerMW),
   netExportPowerMW:net[z],curtailedPowerMW,curtailedEnergyMWh:curtailedPowerMW*stepHours,
   netExportEnergyMWh:net[z]*stepHours, remainingPowerMW:p};
 });
 return {sectors,exportedPowerMW,servedPowerMW:sectors.reduce((a,b)=>a+b.servedPowerMW,0),
  deficitPowerMW:sectors.reduce((a,b)=>a+b.deficitPowerMW,0),curtailedPowerMW:sectors.reduce((a,b)=>a+b.curtailedPowerMW,0)};
}
function transportLoadRoom(remaining, limits, z, additionalHubPowerMW=0){
 const central=remaining[0]+additionalHubPowerMW+remaining.slice(1).reduce((sum,p,i)=>sum+Math.min(p,limits[i+1]),0);
 if(!z)return Math.max(0,central);
 return Math.max(0,Math.min(remaining[z]+limits[z],central+Math.max(0,remaining[z]-limits[z])));
}
