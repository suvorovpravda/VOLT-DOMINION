// Read-only Chia reporting. No orders, balances, dispatch or simulated payouts are written here.
function chiaFarmReport({
 site,siteName,plotCount,targetPlots,computeProgressHours,plotHours,readyAtTick,atTick,
 job,paused,dispatch,operatingPowerKW,lifetimeKWh,lifetimeImportEUR,
 paidXCH,pendingXCH,poolXCHPerPlotDay,xchPriceCents,spotEURPerMWh,stepHours,saleFeeRate
}){
 const powerKW=dispatch?.kw??0, importPowerKW=dispatch?.boughtKW??0;
 const activePlots=powerKW>0?plotCount:0;
 const projectedXCHPerDay=activePlots*poolXCHPerPlotDay;
 const nominalXCHPerDay=plotCount*poolXCHPerPlotDay;
 const nominalEnergyPerDayKWh=operatingPowerKW*24;
 const nominalSaleEURPerDay=nominalXCHPerDay*xchPriceCents/100*(1-saleFeeRate);
 const breakEvenEURPerMWh=nominalEnergyPerDayKWh>0&&plotCount>0?nominalSaleEURPerDay*1000/nominalEnergyPerDayKWh:null;
 const hasDelivery=Number.isSafeInteger(readyAtTick)&&readyAtTick>atTick;
 const client=job?.status==="active"&&job.due>atTick;
 const remainingPlots=client?Math.max(0,job.plots-job.done):Math.max(0,targetPlots-plotCount);
 const kind=client?"client":hasDelivery?"delivery":remainingPlots?"farm":"none";
 const status=kind==="none"?"empty":hasDelivery?"waiting-delivery":paused?"paused":powerKW>0?"running":"waiting-power";
 const progressHours=client?job.progress:computeProgressHours;
 return {site,siteName,hasPower:powerKW>0,powerW:powerKW*1000,importPowerW:importPowerKW*1000,
  energyKWh:powerKW*stepHours,importEnergyKWh:importPowerKW*stepHours,
  importCostEUR:importPowerKW*stepHours*spotEURPerMWh/1000,lifetimeKWh,lifetimeImportEUR,
  plots:plotCount,activePlots,targetPlots,paidXCH,pendingXCH,projectedXCHPerDay,nominalXCHPerDay,
  projectedXCHPerKWh:powerKW>0?projectedXCHPerDay/(powerKW*24):null,
  queue:{kind,status,remainingPlots,progressHours:kind==="client"||kind==="farm"?Math.max(0,progressHours??0):null,
   plotHours,deadlineTick:client?job.due:hasDelivery?readyAtTick:null,reason:dispatch?.reason??null},
  economics:{xchPriceCents,saleFeeRate,spotEURPerMWh,nominalEnergyPerDayKWh,nominalSaleEURPerDay,breakEvenEURPerMWh}};
}
function chiaSitesReport(farmReports){
 const empty=()=>({farms:0,poweredFarms:0,powerW:0,importPowerW:0,energyKWh:0,importEnergyKWh:0,importCostEUR:0,lifetimeKWh:0,lifetimeImportEUR:0,
  plots:0,activePlots:0,targetPlots:0,paidXCH:0,pendingXCH:0,projectedXCHPerDay:0,nominalXCHPerDay:0,queuedPlots:0,waitingFarms:0});
 const additive=["powerW","importPowerW","energyKWh","importEnergyKWh","importCostEUR","lifetimeKWh","lifetimeImportEUR","plots","activePlots","targetPlots","paidXCH","pendingXCH","projectedXCHPerDay","nominalXCHPerDay"];
 const add=(group,f)=>{
  group.farms++;
  group.poweredFarms+=Number(f.hasPower);
  group.waitingFarms+=Number(f.queue.status!=="empty"&&f.queue.status!=="running");
  group.queuedPlots+=f.queue.remainingPlots;
  for(const key of additive)group[key]+=f[key];
 };
 const totals=empty(),sites=new Map();
 for(const f of farmReports){
  const group=sites.get(f.site)??{site:f.site,siteName:f.siteName,...empty()};
  sites.set(f.site,group);add(group,f);add(totals,f);
 }
 return {totals,sites:[...sites.values()].sort((a,b)=>a.site-b.site)};
}
