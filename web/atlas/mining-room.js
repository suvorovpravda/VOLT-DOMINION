
let rackHangar=0,rackTarget=null,rackFocus=0,rackProject=0;
const rackSelected=new Set();
function rackReset(){rackHangar=0;rackTarget=null;rackFocus=0;rackProject=0;hostedBayFocus={project:0,bay:1};rackSelected.clear();}
function rackDisplay(n,d=0){return unit(n*1000,"kW",d);}
function rackTone(x){
 if(x.mw>0)return "live";
 if(x.needsWire)return "wire";
 if(x.paused)return "halt";
 return "hold";
}
function rackRate(v,k){
 if(!Number.isFinite(v))return "—";
 return v===0?"0 "+k+"/h":v<.000001?"< 0,000001 "+k+"/h":unit(v,k+"/h",6);
}
function rackProjectMenu(w){
 const items=w.fleet.map(x=>{
  const m=w.machines.find(m=>m.id===x.machine), h=w.hosts.find(h=>h.id===x.host);
  return '<article class=rack-project-choice><span class=label>'+e(x.host==="local"?"EN PROPRE":"HÉBERGÉ")+'</span><strong>Projet minage '+x.id+' · '+e(m?.label)+'</strong><small>'+e(x.siteLabel??h?.label)+' · '+e(x.state)+'</small>'+button("rack-project","Ouvrir le projet",'data-id="'+x.id+'" aria-pressed="'+(x.id===rackProject)+'"',x.id===rackProject?"primary":"ghost")+'</article>';
 }).join("");
 return '<section class=rack-project-index><h2>Projets de minage</h2><p>Chaque projet a son propre relevé. Le hangar est un lieu, pas un projet : plusieurs projets peuvent y cohabiter.</p><div class=rack-project-choices>'+items+'</div></section>';
}
function rackProjectPanel(g,w,x){
 const m=w.machines.find(m=>m.id===x.machine), h=w.hosts.find(h=>h.id===x.host), b=w.buildings.find(b=>b.id===x.building), own=x.host==="local", end=x.end!=null&&x.end<=g.t;
 const stats=[["Puissance consommée",rackDisplay(x.mw??0,1),"Appel à l’instant T, refroidissement inclus"],["Production de crypto",e(typeof mineLotRate==="function"?mineLotRate(x):rackRate(x.unitsPerHour,x.asset)),"Cadence au relevé actuel, pas un solde"],["Valeur de la production",unit(x.valuePerHour,"€/h",2),x.settle==="sell"?"Conversion automatique":"Les jetons sont conservés"],["Recettes versées",unit(x.cashPerHour,"€/h",2),"Versement en euros au rythme actuel"],["Coût direct estimé",unit(x.runningCostPerHour,"€/h",2),"Hors financement, loyer et amortissement"]];
 return '<section class=rack-project-panel><header><div class=label>POSTE DU PROJET · MINAGE</div><h2>Projet minage '+x.id+' · '+e(m?.label)+'</h2><p>'+e(x.state)+' · '+e(own?x.siteLabel??b?.place:h?.label)+' · '+x.rigs+' machines</p></header><div class=rack-project-stats>'+stats.map(([a,b,c])=>'<article><span>'+a+'</span><strong>'+b+'</strong><small>'+c+'</small></article>').join("")+'</div>'+
 '<div class=rack-project-foot><p>'+ (own?'Baie '+(x.slot??'—')+' · '+e(b?.label??"Plan du hangar indisponible")+'. Le raccordement reste manuel.':'Hébergement chez '+e(h?.label??"le prestataire")+'. Le plan du projet est schématique.')+'</p><div class=group>'+
 (typeof mineAllocationButton==="function"?mineAllocationButton(g,x):"")+(own&&!end&&!x.needsWire&&x.at<=g.t&&(x.wireAt??0)<=g.t?button("fleetPause",x.paused?"Démarrer ce lot":"Mettre ce lot en pause",'data-id="'+x.id+'"',"primary"):"")+(own&&b?button("rack-project-floor","Voir le plan du hangar",'data-id="'+x.id+'"',"ghost"):"")+'</div></div></section>';
}

