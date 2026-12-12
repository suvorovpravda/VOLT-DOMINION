// Star topology: sector zero is the hub. Positive net flow leaves a sector.
// Inputs are MW at one instant; energy is recorded only over the step.
function transportSectorBalance(injection, requests, limits, exportRequest=0, stepHours=1/12, ratios=null){
 if(ratios)return transportLossyBalance(injection,requests,limits,exportRequest,stepHours,ratios);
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
function transportLoadRoom(remaining, limits, z, additionalHubPowerMW=0, ratios=null){
 if(ratios){
  const total=transportHubBalance(remaining,limits,ratios)+additionalHubPowerMW;
  if(!z)return Math.max(0,total);
  const r=ratios[z], p=remaining[z], other=total-transportHubEquivalent(p,limits[z],r);
  const floor=other>=0?-Math.min(other,limits[z])*r:-other/r;
  return Math.max(0,p-floor);
 }
 const central=remaining[0]+additionalHubPowerMW+remaining.slice(1).reduce((sum,p,i)=>sum+Math.min(p,limits[i+1]),0);
 if(!z)return Math.max(0,central);
 return Math.max(0,Math.min(remaining[z]+limits[z],central+Math.max(0,remaining[z]-limits[z])));
}

// A lossy radial feeder is settled at both ends. Its rating is on the
// sending end; the receiving-end MW are never counted as saleable losses.
function transportHubEquivalent(p,limit,r){return p<0?p/r:Math.min(p,limit)*r;}
function transportHubBalance(p,limits,ratios){
 return p.reduce((a,v,z)=>a+(z?transportHubEquivalent(v,limits[z],ratios[z]):v),0);
}
function transportLossyBalance(injection,requests,limits,exportRequest,stepHours,ratios){
 const left=injection.slice(),served=left.map(()=>[0,0,0]);
 for(let band=0;band<3;band++){
  const need=requests.map((r,z)=>{
   const use=Math.min(r[band],Math.max(0,left[z]),transportLoadRoom(left,limits,z,0,ratios));
   left[z]-=use;served[z][band]+=use;return r[band]-use;
  });
  for(let z=0;z<left.length;z++){
   const use=Math.min(need[z],transportLoadRoom(left,limits,z,0,ratios));
   left[z]-=use;served[z][band]+=use;
  }
 }
 const exportedPowerMW=Math.min(exportRequest,Math.max(0,transportHubBalance(left,limits,ratios)));
 let needed=Math.max(0,exportedPowerMW-left[0]-left.slice(1).reduce((a,p,i)=>a+Math.min(p,0)/ratios[i+1],0));
 let hubNet=exportedPowerMW;
 const sectors=left.map((p,z)=>{
  let sent=0,got=0,net=0;
  if(z){const r=ratios[z];
   if(p<0){got=-p;sent=got/r;net=-got;hubNet+=sent;}
   else{sent=Math.min(p,limits[z],needed/r);got=sent*r;net=sent;needed=Math.max(0,needed-got);hubNet-=got;}
  }
  const loss=Math.max(0,sent-got),demandPowerMW=requests[z].reduce((a,b)=>a+b,0),servedPowerMW=served[z].reduce((a,b)=>a+b,0);
  return {z,capacityPowerMW:z?limits[z]:null,injectionPowerMW:injection[z],demandPowerMW,servedPowerMW,
   servedByPriority:served[z],deficitPowerMW:Math.max(0,demandPowerMW-servedPowerMW),
   netExportPowerMW:net,curtailedPowerMW:Math.max(0,p-net),remainingPowerMW:p,
   lineSentPowerMW:sent,lineReceivedPowerMW:got,lineLossPowerMW:loss,lineLossEnergyMWh:loss*stepHours};
 });
 sectors[0].netExportPowerMW=hubNet;
 sectors[0].curtailedPowerMW=Math.max(0,left[0]-hubNet);
 for(const x of sectors){x.netExportEnergyMWh=x.netExportPowerMW*stepHours;x.curtailedEnergyMWh=x.curtailedPowerMW*stepHours;}
 const sum=key=>sectors.reduce((a,x)=>a+x[key],0);
 return {sectors,exportedPowerMW,servedPowerMW:sum("servedPowerMW"),deficitPowerMW:sum("deficitPowerMW"),
  curtailedPowerMW:sum("curtailedPowerMW"),lineLossPowerMW:sum("lineLossPowerMW")};
}
