// Fictional commercial terms. Anatomy follows physical heat recovery constraints, not real tariffs.
function prospectIdentity(input){
 if(input?.k!=="heat"||input.country!=="SE"||
   !Number.isFinite(input.lat)||!Number.isFinite(input.lon)||input.lat<34||input.lat>72||input.lon< -25||input.lon>45)return null;
 const lat=Math.round(input.lat*1000)/1000,lon=Math.round(input.lon*1000)/1000;
 const key=[input.k,input.country,Math.floor(lon*8),Math.floor(lat*8)].join(":");
 return {key,k:input.k,country:input.country,lat,lon};
}
function prospectView(s,input){
 const p=prospectIdentity(input);if(!p)return null;
 const h=Array.from(p.key).reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
 const demand=2400+h%37*100,price=45+h%17, distance=Math.round((.35+(h%19)*.14)*10)/10, pipe=Math.round(65+distance*63);
 const temperature=58+h%16, power=Math.round(demand/36)/100,fee=12+h%11;
 const options=[
  {id:"premium",label:"Tarif élevé, liaison à notre charge",price:price+14,volume:Math.floor(demand*.9),share:100},
  {id:"balanced",label:"Tarif et coûts partagés",price:price-2,volume:demand,share:60},
  {id:"volume",label:"Prix réduit si le débouché est plus important",price:price-10,volume:Math.ceil(demand*1.25),share:75},
  {id:"operator",label:"L’exploitant finance la liaison",price:price+5,volume:demand,share:15}];
 const old=s.prospectDeals?.[p.key],stage=!old?"new":old.stage==="studying"&&old.due<=s.t?"report":
   old.expires>s.t||["studying","report"].includes(old.stage)?old.stage:"expired";
 const view={...p,name:p.country==="SE"?["Réseau thermique Väster","Chaleur locale Lindvik","Régie thermique Norrdal"][h%3]:"Réseau thermique local · secteur "+String(h%900+100),
  cap:demand,distance,pipe,temperature,power,fee,days:8+h%9,options,stage,turn:old?.turn??0,priceRef:price,history:old?.history??[],...old?.terms,
  expires:old?.expires??null,due:old?.due??null,costPaid:old?.costPaid??null};
 return {...view,infrastructure:heatInfrastructure(view,old?.heatWork,s.t)};
}
function prospectTerm(q,offer){
 const match=offer.id==="premium"?{stage:"counter",price:q.priceRef-1,volume:Math.floor(q.cap*.9),share:70,why:"À ce tarif, produire la chaleur autrement coûterait moins cher. Le réseau propose un tarif inférieur et finance une partie de la liaison."}:
  offer.id==="operator"?{stage:"refused",why:"Le réseau ne financera pas seul la liaison sans preuve de la température, du débit et de la disponibilité de la source."}:
  offer.id==="volume"&&offer.volume>q.cap?{stage:"counter",price:offer.price,volume:q.cap,share:65,why:"Le réseau ne peut pas absorber ce volume toute l’année. Il limite la quantité indicative et partage la liaison."}:
  {stage:"accepted",price:offer.price,volume:offer.volume,share:offer.share,why:"L’exploitant valide les conditions pour instruire le dossier, sous réserve des résultats de la faisabilité."};
 return match;
}

const heatWorkOrder=["file","unit","pipe","point","test","commission"];
function heatInfrastructure(q,old,now){
 if(!Number.isFinite(q.price)||!Number.isFinite(q.share)||q.stage!=="report")return null;
 const sourceTemp=Math.min(q.temperature-8,34+(q.cap%1300)/100),lift=q.temperature-sourceTemp;
 const loss=Math.min(.16,.022+q.distance*.018), cop=Math.max(2.7,5.3-lift*.045);
 const trench=Math.round(q.pipe*q.share/100);
 const steps=[
  {id:"file",title:"Déposer le dossier de raccordement",cost:0,days:12,detail:"Instruction du tracé, accès au terrain, passage des canalisations et validation des conditions techniques."},
  {id:"unit",title:"Construire l’unité de récupération",cost:Math.round(185+q.power*72+lift*1.7),days:28,detail:"Captage de la chaleur, échangeur primaire, pompe à chaleur, circulation et alimentation électrique auxiliaire."},
  {id:"pipe",title:"Poser le réseau aller et retour",cost:trench,days:Math.ceil(22+q.distance*11),detail:"Tranchées, canalisations calorifugées, vannes et accès de maintenance. Le montant déduit la part convenue de l’exploitant."},
  {id:"point",title:"Construire le poste d’interconnexion",cost:Math.round(35+q.power*10),days:12,detail:"Sous-station d’échange, protections, débitmètre, compteur de chaleur et télésurveillance."},
  {id:"test",title:"Réceptionner et tester la liaison",cost:12,days:6,detail:"Épreuve de pression, rinçage, essais de température et de débit, vérification du comptage avec l’exploitant."},
  {id:"commission",title:"Mettre le réseau en service",cost:0,days:0,detail:"Activation de la fourniture et ouverture du comptage. La chaleur reste sur le réseau local suédois."}];
 const journal=old?.journal??[];
 const ordered=journal.length, pending=ordered>0&&journal.at(-1).due>now, online=Number.isFinite(old?.onlineAt);
 const next=!pending&&!online?steps[ordered]??null:null;
 const total=steps.reduce((sum,x)=>sum+x.cost,0), paid=journal.reduce((sum,x)=>sum+x.cost,0);
 return {phase:online?"online":pending?"working":ordered?"ready":"design",steps,journal,total,paid,remaining:Math.max(0,total-paid),loss,cop,sourceTemp, lift,
  next,due:pending?journal.at(-1).due:null,onlineAt:old?.onlineAt??null,account:old?.account??null};
}
function heatNetworkDay(s,post){
 for(const d of Object.values(s.prospectDeals??{})){
  const b=d.heatWork;if(!Number.isFinite(b?.onlineAt)||s.t<=b.onlineAt)continue;
  const q=prospectView(s,d.site), infra=q?.infrastructure;if(!infra)continue;
  const a=b.account??={days:0,mwh:0,electric:0,gross:0,cost:0,totalMwh:0,lastAt:null,last:null,netTotal:0};
  const days=Math.floor((s.t-b.onlineAt)/288);
  if(days<1||a.lastAt===days)continue;
  a.lastAt=days;
  const annualDay=Math.floor(s.t/288)%365, winter=.75+.25*Math.cos(2*Math.PI*(annualDay-15)/365);
  const sent=Math.min(q.power*24,q.volume/365*winter), delivered=sent*(1-infra.loss), electric=sent/infra.cop;
  const runningCost=(electric*55+sent*4)/1000+.038;
  a.days++;a.mwh+=delivered;a.electric+=electric;a.gross+=delivered*q.price/1000;a.cost+=runningCost;a.totalMwh+=delivered;
  if(a.days<30)continue;
  const rnd=x=>Math.round(x*100)/100;
  const gross=rnd(a.gross), cost=rnd(a.cost);
  post(s,gross,"Vente mensuelle de chaleur · "+q.name);
  post(s,-cost,"Exploitation et électricité locales · "+q.name);
  a.netTotal+=gross-cost;a.last={at:s.t,gross,cost,mwh:rnd(a.mwh),electric:rnd(a.electric)};
  a.days=0;a.mwh=0;a.electric=0;a.gross=0;a.cost=0;
 }
}