let hostedBayFocus={project:0,bay:1};
// The provider operates one indivisible lot. Bays are a view of the existing
// machines, not separate assets or a fabricated technical drawing.
function rackHostedFloor(g,w,x){
 const host=w.hosts.find(h=>h.id===x.host), machine=w.machines.find(m=>m.id===x.machine);
 const cooling=w.cooling.find(c=>c.id===x.cooling)?.label??"—";
 const profile=(w.profiles??[]).find(p=>p.id===x.profile)?.label??"—";
 const qty=Math.max(0,Math.floor(x.rigs)||0), perBay=24;
 const bays=Array.from({length:Math.ceil(qty/perBay)},(_,i)=>({id:i+1,count:Math.min(perBay,qty-i*perBay)}));
 const selected=bays.find(b=>hostedBayFocus.project===x.id&&b.id===hostedBayFocus.bay)??bays[0];
 const makeCells=bays.map(b=>{
  const n=String(b.id).padStart(2,"0"), selectedNow=b.id===selected?.id, state=x.mw>0?"live":x.paused?"halt":"hold";
  return '<button class="rack-cell rack-'+state+'" type=button data-a=rack-host-bay data-id="'+b.id+'" aria-pressed="'+selectedNow+'" aria-label="Baie hébergée '+n+' : '+b.count+' machines"><span>BAIE '+n+'</span><i aria-hidden=true></i><b>'+e(machine?.label??"ASIC")+'</b><small>'+b.count+' machines</small></button>';
 }).join("");
 const s=selected?card("Inspection · baie "+String(selected.id).padStart(2,"0"),
  row("Machines représentées",selected.count+" sur "+qty)+row("État du contrat",e(x.state))+row("Refroidissement",e(cooling))+row("Profil de puissance",e(profile))+
  '<p class=meta>La télémétrie porte sur tout le lot. L’hébergeur ne fournit pas de mesure séparée par baie.</p>',"EMPLACEMENT SIMULÉ"):"";
 const canChange=x.at<=g.t&&(x.end==null||x.end>g.t);
 const controls='<div class=group>'+
 (canChange?button("fleetPause",x.paused?"Démarrer ce lot":"Mettre ce lot en pause",'data-id="'+x.id+'"',"primary")+button("fleetSettle",x.settle==="sell"?"Conserver les prochaines récompenses":"Vendre les prochaines récompenses",'data-id="'+x.id+'"',"ghost"):"")+
 '</div>';
 return '<section class="rack-room hosted-rack-room" data-hosted-room="'+x.id+'"><header class=rack-head><div><div class=label>DATACENTER / ESPACE RÉSERVÉ</div><h2>Salle des baies · Projet '+x.id+'</h2><p>'+e(host?.label??"Hébergeur")+' · '+e(x.state)+'</p></div><div class=rack-head-meter><span>PUISSANCE DU LOT</span><b>'+rackDisplay(x.mw??0,1)+' / '+rackDisplay(x.nominalMW??0,1)+'</b></div></header>'+
 '<div class=rack-layout><div class=stack><div class="rack-floor hosted-rack-floor"><div class=rack-floor-banner><span>ALLÉE DES BAIES · LOT '+x.id+'</span><strong>'+qty+' machines</strong></div><div class=rack-slots>'+makeCells+'</div><div class=rack-floor-banner><span>PLAN SCHÉMATIQUE · '+bays.length+' baie(s) représentée(s)</span><span>'+e(cooling)+'</span></div></div>'+
 card("Pilotage du lot ("+qty+" machines)",'<p>Le plan montre uniquement les machines de ce projet. Les commandes s’appliquent au lot entier.</p>'+controls,"ETAT & CONSIGNES")+'</div><section class=stack>'+s+'</section></div></section>';
}


