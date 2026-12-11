const money=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const program=Object.freeze({startingCash:600_000,gap:22,capacity:24,total:8_400_000,inspection:350_000,bridge:80_000,expedite:90_000});
const standard=Object.freeze({duration:45,cost:5_200_000});
const fast=Object.freeze({duration:32,cost:5_340_000});
const waiting=s=>s.phase==='review'&&(s.networkDue>s.day||s.dialogueDue>s.day)||
 ['licensing','building','inspecting'].includes(s.phase)||s.phase!=='running'&&s.bridgeUntil>s.day;
export function newTrial(){
 return {cash:program.startingCash,aid:0,day:0,phase:'offer',networkDue:0,dialogueDue:0,licenseDue:0,
  buildDue:0,buildStart:0,duration:0,incidentAt:0,remaining:0,inspectionDue:0,bridgeUntil:0,entries:[]};
}
function write(s,changes,lines){
 const n={...s,...changes};
 return {...n,cash:n.cash+lines.reduce((sum,[,amount])=>sum+amount,0),entries:[...s.entries,...lines.map(([label,delta])=>({day:n.day,label,delta}))]};
}
const record=(s,changes,label,delta=0)=>write(s,changes,[[label,delta]]);
const actions={
 file:['Déposer le dossier · 250 k€','Les études ouvrent le dossier ; elles ne donnent pas droit à une aide immédiate.',s=>s.phase==='offer'],
 network:['Lancer l’étude réseau · 7 j','Le gestionnaire vérifie si le poste peut absorber les 24 MW.',s=>s.phase==='review'&&!s.networkDue],
 dialogue:['Ouvrir la consultation locale · 14 j','La consultation peut avancer en même temps que l’étude réseau.',s=>s.phase==='review'&&!s.dialogueDue],
 license:['Demander la licence de construction · 8 j','L’instruction démarre après l’avis réseau et la fin de la consultation.',s=>s.phase==='review'&&s.networkDue>0&&s.dialogueDue>0&&s.day>=Math.max(s.networkDue,s.dialogueDue)],
 build:['Signer le chantier standard · 45 j','5,2 M€ de travaux ; il faut garder 350 k€ pour le contrôle.',s=>s.phase==='licensed'&&s.cash+4_200_000-standard.cost>=program.inspection],
 'build-fast':['Signer le chantier accéléré · 32 j','5,34 M€ de travaux. Le surcoût réduit la marge disponible en cas d’aléa.',s=>s.phase==='licensed'&&s.cash+4_200_000-fast.cost>=program.inspection],
 bridge:['Réserver 8 MW pendant 14 j · 80 k€','Réduit provisoirement le besoin à couvrir. Ce budget ne sera plus disponible pour les imprévus.',s=>['review','licensed','building','incident'].includes(s.phase)&&!s.bridgeUntil&&s.cash>=program.bridge+(['building','incident'].includes(s.phase)?program.inspection:0)],
 'accept-delay':['Attendre le fournisseur · +7 j','Pas de dépense supplémentaire ; la mise en service est repoussée.',s=>s.phase==='incident'],
 expedite:['Changer de transporteur · 90 k€','Évite les sept jours de retard sans entamer la réserve du contrôle.',s=>s.phase==='incident'&&s.cash>=program.inspection+program.expedite],
 inspect:['Commander le contrôle · 350 k€','Le contrôle indépendant dure cinq jours simulés.',s=>s.phase==='built'&&s.cash>=program.inspection],
 commission:['Activer l’autorisation d’exploiter','La centrale démarre et la dernière tranche devient payable.',s=>s.phase==='inspected'],
};
export function move(s,action){
 if(!Object.hasOwn(actions,action)||!actions[action][2](s))return s;
 switch(action){
  case 'file':return record(s,{phase:'review'},'Études et dossier',-250_000);
  case 'network':return record(s,{networkDue:s.day+7},'Étude réseau lancée');
  case 'dialogue':return record(s,{dialogueDue:s.day+14},'Consultation ouverte');
  case 'license':return record(s,{phase:'licensing',licenseDue:s.day+8},'Demande de licence en instruction');
  case 'build':case 'build-fast':{
   const plan=action==='build'?standard:fast;
   return write(s,{phase:'building',buildStart:s.day,buildDue:s.day+plan.duration,
    duration:plan.duration,incidentAt:s.day+Math.ceil(plan.duration/2),aid:s.aid+4_200_000},
    [['Tranche 2 · Contrat de chantier',4_200_000],['Engagement de chantier',-plan.cost]]);
  }
  case 'bridge':return record(s,{bridgeUntil:s.day+14},'Réserve provisoire de 8 MW, 14 j',-program.bridge);
  case 'accept-delay':return record(s,{phase:'building',buildDue:s.day+s.remaining+7,duration:s.duration+7},'Fournisseur maintenu · +7 j');
  case 'expedite':return record(s,{phase:'building',buildDue:s.day+s.remaining},'Transporteur remplacé',-program.expedite);
  case 'inspect':return record(s,{phase:'inspecting',inspectionDue:s.day+5},'Contrôle indépendant lancé',-program.inspection);
  case 'commission':return record(s,{phase:'running',aid:s.aid+3_000_000},'Tranche 3 · Mise en service',3_000_000);
 }
 return s;
}
export function advanceTrial(state,days=1){
 if(!Number.isSafeInteger(days)||days<0)return state;
 let s=state;
 for(let i=0;i<days&&waiting(s);i++){
  const day=s.day+1;
  s={...s,day};
  if(s.networkDue===day)s=record(s,{},'Avis réseau favorable');
  if(s.dialogueDue===day)s=record(s,{},'Consultation achevée');
  if(s.bridgeUntil===day)s=record(s,{},'Fin de la réserve provisoire');
  if(s.phase==='licensing'&&s.licenseDue===day)s=record(s,{phase:'licensed',aid:s.aid+1_200_000},'Tranche 1 · Licence de construction délivrée',1_200_000);
  if(s.phase==='building'&&s.incidentAt===day)s=record(s,{phase:'incident',remaining:s.buildDue-day},'Alerte chantier · retard fournisseur');
  if(s.phase==='building'&&s.buildDue===day)s=record(s,{phase:'built'},'Chantier livré');
  if(s.phase==='inspecting'&&s.inspectionDue===day)s=record(s,{phase:'inspected'},'Contrôle accepté');
 }
 return s;
}
const dayMs=10_000;
export function clockStep(state,carry,elapsed,speed){
 if(![1,4,8].includes(speed)||!waiting(state))return {state,carry};
 const time=carry+Math.max(0,elapsed)*speed;
 const next=advanceTrial(state,Math.floor(time/dayMs));
 return {state:next,carry:waiting(next)?time%dayMs:0};
}
const stages={
 offer:['Dossier de continuité',['file']],
 review:['Instruction de l’État',['network','dialogue','license','bridge']],
 licensing:['Autorité : décision en attente',[]],
 licensed:['Choisir la cadence du chantier',['build','build-fast','bridge']],
 building:['Chantier en cours',['bridge']],
 incident:['Aléa chantier : livraison menacée',['accept-delay','expedite','bridge']],
 built:['Chantier livré',['inspect']],
 inspecting:['Contrôle indépendant en cours',[]],
 inspected:['Contrôle accepté',['commission']],
 running:['Centrale mise en service',[]],
};
export function view(s){
 const [title,actions]=stages[s.phase];
 const mw=s.phase==='running'?program.capacity:0;
 const bridge=s.phase!=='running'&&s.bridgeUntil>s.day?8:0;
 return {title,actions,mw,bridge,uncovered:Math.max(0,program.gap-mw-bridge),total:program.total};
}
const root=globalThis.document?.getElementById('nuclear-trial');
if(root){
 const storageKey='volt-nuclear-trial-v2';
 function restore(){
  try{
   const x=JSON.parse(sessionStorage.getItem(storageKey));
   if(x&&Object.hasOwn(stages,x.phase)&&Array.isArray(x.entries)&&Number.isSafeInteger(x.day))return x;
  }catch{}
  return newTrial();
 }
 let s=restore(),speed=0,carry=0,last=performance.now();
 root.innerHTML=`
 <section class="panel clock"><div><h2>Horloge d’essai</h2><p id="trial-clock-info"></p><small>À ×1, un jour de jeu prend 10 secondes. Le scénario se met en pause si tu quittes cet onglet.</small></div>
 <div class="actions" aria-label="Vitesse d’essai">${[[0,'Pause'],[1,'×1'],[4,'×4'],[8,'×8']].map(([n,label])=>'<button class="secondary" type="button" data-speed="'+n+'">'+label+'</button>').join('')}</div></section>
 <section class="metrics" id="trial-metrics" aria-label="Indicateurs de scénario"></section>
 <section class="panel"><div class="eyebrow">PROGRAMME ÉTAT VD-N24</div><h2 id="trial-title" tabindex="-1"></h2><div id="trial-detail"></div><div class="actions" id="trial-actions"></div></section>
 <section class="panel"><h3>Journal des décisions et des flux</h3><div id="trial-journal"></div><button class="secondary" type="button" data-choice="reset">Recommencer l’essai</button></section>`;
 const el=id=>root.querySelector('#trial-'+id);
 function persist(){try{sessionStorage.setItem(storageKey,JSON.stringify(s));}catch{}}
 function render(){
  const v=view(s);
  el('clock-info').textContent='J+'+s.day+' · '+(!speed?'En pause':waiting(s)?'En cours · ×'+speed:'En attente d’une décision');
  root.querySelectorAll('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.speed)===speed)));
  el('metrics').innerHTML=`
   <div><small>Caisse d’essai</small><strong>${money.format(s.cash)}</strong></div>
   <div><small>Aide versée / enveloppe</small><strong>${money.format(s.aid)} / ${money.format(v.total)}</strong></div>
   <div><small>Production pilote</small><strong>${v.mw} MW</strong></div>
   <div><small>Besoin restant à couvrir</small><strong>${v.uncovered} MW</strong></div>`;
  if(el('title').textContent!==v.title)el('title').textContent=v.title;
  const status=due=>!due?'à lancer':due<=s.day?'terminée':'reste '+(due-s.day)+' j';
  const lines=[];
  if(s.phase==='review')lines.push('Étude réseau : '+status(s.networkDue)+' · Consultation : '+status(s.dialogueDue)+'.');
  if(s.phase==='licensing')lines.push('Décision dans '+(s.licenseDue-s.day)+' j. La première tranche n’est pas encore versée.');
  if(s.phase==='building'){
   const left=s.buildDue-s.day,done=Math.max(0,Math.round(100*(s.duration-left)/s.duration));
   lines.push('Travaux : '+done+' % · '+left+' j avant livraison.');
  }
  if(s.phase==='incident')lines.push('Un équipement arrivera avec sept jours de retard. Le chantier attend ton arbitrage.');
  if(s.phase==='inspecting')lines.push('Rapport attendu dans '+(s.inspectionDue-s.day)+' j. La centrale ne peut pas encore démarrer.');
  if(v.bridge)lines.push('Réserve provisoire de 8 MW : '+(s.bridgeUntil-s.day)+' j restants.');
  if(s.phase==='running')lines.push('Objectif atteint : 22 MW couverts. Les 2 MW de marge ne sont pas une recette de vente.');
  el('detail').textContent=lines.join(' ');
  const actionMarkup=v.actions.map(key=>{
   const [label,detail,can]=actions[key];
   if(key==='bridge'&&s.bridgeUntil||key==='network'&&s.networkDue||key==='dialogue'&&s.dialogueDue)return '';
   const blocked=!can(s);
   return '<div><button type="button" data-choice="'+key+'"'+(blocked?' disabled':'')+'>'+label+'</button><small>'+detail+'</small></div>';
  }).join('');
  if(el('actions').dataset.markup!==actionMarkup){el('actions').innerHTML=actionMarkup;el('actions').dataset.markup=actionMarkup;}
  const journal=s.entries.length?'<ol reversed>'+[...s.entries].reverse().map(e=>
   '<li><span>J+'+e.day+' · '+e.label+'</span><strong>'+(e.delta>0?'+':'')+(e.delta?money.format(e.delta):'Sans mouvement')+'</strong></li>').join('')+'</ol>':
   '<p>Aucun engagement. Les 8,4 M€ ne sont pas versés au départ.</p>';
  if(el('journal').dataset.markup!==journal){el('journal').innerHTML=journal;el('journal').dataset.markup=journal;}
 }
 function tick(){
  const now=performance.now(),elapsed=Math.min(1000,now-last);last=now;
  const next=clockStep(s,carry,elapsed,speed);
  carry=next.carry;
  if(next.state!==s){s=next.state;persist();render();}
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){speed=0;last=performance.now();persist();render();}
 });
 root.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button||button.disabled)return;
  if(button.dataset.speed!==undefined){tick();speed=Number(button.dataset.speed);last=performance.now();render();return;}
  if(button.dataset.choice==='reset'){
   s=newTrial();speed=0;carry=0;last=performance.now();persist();render();el('title').focus();return;
  }
  const action=button.dataset.choice;
  const next=move(s,action);
  if(next!==s){
   const start=s.phase==='offer';s=next;
   if(start&&!speed){speed=1;last=performance.now();}
   persist();render();el('title').focus();
  }
 });
 setInterval(tick,200);
 render();
}
