import {applyCampaign,setParkStatus} from "/assets/secteur-aix.mjs";
let inFlight=false,paused=false;
const refresh=document.getElementById("refresh-park");
async function update(force=false){
 if(paused&&!force||inFlight||document.hidden)return;
 inFlight=true;refresh.disabled=true;
 try{
  const r=await fetch("/api/aix-parc",{credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(6500)});
  if(r.status===401||r.status===409){paused=true;setParkStatus(r.status===401?"Ouvre ta campagne dans le jeu, puis reviens ici et clique Actualiser.":"Choisis un siège dans le jeu pour afficher ton parc.",{clear:true});return;}
  if(!r.ok)throw Error("Relevé momentanément indisponible.");
  const ok=applyCampaign(await r.json());
  if(!ok){setParkStatus("Relevé plus ancien ignoré : actualisation en attente.",{stale:true});return;}
  paused=false;
 }catch{setParkStatus("Relevé indisponible : nouvelle tentative au prochain rafraîchissement.",{stale:true});}
 finally{inFlight=false;refresh.disabled=false;}
}
refresh.addEventListener("click",()=>void update(true));
document.addEventListener("visibilitychange",()=>void update());
setInterval(()=>void update(),12000);
void update();
