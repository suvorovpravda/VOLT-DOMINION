// Shared adapters only: real game time and balances stay in GRID/Worker.
const lot4OffshoreOp=type=>type==="offshoreApply"||type==="offshoreAdvance";
const lot4UpstreamOp=type=>type==="upstreamBuild"||type==="upstreamActivate";
const lot4InfraOp=type=>lot4OffshoreOp(type)||lot4UpstreamOp(type)||type==="privateLinkBuild";
function lot4OffshoreSupply(s,w){
 if(typeof offshoreCampaignSupply!=="function")return [];
 return offshoreCampaignSupply(s,{windAt:z=>w.loc?.[z]?.wind??w.wind});
}
function lot4OffshoreUpkeep(s,bankPost){
 if(typeof offshoreCampaignView!=="function"||s.t%12!==0||!s.offshoreProjects)return;
 for(const {project:p} of offshoreCampaignView(s).sites??[]){
  if(!p)continue;
  const cost=p.maintenanceCentsPerHour??p.quote?.maintenanceCentsPerHour??0;
  if(p.stage==="online"&&Number.isSafeInteger(cost)&&cost>0)
   bankPost(s,-cost/100000,"Éolien offshore · entretien portuaire et naval");
 }
}
function lot4UpstreamTick(s,deps){
 if(typeof UPSTREAM_CAMPAIGN!=="undefined"&&s.upstream)UPSTREAM_CAMPAIGN.tick(s,deps);
}

function lot4InfraQuote(s,q){
 if(lot4OffshoreOp(q.type))return q.type==="offshoreApply"?offshoreCampaignQuote(s,q.site,q.foundation,q.units):offshoreCampaignQuote(s,q.site);
 if(q.type==="upstreamBuild")return GRID.lot4UpstreamView(s).sites.find(x=>x.z===q.z)?.quotes.find(x=>x.formation===q.formation)??{ok:false,reason:"Aucune formation disponible dans ce secteur côtier."};
 return {ok:false,reason:"Ce geste ne nécessite pas de devis."};
}
function lot4OffshoreProjection(s,p){
 if(typeof offshoreCampaignView!=="function")return null;
 return {...offshoreCampaignView(s,{windAt:z=>p.w.loc?.[z]?.wind??p.w.wind}),power:p.offshorePower??[]};
}