function rackDraw(g,w){
 const selected=w.fleet.find(x=>x.id===rackProject)??w.fleet[0];
 if(selected)rackProject=selected.id;
 const index=selected?rackProjectMenu(w)+rackProjectPanel(g,w,selected):"";
 if(selected&&selected.host!=="local")return rackProjectMenu(w)+rackHostedFloor(g,w,selected)+rackProjectPanel(g,w,selected)+button("rack-config","Nouveau projet ou hangar",'data-id="0"',"primary");
 const ready=w.buildings.filter(b=>b.stage==="ready"), b=ready.find(b=>b.id===rackHangar)??ready[0];
 if(!b)return index+card("Salle des baies","<p>Le plan s’ouvre après l’aménagement d’un hangar. Repère ton site, obtiens l’accord municipal et termine les travaux.</p>"+button("rack-config","Ouvrir Devis & implantation",'data-id="0"',"primary"),"IMPLANTATION REQUISE");
 rackHangar=b.id;
 const racks=w.fleet.filter(x=>x.building===b.id&&x.host==="local"), map=new Map(racks.map(x=>[x.slot,x])), sel=racks.filter(x=>rackSelected.has(x.id)), focus=racks.find(x=>x.id===rackFocus)??sel[0]??racks[0], live=racks.reduce((n,x)=>n+x.mw,0);
 const sum=k=>sel.reduce((n,x)=>n+(x[k]??0),0), lease=b.end!==null&&b.end<=g.t;
 const machine=x=>w.machines.find(m=>m.id===x.machine), cooling=x=>w.cooling.find(m=>m.id===x.cooling)?.label??"Air";
 const compare=focus?.grid&&focus.nominalMW>0 ? (focus.breakeven-w.spot)*focus.nominalMW:null;
 const inspected=focus?card("Baie "+String(focus.slot).padStart(2,"0"),"<p class=rack-detail-state>"+e(focus.state)+"</p>"+row("Matériel",e(machine(focus)?.label)+" × "+focus.rigs)+row("Refroidissement",e(cooling(focus)))+row("Puissance actuelle / nominale",rackDisplay(focus.mw,1)+" / "+rackDisplay(focus.nominalMW,1))+row("Capacité réservée",rackDisplay(focus.reserve,1))+row("Coût électrique maximal à l’équilibre",unit(focus.breakeven,"€/MWh",2))+row("Vente au comptant du secteur",unit(w.spot,"€/MWh",2))+row("Coût d’import à l’instant T",unit(w.spotBuy,"€/MWh",2))+(compare!==null?row("Miner plutôt que revendre",unit(compare,"€/h",2)+" · à pleine charge"):"")+
  "<p class=meta>Pour une baie au réseau : au-dessus du seuil, mieux vaut ne pas acheter ce courant pour miner. La comparaison à pleine charge suppose que toute la production électrique mobilisée pourrait être vendue au comptant. La capacité disponible peut réduire ce résultat.</p><div class=group>"+
  (focus.needsWire&&focus.at<=g.t&&!lease&&(focus.end===null||focus.end>g.t)?button("fleetWire","Commander le raccordement · "+money(focus.source==="grid"?42:28),'data-id="'+focus.id+'"',"primary"):"")+button("fleetSavePlan","Enregistrer le plan",'data-id="'+focus.id+'"')+"</div>","INSPECTEUR DE BAIE"):card("Première baie","<p>Choisis un emplacement libre pour ouvrir un devis. Rien n’est commandé ni raccordé automatiquement.</p>","HANGAR VIDE");
 const labels=Array.from({length:w.roomSlots??24},(_,i)=>i+1).map(i=>{
  const x=map.get(i), k=String(i).padStart(2,"0"), base='class="rack-cell '+(x?'rack-'+rackTone(x):"rack-empty")+'"';
  if(!x)return '<button type=button '+base+' data-a=rack-config data-id="'+b.id+'" data-slot="'+i+'" '+(lease?"disabled ":"")+'aria-label="Préparer un devis pour la baie '+k+'"><span>'+k+'</span><b>+</b><small>Emplacement libre</small></button>';
  const selected=rackSelected.has(x.id);
  return '<button type=button '+base+' data-a=rack-select data-id="'+x.id+'" aria-pressed="'+selected+'" aria-label="Baie '+k+' : '+e(x.state)+'"><span>'+k+(selected?" · sélectionnée":"")+'</span><i aria-hidden=true></i><b>'+e(machine(x)?.label??"Matériel")+'</b><small>'+x.rigs+' machines · '+rackDisplay(x.mw,1)+'</small></button>';
 }).join("");
 const racksGrid='<div class=rack-floor><div class=rack-floor-banner><span>ARRIVÉE ÉLECTRIQUE / '+e(b.place)+'</span><strong>'+rackDisplay(live,1)+'</strong></div><div class=rack-slots>'+labels+'</div><div class=rack-floor-banner><span>VENTILATION · ACCÈS MAINTENANCE</span><span>'+racks.length+' / '+(w.roomSlots??24)+' emplacements</span></div></div>';
 const plans=(w.rackPlans??[]).map(x=>'<li><div><strong>Plan '+x.id+' · '+e(machine(x)?.label)+'</strong><small>'+x.rigs+' machines · '+e(cooling(x))+' · '+e(x.asset)+'</small></div><div class=group>'+button("rack-apply","Appliquer au devis",'data-id="'+x.id+'" '+(lease?"disabled":""))+button("fleetDropPlan","Retirer",'data-id="'+x.id+'"',"ghost")+'</div></li>').join("");
 const selector='<div class=group aria-label="Hangars">'+ready.map(l=>button("rack-room",e(l.label)+" nº "+l.id,'data-id="'+l.id+'" aria-pressed="'+(b.id===l.id)+'"',b.id===l.id?"primary":"ghost")).join("")+'</div>';
 const batch='<div class=rack-group><div><strong>'+sel.length+' baie(s) sélectionnée(s)</strong><small>'+rackDisplay(sum("mw"),1)+' actifs · '+rackDisplay(sum("reserve"),1)+' réservés</small></div><div class=group>'+button("rack-select-all","Tout sélectionner",racks.length?"":"disabled","ghost")+button("rack-clear","Vider la sélection",sel.length?"":"disabled","ghost")+button("rack-batch-start","Démarrer la sélection",!lease&&sel.some(x=>x.paused)?"":"disabled","primary")+button("rack-batch-stop","Mettre en pause la sélection",sel.some(x=>!x.paused)?"":"disabled")+'</div></div>';
 return index+'<section class=rack-room><header class=rack-head><div><div class=label>ATELIER DE MINAGE / INFRASTRUCTURE</div><h2>Salle des baies</h2><p>Le plan te montre où sont tes équipements. Choisis une baie pour l’inspecter et l’ajouter à ta sélection.</p></div><div class=rack-head-meter><span>CAPACITÉ RÉSERVÉE</span><b>'+rackDisplay(b.used,1)+' / '+rackDisplay(b.cap,0)+'</b></div></header>'+selector+(lease?"<p class=warn>Bail expiré : renouvelle-le dans Devis &amp; implantation.</p>":"")+
  '<div class=rack-layout><div class=stack>'+racksGrid+batch+'</div><section class=stack>'+inspected+card("Plans réutilisables",plans?'<ul class=rack-plans>'+plans+'</ul>':"<p>Inspecte une baie existante et enregistre sa configuration. Appliquer un plan prépare un devis, sans achat.</p>","BIBLIOTHÈQUE")+'</section></div></section>';
}
function rackLoad(x,b,slot){
 if(!b||b.stage!=="ready")return false;
 if(x)for(const k of ["asset","machine","rigs","term","plan","deal","settle","source","cooling","profile"])if(x[k]!=null)minePick[k]=String(x[k]);
 Object.assign(minePick,{host:"local",site:String(b.z),building:String(b.id)});
 rackTarget=slot?{building:b.id,slot}:null;mineTab="configure";mineStudy=null;return true;
}
async function rackHandle(type,a){
 const w=snapshot?.ui?.workshop;if(!w)return false;
 const b=w.buildings.find(x=>x.id===rackHangar),id=Number(a.id);
 switch(type){
  case "rack-open":case "rack-project":case "rack-project-floor":{
   const x=w.fleet.find(l=>l.id===id);if(!x)return true;
   rackProject=id;mineTab="room";rackFocus=id;hostedBayFocus={project:id,bay:1};rackSelected.clear();
   if(x.host==="local"){rackHangar=x.building;rackSelected.add(id);}
   if(snapshot)show(snapshot,true);
   const target=document.querySelector(x.host!=="local"?".hosted-rack-room":type==="rack-project-floor"?".rack-room":".rack-project-panel");
   target?.scrollIntoView({block:"start"});return true;}
  case "rack-host-bay":{
   const x=w.fleet.find(l=>l.id===rackProject);
   if(x&&x.host!=="local"&&Number.isInteger(id)&&id>=1&&id<=Math.ceil(x.rigs/24))hostedBayFocus={project:x.id,bay:id};
   if(snapshot)show(snapshot,true);
   document.querySelector('.hosted-rack-room [data-a="rack-host-bay"][data-id="'+id+'"]')?.focus({preventScroll:true});
   return true;}
  case "rack-room":rackHangar=id;rackSelected.clear();rackFocus=0;break;
  case "rack-select":if(rackSelected.has(id))rackSelected.delete(id);else rackSelected.add(id);rackFocus=id;break;
  case "rack-clear":rackSelected.clear();break;
  case "rack-select-all":for(const l of w.fleet)if(l.host==="local"&&l.building===rackHangar)rackSelected.add(l.id);break;
  case "rack-config":if(!id){rackTarget=null;mineTab="configure";mineStudy=null;break;}if(!rackLoad(null,w.buildings.find(x=>x.id===id),Number(a.slot)))return true;break;
  case "rack-apply":{const plan=w.rackPlans.find(x=>x.id===id);if(!plan||!rackLoad(plan,b,null))return true;break;}
  case "rack-batch-start":case "rack-batch-stop":{
   const ids=w.fleet.filter(x=>x.host==="local"&&x.building===rackHangar&&rackSelected.has(x.id)).map(x=>x.id);
   if(ids.length)await command({op:"action",action:{type:"fleetBatch",building:rackHangar,ids,k:type==="rack-batch-start"?"start":"stop"}});
   return true;}
  default:return false;
 }
 if(snapshot)show(snapshot,true);
 if(type==="rack-config"||type==="rack-apply")document.querySelector("#viewpanel .mine-selects select")?.focus();
 if(type==="rack-select")document.querySelector('#viewpanel .rack-cell[data-id="'+id+'"]')?.focus({preventScroll:true});
 return true;
}

