const lineDesign={hq:null,z:null,voltage:null,points:[],quote:null,key:"",approval:"",busy:false,options:[],upgradeTargets:[]};
const LINE_RANGE={standard:100,high:200}, LINE_W=640, LINE_H=360, LINE_PAD=52;
const geoPoint=s=>Array.isArray(s?.geo)&&s.geo.length===2&&s.geo.every(Number.isFinite)?{lon:s.geo[0],lat:s.geo[1]}:null;
function lineRoute(){return {z:lineDesign.z,voltage:lineDesign.voltage,points:lineDesign.points.map(p=>({...p}))};}
function lineKey(){return JSON.stringify(lineRoute());}
function lineClearQuote(){lineDesign.quote=null;lineDesign.key="";lineDesign.approval="";lineDesign.order=null;}
function lineDraw(){if(tab==="connections"&&snapshot)show(snapshot,true);}
function lineKm(a,b){
 const toRad=Math.PI/180, s=x=>Math.sin(x*.5*toRad);
 const v=s(b.lat-a.lat)**2+Math.cos(a.lat*toRad)*Math.cos(b.lat*toRad)*s(b.lon-a.lon)**2;
 return 12742*Math.asin(Math.sqrt(Math.min(1,Math.max(0,v))));
}
function lineProjection(points){
 const xs=points.map(x=>x.lon),ys=points.map(x=>x.lat),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 const cos=Math.max(.25,Math.cos(cy*Math.PI/180)), w=Math.max(1.1,(Math.max(...xs)-Math.min(...xs))*cos),h=Math.max(.65,Math.max(...ys)-Math.min(...ys));
 const scale=Math.min((LINE_W-LINE_PAD*2)/w,(LINE_H-LINE_PAD*2)/h);
 const f=p=>({x:LINE_W/2+(p.lon-cx)*cos*scale,y:LINE_H/2-(p.lat-cy)*scale});
 f.inverse=(x,y)=>({lon:cx+(x-LINE_W/2)/(cos*scale),lat:cy-(y-LINE_H/2)/scale});
 f.meta={cx,cy,cos,scale};
 return f;
}
function lineSetPoint(p){
 if(lineDesign.z===null||!lineDesign.voltage||lineDesign.busy||lineDesign.points.length>=6)return toast("Choisis un secteur puis place six postes intermédiaires au maximum.");
 if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>85||Math.abs(p.lon)>180)return toast("Coordonnées invalides.");
 const rounded={lat:Number(p.lat.toFixed(5)),lon:Number(p.lon.toFixed(5))};
 if(lineDesign.points.some(q=>lineKm(q,rounded)<.2))return toast("Un poste existe déjà à cet emplacement.");
 lineDesign.points.push(rounded);lineClearQuote();lineDraw();
}
let lineDossierTarget=null,lineDossierJump=false,lineReceiptMemory=null,lineReceiptNote="",lineReceipt=null;
function lineDossierOpen(z,at,fromBank=false){
 if(!Number.isSafeInteger(z)||z<1||!Number.isSafeInteger(at)||at<0)return;
 if(fromBank){
  const dialog=document.getElementById("modal");if(tab!=="market"||!dialog?.open)return;
  dialog.close();
 }
 lineDossierTarget={z,at,fromBank};lineDossierJump=true;workspaceGoto("connections");
}
function lineDossierFocus(){
 if(!lineDossierJump||tab!=="connections"||snapshot?.view!=="connections")return;
 const panel=document.getElementById("line-dossier");
 if(!panel)return;
 lineDossierJump=false;panel.scrollIntoView({block:"start"});panel.focus({preventScroll:true});
}
function lineDossierPanel(g,u){
 const target=lineDossierTarget;if(!target)return "";
 const s=(u.sectors??[]).find(x=>x.z===target.z);
 const route=(u.routes??[]).find(x=>x.z===target.z&&x.at===target.at);
 const order=(u.lineOrders??[]).find(x=>x.family==="line"&&x.z===target.z&&x.at===target.at&&x.status==="completed");
 const state=s?.at===target.at&&s.at>g.t?"Chantier en cours":route?.linked?"En service":"État détaillé non disponible";
 return `<section class=card id="line-dossier" tabindex="-1" aria-labelledby="line-dossier-title"><p class=label>DOSSIER DE RACCORDEMENT</p><h2 id="line-dossier-title">Liaison · ${e(s?.name??"Secteur "+target.z)}</h2>
 ${row("État",e(state))}${row("Réception prévue",e(caseMoment(target.at)))}
 ${route?row("Tension",route.voltage==="high"?"Haute tension":"Standard")+row("Longueur",unit(route.distanceKm,"km",2))+row("Capacité",unit(route.capacityMW,"MW",1)):""}
 ${order?row("Débit enregistré",money(order.cost))+row("Reçu",e(order.id)):'<p class=meta>Aucun reçu associé à ce chantier historique.</p>'}
 ${button("line-close-dossier",target.fromBank?"Revenir au relevé bancaire":"Fermer le dossier","","ghost")}</section>`;
}
function linePending(){
 try{return localStorage.getItem("vd.line.pending")??lineReceiptMemory;}catch{return lineReceiptMemory;}
}
function lineRemember(id){
 lineReceiptMemory=id;try{if(id)localStorage.setItem("vd.line.pending",id);else localStorage.removeItem("vd.line.pending");}catch{}
}
function lineReceiptPanel(g){
 const pending=linePending(),q=lineReceipt,asset=["cable","turnkey"].includes(q?.family);
 if(!pending&&!q&&!lineReceiptNote)return "";
 const labels={issued:"Devis non payé",completed:"Chantier commandé",refused:"Commande refusée",expired:"Devis expiré"};
 return `<section aria-label="Suivi du paiement réseau" id="line-receipt-panel" tabindex="-1" class=card><h3>Suivi du paiement réseau</h3>
 ${lineReceiptNote?'<p role=status>'+e(lineReceiptNote)+'</p>':""}
 ${q?.id?row("Reçu",e(q.id))+row(asset?"Installation":"Destination",e(q.model)+(asset?" · nº "+q.assetId:""))+row("État du reçu",e(labels[q.status]??"À vérifier"))+row(q.status==="completed"?"Débit enregistré":"Montant du devis",money(q.cost)):""}
 ${q?.status==="completed"&&asset?row("Fin des essais",e(caseMoment(q.at))):""}
 ${q?.status==="completed"&&q.family==="turnkey"&&q.sectorAt!=null?row("Liaison du secteur",e(caseMoment(q.sectorAt))):""}
 ${pending?button("line-receipt-status","Vérifier le même reçu",`data-id="${e(pending)}"`,"primary"):""}
 ${pending&&q?.id===pending&&q.status==="issued"?button("line-receipt-retry","Confirmer le même devis","","ghost"):""}
 ${q?.status==="completed"&&q.family==="line"?button("line-dossier-open","Ouvrir le dossier du chantier",`data-z="${q.z}" data-at="${q.at}"`,"ghost"):""}</section>`;
}
async function lineReview(){
 if(lineDesign.busy||linePending())return;
 const route=lineRoute(),key=lineKey(),q=lineDesign.key===key?lineDesign.quote:null;
 if(!q?.valid||!Number.isFinite(q.cost)||snapshot?.game.cash<q.cost)return;
 lineDesign.busy=true;lineReceiptNote="";
 try{
  const x=await api("/api/play",{op:"lineIssue",view:"connections",route,expectedCost:q.cost});
  if(lineKey()!==key||tab!=="connections")return;
  const draft=x.order;
  if(draft?.status==="issued"&&draft.cost===q.cost){lineDesign.approval=key;lineDesign.order=draft;lineReceipt=null;}
  else toast(draft?.message??x.error??"Le devis doit être recalculé. Aucun débit.");
 }catch{toast("Référence du devis indisponible. Aucun débit.");}
 finally{lineDesign.busy=false;lineDraw();}
}
async function lineConfirmOrder(id){
 if(lineDesign.busy||!/^ln-[a-f0-9]{32}$/.test(id??"")||linePending()&&linePending()!==id)return;
 lineRemember(id);lineReceipt=null;lineDesign.approval="";lineDesign.busy=true;lineReceiptNote="Confirmation en cours.";lineDraw();
 try{
  const x=await api("/api/play",{op:"lineConfirm",view:"connections",id});
  await lineReceiveStatus(x.order,id);
 }catch{lineReceiptNote="Statut inconnu. Vérifie le même reçu avant tout nouvel engagement.";}
 finally{lineDesign.busy=false;lineDraw();}
}
async function lineReceiveStatus(q,id){
 if(q?.id!==id||!["issued","completed","refused","expired"].includes(q.status)){
  lineReceiptNote="Statut inconnu. Vérifie le même reçu avant tout nouvel engagement.";return;
 }
 lineReceipt=q;
 lineReceiptNote=q.status==="issued"?"Le serveur confirme que ce devis n’a pas été payé.":q.message??"";
 if(q.status!=="issued"&&linePending()===id)lineRemember(null);
 if(q.status==="completed"&&tab==="connections"){lineDesign.points=[];lineClearQuote();await read(true);}
}
async function lineStatus(id){
 if(lineDesign.busy)return;lineDesign.busy=true;
 try{const x=await api("/api/line/status",{id});await lineReceiveStatus(x.order,id);}
 catch{lineReceiptNote="Statut inconnu. Vérifie le même reçu avant tout nouvel engagement.";}
 finally{lineDesign.busy=false;lineDraw();const panel=document.getElementById("line-receipt-panel");panel?.scrollIntoView({block:"start"});panel?.focus({preventScroll:true});}
}
function linePlanner(g,u){
 const sectors=u.sectors??[], first=sectors.find(s=>s.z===0), start=geoPoint(first), options=sectors.filter(s=>s.z!==0&&s.owned&&(!s.linked||!["high","hvdc"].includes(s.voltage))&&!(s.at>g.t)&&geoPoint(s));
 if(lineDesign.hq!==g.hq){lineDesign.hq=g.hq;lineDesign.z=null;lineDesign.points=[];lineDesign.voltage=null;lineClearQuote();}
 lineDesign.options=options.map(s=>s.z);lineDesign.upgradeTargets=options.filter(s=>s.linked).map(s=>s.z);
 if(lineDesign.z!==null&&!lineDesign.options.includes(lineDesign.z)){lineDesign.z=null;lineDesign.voltage=null;lineDesign.points=[];lineClearQuote();}
 const destination=options.find(s=>s.z===lineDesign.z), end=geoPoint(destination), request=lineRoute(), upgrade=!!destination?.linked;
 const quote=lineDesign.key===lineKey()?lineDesign.quote:null;
 const limit=quote?.maxLegKm??quote?.limit??LINE_RANGE[request.voltage];
 const chain=start&&end&&request.voltage?[start,...request.points,end]:[];
 const dots=sectors.filter(s=>geoPoint(s));
 const bounds=dots.map(geoPoint), project=bounds.length?lineProjection(bounds):null;
 const marks=project?dots.map(s=>{const {x,y}=project(geoPoint(s)),selected=s.z===first?.z||s.z===destination?.z;return `<g class="line-map-place ${selected?"selected":""}" transform="translate(${x} ${y})"><title>${e(s.name)}</title><circle r="${selected?7:5}"/><text y="-13" text-anchor="middle">${e(s.name)}</text></g>`;}).join(""):"";
 const stations=project?request.points.map((p,i)=>{const {x,y}=project(p);return `<g class=line-map-sub transform="translate(${x} ${y})"><title>Poste ${i+1}</title><rect x="-6" y="-6" width="12" height="12" rx="2"/><text y="-11" text-anchor="middle">P${i+1}</text></g>`;}).join(""):"";
 const legs=chain.slice(1).map((b,i)=>{
  const a=chain[i], authoritative=(quote?.legs??quote?.segments)?.[i], km=authoritative?.km??authoritative?.distance??lineKm(a,b), valid=authoritative?.valid??km<=limit;
  const points=[project(a),project(b)];
  return {points,km,valid,reason:authoritative?.reason};
 });
 const lines=legs.map(x=>`<line class="${x.valid?"":"too-far"}" x1="${x.points[0].x}" y1="${x.points[0].y}" x2="${x.points[1].x}" y2="${x.points[1].y}"/>`).join("");
 const totals=legs.reduce((sum,x)=>sum+x.km,0), total=quote?.distanceKm??quote?.distance??totals;
 const waypoints=request.points.map((p,i)=>`<li><span><strong>Poste ${i+1}</strong> · ${unit(p.lat,"° N",4)} / ${unit(p.lon,"° (lon.)",4)}</span><div class=group>
 ${i>0?button("line-order","↑",`data-id="${i}" data-k="up" aria-label="Monter le poste ${i+1}"`,"ghost"):""}
 ${i+1<request.points.length?button("line-order","↓",`data-id="${i}" data-k="down" aria-label="Descendre le poste ${i+1}"`,"ghost"):""}
 ${button("line-remove","Retirer",`data-id="${i}"`,"ghost")}</div></li>`).join("");
 const detail=legs.map((x,i)=>`<li><span>Tronçon ${i+1}</span><strong>${unit(x.km,"km",1)}</strong><span class="${x.valid?"":"line-oob"}">${e(x.reason|| (x.valid?"Dans la limite":"Hors limite"))}</span></li>`).join("");
 const existing=(u.routes??[]).map(r=>{
  const sector=sectors.find(s=>s.z===r.z),name=sector?.name??"Secteur "+r.z, distance=r.distanceKm??r.distance;
  const progress=r.upgrade&&!r.linked?"Renforcement haute tension en cours · "+remain(r.at,g.t)+" restantes":r.at>g.t?remain(r.at,g.t)+" restantes":"Liaison en service";
  return `<li><strong>${e(name)}</strong><span>${e(r.voltage==="hvdc"?"HVDC":r.voltage==="high"?"Haute tension":"Standard")}${Number.isFinite(distance)?" · "+unit(distance,"km",1):""}${Number.isFinite(r.capacityMW)?" · "+unit(r.capacityMW,"MW",1):""}</span><span>${e(progress)}</span></li>`;
 }).join("");
 const timeline=existing?`<h3>Projets de liaison enregistrés</h3><ul class=line-routes>${existing}</ul>`:"";
 const panel=(body)=>'<section id="line-planner" tabindex="-1">'+card("Planificateur de lignes",voltModelAction("grid","Voir un poste et ses pylônes en 3D")+body,"TRACÉ MANUEL · RÉSEAU INTERSECTORIEL")+'</section>';
 const atlas=button("view","Ouvrir l’Atlas",'data-v="map"',"ghost");
 if(!start||!options.length){
  const pending=sectors.some(s=>s.z!==0&&s.owned&&s.at>g.t);
  const missing=sectors.some(s=>s.z!==0&&s.owned&&!s.linked&&!(s.at>g.t)&&!geoPoint(s));
  const why=!start?"Le point de départ du réseau est indisponible.":missing?"Les coordonnées d’un secteur concédé sont indisponibles.":pending?"Un chantier en cours couvre déjà chaque secteur disponible pour un raccordement ou un renforcement.":"Aucun secteur concédé n’attend un raccordement ou un renforcement. Choisis un autre secteur dans l’Atlas pour ouvrir un nouveau tracé.";
  return panel(`<p>${why}</p>${atlas}${timeline}`);
 }
 const invalid=quote&&(quote.valid===false||!Number.isFinite(quote.cost));
 const canBuild=quote&&quote.valid===true&&Number.isFinite(quote.cost)&&g.cash>=quote.cost&&!linePending();
 const approval=canBuild&&lineDesign.approval===lineKey();
 const step=approval?5:quote?4:request.voltage?3:end?2:1;
 const budget=quote?`<div class=line-quote role=status>
 ${invalid?`<p class=line-oob>${e(quote.reason??"Le tracé n’est pas constructible.")}</p>`:`<h3>${quote.upgrade?"Devis de renforcement haute tension":"Devis du tracé"}</h3>${quote.upgrade&&Number.isFinite(quote.previousCapacityMW)?row("Capacité maintenue pendant les travaux",unit(quote.previousCapacityMW,"MW",1)):""}${row("Ligne",money(quote.lineCost??quote.cost))}${row("Postes intermédiaires",money(quote.stationCost??0))}${row("Total",money(quote.cost))}${(quote.ticks??quote.duration)>0?row("Délai estimé",remain(g.t+(quote.ticks??quote.duration),g.t)):""}${Number.isFinite(quote.capacityMW)?row(quote.upgrade?"Nouvelle capacité après livraison":"Capacité indicative",unit(quote.capacityMW,"MW",1)):""}${g.cash<quote.cost?"<p class=line-oob>Trésorerie insuffisante pour engager le chantier.</p>":""}`}
 </div>`:"<p class=meta>Le kilométrage avant devis est indicatif. Le serveur vérifie le tracé et calcule les frais.</p>";
 return panel(`<ol class=line-steps aria-label="Étapes du raccordement">${["Destination","Type de ligne","Tracé et postes","Devis","Commande"].map((label,i)=>`<li ${i+1===step?'aria-current="step"':""}><b>${i+1}</b> ${label}</li>`).join("")}</ol><p>Départ : ${e(first.name)}. Choisis une destination puis place les postes intermédiaires dans l’ordre du tracé. La limite s’applique à <strong>chaque tronçon</strong>, pas à la distance totale.</p>
 <div class=line-controls><div><span class=label>1 · Destination</span><div class=group>${options.map(s=>button("line-target",e(s.name+(s.linked?" · à renforcer":"")),`data-z="${s.z}" aria-pressed="${s.z===request.z}"`,s.z===request.z?"primary":"ghost")).join("")}</div></div>
 ${upgrade?`<div class=line-upgrade><strong>Renforcer la liaison</strong><p>La ligne standard reste en service${Number.isFinite(destination.mw)?" à "+unit(destination.mw,"MW",1):""}. Seule la haute tension est proposée pour ce renforcement.</p></div>`:""}
 ${end?`<div><span class=label>2 · Type de ligne</span><div class=group>${Object.entries(LINE_RANGE).filter(([k])=>!upgrade||k==="high").map(([k,r])=>button("line-voltage",k==="high"?"Haute tension · "+r+" km":"Standard · "+r+" km",`data-k="${k}" aria-pressed="${k===request.voltage}"`,k===request.voltage?"primary":"ghost")).join("")}</div></div>`:""}</div>
 ${end?(request.voltage?`<h3>3 · Tracé et postes intermédiaires</h3><svg class=line-map data-a=line-map role=img aria-label="Schéma des secteurs. Pour ajouter un poste au clavier, utilise les champs latitude et longitude." viewBox="0 0 ${LINE_W} ${LINE_H}" data-cx="${project.meta.cx}" data-cy="${project.meta.cy}" data-cos="${project.meta.cos}" data-scale="${project.meta.scale}">
 <defs><pattern id=line-grid-dots width=24 height=24 patternUnits=userSpaceOnUse><circle cx=1 cy=1 r=.8 fill="#406171"/></pattern></defs><rect width="100%" height="100%" fill="url(#line-grid-dots)"/><g class=line-route-legs>${lines}</g>${marks}${stations}</svg>
 <p class=meta>Carte schématique : clique pour poser un poste dans l’ordre du trajet, ou saisis les coordonnées. Si la ligne directe respecte la limite, aucun poste n’est nécessaire. Pas de tracé routier ni de liaison directe entre installations.</p>
 <div class=line-controls><div class=line-coord><label>Latitude<input id=line-lat name=line-lat type=number step=.00001 min=-85 max=85></label><label>Longitude<input id=line-lon name=line-lon type=number step=.00001 min=-180 max=180></label>${button("line-input","Ajouter un poste",`${request.points.length>=6?"disabled":""}`,"ghost")}</div>
 <div class=line-limit><strong>${request.points.length}/6 postes</strong> · ${unit(total,"km",1)} de ligne<br><span>Maximum ${limit} km par tronçon</span></div></div>
 ${waypoints?`<ul class=line-routes>${waypoints}</ul>`:""}<ul class=line-routes aria-label="Tronçons du tracé">${detail}</ul>
 <div class=group>${button("line-quote",lineDesign.busy?"Calcul en cours…":"Calculer le devis · sans frais",lineDesign.busy?"disabled":"","primary")}${button("line-clear","Retirer tous les postes",request.points.length?"":"disabled","ghost")}</div>${budget}
 ${approval?`<section class=line-confirm aria-label="Confirmation de chantier"><h3>5 · Confirmer la commande</h3><p>${money(quote.cost)} seront débités pour ${upgrade?"le renforcement HT de la liaison vers":"la liaison vers"} <strong>${e(destination.name)}</strong>. Le chantier ne démarre qu’après confirmation. ${upgrade?"L’ancienne ligne reste en service jusqu’à la livraison.":""}</p><div class=group>${button("line-build","Confirmer et payer · "+money(quote.cost),lineDesign.busy?"disabled":"","primary")}${button("line-cancel","Annuler","","ghost")}</div></section>`:canBuild?button("line-review","Vérifier avant de commander",lineDesign.busy?"disabled":"","primary"):""}`:"<p>Choisis le type de ligne pour afficher le tracé et placer les postes.</p>"):"<p>Sélectionne d’abord le secteur que tu veux raccorder.</p>"}${timeline}`);
}
async function lineCalc(){
 if(lineDesign.busy||lineDesign.z===null||!lineDesign.voltage)return;
 lineClearQuote();
 const request=lineRoute(), key=JSON.stringify(request);
 lineDesign.busy=true;lineDraw();
 try{
  const x=await api("/api/play",{op:"lineQuote",view:"connections",route:request});
  if(lineKey()!==key||tab!=="connections")return;
  if(x.status===401){await boot();return;}
  if(x.ok&&x.ui?.lineQuote){lineDesign.quote=x.ui.lineQuote;lineDesign.key=key;show(x,true);}
  else toast(x.msg??x.error??"Le devis n’a pas pu être établi.");
 }catch{toast("Impossible de vérifier le tracé pour le moment.");}
 finally{lineDesign.busy=false;lineDraw();}
}
async function lineBuild(){
 const id=lineDesign.order?.id;
 if(!id||lineDesign.approval!==lineKey())return;
 await lineConfirmOrder(id);
}
function lineHandle(type,a,event){
 if(!["line-wire-review","line-wire-confirm","line-open","line-review","line-cancel","line-target","line-voltage","line-clear","line-map","line-input","line-remove","line-order","line-quote","line-build","line-dossier-open","line-close-dossier","line-receipt-status","line-receipt-retry"].includes(type))return false;
 if(type==="line-dossier-open"){lineDossierOpen(Number(a.z),Number(a.at),a.from==="bank");return true;}
 if(type==="line-close-dossier"){
  const fromBank=lineDossierTarget?.fromBank===true;
  lineDossierTarget=null;lineDossierJump=false;
  if(fromBank)workspaceGoto("market","statement");else lineDraw();
  return true;
 }
 if(type==="line-receipt-status"){void lineStatus(a.id);return true;}
 if(type==="line-receipt-retry"){if(lineReceipt?.status==="issued")void lineConfirmOrder(lineReceipt.id);return true;}
 if(type==="line-wire-review"){
  void connectionWireReview(Number(a.id),Number(a.cost));
  return true;
 }
 if(type==="line-wire-confirm"){
  const quote=a.quote;
  if(lineDesign.busy||!document.getElementById("modal")?.open||!/^ln-[a-f0-9]{32}$/.test(quote??""))return true;
  document.getElementById("modal").close();
  workspaceGoto("connections");
  void lineConfirmOrder(quote);
  return true;
 }
 if(type==="line-quote"){void lineCalc();return true;}
 if(type==="line-build"){void lineBuild();return true;}
 if(lineDesign.busy)return true;
 if(type==="line-review"){void lineReview();return true;}
 if(type==="line-cancel"){lineDesign.approval="";lineDraw();return true;}
 if(type==="line-map"){
  const svg=event?.target?.closest?.("svg.line-map"), inverse=svg?.getScreenCTM()?.inverse();
  if(inverse){const point=svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;
   const {x,y}=point.matrixTransform(inverse);
   if(x>=0&&x<=LINE_W&&y>=0&&y<=LINE_H)lineSetPoint({lon:+svg.dataset.cx+(x-LINE_W/2)/(+svg.dataset.cos*+svg.dataset.scale),lat:+svg.dataset.cy-(y-LINE_H/2)/+svg.dataset.scale});
  }
  return true;
 }
 if(type==="line-input"){
  const lat=document.getElementById("line-lat")?.value,lon=document.getElementById("line-lon")?.value;
  if(!lat||!lon)toast("Saisis la latitude et la longitude du poste.");else lineSetPoint({lat:Number(lat),lon:Number(lon)});
  return true;
 }
 if(type==="line-target"||type==="line-open"){
  const z=Number(a.z);if(!lineDesign.options.includes(z))return true;
  if(lineDesign.z!==z){lineDesign.z=z;lineDesign.points=[];lineDesign.voltage=a.voltage==="standard"&&!lineDesign.upgradeTargets.includes(z)?"standard":null;lineClearQuote();lineDraw();}
  if(type==="line-open"){const panel=document.getElementById("line-planner");panel?.scrollIntoView({block:"start"});panel?.focus({preventScroll:true});}
  return true;
 }
 if(type==="line-voltage"){if(lineDesign.z===null||!Object.hasOwn(LINE_RANGE,a.k)||lineDesign.upgradeTargets.includes(lineDesign.z)&&a.k!=="high"||lineDesign.voltage===a.k)return true;lineDesign.voltage=a.k;}
 if(type==="line-clear")lineDesign.points=[];
 const i=Number(a.id);
 if(Number.isInteger(i)&&i>=0&&i<lineDesign.points.length){
  if(type==="line-remove")lineDesign.points.splice(i,1);
  if(type==="line-order"){const j=i+(a.k==="up"?-1:1);if(j>=0&&j<lineDesign.points.length)[lineDesign.points[i],lineDesign.points[j]]=[lineDesign.points[j],lineDesign.points[i]];}
 }
 lineClearQuote();lineDraw();return true;
}
