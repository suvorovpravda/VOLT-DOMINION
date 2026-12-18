const GRID=(()=>{
const zones=regionBook.aix.zones;
function zoneList(s){return (regionBook[s.hq]??regionBook.aix).zones;}
const zoneAt=(s,z)=>zoneList(s)[z];
function lot4UpstreamDeps(){
 return {zoneAt,eligible:(s,z)=>s.owned.includes(z)&&AREA_SITE[s.hq]?.[z]==="shore",
  depot:(s,z,fuel)=>{const d=fuelChainDepot(s,z,fuel);return fuelChainReady(d,s.t)?d:null;},bankPost};
}

const levelOf=s=>{const l=difficultyBook[s.difficulty]??difficultyBook.legacy,b=bankOf(s);return {...l,rate:l.rate+b.delta,limit:Math.round(l.limit*b.limit)+(s.bankBuffer??0)};};
const publicHubs=()=>Object.entries(regionBook).map(([id,b])=>({id,name:b.name,country:b.country,bzn:b.bzn,geo:b.geo,style:b.style,climate:REGION_CLIMATE[id],terrain:localLand(id,0).label,property:Object.keys(HQ_OPTIONS).map(k=>hqQuote(id,k))}));
const WAREHOUSE_MARKET_WINDOW=7*288;
function warehouseRegionalTerms(s,hub,z,kind){
 const region=regionBook[hub],area=region?.zones[z], spec=MINE_BOOK.buildings[kind];
 if(!area||!spec)return null;
 const land=localLand(hub,z), cycle=Math.floor(s.t/WAREHOUSE_MARKET_WINDOW);
 const key=[...hub+":"+kind].reduce((a,c)=>(a*31+c.charCodeAt(0))%98317,17);
 const wave=(slot)=>hash(key*.91+z*89.14+cycle*79.627+(s.geoSeed??491)*.32+slot*117.41);
 const pressure=(provinceFactor[hub]??1)*(z===0?1.07:1+Math.max(-.05,(area.d-54)*.002));
 const buy=Math.round(spec.buy*pressure*(.78+.45*wave(1)));
 const rent=Math.round(spec.rent*pressure*(.65+.65*wave(2)));
 const fee=Math.round(spec.fee*pressure*(.9+.22*wave(3)));
 const work=Math.round(spec.work*(.87+.30*wave(4))*(land.label.includes("montagne")?1.15:1));
 const days=Math.max(1,spec.days+(wave(5)>.83?.5:0));
 const review=spec.review+Math.round(12*wave(6))+(s.difficulty==="realistic"?12:0);
 const risk=Math.round(clamp(spec.risk+(z===0?.06:0)+(s.difficulty==="realistic"?.12:s.difficulty==="easy"?-.05:0)+(.095*wave(7)-.045),.04,.55)*100)/100;
 const token=[hub,z,kind,cycle,buy,rent,fee,work,days,review,risk].join(":");
 return {buy,rent,fee,work,days,review,risk,cap:spec.cap,cycleEnd:(cycle+1)*WAREHOUSE_MARKET_WINDOW,token};
}
function warehouseContractSpec(b){return {...MINE_BOOK.buildings[b.kind],...(b.terms??{})};}
const TERRITORY_RULES={
 France:{authority:"Guichet territorial français",fee:36,review:30,permit:24,connect:40,rate:58,cap:.8,risk:.10},
 Allemagne:{authority:"Agence régionale allemande",fee:59,review:52,permit:42,connect:60,rate:72,cap:1,risk:.16},
 Belgique:{authority:"Guichet régional belge",fee:47,review:42,permit:34,connect:48,rate:66,cap:.85,risk:.13},
 Espagne:{authority:"Autorité locale espagnole",fee:50,review:46,permit:36,connect:54,rate:61,cap:.8,risk:.14}
};
const TERRITORY_LABELS={file:"Demander le droit d’exploitation",permit:"Déposer le permis du hangar",build:"Commander les travaux",connect:"Commander le raccordement local",order:"Commander le premier lot ASIC"};
const territoryID=(hub,z)=>hub+"-"+z;
const territoryLot=(s,lot)=>lot.host==="territorialsite"?s.territorialSites?.[lot.territory]:null;
function territoryView(s,hub,z){
 const r=Object.hasOwn(regionBook,hub)?regionBook[hub]:null, zone=r?.zones[z], rules=r&&TERRITORY_RULES[r.country];
 if(!s.hq||hub===s.hq||!zone||!rules||!Number.isInteger(z))return null;
 const id=territoryID(hub,z), d=s.territorialSites?.[id], stage=d?.stage??"empty", cycle=Math.floor(s.t/WAREHOUSE_MARKET_WINDOW);
 const p=warehouseRegionalTerms(s,hub,z,"hall"), place=zone.name+" · "+r.name;
 const terms=d?.terms??{rate:rules.rate+Math.round(((provinceFactor[hub]??1)-1)*30)+z*2,cap:rules.cap,authority:rules.authority,risk:rules.risk,
  deposit:p.buy,fee:rules.fee+z*4,permit:rules.fee+18+z*5,build:p.work+160,connect:Math.round(115*rules.cap)+z*11,
  reviewHours:rules.review+z*3,permitHours:rules.permit+z*3,buildHours:24*p.days,connectHours:rules.connect+z*4};
 const lot=s.mining.fleet.find(l=>l.host==="territorialsite"&&l.territory===id);
 const order=key=>{
  const q=key==="order"?mineQuote({asset:"BTC",machine:"pro",host:"territorialsite",territorySite:true,term:"medium",plan:"margin",deal:"buy",settle:"store",rigs:40}):null;
  const price={file:terms.deposit+terms.fee,permit:terms.permit,build:terms.build,connect:terms.connect,order:q?.cost}[key];
  const hours={file:terms.reviewHours,permit:terms.permitHours,build:terms.buildHours,connect:terms.connectHours,order:q?.delay/12}[key];
  const reason=key==="order"&&s.mining.fleet.length>=24?"Le parc contient déjà 24 lots.":s.cash<price?"Trésorerie insuffisante.":"";
  const token=["ts",hub,z,key,d?.serial??0,key==="file"?cycle:d?.stageAt??0,key==="order"?s.mining.fleetID:0,price].join("-");
  return {key,price,hours,token,title:TERRITORY_LABELS[key],reason,...(q?{machine:MINE_BOOK.machines[q.machine].label,rigs:q.rigs}:{})};
 };
 const key=stage==="empty"||stage==="refused"&&s.t>=d.at?"file":stage==="licensed"?"permit":stage==="permitted"?"build":stage==="built"?"connect":stage==="ready"&&!lot?"order":null;
 return {id,hub,z,place,stage,at:d?.at??null,lot:lot?.id??null,...terms,order:key?order(key):null};
}
function territoryAct(n,a,pay){
 const v=territoryView(n,a.hub,a.z), q=v?.order;
 if(!q||a.k!==q.key||a.quote!==q.token)return "invalid";
 if(q.reason||!pay(q.price))return "funds";
 const id=v.id;
 if(q.key==="file"){
  const {rate,cap,authority,risk,deposit,fee,permit,build,connect,reviewHours,permitHours,buildHours,connectHours}=v;
  (n.territorialSites??={})[id]={hub:a.hub,z:a.z,stage:"review",stageAt:n.t,at:n.t+q.hours*12,serial:(n.territorialSites?.[id]?.serial??0)+1,
   terms:{rate,cap,authority,risk,deposit,fee,permit,build,connect,reviewHours,permitHours,buildHours,connectHours}};
 }else if(q.key==="order"){
  const lot=mineQuote({asset:"BTC",machine:"pro",host:"territorialsite",territorySite:true,term:"medium",plan:"margin",deal:"buy",settle:"store",rigs:40}), at=n.t+lot.delay;
  n.mining.fleet.push({...lot,id:n.mining.fleetID++,territory:id,pqEnrolled:true,energyIntegration:{sectorId:a.z,link:"curtailment",required:true},at,review:at+288*lot.days,end:null,wireAt:0,slot:null,paused:true,started:false});
  mineFleetJournal(n,n.mining.fleet.at(-1),"Lot livré en propre · "+v.place+" · démarrage manuel requis après livraison.");
 }else{
  const d=n.territorialSites[id];d.stage={permit:"permitting",build:"building",connect:"connecting"}[q.key];d.stageAt=n.t;d.at=n.t+q.hours*12;
 }
 return v.place+" · "+q.title+" · "+q.price+" k€ engagés.";
}
function territoryTick(n){
 for(const [id,d] of Object.entries(n.territorialSites??{})){
  if(d.at==null||d.at>n.t||!["review","permitting","building","connecting"].includes(d.stage))continue;
  const v=territoryView(n,d.hub,d.z); if(!v)continue;
  const score=[...id].reduce((x,c)=>(x*31+c.charCodeAt(0))%30011,5);
  const hostile=n.difficulty==="realistic"?.08:n.difficulty==="easy"?-.05:0;
  const risk=clamp(d.terms.risk+hostile-(n.rep-55)*.001,.02,.4);
  const refused=["review","permitting"].includes(d.stage)&&hash(score*.017+d.serial*51.41+d.stageAt*.061+(d.stage==="review"?15:97))<risk;
  if(refused){
   bankPost(n,d.terms.deposit,"Restitution du droit d’implantation · "+v.place);
   d.stage="refused";d.at=n.t+12*48;
   add(n,v.place+" · dossier refusé. Réservation restituée, frais d’instruction conservés. Réexamen possible dans 48 h.");
  }else{
   d.stage={review:"licensed",permitting:"permitted",building:"built",connecting:"ready"}[d.stage];
   d.at=null;
   add(n,v.place+" · "+({licensed:"droit d’exploitation accordé",permitted:"permis accordé",built:"hangar livré",ready:"raccordement en service"})[d.stage]+".");
  }
  d.stageAt=n.t;
 }
}
function publicWarehouseMarkets(s,p){
 return Object.entries(regionBook).map(([id,q])=>({id,label:q.name,country:q.country,current:id===s.hq,
   sectors:q.zones.map((z,i)=>{
    const current=id===s.hq;
    const g=current?fuelChainForLot(s,{host:"local",source:"gas",site:i,supplyChain:true}):null;
    return {id:String(i),label:z.name,...(!current?{territory:territoryView(s,id,i)}:{}),owned:current&&s.owned.includes(i),linked:current&&s.linked.includes(i),terrain:localLand(id,i).label,
     temp:current?p?.w?.loc?.[i]?.temp??null:null,gas:g?(g.ready?"Dépôt et groupe raccordés":g.reason):null,offers:Object.fromEntries(Object.keys(MINE_BOOK.buildings).map(k=>[k,warehouseRegionalTerms(s,id,i,k)]))};
   })}));
}
const publicLevels=()=>["easy","medium","realistic"].map(id=>({id,label:difficultyBook[id].label,desc:difficultyBook[id].desc,cash:difficultyBook[id].cash,debt:difficultyBook[id].debt,rate:difficultyBook[id].rate,limit:difficultyBook[id].limit}));

const gasThermal=k=>k==="gas"||k==="ccgt";
const gasEfficiency=k=>k==="ccgt"?.58:.41;
const gasDirectFactor=k=>k==="ccgt"?.497*.41/.58:.497;
const gasVariable=(prices,k)=>prices.gas/gasEfficiency(k)+gasDirectFactor(k)*prices.co2+4;
const types={wind:{name:"Éoliennes Boréal 4.2",cost:12600,cap:12.6,up:.036,icon:"wind",hint:"3 machines de 4,2 MW · démarrage à 3 m/s · arrêt sécurité à 22,5 m/s.",days:3,co2:16},solar:{name:"Parc solaire",cost:8000,cap:10,up:.014,icon:"sun",hint:"10 MW AC modélisés · zéro la nuit, écrêtement possible à prix négatif.",days:2,co2:43},gas:{name:"Turbine gaz",cost:36000,cap:50,up:.11,icon:"gas",hint:"Classe 50 MW · rendement 41 % · appelée en fonction du coût marginal.",days:6,co2:583},ccgt:{name:"Centrale gaz à cycle combiné (CCGT)",cost:225000,cap:180,up:.26,icon:"gas",hint:"180 MW · 58 % sur PCI · raccordement haute tension hors siège et dépôt gaz du secteur requis. Hypothèse du jeu : 225 M€ hors site, 730 jours simulés hors études et logistique.",days:730,co2:412,ht:true},nuclear:{name:"Module nucléaire",cost:165000,cap:75,up:.28,icon:"gas",hint:"75 MW de base modélisés · 30 jours de chantier et risque financier : une demande insuffisante rend le surplus peu rentable.",days:30,co2:7},oil:{name:"Centrale fioul",cost:24000,cap:28,up:.068,icon:"gas",hint:"Thermique de secours · fioul liquide · plus chère et plus carbonée que le gaz.",days:5,co2:928},hydro:{name:"Centrale hydroélectrique au fil de l’eau",cost:20500,cap:9,up:.04,icon:"hydro",hint:"9 MW au fil de l’eau · puissance variable avec le débit simulé.",days:2.5,co2:6},battery:{name:"Batterie réseau",cost:4800,cap:11.562,power:5.781,up:.016,icon:"battery",hint:"3 modules · 5,78 MW / 11,56 MWh · rendement aller-retour modélisé 90 %.",days:2,co2:0}};
const MODEL_BOOK={
 battery:{
  stationary_10h:{name:"Estuaire 10H · Stockage longue durée",cost:80000,cap:180,power:18,rte:.80,days:18,up:.133,co2:0,logistics:1.75,site:"flat",longDuration:true,chemistry:"Batterie stationnaire lithium-fer-phosphate",hint:"18 MW / 180 MWh internes · 10 h nominales avant pertes et réserve · rendement aller-retour 80 %.",detail:"Flexibilité à la journée, sans combustion. Les conteneurs et le génie civil imposent un terrain plat ; la puissance de charge et de décharge est modulable en Conduite. Délai et budget sont des hypothèses du jeu."},
  urban_buffer:{chemistry:"Lithium-fer-phosphate",name:"Relais 1H",cost:1050,cap:2,power:2,rte:.89,days:1.25,up:.005,co2:0,logistics:.55,hint:"2 MW / 2 MWh · 1 h à pleine puissance.",detail:"Faible mise de départ et installation rapide. La réserve s’épuise vite : surtout utile pour lisser les pointes brèves."},
  surge_block:{chemistry:"Lithium-fer-phosphate",name:"Fulgur 1H",cost:4700,cap:7.5,power:7.5,rte:.88,days:2.5,up:.018,co2:0,logistics:.85,hint:"7,5 MW / 7,5 MWh · 1 h à pleine puissance.",detail:"Absorbe et restitue un flux élevé. Exige davantage de capacité sur la liaison, et ne couvre pas une pénurie de plusieurs heures."},
  modular_2h:{chemistry:"Lithium-fer-phosphate",name:"Traverse 2H",cost:6400,cap:20,power:10,rte:.90,days:3,up:.023,co2:0,logistics:1.12,hint:"10 MW / 20 MWh · 2 h à pleine puissance.",detail:"Stockage conteneurisé pour transférer un surplus de milieu de journée ou suppléer une pointe. La liaison peut limiter les 10 MW."},
  flow_6h:{name:"Estuaire Flux 6H",cost:13750,cap:48,power:8,rte:.76,days:6,up:.034,co2:0,logistics:1.56,site:"flat",chemistry:"Batterie à flux vanadium",hint:"8 MW / 48 MWh · 6 h nominales avant pertes.",detail:"Grande réserve stationnaire. Terrain plat, cuves et travaux plus longs, rendement inférieur au lithium."},
  duration_4h:{chemistry:"Lithium-fer-phosphate",name:"Quart de Nuit 4H",cost:8500,cap:32,power:8,rte:.86,days:4,up:.025,co2:0,logistics:1.3,hint:"8 MW / 32 MWh · 4 h à pleine puissance.",detail:"Plus de réserve par euro investi, mais moins de puissance que Traverse et des pertes aller-retour plus importantes."}
 },
 wind:{
  ridge_single:{name:"Alizé R26",cost:3200,cap:2.6,days:2.5,up:.013,co2:18,cutIn:3,rated:12.1,cutOut:24,restart:21,windScale:.98,logistics:.72,hint:"1 × 2,6 MW · éolienne terrestre compacte.",detail:"Ticket d’entrée limité et implantation plus simple. La petite surface balayée pénalise la production quand le vent est faible."},
  low_wind:{name:"Sillage L36",cost:8700,cap:7.2,days:4,up:.027,co2:15,cutIn:2.8,rated:10.3,cutOut:22,restart:19.5,windScale:1.05,logistics:1.16,site:"rural",hint:"2 × 3,6 MW · profil de vent faible.",detail:"Atteint plus tôt sa puissance nominale, au prix de pales volumineuses et d’un arrêt déclenché plus tôt en cas de vent fort."},
  high_wind:{name:"Mistral T58",cost:18900,cap:17.4,days:5.5,up:.05,co2:15,cutIn:3.3,rated:12.8,cutOut:27,restart:23,windScale:1.02,logistics:1.35,site:"rural",hint:"3 × 5,8 MW · terrestre, vent soutenu.",detail:"Plus de puissance et une plage de vent fort plus large. Le matériel et le chantier coûtent davantage ; les sites peu ventés le rentabilisent mal."},
  offshore_single:{name:"Lame d’Azur O15",cost:38500,cap:15,days:9,up:.071,co2:14,cutIn:3.5,rated:12.2,cutOut:29,restart:24,windScale:1.14,logistics:2.1,site:"coast",ht:true,hint:"1 × 15 MW · éolien en mer, raccordement haute tension.",detail:"Vent mieux exploité ; accès côtier, logistique lourde, entretien et câble plus coûteux. Le secteur côtier représente ici un accès au projet en mer, pas un permis réel."}
 },
 solar:{
  rooftops:{name:"Hélios Toitures",cost:1250,cap:1.2,days:1.5,up:.005,co2:48,design:"roof",site:"urban",logistics:.6,hint:"1,2 MW AC · grappes de toitures.",detail:"Petit investissement, terrain économisé. Les orientations variées limitent la pointe de production par rapport à un parc au sol."},
  canopy:{name:"Ombre Claire",cost:3900,cap:3,days:2.5,up:.008,co2:49,design:"canopy",site:"urban",logistics:.85,hint:"3 MW AC · ombrières sur parkings.",detail:"Valorise des espaces déjà aménagés ; structure plus coûteuse au MW qu’un parc au sol. N’ajoute pas de recettes de recharge automobile."},
  tracking:{name:"Horizon Suiveur",cost:11500,cap:12,days:4,up:.024,co2:40,design:"track",site:"flat",logistics:1.23,hint:"12 MW AC · suiveurs à un axe.",detail:"La production s’étale davantage autour de midi. Les structures mobiles augmentent le prix, l’entretien et les contraintes de terrain."},
  agrisolar:{name:"Soleil de Sillon",cost:7200,cap:6.4,days:3.5,up:.012,co2:45,design:"agrivoltaic",site:"rural",logistics:1.02,hint:"6,4 MW AC · parc agrivoltaïque.",detail:"Rangées plus espacées pour garder un usage agricole ; puissance plus faible à emprise égale. Les revenus agricoles ne sont pas simulés."}
 }
};
const readVariant=(k,m)=>typeof m==="string"&&Object.hasOwn(MODEL_BOOK,k)&&Object.hasOwn(MODEL_BOOK[k],m)?MODEL_BOOK[k][m]:null;
const validModel=(k,m)=>Object.hasOwn(types,k)&&(m==null||m===""||!!readVariant(k,m));
const assetSpec=a=>{if(NUCLEAR_ADV.key(a))return {...types.nuclear,...NUCLEAR_ADV.specs[a.model]};if(a.k==="nuclear"&&a.statePilot===true)return {...types.nuclear,...nuclearPilotSpec};const v=readVariant(a.k,a.model);return v?{...types[a.k],...v}:types[a.k];};
const catalogue=()=>Object.entries(types).flatMap(([k,x])=>[{...x,k,model:""},...Object.entries(MODEL_BOOK[k]??{}).map(([model,v])=>({...x,...v,k,model}))]);
const HVDC={name:"Interconnexion HVDC · 150 MW",cost:75000,cap:150,days:540,icon:"bolt",up:0,co2:0,hint:"Liaison entre le siège et un secteur concédé · ±150 MW côté émission · pertes mesurées aux deux bouts.",detail:"Deux postes de conversion, permis obligatoire et aide régionale dédiée. La liaison existante reste active jusqu’à la réception."};
types.hvdc=HVDC;
const hvdcPermitOpen=s=>s.projects.filter(q=>q.k==="hvdc"&&!["done","cancelled","refused"].includes(q.stage));
const hvdcRoute=(s,z)=>{
 const a=zoneAt(s,0)?.geo,b=zoneAt(s,z)?.geo;
 if(z===0||!a||!b||typeof lineRouteKm!=="function")return null;
 const km=Math.round(lineRouteKm({lon:a[0],lat:a[1]},{lon:b[0],lat:b[1]})*100)/100;
 return {voltage:"hvdc",capacityMW:HVDC.cap,lossRate:linePhysicalLossRate(km,"hvdc"),distanceKm:km,
  legs:[{from:{lon:a[0],lat:a[1]},to:{lon:b[0],lat:b[1]},km,valid:true,reason:""}],substations:0};
};
const needsHighLine=(s,a)=>!!assetSpec(a)?.ht&&a.z!==0&&!["high","hvdc"].includes(s.gridRoutes?.[a.z]?.voltage);
const techWind=(a,w,z)=>{const k=assetSpec(a);return (w.loc?.[a.z]?.wind??w.wind*z.wind)*(k.windScale??1);};
function solarFactor(a,w,z){
 const k=assetSpec(a),q=w.loc?.[a.z],temp=q?.temp??w.temp,gh=q?.ghi??0;
 if(!k.design)return q?clamp(gh/1000*.95*(1-Math.max(0,temp+gh*.029-25)*.004),0,1):clamp(w.sun*z.sun*(1-Math.max(0,temp-25)*.004),0,1);
 if(q?gh<=0:w.sun<=0)return 0;
 const front=q?gh/1000:w.sun*z.sun;
 const edge=clamp(Math.abs(w.hour-12)/6,0,1);
 const shape={roof:.82+.12*edge,canopy:.88+.13*edge,track:.98+.24*edge,agrivoltaic:.89+.10*edge}[k.design]??.95;
 const thermal={roof:.037,canopy:.026,track:.027,agrivoltaic:.026}[k.design]??.029;
 return clamp(front*shape*(1-Math.max(0,temp+gh*thermal-25)*.004),0,1);
}
const STEP=1/12, hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}, clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), clone=x=>JSON.parse(JSON.stringify(x)), round=x=>Math.round(x*10)/10;
const wired=(p,t)=>p.wireAt===undefined||p.wireAt!==null&&p.wireAt<=t;
const wireCost=p=>{const k=assetSpec(p);return Math.ceil(25+(p.k==="battery"&&p.model?k.power:k.cap)*7*(k.ht?2.4:1));};
const lineCapacity=(s,z)=>s.gridRoutes?.[z]?.capacityMW??Math.max(8,24-zoneAt(s,z).line*.08);
// A legacy reserve was pooled. Partition it once by delivered battery ID, then persist balances.
function storageBalances(s){
 const list=s.plants.filter(a=>a.k==="battery"&&a.readyAt<=s.t).sort((a,b)=>a.id-b.id), out={};
 let old=Math.max(0,s.charge??0);
 for(const a of list){
  const value=s.batteryBalances?Number(s.batteryBalances[a.id]??0):old;
  out[a.id]=clamp(value,0,assetSpec(a).cap);old-=out[a.id];
 }
 return out;
}
const storageSupplier=k=>["wind","solar","hydro","nuclear"].includes(k);
function batterySettings(s,id){
 const saved=s.batterySources?.[id];
 return {source:s.plants.some(a=>a.id===saved?.source&&storageSupplier(a.k))?saved.source:0,policy:saved?.policy==="surplus"?"surplus":"market"};
}
const STORAGE_LIMITS={floor:.2,ceiling:.9,buyMax:20,rechargeRef:20,wasteCost:10,wearStop:90};
const batteryModes=["inherit","stop","charge","discharge","auto","emergency"];
const batteryPowerSteps=["25","50","75","100"];
const batteryPowerPct=(s,a)=>assetSpec(a)?.longDuration&&batteryPowerSteps.includes(s.batteryPowerCaps?.[a.id])?s.batteryPowerCaps[a.id]:"100";
const effectiveBatteryMW=(s,a)=>assetSpec(a).power*Number(batteryPowerPct(s,a))/100;
const localBatteryMode=(s,id)=>batteryModes.includes(s.batteryModes?.[id])?s.batteryModes[id]:"inherit";
function storageForTransport(s,active){
 const guarded=s.storageArbitrage===true, balances=storageBalances(s);
 return s.plants.filter(a=>a.k==="battery").map(a=>{
  const k=assetSpec(a),mode=localBatteryMode(s,a.id),effective=mode==="inherit"?s.storageMode??"stop":mode;
  const stored=balances[a.id]??0,capacity=a.readyAt<=s.t?k.cap:0,rte=k.rte??.9,settings=batterySettings(s,a.id);
  const floorMWh=guarded?capacity*STORAGE_LIMITS.floor:0,ceilingMWh=guarded?capacity*STORAGE_LIMITS.ceiling:capacity;
  const minimumSale=guarded?Math.max(30,STORAGE_LIMITS.rechargeRef/rte+STORAGE_LIMITS.wasteCost):0;
  const maintenance=guarded&&a.wear>=STORAGE_LIMITS.wearStop;
  return {id:a.id,z:a.z,stored,capacity,floorMWh,ceilingMWh,minimumSale,charging:0,discharging:0,toDemandMW:0,toSurplusMW:0,importMW:0,sources:[],
   mode,effective,intent:maintenance?"stop":effective,reason:maintenance?"Entretien prioritaire":null,available:active.has(a.id),
   maxMW:effectiveBatteryMW(s,a),...(k.longDuration?{isLongDuration:true,name:k.name,nominalMW:k.power,powerPct:batteryPowerPct(s,a)}:{}),eta:Math.sqrt(rte),rte,wear:a.wear??0,...settings};
 });
}
const add=(s,msg)=>{s.log.unshift({t:s.t,msg});s.log.length=Math.min(100,s.log.length);};
const STAFF_POSTS={plant:{fee:950},mining:{fee:680},market:{fee:540}};
const STAFF_PROFILES={
 novice:{label:"Novice",price:.60,rebelChance:.45,tolerance:2,ranks:[1,2,2,3],note:"Recrutement économique. Elle apprend rapidement, mais laisse peu de marge après un incident."},
 agent:{label:"Confirmée",price:1,rebelChance:.30,tolerance:3,ranks:[2,2,3,3],note:"Équilibre entre frais, expertise immédiate et tolérance aux incidents."},
 expert:{label:"Experte",price:1.55,rebelChance:.15,tolerance:4,ranks:[3,3,3,3],note:"Analyse complète dès son arrivée et davantage de recul face aux incidents."}
};
const STAFF_RANKS={1:"Prise de poste",2:"Autonome",3:"Référente"};
const STAFF_HINTS={
 plant:["Je peux t’aider à suivre les travaux, le raccordement et le démarrage.","Je compare la maintenance : coût, durée et usure résiduelle.","Avant de forcer une reprise, prévois le manque à produire pendant l’arrêt et vérifie les autorisations. Un raccordement fini ne vaut pas un démarrage."],
 mining:["Je suis les dossiers du hangar et les étapes à valider.","Je compare le débit, le refroidissement et le coût d’alimentation du lot.","Stresse le scénario : cours en baisse, électricité en hausse et une panne. Garde aussi à part les frais du hangar et du raccordement."],
 market:["Je peux t’aider à lire le plafond, la dette et la tranche disponible.","Je t’aide à choisir les justificatifs et à comparer les échéances.","Teste ton dossier avec un flux d’exploitation plus faible. Une couverture sous 1 ne couvre pas les échéances, et un accord de ligne ne vaut pas versement."]
};
const staffNew=()=>({state:"glam",strike:0,trust:0,generation:0,temper:"steady",detail:"",at:null});
const staffGet=(n,k)=>n.staff?.[k]??staffNew();
const staffProfile=id=>typeof id==="string"&&Object.hasOwn(STAFF_PROFILES,id)?id:"agent";
const staffFee=(k,id)=>Math.round(STAFF_POSTS[k].fee*STAFF_PROFILES[id].price);
const staffTolerance=old=>STAFF_PROFILES[staffProfile(old.profile)].tolerance-(old.temper==="rebel"?1:0)+(old.trust>=3?1:0);
function staffSet(n,k,change){
 const old=staffGet(n,k);
 return (n.staff??={})[k]={...old,...change,at:n.t};
}
function staffBlunder(n,k,detail){
 const old=staffGet(n,k);if(old.state==="quit")return;
 const strike=old.strike+1, state=strike>=staffTolerance(old)?"quit":"sulk";
 staffSet(n,k,{state,strike,detail});
 if(state==="quit")add(n,"Démission au poste "+({plant:"Installations",mining:"Minage",market:"Banque"})[k]+" après plusieurs manquements. Assistance suspendue.");
}
function staffTrust(n,k,mark){
 const old=staffGet(n,k);
 if(old.state==="quit"||old.trust>=3||(old.good??[]).includes(mark))return;
 const trust=old.trust+1,ranks=STAFF_PROFILES[staffProfile(old.profile)].ranks,promoted=ranks[trust]>ranks[old.trust];
 const recover=trust===3?{detail:"Tu as tenu les engagements réguliers. La confiance est de retour.",strike:Math.max(0,old.strike-1)}:promoted&&old.state==="glam"?{detail:"Je connais mieux ton exploitation. Je peux maintenant approfondir les dossiers."}:{};
 staffSet(n,k,{trust,good:[...(old.good??[]),mark],...recover});
 if(promoted)add(n,"L’assistante · "+({plant:"Installations",mining:"Minage",market:"Banque"})[k]+" atteint le niveau "+ranks[trust]+" : "+STAFF_RANKS[ranks[trust]]+".");
}
function publicStaff(n,k){
 if(!Object.hasOwn(STAFF_POSTS,k))return null;
 const old=staffGet(n,k),{state,strike,trust,generation,temper,detail,at}=old;
 const profile=staffProfile(old.profile),p=STAFF_PROFILES[profile],progress=Math.max(0,Math.min(3,trust??0)),level=p.ranks[progress],index=p.ranks.findIndex((rank,i)=>i>progress&&rank>level);
 return {state,strike,trust,generation,temper,detail,at,recruitFee:staffFee(k,"agent"),rebelChance:STAFF_PROFILES.agent.rebelChance,
  profile,profileLabel:p.label,level,levelLabel:STAFF_RANKS[level],progress,nextAt:index<0?null:index,nextLevelLabel:index<0?null:STAFF_RANKS[p.ranks[index]],capacityHint:STAFF_HINTS[k][level-1],
  profiles:Object.entries(STAFF_PROFILES).map(([key,v])=>({key,label:v.label,fee:staffFee(k,key),rebelChance:v.rebelChance,tolerance:v.tolerance,startingLevel:v.ranks[0],note:v.note})),
  tolerance:staffTolerance(old)};
}
function staffIllicit(a){
 return a.type==="plantIntegrity"?"plant":
  (a.type==="shadowReply"&&a.k==="accept"||a.type==="integrityMandate")?"market":
  a.type==="warehouseIntegrity"&&["cash","crypto"].includes(a.k)?"mining":null;
}
const plantMaintenance=a=>{
 const scale=a.model?clamp(Math.sqrt(assetSpec(a).cost/types[a.k].cost)*(assetSpec(a).site==="coast"?1.35:1),.55,4):1;
 const hours=a.model?Math.max(2,Math.round(2*scale)):(gasThermal(a.k)?4:2), w=Math.max(0,Math.min(a.wear??0,100)), nuclear=a.k==="nuclear";
 return [
  {k:"local",name:"Atelier local",fee:Math.ceil((1+w*.85)*scale),hours:hours/2,residual:Math.min(65,w*.42),enabled:!nuclear,note:nuclear?"Intervention non autorisée sur ce type d’ouvrage.":"Dépannage rapide ; remise en état partielle."},
  {k:"certified",name:"Mainteneur agréé",fee:Math.ceil((3+w*1.35)*scale),hours,residual:w*.12,enabled:true,note:"Révision complète des sous-ensembles, sans échange standard."},
  {k:"maker",name:"Service constructeur",fee:Math.ceil((8+w*1.65)*scale),hours:hours*2,residual:0,enabled:true,note:"Remise à neuf simulée. Intervention plus longue."}
 ];
};
const plantDisposal=a=>{
 const cost=assetSpec(a).cost,w=Math.max(0,Math.min(a.wear??0,100));
 return {resale:Math.round(cost*.56*(1-w*.007)),retireFee:Math.round(cost*(a.k==="nuclear"?.28:.085)),
  repairFee:Math.ceil(w*1.6),repairHours:gasThermal(a.k)?4:2,wearPerHour:gasThermal(a.k)?.026:.01};
};
const inspectionQuote=a=>{
 const nuclear=a.k==="nuclear", thermal=nuclear||gasThermal(a.k)||a.k==="oil";
 return {authority:nuclear?"Commission de sûreté d’Arcadie":"Inspection des réseaux d’Héliade",
  reason:nuclear?"Visite périodique de sûreté nucléaire":thermal?"Contrôle de sécurité industrielle":"Contrôle périodique de raccordement",
  fee:nuclear?240:thermal?65:25,hours:nuclear?18:thermal?7:4,
  shortcut:nuclear?165:thermal?48:18,success:nuclear?.35:.57,risk:nuclear?.55:.32,
  fine:nuclear?1800:thermal?480:220,ban:nuclear?18:thermal?9:6};
};
const INSPECTION_NOTICE=24*12, INSPECTION_GAP=2*12;
const inspectionView=(a,t)=>a.inspection?.until>t?{...inspectionQuote(a),until:a.inspection.until,attempted:a.inspection.attempted===true,kind:a.inspection.kind??"official"}:null;
const inspectionReachable=(s,a,t)=>a.readyAt<=t&&wired(a,t)&&s.linked.includes(a.z);
function inspectionAgenda(s,t){
 // Do not rewrite parked assets or schedule forced simultaneous inspections.
 const pending=s.plants.filter(a=>a.on&&a.wear<100&&inspectionReachable(s,a,t)&&!(a.inspection?.until>t)).map(a=>({
  a,requested:Math.max(a.repairUntil??0,a.nextInspectionAt??(t+(a.k==="nuclear"?4:7)*288+a.id%5*72)),q:inspectionQuote(a)
 })).sort((x,y)=>x.requested-y.requested||x.a.id-y.a.id);
 let cursor=s.plants.reduce((at,a)=>a.inspection?.until>t?Math.max(at,a.inspection.until+INSPECTION_GAP):at,t);
 return pending.map(({a,requested,q})=>{
  const at=Math.max(cursor,requested);
  cursor=at+q.hours*12+INSPECTION_GAP;
  return {a,at,q};
 });
}
function inspectionRestartBlocker(s,a){
 if(a.inspection?.until>s.t)return "Contrôle ou suspension en cours";
 if(a.readyAt>s.t)return "Ouvrage encore en chantier";
 if(a.repairUntil>s.t)return "Entretien en cours";
 if(s.plantEvent?.id===a.id&&s.plantEvent.until>s.t)return "Incident technique en cours";
 if(!inspectionReachable(s,a,s.t)||needsHighLine(s,a))return "Raccordement non disponible";
 if(a.wear>=100)return "Révision indispensable";
 if(a.fuelChain){
  const issue=fuelFeedView(s,a)?.issue;
  if(issue)return ({"fuel-link":"Dépôt à relier", "fuel-works":"Essais du raccordement combustible en cours", "fuel-depot":"Dépôt de combustible indisponible", "fuel-empty":"Dépôt de combustible vide"})[issue]??"Arrivée de combustible indisponible";
 }
 return null;
}
function inspectionRoutineReady(s,a){
 return !a.on&&a.k!=="nuclear"&&["official","standard"].includes(a.inspectionRestart?.kind)&&!inspectionRestartBlocker(s,a);
}
function plantMarkOnline(n,p){
 p.on=true;delete p.inspectionRestart;
 const q=n.projects.find(q=>q.asset===p.id);if(q)(q.caseRecord??={}).online??=n.t;
 if(q?.reward&&!q.rewardPaid&&municipalLastActivity(n,q.z)+1440<=n.t){
  q.rewardPaid=true;q.rewardPaidAt=n.t;bankPost(n,q.reward,"Prime municipale · Mise en service");n.municipalPaid[q.z]=n.t;add(n,"Prime municipale versée : "+q.reward+" k€.");
 }
 const agreement=q?.opportunity;
 if(agreement&&!agreement.paid&&n.t<=agreement.deadline){
  agreement.paid=true;agreement.paidAt=n.t;bankPost(n,agreement.bonus,"Prime de mise en service · "+agreement.title);
  add(n,"Prime de mise en service versée : "+agreement.bonus+" k€.");
 }
}
function publicInspections(s){
 const desc=a=>({id:a.id,name:assetSpec(a).name,place:zoneAt(s,a.z).name});
 const active=s.plants.flatMap(a=>{
  const q=inspectionView(a,s.t);if(!q)return [];
  const sanction=q.kind==="sanction";
  return [{...desc(a),kind:q.kind,until:q.until,authority:sanction?"Décision de justice":q.authority,reason:sanction?"Suspension après jugement":q.reason,fee:sanction?null:q.fee}];
 }).sort((x,y)=>x.until-y.until||x.id-y.id);
 const restart=s.plants.filter(a=>!a.on&&a.inspectionRestart&&!(a.inspection?.until>s.t)).map(a=>{
  const blocker=inspectionRestartBlocker(s,a);
  return {...desc(a),at:a.inspectionRestart.at,kind:a.inspectionRestart.kind,canStart:!blocker,routine:inspectionRoutineReady(s,a),blocker};
 }).sort((x,y)=>x.at-y.at||x.id-y.id);
 const upcoming=inspectionAgenda(s,s.t+1).map(({a,at,q})=>({...desc(a),kind:"official",at,authority:q.authority,reason:q.reason,fee:q.fee,hours:q.hours,warning:at-s.t<=INSPECTION_NOTICE}));
 return {upcoming,active,restart,autoRestart:s.inspectionAutoRestart===true};
}
function inspectionClosed(n,a,kind,needsRestart){
 a.inspection=null;
 if(needsRestart)a.inspectionRestart={at:n.t,kind};
}
function inspectionsTick(n){
 for(const a of n.plants){
  if(a.inspection&&a.inspection.until<=n.t){
   const {kind="official",restart=true}=a.inspection;
   inspectionClosed(n,a,kind,restart);
   if(restart&&n.inspectionAutoRestart===true&&inspectionRoutineReady(n,a)&&!(n.inspectionReviews??[]).some(x=>x.id===a.id&&x.at<=n.t)){
    plantMarkOnline(n,a);
    add(n,"Remise en service automatique · "+assetSpec(a).name+" (#"+a.id+") après contrôle ordinaire.");
   }else add(n,assetSpec(a).name+(kind==="sanction"?" : suspension levée.":" : contrôle clos.")+(restart?" Redémarrage manuel requis.":" L’ouvrage était déjà à l’arrêt."));
  }
 }
 const reviews=n.inspectionReviews??[];
 for(const q of reviews.filter(x=>x.at<=n.t)){
  const a=n.plants.find(x=>x.id===q.id);bankPost(n,-q.fine,"Sanction de sécurité · "+(a?assetSpec(a).name:"installation cédée"));n.rep=Math.max(0,n.rep-q.rep);
  if(a){const restart=a.on||!!a.inspectionRestart||(a.inspection?.restart??!!a.inspection);a.on=false;
   a.inspection={until:Math.max(a.inspection?.until??0,n.t+q.ban*12),attempted:true,kind:"sanction",restart};
  }
  staffBlunder(n,"plant","Le contrôle a tourné au jugement : "+q.fine+" k€ d’amende.");
  add(n,"Jugement · irrégularité de contrôle : "+q.fine+" k€ d’amende"+(a?" et nouvelle suspension de l’ouvrage.":"."));
 }
 if(reviews.length)n.inspectionReviews=reviews.filter(x=>x.at>n.t);
 for(const {a,at,q} of inspectionAgenda(n,n.t)){
  a.nextInspectionAt=at;
  if(at>n.t){
   if(at-n.t<=INSPECTION_NOTICE&&a.inspectionAnnouncedAt==null){
    a.inspectionAnnouncedAt=at;
    add(n,"Préavis de contrôle · "+assetSpec(a).name+" (#"+a.id+") : arrêt prévu de "+q.hours+" h, "+q.fee+" k€ à l’ouverture. Consulte Installations.");
   }
   continue;
  }
  a.inspection={until:n.t+q.hours*12,attempted:false,kind:"official",restart:true};
  a.on=false;a.nextInspectionAt=n.t+(a.k==="nuclear"?12:22)*288+a.id%5*144;delete a.inspectionAnnouncedAt;bankPost(n,-q.fee,"Contrôle de sécurité · "+assetSpec(a).name);
  add(n,q.authority+" : "+q.reason.toLowerCase()+" sur "+assetSpec(a).name+" · arrêt "+q.hours+" h · "+q.fee+" k€ facturés.");
 }
}
const asset=(id,k,z,wear=0)=>({id,k,z,wear,on:true,readyAt:0,repairUntil:0,storm:false});
function fresh(mode="normal"){return enrich({v:2,hq:"aix",difficulty:"legacy",mode,t:0,cash:mode==="souple"?65000:48000,debt:0,plants:[asset(1,"wind",0),asset(2,"gas",0),asset(3,"solar",0)],owned:[0],linked:[0],links:[],uid:4,charge:0,strategy:"auto",rep:72,em:0,generated:0,sold:0,demand:0,dailyServed:0,dailyDemand:0,history:[],log:[{t:0,msg:"Capacité de départ disponible : une turbine gaz, un parc éolien et un parc solaire. Votre contrat de fourniture du Pays d’Aix est en service."}],bid:null,contract:null,done:[],exchange:30,exchangeReady:0,marketOn:true,financeWarn:false});}
function campaign(mode="normal",rule="rivals"){
 const s=fresh(mode);s.hq=null;s.difficulty=null;s.rule=rule;s.tutorial="on";s.log=[];return s;
}
const exchanges={FR:"Place Lutèce",BE:"Place Brabançonne","DE-LU":"Marché Mainbogen",ES:"Place Castillane"};
const playerListing=s=>{const b=regionBook[s.hq]??regionBook.aix;return{ticker:"DMW",place:exchanges[b.bzn],country:b.country};};
function configure(s,id,difficulty,business="producer",options={}){
 if(s.hq!==null||!Object.hasOwn(regionBook,id)||!["easy","medium","realistic"].includes(difficulty)||!["producer","miner"].includes(business))return null;
 const {capital="standard",property="domiciliation",bank="meridienne",scenario="winter",guide=true,worldSeed=""}=options;
 if(typeof worldSeed!=="string"||!/^[A-Za-z0-9-]{0,24}$/.test(worldSeed))return null;
 if(!START_CAPITAL.some(x=>x.id===capital)||typeof property!=="string"||!Object.hasOwn(HQ_OPTIONS,property)||typeof bank!=="string"||!Object.hasOwn(BANKS,bank)||!START_WEATHER.some(x=>x.id===scenario)||typeof guide!=="boolean")return null;
 if(difficulty==="realistic"&&capital==="leverage")return null;
 const n=clone(s),l=difficultyBook[difficulty],p=hqQuote(id,property),fin=planStart(l,capital,difficulty);
 if(fin.cash<p.fee)return null;
 n.hq=id;n.geoSeed=491+[...id].reduce((n,c)=>n*31+c.codePointAt(0),0)%1021;n.difficulty=difficulty;n.cash=fin.cash-p.fee;n.debt=fin.debt;n.bank=bank;
 if(worldSeed){n.worldSeed=worldSeed.toUpperCase();n.geoSeed=[...n.worldSeed].reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,2166136261);}
 n.hqPlace={key:property,stage:property==="build"?"permit":p.delay?"contract":"active",at:p.delay};
 n.tutorial=guide?"on":"off";n.startScene=scenario;
 if(scenario!=="winter"){const date=forScenario(scenario,id);if(date!=null)n.archiveOffset=date-8;}
n.carbon.bank=difficulty==="easy"?2500:difficulty==="medium"?1000:0;n.exchange=regionBook[id].exchange;n.business=business;n.storageMode="stop";
 if(business==="miner"){n.plants=[];n.mining.racks=[];n.mining.mode="off";n.supplyHome=false;n.uid=4;}
 add(n,"Groupe ouvert à "+regionBook[id].name+" · difficulté : "+l.label+" · "+BANKS[bank].name+".");return n;
}
function migrate(old){const s=fresh(old.mode);s.cash=Math.max(3000,48000+(old.cash- (old.mode==="souple"?385:290))*30);s.owned=old.owned.slice();s.linked=old.linked.slice();s.plants=old.plants.map(x=>({...asset(x.id,x.k,x.z,Math.min(x.wear,70)),on:x.on}));s.uid=old.uid;s.t=Math.round(old.t*48);s.rep=old.rep;s.done=old.done??[];s.strategy=old.strategy;s.charge=Math.min(old.charge,11.562*s.plants.filter(p=>p.k==="battery").length);add(s,"Ancienne partie importée : territoires et types d’installations conservés. Budget et capacités recalibrés.");return s;}
function weatherSynthetic(t){
const elapsed=t*STEP+8, day=Math.floor(elapsed/24)+1,hour=elapsed%24, dow=(day-1)%7, dayidx=day-1, prev=hash(dayidx+1), next=hash(dayidx+2), blend=Math.sin(hour/24*Math.PI/2)**2, f=prev*(1-blend)+next*blend;
const gust=1.6*Math.sin(elapsed*.67)+1.2*Math.sin(elapsed*1.41), storm=dayidx%13===4&&hour>11&&hour<19;
const wind=clamp(2+14*f+gust+(storm?12:0),0,29), cloud=clamp(.24+.78*hash(dayidx*2+9)+(storm?-.22:0),.15,1);
const summer=Math.cos((dayidx-172)*Math.PI*2/365), daylight=12+3.1*summer, sun=Math.max(0,Math.sin(Math.PI*(hour-(12-daylight/2))/daylight))*cloud;
const peak=(.67+.26*Math.exp(-((hour-8.6)**2)/14)+.39*Math.exp(-((hour-19.2)**2)/13)+.085*Math.exp(-((hour-13)**2)/14))*(dow>=5?.88:1)*(1-.10*summer);
const price=Math.round(clamp(70+(peak-.79)*120-46*sun-1.6*(wind-8)+12*(hash(dayidx+52)-.5)-(dow>=5&&sun>.38?18:0)-(summer>.15&&sun>.56&&hash(dayidx+711)>.45?47:0)+(storm?29:0),-35,260));
const gasPrice=34.2+6*Math.sin(dayidx/7)+2*Math.cos(dayidx/3);
return{hour,minute:Math.round((elapsed%1)*60)%60,hourInt:Math.floor(hour),day,wind,sun,temp:Math.round(15+9*summer+4*Math.sin((hour-9)*Math.PI/12)),flow:clamp(.61+.28*Math.sin(dayidx*.18)-.15*summer,.30,.95),peak,price,gasPrice,storm,n:storm?"Tempête":wind>15?"Mistral fort":wind<5?"Vent faible":cloud<.46?"Couvert":"Variable"};}
const getArchive=()=>typeof ARCHIVE==="undefined"?null:ARCHIVE;
const hdate=new Intl.DateTimeFormat("fr-FR",{timeZone:"Europe/Paris",dateStyle:"medium",timeStyle:"short"});
const wrap=(v,m)=>((v%m)+m)%m;
function historical(t,offset=0,hq="aix"){
 const a=getArchive(), core=weatherSynthetic(t);if(!a)return core;
 const elapsed=t*STEP+8+offset, hi=wrap(Math.floor(elapsed+1e-8),a.h), day=Math.floor(hi/24), half=wrap(Math.floor(elapsed*2+1e-7),a.h*2), quarter=wrap(Math.floor(elapsed*4+1e-7),a.h*4);
 const hub=regionBook[hq]??regionBook.aix, pack=typeof REGION_ARCHIVE==="undefined"?null:REGION_ARCHIVE;
 const regionalSeries=pack?.series[hq], market=pack?.markets[hub.bzn];
 const loc=hub.zones.map((zone,index)=>{const row=regionalSeries?.[hi]??a.weather[index][hi];const [temp,precipitation,cloud,wetWind,wetGust,light,rain]=row;
 const wind=regionalSeries?wetWind*zone.wind:wetWind, gust=regionalSeries?wetGust*zone.wind:wetGust, ghi=regionalSeries?light*zone.sun:light;
 const regionFlow=clamp(a.hydroRolling[day]/1750,.25,.93);
 return {temp,precipitation,cloud,wind,gust,ghi,flow:clamp(regionFlow*.83+clamp(rain/65,0,1)*.17,.23,1)};});
 const z=loc[0], regional=a.grid[half], [btcEUR,networkTH,rewardDay]=a.btc[day];
 const label=q=>q.gust>=23?"Rafales fortes":q.precipitation>=3?"Forte pluie":q.precipitation>.15?"Pluie":q.cloud>=80?"Très couvert":q.wind<3?"Vent faible":q.cloud<=24?"Dégagé":"Variable";
 loc.forEach(q=>q.n=label(q));
 const rawLoad=pack?.demand?.[hq]?.values[half], normLoad=pack?.demand?.[hq]?.mean;
 return {...core,...z,n:z.n,loc,peak:rawLoad&&normLoad?rawLoad/normLoad:regional[0]/a.demandMean,loadReference:rawLoad??(hq==="aix"?regional[0]:null),loadRegion:pack?.demand?.[hq]?.name??(hq==="aix"?"Provence-Alpes-Côte d’Azur":null),price:market?.[quarter]??a.spot[quarter],regional:hq==="aix"?regional:null,bzn:hub.bzn,regionWeather:!!regionalSeries,archive:true,filledGrid:a.gap.includes(half),signedAt:a.epoch+hi*3600000,archiveAt:a.epoch+wrap(Math.round(elapsed*12),a.h*12)*300000,btcEUR,networkTH,rewardDay,storm:loc.some(q=>q.gust>=29),hourSample:hi,archiveCycle:Math.floor(elapsed/a.h)+1};
}
function weather(t,offset,hq){return historical(t,offset??0,hq??"aix");}
// Campaign bulletins are independent of the historical weather and price feeds.
const GEO_EVENTS=[
 {id:"embargo",cat:"Diplomatie",title:"Embargo gazier entre Vardonie et Olstrie",news:"Des restrictions commerciales retirent des volumes du marché. Les acheteurs se reportent sur les livraisons disponibles.",gas:25,oil:2.5,capacity:0,days:4,electric:.37},
 {id:"corridor",cat:"Conflit régional",title:"Crise armée dans le détroit d’Iscal",news:"Une partie des livraisons est retardée. Le fret et l’assurance renchérissent les cargaisons de pétrole et de gaz.",gas:10,oil:14,capacity:0,days:5,electric:.22},
 {id:"election",cat:"Politique énergétique",title:"Blocage parlementaire à Norvance",news:"Le vote sur les échanges transfrontaliers est ajourné. Les opérateurs réduisent temporairement les capacités commerciales proposées.",gas:4,oil:0,capacity:.20,days:3,electric:.30},
 {id:"accord",cat:"Diplomatie",title:"Accord provisoire de livraison à Vardonie",news:"De nouveaux volumes sont garantis à court terme. La tension retombe sur le marché gazier.",gas:-9,oil:-3,capacity:0,days:3,electric:.34}
];
const GEO_ZONES={FR:.82,BE:.99,"DE-LU":1.24,ES:.64};
function geopolitical(s,t,hq){
 if(s.geoOff===true||t<8*288)return null;
 const window=11*288, slot=Math.floor(t/window), seed=s.geoSeed??491;
 if(hash(seed+slot*11+53)>.64)return null;
 const ev=GEO_EVENTS[Math.floor(hash(seed+slot*31+19)*GEO_EVENTS.length)], exposure=GEO_ZONES[(regionBook[hq]??regionBook.aix).bzn]??1;
 const start=slot*window+(1+Math.floor(hash(seed+slot*13+7)*3))*288, end=start+ev.days*288;
 if(t<start||t>=end)return null;
 const weight=Math.min(1,(end-t)/288), scale=weight*exposure;
 const gas=ev.gas*scale, oil=ev.oil*weight;
 return {id:ev.id,category:ev.cat,title:ev.title,news:ev.news,start,end,weight,gas,oil,capacity:ev.capacity*scale,power:gas*ev.electric+oil*.09,exposure};
}
function marketWeather(s,t=s.t,hq=s.hq){
 const w=weather(t,s.archiveOffset,hq);
 return {...w,geo:geopolitical(s,t,hq)};
}
const scenarioDefs=[["winter","Début janvier"],["storm","Coup de vent"],["cloud","Ciel très couvert"],["negative","Prix négatif"],["peak","Pointe de demande"]];
const regionScenarios={};
function forScenario(k,hq="aix"){
 const a=getArchive();if(!a||!Object.hasOwn(a.scenarios,k))return null;
 const pack=typeof REGION_ARCHIVE==="undefined"?null:REGION_ARCHIVE, b=regionBook[hq], wx=pack?.series[hq], spot=pack?.markets[b?.bzn];
 if(hq!=="aix"&&(wx||spot)){
  regionScenarios[hq]??={};const v=regionScenarios[hq];
  if(v[k]!=null)return v[k];
  if(k==="negative"&&spot){let index=0;for(let i=1;i<spot.length;i++)if(spot[i]<spot[index])index=i;return v[k]=Math.floor(index/4);}
  if(k==="storm"&&wx){let index=0;for(let i=1;i<wx.length;i++)if(wx[i][4]>wx[index][4])index=i;return v[k]=index;}
  if(k==="cloud"&&wx){let index=130*24+13;for(let i=65*24+12;i<250*24;i+=24)if(wx[i][5]<wx[index][5])index=i;return v[k]=index;}
 }
 return a.scenarios[k];
}
const formatArchive=w=>w.archiveAt?hdate.format(w.archiveAt):"Archives indisponibles";
const miningUnit={asic:250,th:234,kw:3.510,capex:1150,working:1.75};
const BRIDGE_PRESETS={
 short:{hours:6,maxTotal:100,maxHour:20},mid:{hours:12,maxTotal:300,maxHour:35},day:{hours:24,maxTotal:750,maxHour:50}
};
const bridgeChoices=()=>Object.entries(BRIDGE_PRESETS).map(([key,p])=>({key,...p}));
const MINE_AUTO_HOLD=6; // six five-minute simulation steps
const mineAutoSupported=l=>l?.host==="local"&&(l.source??"grid")==="grid";
function mineAutoDecision(s,lot,{hngr,hangar,site,one,allocation,groupProfiles,poolData,soloData,poolPrice,poolNetwork,poolReward,poolFactor,
 soloPrice,soloNetwork,soloReward,shortage,siteLimit,freePower,exportable,importRoom,powerPrice,importPrice}){
 const setting=lot.autoDispatch;
 const stop=reason=>({enabled:true,mode:"idle",reason,mw:0,diverted:0,bought:0,margin:0,importPrice});
 if(lot.paused||!lot.started)return stop("Pause ou démarrage manuel requis.");
 if(lot.at>s.t||lot.wireAt==null||lot.wireAt>s.t||lot.resizeUntil>s.t||lot.serviceUntil>s.t)
  return stop("Installation, raccordement ou intervention en cours.");
 if(!hngr||hngr.stage!=="ready"||hngr.end!=null&&hngr.end<=s.t||lot.end!=null&&lot.end<=s.t)
  return stop("Hangar ou contrat indisponible.");
 if(!s.linked.includes(site)||shortage>1e-8)return stop("Les clients ou le raccordement sont prioritaires.");
 const rPool=poolData?allocation.pool:0,rSolo=soloData?allocation.solo:0;
 if(rPool+rSolo===0)return stop("Aucune machine affectée à un réseau disponible.");
 const reserved=Math.min(hangar?.cap??0,allocation.pool*one(groupProfiles.pool).watts+allocation.solo*one(groupProfiles.solo).watts+
  (allocation.reserve??0)*one(lot.profile).watts);
 const royalty=mineSoloRoyalty(lot);
 const calc=(profile)=>{
  const rig=one(profile), need=(rPool+rSolo)*rig.watts;
  if(need<=1e-8||need>reserved+1e-8)return null;
  const pool=poolData?rPool*rig.hash/poolNetwork*poolReward/24*poolFactor*poolPrice:0;
  const solo=soloData?rSolo*rig.hash/soloNetwork*soloReward/24*(1-royalty)*soloPrice:0;
  const hurdle=(pool+solo)*.99/need-(miningUnit.working+rig.service);
  const target=Math.min(need,siteLimit);
  const free=hurdle>0?Math.min(target,freePower):0;
  const diverted=hurdle>powerPrice?Math.min(Math.max(0,target-free),exportable):0;
  const bought=hurdle>importPrice?Math.min(Math.max(0,target-free-diverted),importRoom):0;
  const mw=free+diverted+bought, margin=mw*hurdle-diverted*powerPrice-bought*importPrice;
  return {enabled:true,mode:profile,mw,diverted,bought,margin,hurdle,importPrice};
 };
 const ranked=["eco","normal"].map(calc).filter(x=>x&&x.mw>1e-8&&x.margin>1e-6).sort((a,b)=>b.margin-a.margin);
 const prior=ranked.find(x=>x.mode===setting.lastMode), best=ranked[0];
 if(!best)return stop("Pas de courant rentable dans la puissance réservée.");
 if(setting.lastMode==="idle"&&s.t-(setting.since??s.t)<MINE_AUTO_HOLD)
  return stop("Délai avant redémarrage : évite les cycles marche / veille.");
 if(!prior&&best.margin<1)return stop("Gain attendu inférieur à 1 €/h : Auto attend une marge suffisante.");
 const selected=prior&&(s.t-(setting.since??s.t)<MINE_AUTO_HOLD||best.margin-prior.margin<1)?prior:best;
 return {...selected,reason:selected.bought>1e-8?"Import rentable au tarif du réseau, auxiliaires compris.":"Courant du groupe rentable au coût du moment."};
}

// Local service provider charges only metered energy during supervised production.
const mineHostedAutoRate=lot=>!["local","territorialsite"].includes(lot.host)&&Object.hasOwn(MINE_BOOK.hosts,lot.host)?Math.max(3,Math.round(MINE_BOOK.hosts[lot.host].rate*.1)):null;
function mineHostedAutoDecision(s,lot,rate,capacity,solar,one,allocation,market){
 const d=lot.hostedAutoDispatch, tariff=MINE_BOOK.hosts[lot.host].rate;
 const idle=reason=>({enabled:true,mode:"idle",rate,feeHour:0,reason,mw:0});
 if(lot.paused||!lot.started)return idle("Pause ou démarrage manuel requis.");
 if(lot.at>s.t||lot.serviceUntil>s.t||lot.resizeUntil>s.t||lot.end!=null&&lot.end<=s.t)
  return idle("Installation, intervention ou contrat indisponible.");
 if(lot.host==="madridsite"&&!madridOperational(s))return idle("Titre ou raccordement espagnol indisponible.");
 if(hash(Math.floor(s.t/12)*.93+lot.id*43.7)<mineDowntime(lot))return idle("Interruption hébergeur : ni production ni frais de pilotage.");
 if(s.cash<=0)return idle("Trésorerie indisponible pour les frais d’exploitation.");
 if(capacity<=1e-8)return idle("Capacité électrique ou de refroidissement indisponible.");
 const [pool,solo]=[market.poolData?allocation.pool:0,market.soloData?allocation.solo:0];
 const reserved=allocation.pool*one(mineGroupProfiles(lot).pool).watts+allocation.solo*one(mineGroupProfiles(lot).solo).watts;
 const ranked=["eco","normal"].map(mode=>{
  const rig=one(mode), demand=(pool+solo)*rig.watts, mw=Math.min(demand,capacity,reserved);
  if(mw<=1e-8)return null;
  const poolValue=pool?pool*rig.hash/market.poolNetwork*market.poolReward/24*market.poolFactor*market.poolPrice:0;
  const soloValue=solo?solo*rig.hash/market.soloNetwork*market.soloReward/24*(1-mineSoloRoyalty(lot))*market.soloPrice:0;
  const gross=(poolValue+soloValue)*.99*(mw/demand), feeHour=mw*rate;
  const margin=gross-mw*(miningUnit.working+rig.service)-Math.max(0,mw-solar)*tariff-feeHour;
  return {enabled:true,mode,rate,feeHour,mw,margin,reason:"Marge positive après énergie, entretien et pilotage."};
 }).filter(x=>x&&x.margin>1e-6).sort((a,b)=>b.margin-a.margin);
 const prior=ranked.find(x=>x.mode===d.lastMode), best=ranked[0];
 if(!best)return idle("Marge insuffisante au tarif complet de l’hébergeur.");
 if(d.lastMode==="idle"&&s.t-(d.since??s.t)<MINE_AUTO_HOLD)return idle("Délai avant redémarrage : évite les cycles marche / veille.");
 if(!prior&&best.margin<1)return idle("Gain attendu inférieur à 1 €/h après les frais.");
 return prior&&(s.t-(d.since??s.t)<MINE_AUTO_HOLD||best.margin-prior.margin<1)?prior:best;
}
function mineBridgeState(s,lot){
 const b=lot.bridge,p=typeof b?.key==="string"&&Object.hasOwn(BRIDGE_PRESETS,b.key)?BRIDGE_PRESETS[b.key]:null;
 return p?{...p,key:b.key,used:Math.max(0,b.used??0),end:b.end,active:b.end>s.t&&(b.used??0)<p.maxTotal-1e-8}:null;
}
function mineMayBridge(s,lot,lossHour){
 const b=mineBridgeState(s,lot);
 return !!b?.active&&Number.isFinite(lossHour)&&lossHour>=0&&lossHour<=b.maxHour+1e-8&&lossHour*STEP<=b.maxTotal-b.used+1e-8;
}
function mineRecordBridge(s,metrics){
 const rows=new Map(metrics.map(x=>[x.id,x]));
 for(const lot of s.mining.fleet){
  const b=mineBridgeState(s,lot), m=rows.get(lot.id);
  if(!b?.active||!Number.isFinite(m?.bridgeLoss)||m.bridgeLoss<=0)continue;
  const before=lot.bridge.used??0;lot.bridge.used=Math.min(b.maxTotal,before+m.bridgeLoss*STEP);
  if(before<b.maxTotal-1e-8&&lot.bridge.used>=b.maxTotal-1e-8)mineFleetJournal(s,lot,"Tolérance de perte épuisée · retour à Marge d’abord");
 }
}
function miningEconomy(s,w){
 const data=!!w.archive&&w.btcEUR>0, m=s.mining??blankMining(), ready=m.racks.filter(r=>r.at<=s.t).length;
 const pue=1.10+clamp((w.temp-18)*.006,0,.20), heat=clamp(1-Math.max(0,w.temp-32)*.017,.65,1), perTH=miningUnit.asic*miningUnit.th*heat, perMW=miningUnit.asic*miningUnit.kw/1000*pue;
 const btcHr=data?perTH/w.networkTH*w.rewardDay/24*.98:0, hrEUR=btcHr*(w.btcEUR??0), margin=hrEUR/perMW-miningUnit.working;
 return {data,m,ready,pue,heat,perTH,perMW,btcHr,hrEUR,margin,cap:ready*perMW};
}
function blankMining(){return {racks:[],mode:"off",wallet:0,totalBTC:0,totalMWh:0,totalFiat:0,autosell:true,ledger:mineNewLedger()};}
const rivalDefs=[
 {name:"Rivage Solaire",mix:"Solaire & stockage",gen:"solar",cash:24500,cap:38,focus:2,aggr:.19,scope:"local",ticker:"RVS",listing:"Place Lutèce",country:"France"},
 {name:"La Rhodanienne",mix:"Hydraulique & contrats",gen:"hydro",cash:32100,cap:54,focus:1,aggr:.24,scope:"local",ticker:"RHD",listing:"Place Brabançonne",country:"Belgique"},
 {name:"VoltAzur",mix:"Gaz & marchés",gen:"gas",cash:29200,cap:61,focus:3,aggr:.30,scope:"local",ticker:"VTZ",listing:"Marché Mainbogen",country:"Allemagne"},
 {name:"Flandre Flex",mix:"Éolien & flexibilité",gen:"wind",cash:44000,cap:88,scope:"europe",ticker:"FLX",listing:"Place de la Meuse",country:"Pays-Bas",city:"Rotterdam",hub:"bruxelles"},
 {name:"Nordhavn Énergie",mix:"Éolien maritime",gen:"wind",cash:52000,cap:112,scope:"europe",ticker:"NDH",listing:"Bourse du Sund",country:"Danemark",city:"Copenhague",hub:"berlin"},
 {name:"Meseta Solaire",mix:"Solaire & stockage",gen:"solar",cash:48000,cap:100,scope:"europe",ticker:"MSS",listing:"Place de la Meseta",country:"Espagne",city:"Madrid",hub:"madrid"},
 {name:"Danube Hydro",mix:"Hydraulique & contrats industriels",gen:"hydro",cash:42000,cap:94,scope:"europe",ticker:"DNH",listing:"Marché du Danube",country:"Autriche",city:"Vienne",hub:"berlin"},
 {name:"Pacific Baseline",mix:"Gaz & fourniture industrielle",gen:"gas",cash:77000,cap:180,scope:"world",ticker:"PBL",listing:"Marché du Golfe",country:"États-Unis",city:"Houston",ref:79},
 {name:"Kuroshio Réseaux",mix:"Éolien & équilibre réseau",gen:"wind",cash:69000,cap:145,scope:"world",ticker:"KRS",listing:"Bourse de la Baie",country:"Japon",city:"Tokyo",ref:83},
 {name:"SerraVerde Power",mix:"Hydraulique & énergie de base",gen:"hydro",cash:61000,cap:135,scope:"world",ticker:"SVP",listing:"Bourse du Plateau",country:"Brésil",city:"São Paulo",ref:64},
 {name:"Atlas Sunworks",mix:"Solaire & stockage de pointe",gen:"solar",cash:55000,cap:125,scope:"world",ticker:"ASW",listing:"Marché du Détroit",country:"Maroc",city:"Rabat",ref:70}
];
function newRival(d,i,t=0){
 const scheduled=d.scope!=="local"&&i%3!==1;
 return {i,name:d.name,gen:d.gen,cash:d.cash,cap:d.cap,won:0,lost:0,lastBid:0,
  projectAt:scheduled?t+(3+i%5)*288:0,projectAnnouncedAt:scheduled?t:null,last:scheduled?"Renfort annoncé.":d.scope==="local"?"Surveille les concessions":"Suit ses marchés régionaux."};
}
function blankRivals(){return rivalDefs.map((d,i)=>newRival(d,i));}
function rivalPublicNote(r,t,kind,text,z){
 r.last=text;r.lastAt=t;
 r.news=[{at:t,kind,text,...(Number.isInteger(z)?{z}:{})},...(r.news??[])].slice(0,8);
}
const rivalLegacyIncrement=r=>r.gen==="gas"?16:r.gen==="wind"?14:12;
const rivalIncrement=r=>Number.isFinite(r.projectMW)&&r.projectMW>0?r.projectMW:rivalLegacyIncrement(r);
const RIVAL_BUILD_COST={solar:4200,wind:6400,hydro:5400,gas:8200};
function rivalLocalInvestment(s,r,operatingCosts){
 const review=r.nextProjectReview??(r.lastProjectAt!=null?r.lastProjectAt+(12+r.i*3)*288:(2+r.i*2)*288);
 if(s.t<review)return;
 const unitCost=(RIVAL_BUILD_COST[r.gen]??6000)/rivalLegacyIncrement(r);
 // Reserve operating funds and finance a smaller phase, not a free expansion.
 const reserve=Math.max(2500,Math.ceil(operatingCosts*30));
 const affordable=Math.floor(Math.max(0,r.cash-reserve)*.25/unitCost);
 const mw=Math.min(Math.floor(rivalLegacyIncrement(r)*.67),affordable);
 if(mw<2){r.nextProjectReview=s.t+4*288;return;}
 const duration=(4+r.i+Math.floor(mw/4))*288;
 r.cash-=Math.ceil(mw*unitCost);r.projectMW=mw;r.projectAt=s.t+duration;r.projectAnnouncedAt=s.t;
 r.nextProjectReview=r.projectAt+(12+r.i*3)*288;
 rivalPublicNote(r,s.t,"investissement","Renfort de parc annoncé : "+mw+" MW en préparation.");
}
function rivalAnnouncement(s,r){
 if(!r||r.acquired||!(r.projectAt>s.t))return null;
 const names={wind:"Extension du parc éolien",solar:"Renfort de capacité solaire",hydro:"Renforcement du parc hydraulique",gas:"Nouvelle capacité gaz"};
 return {name:names[r.gen]??"Renfort de parc",mw:rivalIncrement(r),at:r.projectAt,announcedAt:r.projectAnnouncedAt??null};
}
const RIVAL_REPORT_DAYS=7;
const rivalFactor={solar:.26,wind:.37,hydro:.44,gas:.42};
function rivalDayMetrics(d,cap,w){
 const raw=commodities(w),daily=d.gen==="solar"?(w.loc?.[2]?.ghi??220)/1000*.06:d.gen==="hydro"?w.flow*.065:Math.max(0,w.price-90)*.0004;
 const variable=d.gen==="gas"?raw.gas/.41+40:d.gen==="hydro"?13:d.gen==="wind"?17:9;
 const reference=d.scope==="world"?d.ref+clamp((w.price-65)*.12,-12,20):61*.52+(w.price+(w.geo?.power??0))*.48;
 const volume=cap*24*rivalFactor[d.gen];
 // Negative prices are a disposal cost, not turnover. Ancillary services are operating revenue.
 const revenue=Math.max(0,reference)*volume/1000+cap*(.25+daily)*.4;
 const operatingCosts=(variable+Math.max(0,-reference))*volume/1000;
 return {revenue,operatingCosts};
}
function rivalReportWindow(x,end){
 const revenue=round(x.revenue),operatingCosts=round(x.operatingCosts);
 return {periodStart:end-RIVAL_REPORT_DAYS*288,periodEnd:end,revenue,operatingCosts,ebitda:round(revenue-operatingCosts),publishedAt:end,baseline:false};
}
function publicRivalReport(r){
 if(r.financialReports?.length)return {...r.financialReports[0],history:r.financialReports.map(x=>({...x}))};
 const d=rivalDefs[r.i], base=rivalDayMetrics(d,d.cap,{price:d.ref??65,flow:.6,gasPrice:34.2,peak:1,day:1});
 const q=rivalReportWindow({revenue:base.revenue*RIVAL_REPORT_DAYS,operatingCosts:base.operatingCosts*RIVAL_REPORT_DAYS},0);
 return {...q,periodStart:null,periodEnd:null,publishedAt:null,baseline:true,history:[]};
}
function enrich(s){s.mining??=blankMining();s.mining.fleet??=[];s.mining.buildings??=[];s.mining.buildingID??=1;s.mining.sideWallet??={};s.mining.fleetID??=1;s.mining.vaultRef??="";s.mining.fleetEnergy??=0;s.mining.fleetFiat??=0;s.mining.ledger??=mineNewLedger(s.t??0,false);s.rivals??=blankRivals();for(let i=0;i<rivalDefs.length;i++)s.rivals[i]??=newRival(rivalDefs[i],i,s.t);s.holds??={};s.archiveOffset??=0;s.rule??="rivals";if(!Object.hasOwn(s,"hq"))s.hq="aix";if(!Object.hasOwn(s,"difficulty"))s.difficulty="legacy";s.tutorial??="on";s.creditLine??=0;s.fundingSeenAt??=-1000;s.grantsWon??=0;s.subsidiaries??=[];s.business??="producer";s.supplyHome??=true;s.stakes??={};s.fuels??={gas:0,oil:0,h2:0,h2Plants:[],h2Mode:"off",h2Made:0};s.missionOffers??=[];s.missionDone??=0;s.nextMission??=0;s.failedMissions??=0;s.projects??=[];s.projectSeq??=1;s.municipalPaid??={};s.carbon??={bank:0,auto:true,direct:0,expense:0,lastPenalty:0};s.flex??=false;s.flexTicks??=0;s.lastIncident??=-288;s.unservedCritical??=0;s.flexEnergy??=0;return s;}
// Participation is a financial contract, not geographic ownership. Only a local cession can add an owned sector.
const CONCESSION_MAX_FINANCE=2, CONCESSION_REVIEW=36, CONCESSION_SETTLEMENT=864;
function concessionCapitalOffer(s,r){
 const d=rivalDefs[r?.i], opened=r?.projectAt;
 if(!d||r.acquired||!["local","europe"].includes(d.scope)||!(opened>s.t+72))return null;
 if(s.concessionBook?.funds?.some(x=>x.i===r.i&&x.projectAt===opened))return null;
 const active=s.concessionBook?.funds?.filter(x=>x.status==="active").length??0;
 const nominal=(RIVAL_BUILD_COST[r.gen]??6000)*rivalIncrement(r)/rivalLegacyIncrement(r);
 // Quotes remain stable for the life of the advertised project; only selected mandates seek partners.
 if(r.i!==5&&hash(opened*.069+r.i*76.231)>.58)return null;
 const amount=Math.min(2500,Math.max(450,Math.round(nominal*(.16+hash(opened*.031+r.i*91.4)*.10))));
 const upside=r.gen==="gas"?14:r.gen==="wind"?11:10, floor=r.gen==="gas"?62:70;
 const place=d.scope==="local"?zoneAt(s,d.focus).name:d.city;
 const hub=d.scope==="local"?s.hq:Object.entries(regionBook).find(([,region])=>region.name===d.city)?.[0]??null;
 return {type:"capital",i:r.i,name:r.name,place,hub,scope:d.scope,project:rivalAnnouncement(s,r).name,mw:rivalIncrement(r),
  amount,upside,floor,projectAt:opened,until:opened-72,at:opened+CONCESSION_SETTLEMENT,available:active<CONCESSION_MAX_FINANCE&&s.cash>=amount,
  token:["cp",r.i,opened,amount].join("-")};
}
function concessionSaleOffer(s,z){
 if(!Number.isInteger(z)||z<1||z>=zoneList(s).length||s.owned.includes(z)||s.bid?.z===z)return null;
 const h=s.holds[z],r=s.rivals[h?.i],d=rivalDefs[h?.i];
 if(!h||!r||r.acquired||d.scope!=="local"||h.at<=s.t+CONCESSION_REVIEW||s.concessionBook?.transfer?.status==="pending")return null;
 if(s.concessionBook?.recent?.some(x=>x.type==="sale"&&x.z===z&&x.holdAt===h.at))return null;
 if(hash(h.at*.047+z*39.13+r.i*171.68)>.69)return null;
 const territory=zoneAt(s,z), amount=Math.min(30000,Math.max(350,Math.round(territory.fee*(1.24+.20*hash(r.i*41.17+h.at*.013)))));
 return {type:"sale",i:r.i,z,name:r.name,place:territory.name,amount,until:h.at-CONCESSION_REVIEW,holdAt:h.at,hours:CONCESSION_REVIEW/12,available:s.cash>=amount,
  token:["cs",r.i,z,h.at,amount].join("-")};
}
function concessionDesk(s){
 if(s.rule==="solo"||!s.hq)return {capital:[],sales:[],pending:null,positions:[]};
 const book=s.concessionBook;
 const clean=x=>x?Object.fromEntries(Object.entries(x).filter(([k])=>k!=="holdAt")):null;
 return {capital:s.rivals.map(r=>concessionCapitalOffer(s,r)).filter(Boolean),sales:[1,2,3].map(z=>concessionSaleOffer(s,z)).filter(Boolean),
  pending:clean(book?.transfer??null),positions:[...(book?.funds??[]).filter(x=>x.status==="active"),...(book?.recent??[])].map(clean)};
}
function concessionRecord(n,row){
 const book=n.concessionBook;book.recent=[row,...book.recent].slice(0,10);
}
function concessionAct(n,a){
 const q=a.type==="concessionCapital"?concessionCapitalOffer(n,n.rivals[a.id]):concessionSaleOffer(n,a.z);
 if(!q||a.id!==q.i||a.quote!==q.token)return {ok:false,msg:"Cette offre n’est plus valable. Rouvre le devis."};
 if(!q.available)return {ok:false,msg:"Trésorerie insuffisante ou plafond de dossiers atteint."};
 n.concessionBook??={funds:[],transfer:null,recent:[]};
 n.cash-=q.amount;
 if(q.type==="capital"){
  n.rivals[q.i].cash+=q.amount;
  n.concessionBook.funds.push({type:"capital",i:q.i,name:q.name,place:q.place,scope:q.scope,project:q.project,projectAt:q.projectAt,at:q.at,amount:q.amount,upside:q.upside,floor:q.floor,status:"active"});
  rivalPublicNote(n.rivals[q.i],n.t,"capital","Un partenaire minoritaire a financé une part du développement annoncé.");
  return {ok:true,msg:"Partenariat signé : "+q.amount+" k€ versés au constructeur. Aucun droit territorial transféré."};
 }
 n.concessionBook.transfer={type:"sale",i:q.i,z:q.z,name:q.name,place:q.place,amount:q.amount,at:n.t+CONCESSION_REVIEW,holdAt:q.holdAt,status:"pending"};
 return {ok:true,msg:"Offre de cession transmise : "+q.amount+" k€ consignés. Réponse dans 3 h simulées."};
}
function concessionTick(n){
 const book=n.concessionBook;if(!book)return;
 const x=book.transfer;
 if(x&&x.at<=n.t){
  const h=n.holds[x.z], r=n.rivals[x.i];
  const valid=h?.i===x.i&&h.at===x.holdAt&&h.at>n.t&&r&&!r.acquired&&!n.owned.includes(x.z)&&n.bid?.z!==x.z;
  const accepted=valid&&hash(x.holdAt*.021+x.z*611.9+x.i*719.6)<.78;
  if(accepted){n.owned.push(x.z);delete n.holds[x.z];r.cash+=x.amount;rivalPublicNote(r,n.t,"concession","Droit local cédé au groupe opérateur.");}
  else bankPost(n,x.amount,"Restitution · droit de concession refusé");
  concessionRecord(n,{...x,status:accepted?"transferred":"declined",settledAt:n.t,paid:accepted?0:x.amount});
  add(n,accepted?"Droit de concession acquis : "+x.place+". Raccordement et autorisations restent à ta charge.":"Cession non conclue à "+x.place+" : "+x.amount+" k€ restitués.");book.transfer=null;
 }
 for(const f of book.funds){
  if(f.at>n.t||f.status!=="active")continue;
  const r=n.rivals[f.i], delivered=r?.lastProjectAt===f.projectAt, report=r?publicRivalReport(r):null;
  const okay=delivered&&!r.acquired&&report?.ebitda>0&&hash(f.projectAt*.093+f.i*460.17)<.84;
  const funded=Math.round(f.amount*(okay?1+f.upside/100:f.floor/100));
  // Seller solvency limits the contract's recovery; money is transferred, not created.
  const paid=Math.min(funded,Math.max(0,Math.floor(r?.cash??0)));
  if(r)r.cash-=paid;bankPost(n,paid,"Remboursement · soutien à une concession");
  f.status=paid>=f.amount?"settled":"loss";
  concessionRecord(n,{...f,paid,settledAt:n.t});
  add(n,"Partenariat "+f.name+" · "+f.place+" : "+paid+" k€ versés sur "+f.amount+" k€ engagés.");
 }
 book.funds=book.funds.filter(f=>f.status==="active");
}
function rivalOffers(s,z){
 const w=weather(s.t,s.archiveOffset,s.hq), zone=zoneAt(s,z), recent=s.history.slice(-18), points=recent.length?recent.reduce((a,x)=>a+x.price,0)/recent.length:w.price;
 return (s.rivals??blankRivals()).filter(r=>!r.acquired&&rivalDefs[r.i].scope==="local").map(r=>{const d=rivalDefs[r.i], scale=d.focus===z?.17:.04;
 const stressed=r.cash<6500?.58:1, build=r.projectAt>s.t?.86:1;
 const factor=(1.03+scale+d.aggr*.72+clamp((points-61)/360,-.14,.20)+Math.min(.10,r.lost*.027)+.15*hash(Math.floor(s.t/96)*13+z*11+r.i))*stressed*build;
 const bid=Math.max(0,Math.min(Math.floor(r.cash*.35),Math.round(zone.fee*factor)));
 return {i:r.i,bid:bid>=zone.fee?bid:0};
 }).sort((a,b)=>b.bid-a.bid);
}
function rivalReserveConcession(s,day,active){
 if(day<2||day%2!==0||!active.length)return null;
 const available=[1,2,3].filter(z=>!s.owned.includes(z)&&!s.holds[z]&&s.bid?.z!==z&&(s.rivalReserveSeen?.[z]??-9999)+6*288<=s.t);
 if(!available.length)return null;
 for(let i=0;i<active.length;i++){
  const r=active[(day+i)%active.length];
  if(r.nextConcessionReview>s.t)continue;
  const focus=rivalDefs[r.i].focus,z=available.includes(focus)?focus:available[(day+r.i)%available.length];
  // A short reservation is an option, not the purchase of the concession.
  const fee=Math.max(80,Math.round(zoneAt(s,z).fee*.06));
  if(r.cash-fee<3500||fee>r.cash*.08)continue;
  r.cash-=fee;r.reservations=(r.reservations??0)+1;r.nextConcessionReview=s.t+(7+r.i*2)*288;
  (s.rivalReserveSeen??={})[z]=s.t;s.holds[z]={i:r.i,at:s.t+288};
  rivalPublicNote(r,s.t,"concession","Option réservée sur "+zoneAt(s,z).name+" pour 24 h.",z);
  competitionNote(s,r,"concession","Option de secteur réservée pour 24 h.",{z,amountCents:-fee*100000});
  add(s,r.name+" a réservé "+zoneAt(s,z).name+" pour 24 h simulées.");
  return {i:r.i,z,fee};
 }
 return null;
}
function rivalDay(s,w){
 const cachedWeather=new Map();
 for(const r of s.rivals){
  if(r.acquired)continue;
  const d=rivalDefs[r.i];
  if(d.hub&&!cachedWeather.has(d.hub))cachedWeather.set(d.hub,marketWeather(s,Math.max(0,s.t-1),d.hub));
  const weatherNow=cachedWeather.get(d.hub)??w, base=rivalDayMetrics(d,r.cap,weatherNow);
  const mine=s.rule==="rivals"&&typeof mineRivalResearchFlows==="function"?mineRivalResearchFlows(s,r,weatherNow,miningUnit.working):{revenue:0,operatingCosts:0};
  const revenue=base.revenue+mine.revenue,operatingCosts=base.operatingCosts+mine.operatingCosts;
  r.cash=Math.max(0,r.cash+revenue-operatingCosts);
  const current=r.financialOpening??={days:0,revenue:0,operatingCosts:0};
  current.days+=1;current.revenue+=revenue;current.operatingCosts+=operatingCosts;
  if(current.days===RIVAL_REPORT_DAYS){
   r.financialReports=[rivalReportWindow(current,s.t),...(r.financialReports??[])].slice(0,8);delete r.financialOpening;
   r.news=[{at:s.t,kind:"comptes",text:"Comptes de campagne publiés."},...(r.news??[])].slice(0,8);
  }
  if(r.projectAt===0&&d.scope==="local")rivalLocalInvestment(s,r,operatingCosts);
  else if(r.projectAt===0&&r.cash>24000&&Math.floor(s.t/288)%9===r.i*2%9){
   const cost=r.gen==="gas"?8200:r.gen==="hydro"?5400:r.gen==="wind"?6400:4200;
   r.cash-=cost;r.projectAt=s.t+(5+(d.scope==="world"?r.i%3:0))*288;r.projectAnnouncedAt=s.t;rivalPublicNote(r,s.t,"investissement","Renfort de parc annoncé : "+rivalIncrement(r)+" MW en préparation.");
  }
 }
}
function windCurve(v,spec){
 const lo=spec?.cutIn??3,nom=spec?.rated??11.5,hi=spec?.cutOut??22.5;
 return v<lo||v>=hi?0:clamp((v**3-lo**3)/(nom**3-lo**3),0,1);
}
const INTERVENTION=135;
const FLEX_MAX_TICKS=24, FLEX_RATE=38;
const fixedOffer=()=>({mw:18,rate:84,fee:6,ticks:864});
const supplyOffers=()=>[{key:"regulier",name:"Continuité 98 %",ticks:288,target:.98,reward:420},{key:"pointe",name:"Garantie 99,5 %",ticks:576,target:.995,reward:950}];
function logContract(s,row){s.contractRegister=[row,...(s.contractRegister??[])].slice(0,12);}

function capacityExchange(s,w){return s.exchange*(w.storm?.65:1)*(s.incident?.at>s.t?.45:1)*(1-(w.geo?.capacity??0));}
function systemAlerts(n,p){
 const tone=p.client.critical.unserved>.01?"critique":p.shortage>.05?"déficit":p.flexMW>.05?"effacement":"normal";
 if(tone!==n.lastBalanceAlert&&tone!=="normal")add(n,tone==="critique"?"ALERTE : la fourniture prioritaire est touchée.":tone==="déficit"?"Tension réseau : fourniture partiellement interrompue.":"Flexibilité : l’industrie a réduit sa demande.");
 if(n.lastBalanceAlert&&n.lastBalanceAlert!=="normal"&&tone==="normal")add(n,"Équilibre rétabli. Plus de déficit ni d’effacement.");
 n.lastBalanceAlert=tone;
}
function commodities(w){
 const day=w.hourSample==null?w.day-1:Math.floor(w.hourSample/24);
 const baseOil=73+8*Math.sin(day*.072)+5*Math.cos(day*.153), oil=baseOil+(w.geo?.oil??0);
 const gas=Math.max(12,w.gasPrice+.12*(baseOil-73)+6*Math.max(0,w.peak-1)+(w.geo?.gas??0));
 const h2=Math.max(1.8,3.6+.55*Math.sin(day*.11+.9)+.4*Math.cos(day*.038)+.024*(gas-34.2)+.002*Math.max(0,w.price-65));
 return {gas,oil,h2,co2:Math.max(25,72+6*Math.sin(day*.055)+.55*(gas-34.2))};
}
const FUEL_CHAIN={
 depot:{name:"Dépôt gaz naturel",commodity:"gas",cost:1550,hours:36,capacity:20000,rent:145},
 oilDepot:{name:"Terminal de fioul",commodity:"oil",cost:980,hours:30,capacity:5000,rent:90},
 h2Depot:{name:"Stockage d’hydrogène",commodity:"h2",cost:2100,hours:48,capacity:6000,rent:185},
 group:{name:"Groupe autonome au gaz",commodity:"gas",cost:360,hours:18,power:1.25},
 oilGroup:{name:"Groupe autonome au fioul",commodity:"oil",cost:230,hours:14,power:1.10},
 feedCost:80,feedHours:6,deliveryHours:4,electricCost:28,electricHours:3
};
const fuelChainKinds=["depot","oilDepot","h2Depot","group","oilGroup"];
const GAS_CAPACITY={
 group:[{target:2.5,cost:290,hours:18},{target:5,cost:520,hours:30}],
 depot:[{target:40000,cost:980,leaseCost:105,renewExtra:95,hours:24},{target:80000,cost:1580,leaseCost:175,renewExtra:150,hours:36}]
};
const fuelOrderLimit=Math.max(...fuelChainKinds.map(k=>FUEL_CHAIN[k].capacity??0),...GAS_CAPACITY.depot.map(m=>m.target));
function gasRenewCost(a,tier=a.extensionTier??0){
 return FUEL_CHAIN[a.key].rent+(a.key==="depot"?GAS_CAPACITY.depot.slice(0,tier).reduce((n,x)=>n+x.renewExtra,0):0);
}
function gasRenewQuote(s,d){
 if(!d||d.kind!=="leased"||!Number.isSafeInteger(d.leaseEnd)||d.leaseEnd>s.t+7*288||!FUEL_CHAIN[d.key]?.rent)return null;
 const tier=d.extension?.tier??d.extensionTier??0;
 return {cost:gasRenewCost(d,tier),tier,previousEnd:d.leaseEnd,nextEnd:Math.max(s.t,d.leaseEnd)+30*288};
}
function gasExtensionQuote(s,a){
 if(!a||!Object.hasOwn(GAS_CAPACITY,a.key)||a.at>s.t||a.extension||!s.owned.includes(a.z))return null;
 const tier=(a.extensionTier??0)+1, spec=GAS_CAPACITY[a.key][tier-1];
 if(!spec)return null;
 const leased=a.kind==="leased", until=s.t+spec.hours*12;
 if(leased&&a.leaseEnd<=until)return null;
 return {tier,target:spec.target,cost:leased?spec.leaseCost:spec.cost,hours:spec.hours,renewCost:leased?gasRenewCost(a,tier):null};
}
const fuelOrderQuantity=n=>Number.isSafeInteger(n)&&n>=1&&n<=fuelOrderLimit;
const fuelDepotKey={gas:"depot",oil:"oilDepot",h2:"h2Depot"};
const fuelGroupKey={gas:"group",oil:"oilGroup"};
const fuelChainDepot=(s,z,key)=>s.fuelInfrastructure?.find(a=>a.z===z&&a.key===fuelDepotKey[key])??null;
const fuelChainGroup=(s,z,key)=>s.fuelInfrastructure?.find(a=>a.z===z&&a.key===fuelGroupKey[key])??null;
const fuelChainReady=(a,t)=>!!a&&a.on&&a.at<=t&&(a.leaseEnd==null||a.leaseEnd>t);
function fuelChainForLot(s,lot){
 const key=lot.source==="gas"?"gas":lot.source==="diesel"?"oil":null;
 const strict=!!key&&lot.host==="local"&&lot.supplyChain===true;
 const z=lot.site??0,group=key?fuelChainGroup(s,z,key):null,depot=key?fuelChainDepot(s,z,key):null;
 const t=s.t, feed=group?.feedAt;
 const reason=!depot?"Construis ou loue un dépôt dans le secteur du lot.":
  depot.at>t?"Le dépôt est en construction.":depot.leaseEnd!=null&&depot.leaseEnd<=t?"Le contrat de stockage a expiré.":!depot.on?"Mets le dépôt en service dans Énergie.":
  !group?"Construis un groupe autonome dans le même secteur.":group.at>t?"Le groupe autonome est en construction.":
  feed==null?"Construis la conduite entre le dépôt et le groupe.":feed>t?"La conduite est en chantier ou en essais.":
  !group.on?"Démarre le groupe dans Énergie.":null;
 return {strict,key,group,depot,ready:!strict||!reason,reason:key?reason:null};
}
function freightTariff(s,z,key){
 const land=localLand(s.hq,z), km=siteRoad(zoneAt(s,0).geo,zoneAt(s,z).geo,land.access);
 const coefficient={gas:.035,oil:.16,h2:.065}[key], base={gas:.8,oil:1.15,h2:1.6}[key];
 return {km,hours:Math.max(FUEL_CHAIN.deliveryHours,Math.ceil(3+km/50+land.delay*.22)),baseFee:{gas:5,oil:4,h2:6}[key],unitFee:Math.round((base+coefficient*km)*100)/100};
}
function fuelOrderQuote(s,d,kind,amount,prices){
 const key=FUEL_CHAIN[d?.key]?.commodity;
 if(!key||!Object.hasOwn(fuelDepotKey,key)||d.key!==fuelDepotKey[key]||!fuelOrderQuantity(amount)||amount>d.capacity||!["stock","market","sell"].includes(kind)||kind==="market"&&key==="h2")return null;
 const trip=freightTariff(s,d.z,key),freight=trip.baseFee+amount*trip.unitFee/1000;
 const commodity=kind==="stock"?0:amount*prices[key]*(kind==="market"?1.05:.95)/1000;
 return {...trip,key,commodity,freight,total:kind==="sell"?commodity-freight:commodity+freight};
}
const gasMarketPrice=(s,d,quantity,kind="market")=>fuelOrderQuote(s,d,kind,quantity,crisisCommodities(s,marketWeather(s)));
const gasSalePrice=(s,d,quantity)=>fuelOrderQuote(s,d,"sell",quantity,crisisCommodities(s,marketWeather(s)));
function fuelGroupTelemetry(s,p,group){
 const fuel=FUEL_CHAIN[group.key].commodity, source=fuel==="gas"?"gas":"diesel";
 const depot=fuelChainDepot(s,group.z,fuel), spec=MINE_BOOK.power[source], lots=[];
 let fuelPerHour=0,carbonPerHour=0,outputMW=0;
 for(const lot of s.mining.fleet??[]){
  if(lot.host!=="local"||lot.source!==source||(lot.site??0)!==group.z||lot.end!=null&&lot.end<=s.t)continue;
  const r=p.fleetRows.find(x=>x.id===lot.id);if(!r)continue;
  const linked=Boolean(r.autonomy?.strict&&r.autonomy.groupID===group.id);
  const mw=linked?r.mw:0, fuelHour=linked?r.fuel/STEP:0;
  outputMW+=mw;fuelPerHour+=fuelHour;carbonPerHour+=linked?r.co2/STEP:0;
  lots.push({id:lot.id,linked,outputMW:mw,fuelPerHour:fuelHour,state:linked?r.state:"Ancienne alimentation : ce lot ne tire pas sur ce groupe."});
 }
 const auxiliary=p.gasSurplus?.[group.id],auxMW=(auxiliary?.soldMW??0)+(auxiliary?.storedMW??0);
 // Group telemetry accounts for both the private mine circuit and the dedicated surplus circuit.
 const privateMW=p.privateGroupMW?.[group.id]??0;
 const totalOutput=outputMW+auxMW+privateMW,totalFuel=fuelPerHour+(auxiliary?.fuelPerHour??0)+privateMW/spec.energy,totalCarbon=carbonPerHour+(auxiliary?.co2PerHour??0)+privateMW*spec.emission;
 const totalFuelCost=totalFuel*p.prices[fuel],totalCarbonCost=totalCarbon*p.prices.co2,totalService=totalOutput*spec.service;
 const totalCostPerHour=totalFuelCost+totalCarbonCost+totalService;
 const reason=group.at>s.t?"Groupe en chantier.":!group.on?"Groupe à l’arrêt.":!depot?"Aucun dépôt de ce combustible dans le secteur.":
  depot.leaseEnd!=null&&depot.leaseEnd<=s.t?"Bail du dépôt expiré.":!fuelChainReady(depot,s.t)?"Dépôt indisponible ou à l’arrêt.":
  group.feedAt==null?"Conduite de combustible à créer.":group.feedAt>s.t?"Conduite en essais.":
  privateMW>1e-8?"Le groupe alimente une liaison privée.":auxMW>1e-8?auxiliary.reason:outputMW>1e-8?"Le groupe alimente les lots actifs.":depot.stock<=1e-8?"Aucun combustible livré.":lots.find(x=>x.linked)?.state??
  (lots.length?"Aucun lot n’utilise la chaîne physique. Les lots historiques ont une autre alimentation.":"Aucun lot de minage de ce secteur n’est affecté à ce groupe.");
 return {outputMW:totalOutput,fuelPerHour:totalFuel,carbonPerHour:totalCarbon,fuelCostPerHour:totalFuelCost,carbonCostPerHour:totalCarbonCost,serviceCostPerHour:totalService,totalCostPerHour,
  unitCost:totalOutput>1e-8?totalCostPerHour/totalOutput:null,reason,lots};
}
const GAS_SURPLUS={wireCost:95,wireHours:6,maxThreshold:5000};
const gasSurplusModes=["off","sell","store","auto"];
const gasSurplusCanWire=(s,x)=>x?.key==="group"&&x.at<=s.t&&x.surplusWireAt==null&&s.owned.includes(x.z)&&s.linked.includes(x.z);
const gasSurplusBattery=(s,x,id)=>s.plants.find(a=>a.id===id&&a.k==="battery"&&a.z===x.z);
function gasSurplusDispatch(s,c){
 const {prices,powerPrice,marketRoom,zonePower,physicalFuelUse,physicalGroupMW,batteries,batteryBalances,spotPaused}=c;
 const spec=MINE_BOOK.power.gas, marginal=prices.gas/spec.energy+spec.emission*prices.co2+spec.service;
 const history=(s.history??[]).map(x=>x.price).filter(Number.isFinite).slice(-24),referencePrice=history.length?history.reduce((n,x)=>n+x,0)/history.length:powerPrice;
 const results={}, saleByZone={};let sale=0, input=0, co2=0, service=0;
 for(const group of s.fuelInfrastructure??[])if(group.key==="group"){
  const {z,id,power}=group, {mode="off",battery=null,threshold=0}=group.surplusPolicy??{};
  const d=fuelChainDepot(s,z,"gas"), b=batteries.find(b=>b.id===battery&&b.z===z);
  const wireAt=group.surplusWireAt??null, sellFloor=Math.max(threshold,marginal), storeFloor=b?Math.max(threshold,marginal/b.rte):null;
  const spareMW=Math.max(0,power-(physicalGroupMW[id]??0)), available=d?Math.max(0,d.stock-(physicalFuelUse[d.id]??0))*spec.energy/STEP:0;
  const options=batteries.filter(b=>b.z===z).map(b=>({id:b.id,name:assetSpec(gasSurplusBattery(s,group,b.id)).name,available:b.available,stored:batteryBalances[b.id]??0,capacity:b.capacity,rte:b.rte}));
  const storageValue=b?referencePrice*b.rte:null;
  const r=results[id]={mode,battery,threshold,storageValue,wireAt,...GAS_SURPLUS,canWire:gasSurplusCanWire(s,group),spotPrice:powerPrice,marginal,sellFloor,storeFloor,referencePrice,spareMW,soldMW:0,storedMW:0,retainedMWh:0,fuelPerHour:0,co2PerHour:0,reason:"",batteries:options};
  if(wireAt==null)r.reason="Liaison électrique dédiée à commander.";
  else if(wireAt>s.t)r.reason="Essais de la liaison électrique en cours.";
  else if(mode==="off")r.reason="Aucune affectation : choisis une consigne.";
  else if(!s.linked.includes(z)||!group.on||group.at>s.t||group.feedAt==null||group.feedAt>s.t||!fuelChainReady(d,s.t))r.reason="Groupe, dépôt ou raccordement indisponible.";
  else if(spareMW<=1e-8)r.reason="Toute la puissance disponible est affectée au minage.";
  else if(available<=1e-8)r.reason="Aucun combustible disponible après les usages prioritaires.";
  else{
   const salePhysical=Math.max(0,Math.min(marketRoom-sale,z?lineCapacity(s,z)-(zonePower[z]??0)-(saleByZone[z]??0):Infinity));
   const storePhysical=!spotPaused&&b?.available&&b.discharging<=1e-8&&b.intent!=="discharge"&&(s.storageArbitrage!==true||(b.wear<STORAGE_LIMITS.wearStop&&b.effective!=="emergency"&&(b.effective!=="auto"||b.intent==="charge")))?Math.max(0,Math.min(b.maxMW-b.charging,((b.ceilingMWh??b.capacity)-(batteryBalances[b.id]??0))/(STEP*b.eta))):0;
   const saleRoom=s.marketOn&&powerPrice>0&&powerPrice+1e-8>=sellFloor?salePhysical:0;
   const storeRoom=b&&referencePrice>0&&referencePrice+1e-8>=storeFloor?storePhysical:0;
   let remaining=Math.min(spareMW,available);
   const sell=()=>{r.soldMW=Math.min(remaining,saleRoom);remaining-=r.soldMW;};
   const store=()=>{r.storedMW=Math.min(remaining,storeRoom);remaining-=r.storedMW;};
   if(mode==="sell")sell();
   if(mode==="store")store();
   if(mode==="auto"){if(storeRoom>0&&storageValue>powerPrice){store();sell();}else{sell();store();}}
   const total=r.soldMW+r.storedMW;
   if(total>1e-8){
    const burn=total*STEP/spec.energy, emission=total*STEP*spec.emission;
    physicalFuelUse[d.id]=(physicalFuelUse[d.id]??0)+burn;physicalGroupMW[id]=(physicalGroupMW[id]??0)+total;
    r.fuelPerHour=burn/STEP;r.co2PerHour=emission/STEP;co2+=emission;service+=total*spec.service*STEP/1000;
    sale+=r.soldMW;saleByZone[z]=(saleByZone[z]??0)+r.soldMW;
    if(r.storedMW>1e-8){
     r.retainedMWh=r.storedMW*b.eta*STEP;input+=r.storedMW;b.charging+=r.storedMW;
     b.sources.push({id:null,groupId:id,mw:r.storedMW});
     batteryBalances[b.id]=Math.min(b.ceilingMWh??b.capacity,(batteryBalances[b.id]??0)+r.retainedMWh);
    }
    r.reason=r.soldMW>0&&r.storedMW>0?"Surplus partagé entre vente et stockage.":r.soldMW>0?"Surplus vendu sur le marché.":"Surplus envoyé à la batterie du secteur.";
   }else if(mode==="sell")r.reason=!s.marketOn?"Échanges au comptant coupés.":salePhysical<=1e-8?"Aucune capacité nette d’export disponible.":"Cours trop bas pour couvrir le seuil de vente.";
   else if(mode==="store"&&spotPaused)r.reason="Recharge en veille : plafond d’import spot dépassé.";
   else if(mode==="store")r.reason=storePhysical<=1e-8?"Batterie indisponible, pleine ou en consigne de décharge.":"Prix de référence insuffisant après pertes de stockage.";
   else{
    const saleBlock=!s.marketOn?"marché désactivé":salePhysical<=1e-8?"aucune capacité d’export":"cours inférieur au seuil de vente";
    const storeBlock=!b?"aucune batterie affectée":storePhysical<=1e-8?"batterie pleine, en décharge ou indisponible":"valeur après pertes inférieure au seuil";
    r.reason="En attente. Vente : "+saleBlock+". Stockage : "+storeBlock+".";
   }
  }
 }
 return {results,sale,input,co2,service};
}
function gasInfraView(s,p){
 const f=s.fuels??{},fmt=x=>x?{...x,surplus:x.key==="group"?p.gasSurplus?.[x.id]:undefined,extensionQuote:gasExtensionQuote(s,x),renewCost:x.kind==="leased"?gasRenewCost(x,x.extension?.tier??x.extensionTier??0):null,name:FUEL_CHAIN[x.key].name,ready:x.at<=s.t&&(x.leaseEnd==null||x.leaseEnd>s.t),expired:x.leaseEnd!=null&&x.leaseEnd<=s.t,
  fuelReady:x.power?(()=>{const d=fuelChainDepot(s,x.z,FUEL_CHAIN[x.key].commodity);return x.feedAt!=null&&x.feedAt<=s.t&&fuelChainReady(d,s.t)&&d.stock>1e-8;})():undefined,liveMW:p.physicalGroupMW?.[x.id]??0,
  telemetry:x.power?fuelGroupTelemetry(s,p,x):{outPerHour:(p.physicalFuelUse?.[x.id]??0)/STEP,inPerHour:(p.physicalFuelAdd?.[x.id]??0)/STEP}}:null;
 const sites=s.owned.map(z=>({z,label:zoneAt(s,z).name,depot:fmt(fuelChainDepot(s,z,"gas")),oilDepot:fmt(fuelChainDepot(s,z,"oil")),
  h2Depot:fmt(fuelChainDepot(s,z,"h2")),group:fmt(fuelChainGroup(s,z,"gas")),oilGroup:fmt(fuelChainGroup(s,z,"oil")),
  transport:Object.fromEntries(Object.entries(fuelDepotKey).map(([k,key])=>[key,freightTariff(s,z,k)]))}));
 return {sites,custody:{gas:f.gas??0,oil:f.oil??0,h2:f.h2??0},price:{gas:p.prices.gas,oil:p.prices.oil,h2:p.prices.h2},design:FUEL_CHAIN,sales:s.fuelDispatches??[]};
}
function fuelAgendaComplete(s,d,op,value,ref,seq=0,proceeds=null){
 const row={key:d.key,id:d.id,z:d.z,op,value,ref,seq,at:s.t,proceeds};
 s.fuelAgendaDone=[row,...(s.fuelAgendaDone??[])].slice(0,40);
}
function fuelChainTick(s,p){
 for(const d of s.fuelInfrastructure??[]){
  if(d.extension?.until<=s.t){
   const {tier}=d.extension, next=GAS_CAPACITY[d.key]?.[tier-1];
   if(next&&tier===(d.extensionTier??0)+1){
    if(d.key==="depot")d.capacity=next.target;else d.power=next.target;
    d.extensionTier=tier;
    fuelAgendaComplete(s,d,"extension",next.target,d.extension.ref);
    add(s,FUEL_CHAIN[d.key].name+" · extension livrée à "+zoneAt(s,d.z).name+" : "+next.target+(d.key==="depot"?" MWh PCI.":" MW électriques."));
   }
   delete d.extension;
  }
  if(d.capacity){
   d.stock=Math.max(0,d.stock-(p.physicalFuelUse?.[d.id]??0)+(p.physicalFuelAdd?.[d.id]??0));
   for(const [i,job] of (d.incoming??[]).entries())if(job.at<=s.t&&fuelChainReady(d,s.t)&&d.stock+job.amount<=d.capacity+1e-8){
    d.stock=Math.min(d.capacity,d.stock+job.amount);job.received=true;
    fuelAgendaComplete(s,d,"delivery",job.amount,job.ref,i);
    add(s,"Dépôt "+zoneAt(s,d.z).name+" · Livraison reçue : "+job.amount+" "+(d.key==="depot"?"MWh PCI de gaz":d.key==="oilDepot"?"barils de fioul":"kg d’hydrogène")+".");
   }
   d.incoming=(d.incoming??[]).filter(job=>!job.received);
   if(d.leaseEnd===s.t)add(s,"Contrat du dépôt de "+zoneAt(s,d.z).name+" échu. Stock conservé, mouvements suspendus.");
  }
  if(d.at===s.t)add(s,FUEL_CHAIN[d.key].name+" livré à "+zoneAt(s,d.z).name+". Mise en service manuelle nécessaire.");
  if(d.feedAt===s.t)add(s,"Conduite du groupe livrée à "+zoneAt(s,d.z).name+". Démarrage à confirmer.");
  if(d.surplusWireAt===s.t)add(s,"Liaison électrique du groupe livrée à "+zoneAt(s,d.z).name+". Choisis une consigne de surplus.");
 }
 for(const sale of s.fuelDispatches??[])if(sale.at<=s.t){
  const row=bankPost(s,sale.proceeds,"Vente livrée · "+({gas:"Gaz naturel",oil:"Fioul",h2:"Hydrogène"}[sale.key]??"Combustible"));
  if(sale.ref&&Number.isSafeInteger(sale.depotId)&&Number.isSafeInteger(sale.z)&&sale.depotKey){
   if(row)row.ref=sale.ref;
   fuelAgendaComplete(s,{key:sale.depotKey,id:sale.depotId,z:sale.z},"sale",sale.amount,sale.ref,0,sale.proceeds);
  }
  add(s,"Livraison de combustible vendue : "+round(sale.proceeds)+" k€ encaissés.");
 }
 if(s.fuelDispatches)s.fuelDispatches=s.fuelDispatches.filter(x=>x.at>s.t);
}
const depot={gas:80000,oil:8500,h2:12000,sizeGas:5000,sizeOil:1000,sizeH2:1000,h2Plant:6800,h2MW:5};
function competitionContext(s,w){
 const active=s.rule==="rivals", history=(s.history??[]).slice(-12).map(x=>x.price).filter(Number.isFinite);
 return {tick:s.t,playerCashCents:Math.round(s.cash*100000),priceEURPerMWh:w.price,
  volatilityEURPerMWh:history.length?Math.max(...history)-Math.min(...history):0,
  occupied:Object.keys(s.offshoreProjects??{}),sites:typeof offshoreCampaignSites==="function"?offshoreCampaignSites(s):[],
  windAt:z=>w.loc?.[z]?.wind??w.wind,
  rivals:active?s.rivals.filter(x=>!x.acquired).map(r=>({i:r.i,name:r.name,gen:r.gen,scope:rivalDefs[r.i].scope,focus:rivalDefs[r.i].focus,
   delivered:r.tendersDelivered??0,cashCents:Math.floor(Math.max(0,r.cash)*100000+1e-6)})):[]};
}
function competitionMarketPressure(s,w,z){
 if(typeof COMPETITION==="undefined"||s.rule!=="rivals"||!Object.keys(s.competition?.positions??{}).length)return {activePowerMW:0,deltaEURPerMWh:0};
 const f={tick:s.t,windAt:i=>w.loc?.[i]?.wind??w.wind,rivals:s.rivals.filter(k=>!k.acquired)};
 return COMPETITION.pressure(s.competition,f,z);
}
function competitionNote(s,r,kind,headline,opts={}){
 if(typeof COMPETITION==="undefined"||s.rule!=="rivals"||!r)return;
 const state=s.competition??=COMPETITION.blank(),place=Number.isInteger(opts.z)?zoneAt(s,opts.z)?.name:opts.place;
 COMPETITION.add(state,s.t,{...opts,rivalIndex:r.i,rivalName:r.name,kind,headline,place});
}
function competitionTick(s,w){
 if(typeof COMPETITION==="undefined"||s.rule!=="rivals")return;
 const state=s.competition, boundary=s.t%288===72;
 if(!boundary&&!state?.offers.some(o=>o.expires<=s.t)&&
    !state?.pacts.some(q=>q.due<=s.t)&&!Object.values(state?.rights??{}).some(v=>v<=s.t)&&
    !Object.values(state?.positions??{}).some(a=>s.rivals[a.i]?.acquired||a.until<=s.t||a.state==="reserved"&&a.readyAt<=s.t))return;
 const calc=COMPETITION.step(state,competitionContext(s,w));
 s.competition=calc.state;
 for(const r of calc.ledger)s.rivals[r.i].cash+=r.deltaCents/100000;
 for(const q of calc.settlements){
  if(q.rivalDeltaCents)s.rivals[q.i].cash+=q.rivalDeltaCents/100000;
  if(q.playerDeltaCents)bankPost(s,q.playerDeltaCents/100000,"Échéance · partenariat concurrent");
 }
}
function competitionView(s,p){
 const enabled=s.rule==="rivals";
 if(!enabled||typeof COMPETITION==="undefined")return {enabled,tick:s.t,entries:[],zones:[],positions:[],offers:[]};
 const f=competitionContext(s,p.w), state=s.competition??COMPETITION.blank();
 const positions=Object.values(state.positions).filter(a=>!s.rivals[a.i]?.acquired&&a.until>s.t).map(a=>({site:a.site,siteName:a.siteName,rivalName:a.rivalName,state:a.state,until:a.until,powerMW:a.state==="pilot"?a.powerMW:0}));
 const general=p.powerPrice-(p.competitionPressure?.deltaEURPerMWh??0);
 const zones=zoneList(s).map((z,i)=>{
  const v=i===0?p.competitionPressure:COMPETITION.pressure(state,f,i);
  return {z:i,place:z.name,...v,priceEURPerMWh:Math.round((i===0?p.powerPrice:general+v.deltaEURPerMWh)*100)/100,settled:i===0};
 });
 const offers=state.offers.filter(q=>q.expires>s.t).map(q=>{
  const refusal=COMPETITION.reason(state,f,q), partnership=q.kind==="partnership";
  const eur=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(q.payoutCents/100);
  return {id:q.id,kind:q.kind,rivalName:q.rivalName,title:partnership?"Cofinancer · "+q.place:"Racheter le droit d’instruction · "+q.place,
   detail:partnership?"Échéance dans 5 jours : "+eur+" si le pilote reste exploité, ou 80 % du capital si le pilote s’interrompt. Paiement réservé chez le concurrent.":"Exclusivité de cinq jours pour ouvrir le dossier maritime. Ni parc livré, ni frais de concession compris.",
   amountCents:q.amountCents,expires:q.expires,token:COMPETITION.token(q),available:!refusal,reason:refusal};
 });
 return {enabled,tick:s.t,entries:state.journal.slice(-42).reverse(),zones,positions,offers};
}

function rivalPrice(s,w){
 if(s.rule!=="rivals")return 0;
 return round(clamp((s.rivals??[]).filter(r=>!r.acquired&&(rivalDefs[r.i].scope==="local"||rivalDefs[r.i].scope==="europe"&&(regionBook[rivalDefs[r.i].hub]?.bzn===w.bzn))).reduce((sum,r)=>{
  const d=rivalDefs[r.i],newMW=Math.max(0,r.cap-d.cap),wind=w.loc?.[d.focus??0]??w;
  const active=r.gen==="solar"?clamp((wind.ghi??0)/700,0,1):r.gen==="hydro"?clamp(w.flow,0,1):r.gen==="wind"?clamp((wind.wind??w.wind)/12,0,1):clamp((w.price-65)/70,0,1);
  return sum-newMW*active*.34+(r.projectAt>s.t?1.5:0);
 },0),-20,8));
}
const PLANT_EVENTS={wind:["vibration","Vibrations anormales",5],solar:["inverter","Onduleur indisponible",3],hydro:["screen","Grille d’admission obstruée",6],gas:["instrument","Capteur de conduite indisponible",4],oil:["instrument","Capteur de conduite indisponible",4]};
function publicPlantEvent(s){
 const q=s.plantEvent;if(!q||q.until<=s.t)return null;
 const a=s.plants.find(x=>x.id===q.id),spec=a&&PLANT_EVENTS[a.k];
 return spec?{id:a.id,name:assetSpec(a).name,place:zoneAt(s,a.z).name,title:spec[1],at:q.at,until:q.until}:null;
}
function plantEventTick(s){
 if(s.plantEvent&&s.plantEvent.until<=s.t){
  const a=s.plants.find(x=>x.id===s.plantEvent.id);
  add(s,"Incident d’exploitation terminé"+(a?" : "+assetSpec(a).name:"")+". Installation de nouveau disponible selon sa consigne.");s.plantEvent=null;
 }
 if(s.plantEvent||s.t<864||s.t%288!==0)return;
 const day=Math.floor(s.t/288),seed=s.geoSeed??491;
 if(hash(seed*23+day*101+59)>.24)return;
 const pool=s.plants.filter(a=>Object.hasOwn(PLANT_EVENTS,a.k)&&a.readyAt<=s.t&&wired(a,s.t)&&s.linked.includes(a.z)&&a.on&&a.wear<100&&!(a.repairUntil>s.t)&&!(a.inspection?.until>s.t));
 const a=pool[Math.floor(hash(seed+day*67+11)*pool.length)];if(!a)return;
 const [kind,title,h]=PLANT_EVENTS[a.k];s.plantEvent={id:a.id,kind,at:s.t,until:s.t+(h+Math.floor(hash(seed+day*79)*3))*12};
 add(s,"Incident d’exploitation · "+assetSpec(a).name+" : "+title.toLowerCase()+". Indisponibilité temporaire.");
}
function fuelFeedView(s,a,key=a?.k,z=a?.z){
 if(key==="ccgt")key="gas";
 if(!a||!["gas","oil","h2"].includes(key))return null;
 const candidate=fuelChainDepot(s,z,key),dep=a.fuelDepotId!=null&&candidate?.id===a.fuelDepotId?candidate:null;
 const at=a.fuelFeedAt??null, required=key==="h2"||a.k==="ccgt"||!!a.fuelChain;
 const issue=a.fuelDepotId==null?"fuel-link":at==null||at>s.t?"fuel-works":!dep||!fuelChainReady(dep,s.t)?"fuel-depot":
  key!=="h2"&&dep.stock<=1e-8?"fuel-empty":null;
 const canConnect=!!candidate&&fuelChainReady(candidate,s.t)&&(candidate.id!==a.fuelDepotId)&&!(at>s.t);
 return {required,issue:required?issue:null,at,depot:dep,ready:required&&!issue,candidate,canConnect,
  fee:FUEL_CHAIN.feedCost,hours:FUEL_CHAIN.feedHours};
}
function publicFuelFeed(s,a,key=a?.k,z=a?.z){
 const f=fuelFeedView(s,a,key,z);if(!f)return null;
 return {required:f.required,issue:f.issue,at:f.at,depotID:f.depot?.id??null,ready:f.ready,
  stock:f.depot?.stock??null,capacity:f.depot?.capacity??null,depotAvailable:!!f.candidate&&fuelChainReady(f.candidate,s.t),
  canConnect:f.canConnect,fee:f.fee,hours:f.hours,unit:gasThermal(key)?"MWh":key==="oil"?"barils":"kg"};
}
function plantTelemetry(s,w,p){
 const event=publicPlantEvent(s), facts=(...rows)=>rows.filter(x=>Number.isFinite(x[1]));
 return Object.fromEntries(s.plants.map(a=>{
  const output=p.powers[a.id]??0,q=w.loc?.[a.z],z=zoneAt(s,a.z),k=assetSpec(a),velocity=techWind(a,w,z);
  let key, readings=[], until=null;
  const thermal=gasThermal(a.k)||a.k==="oil",variable=a.k==="ccgt"?p.ccgtMarginal:a.k==="gas"?p.marginal:p.oilMarginal;
  const intake=thermal?fuelFeedView(s,a):null;
  if(a.readyAt>s.t){key="build";until=a.readyAt;}
  else if(a.inspection?.until>s.t){key="inspection";until=a.inspection.until;}
  else if(a.repairUntil>s.t){key="repair";until=a.repairUntil;}
  else if(!s.linked.includes(a.z))key="no-sector";
  else if(needsHighLine(s,a))key="high-line";
  else if(a.wireAt===null)key="no-wire";
  else if(!wired(a,s.t)){key="wire";until=a.wireAt;}
  else if(a.wear>=100)key="worn";
  else if(intake?.issue){key=intake.issue;if(key==="fuel-works")until=intake.at;}
  else if(!a.on)key=a.inspectionRestart?"inspection-restart":"off";
  else if(event?.id===a.id){key="incident";until=event.until;}
  else if(a.k==="battery")key="storage";
  else if(a.k==="wind"){
   key=velocity>=(k.cutOut??22.5)?"wind-cutout":a.storm&&velocity>(k.restart??20)?"wind-restart":velocity<(k.cutIn??3)?"no-wind":velocity<(k.rated??11.5)?"low-wind":"generating";
   readings=facts(["Vent du modèle",velocity,"m/s"],["Démarrage",k.cutIn??3,"m/s"],["Pleine puissance",k.rated??11.5,"m/s"],["Coupure sécurité",k.cutOut??22.5,"m/s"]);
  }else if(a.k==="solar"){
   key=output<=1e-8?"no-light":output<k.cap*.75?"light-limited":"generating";
   readings=facts(["Irradiance",q?.ghi,"W/m²"],["Température de l’air",q?.temp??w.temp,"°C"]);
  }else if(a.k==="hydro"){
   key=output<=1e-8?"no-water":output<types.hydro.cap*.98?"flow-limited":"generating";
   readings=facts(["Indice de débit simulé",(q?.flow??w.flow)*100,"%"]);
  }else if(thermal){
   const d=p.dispatch[a.id],importBefore=d?.importBefore??0, covered=d?.covered??0;
   key=output>1e-8?"dispatched":importBefore>1e-8&&((covered>0&&s.hedge?.rate<variable)||(importBefore-covered>1e-8&&p.importPrice<variable))?"cheaper-import":"reserve";
   readings=facts(["Coût marginal local",variable,"€/MWh"],["Rendement électrique sur PCI",a.k==="ccgt"?58:null,"%"],["Import au comptant",s.marketOn?p.importPrice:null,"€/MWh"],["Import couvert avant cet appel",covered>0?covered:null,"MW"]);
  }else key=output>1e-8?"generating":"reserve";
  if((p.bottlenecks[a.id]??0)>1e-6){key="line-limit";readings.push(["Puissance retenue par la ligne",p.bottlenecks[a.id],"MW"]);}
  return [a.id,{key,readings,until,output,eventTitle:event?.id===a.id?event.title:null}];
 }));
}
function lineQuoteSector(s,z,points,voltage){
 if(!Number.isInteger(z)||z<1||!zoneAt(s,z)||typeof quoteLineRoute!=="function")return null;
 const q=quoteLineRoute(zoneAt(s,0).geo,zoneAt(s,z).geo,points,voltage);
 const upgrade=s.linked.includes(z), current=s.gridRoutes?.[z], pending=s.links.find(x=>x.z===z), previousCapacityMW=upgrade?lineCapacity(s,z):null;
 const status=!s.owned.includes(z)?"Concession requise.":current?.voltage==="hvdc"?"Interconnexion HVDC déjà en service.":hvdcPermitOpen(s).some(q=>q.z===z)?"Un dossier HVDC couvre déjà ce secteur.":pending?(pending.upgrade?"Un renforcement haute tension est déjà en chantier.":"Une liaison est déjà en chantier."):
  upgrade&&current?.voltage==="high"?"Ce secteur est déjà raccordé en haute tension.":
  upgrade&&voltage!=="high"?"Le secteur est déjà raccordé. Seul le renforcement haute tension est disponible.":
  upgrade&&q.valid&&q.capacityMW<=previousCapacityMW?"Ce tracé n’augmente pas la capacité. Choisis une liaison plus directe.":null;
 return {...q,z,upgrade,previousCapacityMW,valid:q.valid&&!status,reason:status??q.reason,
  at:Number.isFinite(q.ticks)?s.t+q.ticks:null,affordable:s.cash>=q.cost};
}
function publicLineRoutes(s){
 const active=Object.entries(s.gridRoutes??{}).map(([z,r])=>({...r,z:+z,linked:s.linked.includes(+z)}));
 const upgrades=s.links.filter(x=>x.upgrade&&x.route);
 // An old standard connection may not have a stored drawing. Show it before
 // the pending route so the Atlas still uses the live connection meanwhile.
 for(const l of upgrades)if(!active.some(x=>x.z===l.z)){
  active.push({z:l.z,voltage:"standard",capacityMW:lineCapacity(s,l.z),linked:true});
 }
 return [...active,...upgrades.map(l=>({...l.route,z:l.z,at:l.at,upgrade:true,linked:false}))];
}
function wirePlantQuote(s,id){
 const p=s.plants.find(x=>x.id===id);
 if(!p||p.readyAt>s.t||p.wireAt!==null||!s.linked.includes(p.z)||needsHighLine(s,p)||
    p.statePilot===true&&s.nuclearProgram?.stage!=="online")return null;
 return {assetId:p.id,model:assetSpec(p).name,z:p.z,cost:wireCost(p),ticks:72};
}
function turnkeyQuote(s,a){
 if(!a||a.readyAt>s.t||a.wireAt!==null||!s.owned.includes(a.z)||needsHighLine(s,a))return null;
 const scheduled=s.links.find(x=>x.z===a.z),needsSector=!s.linked.includes(a.z)&&!scheduled;
 if(needsSector&&typeof quoteLineRoute==="function"&&!lineQuoteSector(s,a.z,[],"standard")?.valid)return null;
 const manual=wireCost(a)+(needsSector?linkCost(a.z,s):0), base=Math.max(s.t,scheduled?.at??s.t)+(needsSector?288:0);
 return {manual,total:3*manual+350,at:base+72,needsSector};
}
// Stable endpoints in owned sectors. Coordinates are schematic in-game points.
function privateLinkEndpoints(s){
 const sources=[],targets=[],known=z=>s.owned.includes(z)&&zoneAt(s,z)?.geo;
 const entry=(list,key,name,z,offset)=>{
  if(!known(z))return;
  const [x,y]=zoneAt(s,z).geo;
  list.push({key,name,z,geo:[x+offset*(.004+((key.length+Number(key.split(":")[1])||1)%9)*.0014),y+offset*.003]});
 };
 for(const a of s.plants){
  const k=assetSpec(a);if(a.k==="battery")entry(targets,"battery:"+a.id,"Batterie nº "+a.id,a.z,1);
  else if(k&&(storageSupplier(a.k)||gasThermal(a.k)||a.k==="oil"))entry(sources,"plant:"+a.id,k.name+" · nº "+a.id,a.z,-1);
 }
 for(const x of offshoreCampaignView(s).sites)if(x.project?.stage==="online")entry(sources,"offshore:"+x.id,x.name+" · poste côtier",x.shoreZone,-1);
 for(const g of s.fuelInfrastructure??[])if(g.key==="group")entry(sources,"group:"+g.id,"Groupe autonome gaz nº "+g.id,g.z,-1);
 chiaFarms(s).forEach((f,i)=>{const id=chiaFarmId(f,i);entry(targets,"chia:"+id,"Ferme Chia nº "+id,f.site??0,1);});
 (s.fuels?.h2Plants??[]).forEach((h,i)=>{if(h&&typeof h==="object")entry(targets,"h2:"+(i+1),"Électrolyseur nº "+(i+1),h.z??0,1);});
 return {sources,targets};
}
function privateLinkQuote(s,a){
 const reject=reason=>({ok:false,reason});
 if(!PRIVATE_LINKS.validPair(a.sourceKey,a.targetKey,a.capacityMW))return reject("Sélection ou capacité invalide (1 kW à 20 MW).");
 const {sources,targets}=privateLinkEndpoints(s);
 const source=sources.find(x=>x.key===a.sourceKey),target=targets.find(x=>x.key===a.targetKey);
 if(!source||!target)return reject("Les deux ouvrages doivent appartenir à ta campagne.");
 if((s.privateLinks?.length??0)>=64)return reject("Plafond de 64 liaisons privées atteint.");
 if(s.privateLinks?.some(x=>x.sourceKey===source.key&&x.targetKey===target.key))return reject("Une liaison relie déjà ces deux ouvrages.");
 if(!s.linked.includes(source.z))return reject("Le secteur de la source ou le poste côtier n’est pas raccordé.");
 return PRIVATE_LINKS.quote(source,target,a.capacityMW,s.t);
}
function privateLinkView(s,p){return {...privateLinkEndpoints(s),tick:s.t,links:p.privateLinks??[]};}

function crisisCurve(s){return typeof ENERGY_CRISIS==="undefined"?{active:false,capacityDerate:0,gasDeltaEURPerMWhThermal:0,thermalDeltaEURPerMWh:0,spotPremiumEURPerMWh:0}:ENERGY_CRISIS.curve(s.energyCrisis,s.t);}
function crisisCommodities(s,w){const prices=commodities(w);prices.gas+=crisisCurve(s).gasDeltaEURPerMWhThermal;return prices;}
const dispatchProfiles=Object.freeze(["automatic","local","reserves"]);
const validSpotCeiling=x=>x===null||Number.isInteger(x)&&x>=0&&x<=3000;
// Direct bilateral contracts use residual grid headroom, never priority
// service. Quotes and receipts retain the commercial terms separately
// from dispatch; all amounts posted to cash are in integer euro cents.
const PPA_BOOK=Object.freeze({
 industrial:{label:"Industrie",buyer:"Ateliers Valmont",maxMW:20,rate:115,minRate:85,maxRate:145,penaltyRate:110},
 datacenter:{label:"Centre de données",buyer:"Pentagone Calcul",maxMW:28,rate:135,minRate:105,maxRate:170,penaltyRate:145}
});
const PPA_HISTORY_LIMIT=96,ppaRef=v=>typeof v==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
const ppaInput=a=>a&&Number.isInteger(a.z)&&a.z>=0&&a.z<=3&&typeof a.kind==="string"&&Object.hasOwn(PPA_BOOK,a.kind)&&
 Number.isInteger(a.mw)&&a.mw>=1&&a.mw<=28&&Number.isInteger(a.days)&&a.days>=7&&a.days<=180&&
 Number.isInteger(a.rate)&&a.rate>=85&&a.rate<=170?{z:a.z,kind:a.kind,mw:a.mw,days:a.days,rate:a.rate}:null;
const ppaLive=(s,q)=>!q.ended&&s.t<q.endAt;
const ppaRows=s=>s.ppaContracts??[];
const ppaReceipt=(s,ref)=>ppaRef(ref)?ppaRows(s).flatMap(q=>[q.signed,q.ended]).find(x=>x?.id===ref)??null:null;
const ppaIntent=a=>JSON.stringify(a.type==="ppaSign"?[a.type,a.quote,a.z,a.kind,a.mw,a.days,a.rate]:[a.type,a.quote,a.id]);
function ppaQuote(s,input){
 const a=ppaInput(input),fail=reason=>({ok:false,reason});
 if(!a)return fail("Renseigne un secteur, 1 à 28 MW, 7 à 180 jours et un prix entier.");
 const b=PPA_BOOK[a.kind],site=zoneAt(s,a.z);
 if(!site||!s.linked.includes(a.z))return fail("Ce secteur n’est pas raccordé.");
 if(ppaRows(s).length>=PPA_HISTORY_LIMIT)return fail("Le registre PPA a atteint sa capacité. Aucun reçu ne sera effacé.");
 if(ppaRows(s).some(q=>q.z===a.z&&q.kind===a.kind&&ppaLive(s,q)))return fail("Ce client est déjà engagé dans ce secteur.");
 const onLine=ppaRows(s).filter(q=>q.z===a.z&&ppaLive(s,q)).reduce((sum,q)=>sum+q.mw,0);
 const route=s.gridRoutes?.[a.z],dcm=(Number.isFinite(route?.lossRate)&&route.lossRate>0&&route.lossRate<1)?1-route.lossRate:1;
 const cap=Math.min(b.maxMW,a.z===0?48-onLine:Math.max(0,Math.floor(lineCapacity(s,a.z)*dcm-onLine)));
 if(a.mw>cap)return fail("Puissance au-dessus du plafond de transit ou de l’offre : "+cap+" MW.");
 if(a.rate<b.minRate||a.rate>b.maxRate)return fail("Le client accepte "+b.minRate+" à "+b.maxRate+" €/MWh.");
 const epoch=Math.floor(s.t/144),validUntil=(epoch+1)*144,
  token=["pp1",epoch,a.z,a.kind,a.mw,a.days,a.rate,cap].join(":");
 return {ok:true,...a,buyer:b.buyer,place:site.name,penaltyRate:b.penaltyRate,terminationCents:a.mw*a.rate*12*100,
  token,validUntil,startAt:s.t,endAt:s.t+a.days*288};
}
function ppaEndQuote(s,id){
 const q=ppaRows(s).find(a=>a.id===id);
 if(!q||!ppaLive(s,q))return {ok:false,reason:"Ce contrat n’est plus actif."};
 const feeCents=q.terminationCents;
 return {ok:true,id,token:["pe1",q.id,q.startAt,q.endAt,feeCents].join(":"),
  buyer:q.buyer,feeCents,affordable:s.cash>=feeCents/100000};
}
function ppaProjection(s,p){
 const active=ppaRows(s).filter(q=>ppaLive(s,q)),live=p.ppa;
 return {at:s.t,sites:s.linked.filter(z=>zoneAt(s,z)).map(z=>({z,place:zoneAt(s,z).name})),
  customers:Object.entries(PPA_BOOK).map(([kind,b])=>({kind,...b})),
  totals:{contractedMW:live.contractedMW,deliveredMW:live.deliveredMW,withheldMW:live.withheldMW,
   revenueCents:live.revenueCents,penaltyCents:live.penaltyCents},
  contracts:[...active,...ppaRows(s).filter(q=>!ppaLive(s,q)).slice(-12).reverse()].map(q=>{
   const current=live.rows.find(x=>x.id===q.id)??null;
   return {id:q.id,buyer:q.buyer,place:q.place,kind:q.kind,mw:q.mw,rate:q.rate,days:q.days,penaltyRate:q.penaltyRate,
    startAt:q.startAt,endAt:q.endAt,stats:q.stats,status:ppaLive(s,q)?"active":q.ended?"ended":"expired",
    signedRef:q.signed.id,endedRef:q.ended?.id??null,current,termination:ppaLive(s,q)?ppaEndQuote(s,q.id):null};
  })};
}
function ppaDispatch(s,{missing,ownRoom,importRoom,spend,spotAllowed,spotPaused}){
 const result={rows:[],contractedMW:0,deliveredMW:0,withheldMW:0,importMW:0,revenueCents:0,penaltyCents:0};
 for(const q of ppaRows(s)){
  if(!ppaLive(s,q))continue;
  let deliveredMW=0,importMW=0;
  let reason=missing>1e-8?"public-first":!s.linked.includes(q.z)?"disconnected":spotPaused?"spot-ceiling":null;
  if(!reason){
   const ownMW=Math.min(q.mw,ownRoom(q.z));
   // Cap the purchased top-up at the sale price (at the metre delivered)
   // and leave high-price decisions to the explicit operator threshold.
   if(spotAllowed(q.z,q.rate))importMW=Math.max(0,Math.min(q.mw-ownMW,importRoom(q.z)));
   deliveredMW=ownMW+importMW;
   if(deliveredMW>1e-10)spend(q.z,deliveredMW,importMW);
   if(deliveredMW+1e-8<q.mw)reason="capacity";
  }
  const withheldMW=Math.max(0,q.mw-deliveredMW),deliveredMWh=deliveredMW*STEP,withheldMWh=withheldMW*STEP;
  const revenueCents=Math.round(deliveredMWh*q.rate*100),penaltyCents=Math.round(withheldMWh*q.penaltyRate*100);
  result.rows.push({id:q.id,reason,deliveredMW,withheldMW,deliveredMWh,withheldMWh,importMW,revenueCents,penaltyCents});
  result.contractedMW+=q.mw;result.deliveredMW+=deliveredMW;result.withheldMW+=withheldMW;
  result.importMW+=importMW;result.revenueCents+=revenueCents;result.penaltyCents+=penaltyCents;
 }
 return result;
}
function ppaSettle(s,p){
 for(const row of p.ppa.rows){
  const stats=ppaRows(s).find(x=>x.id===row.id)?.stats;
  if(!stats)continue;
  for(const k of ["deliveredMWh","withheldMWh","revenueCents","penaltyCents"])stats[k]+=row[k];
  stats.lastAt=s.t;stats.lastReason=row.reason;
 }
}
function dispatchPolicy(s){
 const d=s.dispatchPolicy;
 return {profile:dispatchProfiles.includes(d?.profile)?d.profile:"automatic",spotCeil:validSpotCeiling(d?.spotCeil)?d.spotCeil:null};
}
function preview(s,settleBlocks=false,crisisChoice,crisisTarget){
 if(crisisChoice===undefined&&typeof ENERGY_CRISIS!=="undefined"){
  const active=ENERGY_CRISIS.activePolicy(s);
  if(active){
   const baseline=preview(s,settleBlocks,null);
   const candidate=preview(s,settleBlocks,active,s.crisisPolicy.target);
   return ENERGY_CRISIS.worseService(baseline.sectorTransport,candidate.sectorTransport)?{...baseline,crisisHeld:true}:candidate;
  }
 }

if(crisisChoice)s=ENERGY_CRISIS.policy(s,crisisChoice,crisisTarget);
const w=marketWeather(s), crisis=crisisCurve(s);
const prices=crisisCommodities(s,w),competitionPressure=competitionMarketPressure(s,w,0),legacyRivalDelta=rivalPrice(s,w);
let aiPriceDelta=legacyRivalDelta+competitionPressure.deltaEURPerMWh;
const priceImpact={reference:w.price,rivals:aiPriceDelta,gas:.33*(prices.gas-crisis.gasDeltaEURPerMWhThermal-(w.geo?.gas??0)-34.2),oil:.10*(prices.oil-(w.geo?.oil??0)-73),event:w.geo?.power??0,incident:s.incident?.at>s.t?8:0};
const basePrice=priceImpact.reference+priceImpact.rivals+priceImpact.gas+priceImpact.oil+priceImpact.event+priceImpact.incident;
const powerPrice=round(basePrice+crisis.spotPremiumEURPerMWh),inventory=s.fuels??{gas:0,oil:0,h2:0,h2Mode:"off",h2Plants:[]};
crisis.spotDeltaEURPerMWh=Math.round((powerPrice-round(basePrice))*100)/100;
if(crisis.active)priceImpact.gasCrisis=crisis.spotDeltaEURPerMWh;
if(competitionPressure.deltaEURPerMWh){
 const without=round(priceImpact.reference+legacyRivalDelta+priceImpact.gas+priceImpact.oil+priceImpact.event+priceImpact.incident+crisis.spotPremiumEURPerMWh);
 competitionPressure.deltaEURPerMWh=Math.round((powerPrice-without)*100)/100;
 aiPriceDelta=legacyRivalDelta+competitionPressure.deltaEURPerMWh;priceImpact.rivals=aiPriceDelta;
}
const zoneDemand=zoneList(s).map((z,i)=>{
 const t=w.loc?.[i]?.temp??w.temp, wx=clamp(Math.max(0,15-t)*(.004+i*.0008)+Math.max(0,t-26)*(.009+i*.0009),0,.23);
 return {projected:z.d*w.peak*(1+Math.min(.24,(w.day-1)*.00044))*(1+wx),wx,temp:t};
});
let demand=s.linked.reduce((n,z)=>n+(z===0&&!s.supplyHome?0:zoneDemand[z].projected),0);
const physicalFuelUse={},physicalFuelAdd={},physicalGroupMW={};
const limits=zoneDemand.map((_,z)=>!z?Infinity:s.linked.includes(z)?lineCapacity(s,z):0);
const ratios=zoneDemand.map((_,z)=>{
 const r=s.linked.includes(z)?s.gridRoutes?.[z]:null;
 return r&&Number.isFinite(r.lossRate)&&r.lossRate>0&&r.lossRate<1?1-r.lossRate:1;
});
const lossRatios=ratios.some(x=>x<1)?ratios:null;
const injection=zoneDemand.map(()=>0), meter=(z,powerMW)=>{injection[z]+=powerMW;};
const offshorePower=typeof lot4OffshoreSupply==="function"?lot4OffshoreSupply(s,w).map(x=>({...x})):[];
let requests=zoneDemand.map((row,z)=>{
 const mw=s.linked.includes(z)&&(z!==0||s.supplyHome)?row.projected:0;
 return [mw*.18,mw*.54,mw-mw*.18-mw*.54];
});
const solve=(sale=0)=>transportSectorBalance(injection,requests,limits,sale,STEP,lossRatios);
const deficit=()=>solve().deficitPowerMW;
function supplyRoom(z,offer){
 if(offer<=0)return 0;
 const before=deficit();
 meter(z,offer);const after=deficit(),usable=before-after;meter(z,-offer);
 if(!lossRatios)return offer-usable<1e-9?offer:Math.max(0,usable);
 if(usable<=1e-9)return 0;
 // Find generation at the source, not the reduced delivery at the sink.
 let lo=0,hi=offer;
 for(let i=0;i<37&&hi-lo>1e-9;i++){
  const m=(lo+hi)/2;meter(z,m);const enough=deficit()<=after+1e-11;meter(z,-m);
  if(enough)hi=m;else lo=m;
 }
 return hi;
}
let batteryCap=0,batteryMW=0,base=0,upkeep=0,advancedNuclearCost=0;const nuclearAdvanced={},h2Advanced={},h2Discharge={},h2Charge={};const event=publicPlantEvent(s),batteryByZone={},activeBatteries=new Set(),units=[],powers={},dispatch={},bottlenecks={},marginal=gasVariable(prices,"gas"),ccgtMarginal=gasVariable(prices,"ccgt"),oilMarginal=prices.oil/(1.7*.38)+.76*prices.co2+8;
for(const a of [...s.plants].sort((a,b)=>Number(!!a.model)-Number(!!b.model))){const k=assetSpec(a),z=zoneAt(s,a.z);
 const available=!!k&&a.readyAt<=s.t&&wired(a,s.t)&&!needsHighLine(s,a)&&!(a.repairUntil>s.t)&&!(a.inspection?.until>s.t)&&event?.id!==a.id&&s.linked.includes(a.z);
 if(NUCLEAR_ADV.key(a)){
  const service=a.lot7Maintenance, inService=!!service&&s.t>=service.startAt&&s.t<service.readyAt;
  const plan=NUCLEAR_ADV.preview(a,{tick:s.t,stepHours:STEP,available:available&&a.on&&a.wear<100&&!inService,maxMW:k.cap*(1-.0017*(a.wear??0)),
   temperatureC:w.loc?.[a.z]?.temp??w.temp,flowFactor:w.loc?.[a.z]?.flow??w.flow});
  nuclearAdvanced[a.id]={...plan,maintenance:service??null,status:inService?"maintenance":plan.status};
  const mw=plan.offeredMW;
  powers[a.id]=mw;base+=mw;meter(a.z,mw);
  advancedNuclearCost+=mw*plan.variableEURPerMWh*STEP/1000;
  if(available)upkeep+=k.up*(a.on?1:.4);
  continue;
 }
 if(!available)continue;if(a.k==="battery"){batteryCap+=k.cap;if(a.on&&a.wear<100){activeBatteries.add(a.id);batteryByZone[a.z]=(batteryByZone[a.z]??0)+effectiveBatteryMW(s,a);}}upkeep+=k.up*(a.on?1:.4);if(!a.on||a.wear>=100)continue;
const av=1-.0017*a.wear, accordUplift=accordNDHActive(s)?1.30:1;
if(gasThermal(a.k)||a.k==="oil"){
 const feed=fuelFeedView(s,a);if(feed.required&&!feed.ready)continue;
 units.push({a,p:Math.min(k.cap,k.cap*av*accordUplift),dep:feed.required?feed.depot:null,eff:gasThermal(a.k)?gasEfficiency(a.k):.38*1.7});continue;
}
if(a.k==="battery")continue;
const q=w.loc?.[a.z], velocity=techWind(a,w,z);
const f=a.k==="wind"?windCurve(velocity,k):a.k==="solar"?solarFactor(a,w,z):a.k==="nuclear"?.92:(q?.flow??w.flow);
const raw=a.k==="wind"&&a.storm&&velocity>(k.restart??20)?0:k.cap*(accordUplift===1?f*av:Math.min(1,f*av*accordUplift));
powers[a.id]=raw;base+=raw;meter(a.z,raw);
}
// Each subsea cable delivers into its shore node exactly once. The public
// transport solver then applies sector caps, storage and priority loads.
for(const x of offshorePower){meter(x.shoreZone,x.offeredMW);base+=x.offeredMW;}
batteryMW=Object.values(batteryByZone).reduce((total,mw)=>total+mw,0);
const mix7Rows=[], mix7ByZone={},research7Power={},research7Aux={},heat7Room=Object.fromEntries(s.linked.map(z=>[z,STEP*35*Math.max(0,Math.min(1,(22-(w.loc?.[z]?.temp??w.temp))/14))]));
let mix7Output=0,mix7Input=0,mix7Import=0,mix7Gas=0,mix7Heat=0,thoriumMW=0;
const research7Plan=s.research7?RESEARCH7.plan(s.research7,{t:s.t,dt:STEP,weather:{
 estuary:.45+.15*Math.sin(s.t/490),wave:Math.min(1,(w.wind??5)/18),sun:Math.max(0,Math.min(1,w.sun??0)),geothermal:.88,whiteSurvey:.7
 }}):null;
const mixGasAssigned={};
const feedGasHeadroom=z=>{
 const d=fuelChainDepot(s,z,"gas");
 return d&&fuelChainReady(d,s.t)?Math.max(0,d.capacity-d.stock-(mixGasAssigned[d.id]??0)):0;
};
const planMix=(asset,electricInputLimitMW)=>MIX7.preview(asset,{tick:s.t,stepHours:STEP,available:s.linked.includes(asset.z),site:mix7Site(s,asset.z),
 temperatureC:w.loc?.[asset.z]?.temp??w.temp,flowFactor:w.loc?.[asset.z]?.flow??w.flow,solarFactor:w.loc?.[asset.z]?.sun??w.sun,
 heatDemandMW:(heat7Room[asset.z]??0)/STEP,electricInputLimitMW,gasHeadroomMWh:feedGasHeadroom(asset.z),stormFactor:w.storm?1:0});
for(const a of MUTATION7.assets(s).filter(x=>!["thalasso","geothermal","biomethane"].includes(x.kind))){
 const m=planMix(a,0);if(!m)continue;
 const result=MIX7.settle(a,m,{actualOutputMW:m.outputMW,acceptedHeatMWh:m.heatMWh});
 const mw=result.generatedMWh/STEP;meter(a.z,mw);base+=mw;mix7Output+=mw;mix7Heat+=result.heatDeliveredMWh;
 mix7ByZone[a.z]=(mix7ByZone[a.z]??0)+mw;heat7Room[a.z]=Math.max(0,(heat7Room[a.z]??0)-result.heatDeliveredMWh);
 mix7Rows.push({id:a.id,kind:a.kind,...result});
}
if(research7Plan)for(const a of research7Plan.rows){
 const mw=s.linked.includes(a.z)?supplyRoom(a.z,a.maxOutputMW):0;
 research7Power[a.id]=mw;meter(a.z,mw);base+=mw;mix7Output+=mw;mix7ByZone[a.z]=(mix7ByZone[a.z]??0)+mw;
}
if(MUTATION7.phase(s)==="experimental-online"){
 const p=MUTATION7.projects(s).find(a=>a.kind==="thorium"&&a.status==="online");
 if(p&&s.linked.includes(p.z)){
  thoriumMW=supplyRoom(p.z,Math.min(35,LOT7_FISSION_FINANCE.thoriumCapacityMWh(s.fission7,"experimental-online")/STEP));
  meter(p.z,thoriumMW);base+=thoriumMW;mix7Output+=thoriumMW;mix7ByZone[p.z]=(mix7ByZone[p.z]??0)+thoriumMW;
 }
}
const normalExchange=capacityExchange(s,w), importPrice=powerPrice+12, originalDemand=demand;
const dispatchRule=dispatchPolicy(s), spotPaused=dispatchRule.spotCeil!==null&&importPrice>dispatchRule.spotCeil;
const critical=originalDemand*.18, domestic=originalDemand*.54, industrial=originalDemand-critical-domestic;
const storageMode=s.storageMode??"stop", batteries=storageForTransport(s,activeBatteries),batteryBalances=storageBalances(s);
batteryCap=batteries.reduce((sum,b)=>sum+b.capacity,0);
const guarded=s.storageArbitrage===true;
const storageTransfer=(b,amount,discharge,purpose)=>{
 if(!(amount>1e-9))return;
 if(discharge){b.discharging+=amount;b[purpose]+=amount;meter(b.z,amount);}
 else {b.charging+=amount;meter(b.z,-amount);}
 b.intent=discharge?"discharge":"charge";
};
const disRoom=b=>Math.max(0,Math.min(b.maxMW-b.discharging,
 (b.stored-(b.effective==="emergency"?0:b.floorMWh))*b.eta/STEP-b.discharging));
const chargeRoom=b=>Math.max(0,Math.min(b.maxMW-b.charging,(b.ceilingMWh-b.stored)/(STEP*b.eta)-b.charging));
const canDischarge=b=>b.available&&["auto","discharge","emergency"].includes(b.intent);
const canCharge=b=>!spotPaused&&b.available&&b.discharging<=1e-9&&["auto","charge"].includes(b.intent);
const exchange=normalExchange*(1-crisis.capacityDerate);
let renew=base,gas=0,oil=0,imported=0,exported=0,missing=deficit(),fixedMW=0;
let charged=0,discharged=0,chargeImports=0;
const hedged=s.hedge?.at>s.t&&s.marketOn&&(dispatchRule.profile!=="automatic"||importPrice>s.hedge.rate)?s.hedge:null;
const dispatchRouteMo=[];
if(dispatchRule.profile==="automatic")for(const b of batteries)if(canDischarge(b)){
 // Use a local battery where the feeder alone cannot serve local customers.
 // Manual dispatch may additionally back the shared grid, but only if it increases actual service.
 const target=b.z?Math.max(0,requests[b.z].reduce((a,v)=>a+v,0)-injection[b.z]-limits[b.z]):0;
 const legacyNeed=!guarded&&b.effective==="auto"&&base<demand&&(!s.marketOn||powerPrice>=5);
 const wanted=b.effective==="discharge"||legacyNeed?disRoom(b):Math.min(disRoom(b),target);
 storageTransfer(b,supplyRoom(b.z,wanted),true,"toDemandMW");
}
let legacyGas=0,legacyOil=0,physicalGas=0,physicalOil=0,ccgt=0;
const burn=kind=>{
 for(const u of units)if(u.a.k===kind){
  dispatch[u.a.id]={importBefore:imported,covered:fixedMW};
  const remaining=u.dep?Math.max(0,u.dep.stock-(physicalFuelUse[u.dep.id]??0)):Infinity;
  const fuelMax=remaining*u.eff/STEP;
  const v=supplyRoom(u.a.z,Math.min(u.p,fuelMax)), consumed=v===fuelMax?remaining:Math.min(remaining,v*STEP/u.eff);
  powers[u.a.id]=v;meter(u.a.z,v);
  if(u.dep&&consumed>1e-9)physicalFuelUse[u.dep.id]=(physicalFuelUse[u.dep.id]??0)+consumed;
  if(gasThermal(kind)){gas+=v;if(kind==="ccgt")ccgt+=v;if(u.dep)physicalGas+=consumed;else legacyGas+=v;}
  else{oil+=v;if(u.dep)physicalOil+=consumed;else legacyOil+=v;}
 }
};
const buy=(max,locked=false)=>{const v=supplyRoom(0,Math.min(max,Math.max(0,exchange-imported)));meter(0,v);imported+=v;if(locked)fixedMW=v;};
const cover=()=>{if(hedged)buy(hedged.mw,true);}, spotBuy=()=>{if(s.marketOn)buy(exchange);};
const storageSupport=(includeManual)=>{for(const b of batteries)if(canDischarge(b)&&(includeManual||b.effective!=="discharge"))
 storageTransfer(b,supplyRoom(b.z,disRoom(b)),true,"toDemandMW");};
const combine=()=>burn("ccgt"),turbine=()=>burn("gas"),fuelOil=()=>burn("oil");
const h2Hubs=LOT7_INFRA.hubs(s);
let h2AdvancedMW=0,h2AdvancedChargeMW=0,h2AdvancedImportMW=0;
const h2Peak=()=>{for(const h of h2Hubs){
 if(!s.linked.includes(h.z))continue;
 const plan=H2_ADV.plan(h,{dt:STEP,spotEUR:s.marketOn?powerPrice:null,deficitMW:deficit()});
 const mw=supplyRoom(h.z,plan.maxDischargeMW);
 if(mw>1e-8){h2Discharge[h.z]={plan,mw};h2AdvancedMW+=mw;meter(h.z,mw);}
}};
const stages={
 fixed:[hedged?.rate??Infinity,cover],
 storage:[Infinity,()=>storageSupport(true)],h2:[12,h2Peak],
 ccgt:[ccgtMarginal,combine],gas:[marginal,turbine],oil:[oilMarginal,fuelOil],
 spot:[importPrice,spotBuy]
};
const stagesOrder=dispatchRule.profile==="local"?["fixed","storage",...(h2Hubs.length?["h2"]:[]),"ccgt","gas","spot","oil"]:
 dispatchRule.profile==="reserves"?["fixed","spot","ccgt","gas","oil","storage",...(h2Hubs.length?["h2"]:[])]:
 ["ccgt","gas","oil",...(h2Hubs.length?["h2"]:[]),...(s.marketOn?["spot"]:[]),...(hedged?["fixed"]:[])].sort((a,b)=>stages[a][0]-stages[b][0]);
const mobilized=key=>key==="h2"?h2AdvancedMW:key==="fixed"?fixedMW:key==="spot"?imported-fixedMW:key==="storage"?batteries.reduce((a,b)=>a+b.toDemandMW,0):key==="ccgt"?ccgt:key==="gas"?gas-ccgt:oil;
for(const key of stagesOrder){stages[key][1]();dispatchRouteMo.push({key,mobilizedMW:Math.max(0,mobilized(key))});}
if(dispatchRule.profile==="automatic"){
 storageSupport(false);dispatchRouteMo.push({key:"storage",mobilizedMW:Math.max(0,mobilized("storage"))});
}
const preFlex=solve();
const flexMW=s.flex&&(s.flexTicks??0)<FLEX_MAX_TICKS?preFlex.sectors.reduce((a,x)=>{
 const v=Math.min(requests[x.z][2]*.35,x.deficitPowerMW);requests[x.z][2]-=v;return a+v;
},0):0;
demand-=flexMW;
let clientBalance=solve();
missing=clientBalance.deficitPowerMW;
const residual=clientBalance.sectors.map(x=>x.remainingPowerMW);
const ownRoom=z=>transportLoadRoom(residual,limits,z,0,lossRatios);
const importRoom=z=>Math.max(0,transportLoadRoom(residual,limits,z,Math.max(0,exchange-imported),lossRatios)-ownRoom(z));
const spend=(z,mw,bought=0)=>{
 residual[z]-=mw;
 const hubBuy=lossRatios&&z&&bought>0?transportHubEquivalent(residual[z]+bought,limits[z],ratios[z])-transportHubEquivalent(residual[z],limits[z],ratios[z]):bought;
 residual[0]+=hubBuy;imported+=hubBuy;
};
const ppa=ppaDispatch(s,{missing,spotPaused,ownRoom,importRoom,spend,
 spotAllowed:(z,rate)=>s.marketOn&&s.cash>0&&importPrice<=(ratios[z]??1)*rate});
const saleRoom=()=>s.marketOn&&powerPrice>0?Math.max(0,exchange-imported):0;
for(const b of batteries)if(canCharge(b)){
 const zone=b.z, localStranded=zone?Math.max(0,residual[zone]-limits[zone]):0;
 // Even if the integrated network is short, a saturated feeder can strand local energy.
 const sale=missing<=1e-9&&guarded&&b.effective==="auto"?Math.min(saleRoom(),ownRoom(0)):0;
 const surplus=missing<=1e-9?Math.max(0,ownRoom(zone)-sale):localStranded;
 const own=Math.min(chargeRoom(b),Math.max(localStranded,surplus));
 if(own>1e-9){
  storageTransfer(b,own,false);residual[zone]-=own;
  let left=own;
  const candidates=s.plants.filter(a=>a.z===zone&&storageSupplier(a.k)&&powers[a.id]>0)
   .sort((x,y)=>Number(y.id===b.source)-Number(x.id===b.source));
  for(const a of candidates){
   const used=batteries.flatMap(x=>x.sources).filter(x=>x.id===a.id).reduce((n,x)=>n+x.mw,0);
   const amount=Math.min(left,Math.max(0,powers[a.id]-used));
   if(amount>1e-9)b.sources.push({id:a.id,mw:amount});
   left-=amount;
  }
  if(left>1e-9)b.sources.push({id:null,mw:left});
 }
 if(missing<=1e-9&&s.marketOn&&b.policy==="market"&&batteries.every(x=>x.discharging<=1e-9)&&
    (b.effective==="charge"||(guarded?importPrice<=STORAGE_LIMITS.buyMax:powerPrice<5))){
  const buy=Math.min(chargeRoom(b),importRoom(zone),Math.max(0,s.cash*1000/(Math.max(importPrice,.00001)*STEP)));
  if(buy>1e-9){
   storageTransfer(b,buy,false);
   const beforeImport=imported;spend(zone,buy,buy);
   const purchased=lossRatios?imported-beforeImport:buy;meter(0,purchased);chargeImports+=purchased;b.importMW=purchased;
   b.sources.push({id:0,mw:buy,price:importPrice});
  }
 }
}
for(const b of batteries)if(canDischarge(b)&&(dispatchRule.profile!=="reserves"||b.effective!=="auto")&&b.charging<=1e-9&&b.effective!=="emergency"&&missing<=1e-9&&
 powerPrice>=b.minimumSale&&chargeImports<=1e-9){
 const exportHeadroom=Math.max(0,saleRoom()-ownRoom(0));
 const zoneRoom=b.z?Math.max(0,limits[b.z]-residual[b.z]):Infinity;
 const value=Math.min(disRoom(b),exportHeadroom,zoneRoom);
 storageTransfer(b,value,true,"toSurplusMW");residual[b.z]+=value;
}
for(const b of batteries){
 charged+=b.charging;discharged+=b.discharging;
 if(b.capacity>0)batteryBalances[b.id]=clamp(b.stored+(b.charging*b.eta-b.discharging/b.eta)*STEP,0,b.capacity);
 if(!b.reason&&spotPaused&&["charge","auto"].includes(b.effective)&&b.discharging<=1e-9)b.reason="Recharge en veille : plafond d’import spot dépassé";
 if(!b.reason&&guarded&&b.effective==="emergency"&&b.discharging<=1e-9)b.reason="Secours en veille : le réseau peut couvrir la demande";
 if(!b.reason&&guarded&&b.effective==="charge"&&b.stored>=b.ceilingMWh-1e-8)b.reason="Plafond de charge à 90 %";
 if(!b.reason&&guarded&&b.effective==="discharge"&&b.stored<=b.floorMWh+1e-8)b.reason="Réserve de 20 % protégée";
}
let excess=ownRoom(0);
const mine=miningEconomy(s,w);let mineMW=0,mineImport=0;
if(!spotPaused&&mine.data&&mine.m.mode!=="off"&&missing<1e-8){
 const exportValue=s.marketOn?Math.max(0,powerPrice):0;
 const excessValued=Math.min(excess,s.marketOn&&powerPrice>0?exchange:0);
 const otherwiseCurtailed=excess-excessValued;
 mineMW=mine.margin>0?Math.min(mine.cap,otherwiseCurtailed):0;
 if(mine.margin>exportValue)mineMW+=Math.min(mine.cap-mineMW,excessValued);
 excess-=mineMW;
 if(mine.m.mode==="market"&&s.marketOn&&mine.margin>importPrice&&excess<1e-8){mineImport=Math.min(Math.max(0,exchange-imported),mine.cap-mineMW);mineMW+=mineImport;}
}
spend(0,mineMW,mineImport);excess=ownRoom(0);
const legacyMW=mineMW, legacyImport=mineImport,btc=mine.perMW>0?mine.btcHr*legacyMW/mine.perMW*STEP:0; // The historic container has no new contract path.
const fleetRows=[], fleetTokens={}, fleetProduction={};
const mineContractBySite=Object.fromEntries(Object.values(s.mining.powerContracts??{}).filter(q=>q.active&&s.linked.includes(q.z)).map(q=>[q.z,q]));
const mineContractBooked={};
const mineContractRemaining=z=>Math.max(0,(mineContractBySite[z]?.kw??0)/1000-(mineContractBooked[z]??0));
const mineContractCanBuy=z=>s.cash>0&&!!mineContractBySite[z]&&(mineContractBySite[z].mode==="manual"||importPrice<=MINE_POWER_AUTO_SPOT_MAX);
const madridLoad={main:0,relief:0};
const territoryWeather=new Map();
const madridThermalLoad={main:{air:0,water:0,immersion:0},relief:{air:0,water:0,immersion:0}};
let madridSolarLeft=s.madridExclave?.solar?.stage==="live"?madridSolarOutput(s,weather,solarFactor):0;
let fleetRemote=0,fleetIsolated=0,fleetCosts=0,fleetHostedFees=0,fleetSales=0,fleetGas=0,fleetOil=0,fleetCO2=0,legacyComputeHeatMWh=0;
const powerGas=Math.min(inventory.gas,legacyGas/.41*STEP),powerOil=Math.min(inventory.oil,legacyOil/(.38*1.7)*STEP);
for(const lot of s.mining.fleet??[]){
 const territory=territoryLot(s,lot);
 const hngr=(s.mining.buildings??[]).find(b=>b.id===lot.building),hangar=hngr&&MINE_BOOK.buildings[hngr.kind],m=MINE_BOOK.machines[lot.machine],h=territory?{...MINE_BOOK.hosts[lot.host],rate:territory.terms.rate}:MINE_BOOK.hosts[lot.host],local=lot.host==="local",site=lot.site??0,source=lot.source??"grid",plant=MINE_BOOK.power[source],coins=mineGroupAssets(lot);
 const markets=Object.fromEntries(Object.keys(MINE_BOOK.assets).filter(a=>mineAssetMatches(lot.machine,a)).map(a=>[a,mineReprice(a,w)]));
 const [poolPrice,poolNetwork,poolReward]=markets[coins.pool]??[],[soloPrice,soloNetwork,soloReward]=markets[coins.solo]??[];
 const poolContract=minePoolTerms(lot,coins.pool,s.t,s.geoSeed),poolFactor=poolContract.factor;
 const poolData=poolPrice>0&&poolNetwork>0&&poolReward>0,soloData=soloPrice>0&&soloNetwork>0&&soloReward>0;
 if(territory&&!territoryWeather.has(territory.hub))territoryWeather.set(territory.hub,weather(s.t,s.archiveOffset,territory.hub));
 const regional=territoryWeather.get(territory?.hub);
 const temperature=territory?(regional?.loc?.[territory.z]?.temp??regional?.temp??w.temp):(w.loc?.[site]?.temp??w.temp),allocation=mineRewardAllocation(lot),manualProfiles=mineGroupProfiles(lot);
 const coolingFacility=lot.host==="madridsite"?{madridPue:madridCoolingSpec(s,madridSiteKey(lot),lot.cooling??"air")?.pue}:hangar;
 const one=profile=>mineRig({...lot,rigs:1,profile},temperature,coolingFacility,s.t);
 const localLimit=()=>ownRoom(site)+importRoom(site);
 const auto=!(local&&spotPaused)&&lot.autoDispatch&&mineAutoSupported(lot)?(()=>{
  const sellable=Math.min(Math.max(0,excess),s.marketOn&&powerPrice>0?exchange:0);
  return mineAutoDecision(s,lot,{hngr,hangar,site,one,allocation,groupProfiles:manualProfiles,poolData,soloData,poolPrice,poolNetwork,poolReward,poolFactor,
   soloPrice,soloNetwork,soloReward,shortage:missing,siteLimit:localLimit(),freePower:Math.max(0,ownRoom(site)-sellable),exportable:Math.min(ownRoom(site),sellable),
   importRoom:mineContractBySite[site]?(mineContractCanBuy(site)?Math.min(mineContractRemaining(site),importRoom(site)):0):s.marketOn&&s.cash>0?importRoom(site):0,powerPrice:Math.max(0,powerPrice),importPrice});
 })():null;
 const mdSite=lot.host==="madridsite"?madridSiteKey(lot):null;
 const mdMode=lot.cooling??"air", mdCooling=mdSite?madridCoolingSpec(s,mdSite,mdMode):null;
 const thermalLimit=mdSite?Math.max(0,(mdCooling?.capIT??0)-(madridThermalLoad[mdSite][mdMode]??0))*(mdCooling?.pue??1):Infinity;
 const remoteCapacity=territory?territory.terms.cap:mdSite?Math.min(thermalLimit,Math.max(0,madridSiteCapacity(s,mdSite)-madridLoad[mdSite])):Infinity;
 const rate=mineHostedAutoRate(lot), hostedAuto=rate!=null&&(lot.hostedAutoDispatch?
  mineHostedAutoDecision(s,lot,rate,remoteCapacity,mdSite==="main"?madridSolarLeft:0,one,allocation,{poolData,soloData,poolPrice,poolNetwork,poolReward,poolFactor,soloPrice,soloNetwork,soloReward}):
  {enabled:false,rate,feeHour:0});
 const picked=auto??(hostedAuto?.enabled?hostedAuto:null);
 const chosen=picked&&picked.mode!=="idle"?picked.mode:null,groupProfiles=chosen?{pool:chosen,solo:chosen}:manualProfiles;
 const standard=one(chosen??lot.profile), poolRig=one(groupProfiles.pool), soloRig=one(groupProfiles.solo);
 const protectedAt=profile=>local&&temperature>=43&&profile==="overclock";
 const poolThermal=protectedAt(groupProfiles.pool),soloThermal=protectedAt(groupProfiles.solo);
 const poolRunning=poolThermal||!poolData?0:allocation.pool,soloRunning=soloThermal||!soloData?0:allocation.solo;
 const splitAssets=allocation.pool>0&&allocation.solo>0&&coins.pool!==coins.solo;
 const productionTicker=splitAssets?null:mineTicker(allocation.solo>0?coins.solo:coins.pool);
 const activeRigs=poolRunning+soloRunning;
 const {pue,service}=standard, efficiency=activeRigs?(poolRunning*poolRig.efficiency+soloRunning*soloRig.efficiency)/activeRigs:standard.efficiency,
  watts=poolRunning*poolRig.watts+soloRunning*soloRig.watts;
 const nominalMW=allocation.pool*poolRig.watts+allocation.solo*soloRig.watts, nominalRate=allocation.pool*poolRig.hash+allocation.solo*soloRig.hash;
 const wearAt=profile=>mineWearPerHour({...lot,profile},local||territory?temperature:28,s.t);
 const wearRate=activeRigs?(poolRunning*wearAt(groupProfiles.pool)+soloRunning*wearAt(groupProfiles.solo))/activeRigs:wearAt(lot.profile);
 const rewardMode=allocation.solo>0?(allocation.pool>0?"mixed":"solo"):allocation.pool>0?"pool":"reserve",
  soloCadence=mineSoloCadence(s,lot),blockModel=mineBlockModel(coins.solo,soloRig.hash*soloRunning,soloNetwork,soloReward,soloCadence),royalty=mineSoloRoyalty(lot);
 const unitsPerRig=(hash,network,reward)=>network>0&&reward>0?hash/network*reward/24:0;
 const poolHour=poolRunning*unitsPerRig(poolRig.hash,poolNetwork,poolReward)*poolFactor,soloHour=soloRunning*unitsPerRig(soloRig.hash,soloNetwork,soloReward)*(1-royalty);
 const marketValue=(poolHour*(poolPrice||0)+soloHour*(soloPrice||0))*.99;
 const eligibleAssets=Object.entries(markets).map(([a,[price,network,reward]])=>({id:mineTicker(a),label:MINE_BOOK.assets[a].label,available:price>0&&network>0&&reward>0}));
 const profileForecast=Object.fromEntries(Object.keys(MINE_BOOK.profiles).map(key=>{
  const x=one(key),networkRates=Object.fromEntries(Object.entries(markets).map(([a,[price,net,reward]])=>[mineTicker(a),{poolPerRig:unitsPerRig(x.hash,net,reward)*minePoolTerms(lot,a,s.t,s.geoSeed).factor,blockPerRig:mineBlockModel(a,x.hash,net,reward,soloCadence).lambdaHour}]));
  return [key,{perRigMW:x.watts,networkRates,protected:protectedAt(key),reason:key==="overclock"?mineOverclockBlock(lot.machine,lot.cooling??"air"):""}];
 }));
 const miningCosts=miningUnit.working+service, valuePerMWh=watts>0&&marketValue>0?marketValue/watts:null;
 const breakeven=watts>0?(valuePerMWh??0)-miningCosts:0;
 const isGas=source==="gas", chain=local&&source!=="grid"?fuelChainForLot(s,lot):null;
 const strict=!!chain?.strict, depotID=chain?.depot?.id, groupID=chain?.group?.id;
 const autonomy=local&&source!=="grid"?(()=>{
  // Prices are the live model's valuation, not the historic purchase price of the inventory.
  const physicalUsed=strict&&depotID!=null?(physicalFuelUse[depotID]??0):0;
  const totalStock=strict?(chain.depot?.stock??0):isGas?inventory.gas:inventory.oil;
  const allocated=strict?physicalUsed:(isGas?powerGas+fleetGas:powerOil+fleetOil);
  const stock=Math.max(0,totalStock-allocated);
  const fuelCost=(isGas?prices.gas:prices.oil)/plant.energy, carbonCost=plant.emission*prices.co2;
  const genCosts=plant.service, totalCost=fuelCost+carbonCost+genCosts+miningCosts;
  const groupCap=strict?Math.max(0,(chain.group?.power??plant.cap)-(groupID!=null?(physicalGroupMW[groupID]??0):0)):plant.cap;
  const potentialMW=strict&&!chain.ready?0:Math.min(watts,groupCap,stock*plant.energy/STEP);
  return {stock,totalStock,allocated,plantStock:strict?physicalUsed:(isGas?powerGas:powerOil),earlierLotsStock:strict?0:(isGas?fleetGas:fleetOil),groupCap,
   strict,chainReady:!strict||chain.ready,chainReason:chain?.reason??"",depotID:depotID??null,groupID:groupID??null,fuelUnit:isGas?"MWh de gaz":"barils",fuelCost,carbonCost,genCosts,miningCosts,totalCost,valuePerMWh,
   netMargin:valuePerMWh==null?null:valuePerMWh-totalCost,potentialMW};
 })():null;
 const bridge=mineBridgeState(s,lot);
 let mw=0,bought=0,diverted=0,state="En veille",co2=0,fuel=0,madridSolarMW=0;
 if(lot.at>s.t)state="En préparation";
 else if(lot.end!==null&&lot.end<=s.t)state="Location terminée";
 else if(lot.host==="territorialsite"&&territory?.stage!=="ready")state="En veille : raccordement territorial indisponible";
 else if(lot.host==="madridsite"&&!madridOperational(s))state="En veille : titre ou raccordement espagnol indisponible";
 else if(lot.serviceUntil>s.t)state=lot.serviceJob?.swap?"Remplacement des machines":"Entretien en cours";
 else if(lot.resizeUntil>s.t)state="Redimensionnement en cours";
 else if(hngr&&hngr.end!==null&&hngr.end<=s.t)state="En veille : bail du hangar expiré";
 else if(local&&lot.energyIntegration&&!s.linked.includes(site))state="En veille : couplage réseau indisponible";
 // The domestic spot ceiling must not cancel an abroad, fixed-tariff contract.
 // The host's reserve notice is an independent curtailment signal.
 // #42/#49 · spotPaused est un plafond d'achat, pas un ordre d'effacement : les lots locaux
 // passent à l'allocation (surplus accessible d'abord, achat au plafond). La régulation du
 // réseau n'efface plus que l'hébergement distant.
 else if(lot.energyIntegration?.link==="curtailment"&&!local&&((regional??w).storm||temperature>=42))state="Effacé : régulation du réseau";
 else if(strict&&!chain.ready)state="En attente : chaîne de combustible";
 else if(local&&lot.wireAt===null)state="Installation livrée · à connecter";
 else if(local&&lot.wireAt>s.t)state="Essais de raccordement";
 else if(lot.paused)state=lot.started?"En pause":"En attente de démarrage";
 else if(!allocation.active)state="En réserve";
 else if(auto){
  if(auto.mode==="idle")state="En veille : Auto réseau";
  else{
   ({mw,diverted,bought}=auto);spend(site,mw,bought);excess=ownRoom(0);mineMW+=mw;mineImport+=bought;if(mineContractBySite[site])mineContractBooked[site]=(mineContractBooked[site]??0)+bought;
  }
 }
 else if(!activeRigs)state=(allocation.pool>0&&!poolThermal||allocation.solo>0&&!soloThermal)?"Archives indisponibles":"Arrêt de protection thermique";
 else if(autonomy){
  if(autonomy.stock<=1e-8)state="En veille : stock de combustible vide";
  else if(autonomy.groupCap<=1e-8)state="En veille : groupe déjà sollicité";
  else if(lot.plan!=="growth"&&autonomy.netMargin<=0&&!mineMayBridge(s,lot,-autonomy.netMargin*autonomy.potentialMW))
   state="En veille : coût combustible et CO₂";
  else{
   mw=autonomy.potentialMW;fuel=mw*STEP/plant.energy;
   if(strict){physicalFuelUse[depotID]=(physicalFuelUse[depotID]??0)+fuel;physicalGroupMW[groupID]=(physicalGroupMW[groupID]??0)+mw;}
   else if(isGas)fleetGas+=fuel;else fleetOil+=fuel;
   co2=mw*STEP*plant.emission;fleetCO2+=co2;fleetIsolated+=mw;
  }
 }
 else if(local){
  if(!s.linked.includes(site))state="Secteur non raccordé";
  else if(missing>1e-8)state="Effacé : clients prioritaires";
  else{
   const exportable=Math.min(excess,s.marketOn&&powerPrice>0?exchange:0), onlyOwn=lot.plan==="own";
   const forced=lot.plan==="growth",siteLimit=ownRoom(site)+importRoom(site);
   const ownLeft=Math.max(0,renew+gas+oil-demand-charged-(mineMW-mineImport));
   const agreement=mineContractBySite[site];
   const lotCap=Math.min(watts,siteLimit,onlyOwn?ownLeft:Infinity);
   const available=(override)=>{
    let mw=override||breakeven>0?Math.min(lotCap,Math.max(0,ownRoom(site)-exportable)):0,diverted=0,bought=0;
    if(lot.plan!=="surplus"&&(override||breakeven>powerPrice)){diverted=Math.min(Math.max(0,lotCap-mw),exportable,Math.max(0,ownRoom(site)-mw));mw+=diverted;}
    const allowImport=agreement?mineContractCanBuy(site)&&(agreement.mode==="manual"||breakeven>importPrice):!spotPaused&&s.marketOn&&(override||breakeven>importPrice);
    if(lot.plan!=="surplus"&&!onlyOwn&&allowImport&&ownRoom(site)-mw<1e-8)
     bought=Math.min(importRoom(site),Math.max(0,lotCap-mw),agreement?mineContractRemaining(site):Infinity);
    return {mw:mw+bought,diverted,bought};
   };
   let offer=available(forced||agreement?.mode==="manual"&&!onlyOwn&&lot.plan!=="surplus");
   if(!forced&&bridge?.active){
    const candidate=available(true);
    const loss=Math.max(0,candidate.mw*(miningCosts-(valuePerMWh??0))+candidate.bought*importPrice+candidate.diverted*Math.max(0,powerPrice));
    if(candidate.mw>offer.mw+1e-9&&mineMayBridge(s,lot,loss))offer=candidate;
   }
   ({mw,diverted,bought}=offer);spend(site,mw,bought);excess=ownRoom(0);
   mineMW+=mw;mineImport+=bought;if(agreement)mineContractBooked[site]=(mineContractBooked[site]??0)+bought;
   if(mw<=1e-8){
    // #42/#49 · motif lisible : plafond d'import (achat interdit) vs surplus inatteignable (réseau).
    if(spotPaused&&ownRoom(site)<=1e-8&&importRoom(site)>1e-8&&!onlyOwn&&lot.plan!=="surplus")state="En veille : plafond d’import spot dépassé";
    else if(ownRoom(site)<=1e-8&&importRoom(site)<=1e-8&&site>0&&excess>1e-8)state="En veille : liaison saturée, surplus inatteignable";
    else state="En veille : prix ou capacité";
   }
  }
 }else if(hash(Math.floor(s.t/12)*.93+lot.id*43.7)<mineDowntime(lot))state="Interruption hébergeur";
 else{
  const achievable=Math.min(watts,hostedAuto?.enabled?hostedAuto.mw:remoteCapacity);
  const onsite=mdSite==="main"?Math.min(madridSolarLeft,achievable):0;
  const gridCharge=Math.max(0,achievable-onsite)*h.rate;
  if(hostedAuto?.enabled&&hostedAuto.mode==="idle")state="En veille : Auto hébergeur";
  else if(achievable<=1e-8)state=territory?"En veille : plafond du raccordement territorial":mdSite&&thermalLimit<=1e-8?"En veille : refroidissement de Madrid pleinement utilisé":"En veille : raccordement de Madrid pleinement utilisé";
  else if(hostedAuto?.enabled||lot.plan==="growth"||breakeven*achievable>gridCharge||mineMayBridge(s,lot,Math.max(0,gridCharge-breakeven*achievable))){
   mw=achievable;fleetRemote+=mw;if(mdSite){madridLoad[mdSite]+=mw;madridThermalLoad[mdSite][mdMode]+=mw/mdCooling.pue;}
   madridSolarMW=onsite;madridSolarLeft-=onsite;
  }else state="En veille : contrat trop cher";
 }
 const recoveredHeatMWh=local&&lot.energyIntegration?.link==="heat"?Math.min(heat7Room[site]??0,.72*mw*STEP):0;
 if(recoveredHeatMWh>0){heat7Room[site]-=recoveredHeatMWh;legacyComputeHeatMWh+=recoveredHeatMWh;}
 let unitsPerHour=splitAssets?null:0,poolUnitsPerHour=0,soloUnitsPerHour=0,valuePerHour=0,cashPerHour=0,runningCostPerHour=0,wonBlocks=0,blockGross=0,blockRoyalty=0,soldEURStep=0;
 const hostedFeeHour=hostedAuto?.enabled?mw*hostedAuto.rate:0;
 if(hostedAuto)hostedAuto.feeHour=hostedFeeHour;
 if(mw>1e-8){
  const pqYield=COMPUTE7.pqFactor(s,lot,"asic-"+lot.id,s.t,MUTATION7.pqDeadlineTick);
  state=pqYield<1?"En production · protocole ancien":"En production";poolUnitsPerHour=poolHour*mw/watts*pqYield;soloUnitsPerHour=soloHour*mw/watts*pqYield;
  if(!splitAssets)unitsPerHour=poolUnitsPerHour+soloUnitsPerHour;
  if(soloRunning&&settleBlocks){
   wonBlocks=mineBlockCount(blockModel.lambdaHour*mw/watts*STEP*pqYield,mineBlockRoll(s,lot.id));
   blockGross=wonBlocks*blockModel.reward;blockRoyalty=blockGross*royalty;
  }
  valuePerHour=marketValue*mw/watts*pqYield;cashPerHour=lot.settle==="sell"?poolUnitsPerHour*(poolPrice||0)*.99:0;
  // Indicative allocated costs. Shared overhead and depreciation stay at group level.
  runningCostPerHour=hostedFeeHour+mw*(miningUnit.working+service+(local?(plant.service??0):h.rate))-madridSolarMW*h.rate
   +(local&&source==="grid"?bought*importPrice:local?(fuel*(source==="gas"?prices.gas:prices.oil)+co2*prices.co2)/STEP:0);
  fleetHostedFees+=hostedFeeHour*STEP/1000;
  fleetCosts+=(mw*(miningUnit.working+service+(local?(plant.service??0):h.rate))-madridSolarMW*h.rate)*STEP/1000;
  for(const [asset,units,price] of [[coins.pool,poolUnitsPerHour*STEP,poolPrice],[coins.solo,blockGross-blockRoyalty,soloPrice]]){
   if(!(units>0))continue;
   const output=(fleetProduction[asset]??={units:0,autoUnits:0,autoCash:0});output.units+=units;
   if(lot.settle==="sell"&&price>0){
    const cash=units*price*.99/1000;fleetSales+=cash;soldEURStep+=cash*1000;output.autoUnits+=units;output.autoCash+=cash;
   }else fleetTokens[asset]=(fleetTokens[asset]??0)+units;
  }
 }
 const opportunityHour=diverted*Math.max(0,powerPrice);
 const bridgeLoss=bridge?.active&&lot.plan!=="growth"&&mw>1e-8?Math.max(0,runningCostPerHour+opportunityHour-valuePerHour):0;
 fleetRows.push({id:lot.id,state,recoveredHeatMWh,madridSolarMW,poolEligible:coins.pool==="BTC"&&allocation.pool>0,poolContract:{...poolContract,acceptedHash:watts>1e-8?poolRunning*poolRig.hash*mw/watts*(1-poolContract.rejected):0},...(auto?{auto}:{}),...(hostedAuto?{hostedAuto}:{}),rewardMode,rewardAllocation:allocation,groupProfiles,groupAssets:{pool:mineTicker(coins.pool),solo:mineTicker(coins.solo)},groupData:{pool:!!poolData,solo:!!soloData},productionTicker,splitAssets,groupProfileReason:mineGroupEditReason(s,lot),groupPower:{pool:watts>0?mw*poolRunning*poolRig.watts/watts:0,solo:watts>0?mw*soloRunning*soloRig.watts/watts:0},activeRigs,soloRunning,availableMW:watts,allocationForecast:{profiles:profileForecast,assets:eligibleAssets,costPerMWh:autonomy?.totalCost??(miningCosts+(local?importPrice:h.rate)),costBasis:autonomy?"Gaz/combustible, CO₂ et entretien":local?"Hypothèse : 100 % d’électricité importée":"Tarif du site, hors réduction solaire et frais fixes"},poolUnitsPerHour,soloUnitsPerHour,soloCadence,soloCadenceAllowed:s.difficulty!=="realistic"&&allocation.solo>0&&lot.at<=s.t&&(lot.end==null||lot.end>s.t),soloMadridTerms:!!lot.soloMadridTerms,blockChance:mineBlockModel(coins.solo,mw>0?soloRig.hash*(soloRunning||(!allocation.custom&&allocation.solo===0?poolRunning:0))*mw/watts:0,soloNetwork,soloReward,soloCadence),soloRoyalty:royalty,soloHours:lot.soloHours??0,soloBlocks:lot.soloBlocks??0,soloLast:lot.soloLast??null,wonBlocks,blockGross,blockRoyalty,wear:mineWearValue(lot),wearRate,serviceUntil:lot.serviceUntil??null,resizeUntil:lot.resizeUntil??null,mw,bought,breakeven,autonomy,bridgeLoss,co2,fuel,site,pue,efficiency,nominalMW,nominalRate,hashGroups:{
  pool:{rate:watts>1e-8?poolRunning*poolRig.hash*mw/watts:0,perMachine:watts>1e-8&&poolRunning>0?poolRig.hash*mw/watts:0,profileRate:poolRig.hash,running:mw>1e-8?poolRunning:0},
  solo:{rate:watts>1e-8?soloRunning*soloRig.hash*mw/watts:0,perMachine:watts>1e-8&&soloRunning>0?soloRig.hash*mw/watts:0,profileRate:soloRig.hash,running:mw>1e-8?soloRunning:0}},
 effectiveRate:watts>1e-8?(poolRunning*poolRig.hash+soloRunning*soloRig.hash)*mw/watts:0,unitsPerHour,valuePerHour,cashPerHour,soldEURStep,runningCostPerHour,importCostHour:bought*importPrice,opportunityHour,grid:local&&source==="grid"});
}
for(const b of s.mining.buildings??[]){if(b.stage==="ready"&&(b.end===null||b.end>s.t))fleetCosts+=MINE_BOOK.buildings[b.kind].service*STEP;}
const hydrogenFeed=inventory.h2Plants.filter(x=>typeof x==="object"&&x.at<=s.t&&wired(x,s.t)&&x.on&&s.linked.includes(x.z??0))
 .map(x=>fuelFeedView(s,x,"h2",x.z??0)).filter(f=>f.ready);
const h2Ready=hydrogenFeed.length, h2ByDepot=new Map(),h2ModuleUsed={};
for(const {depot:d} of hydrogenFeed){
 const existing=h2ByDepot.get(d.id);
 if(existing)existing.modules++;
 else h2ByDepot.set(d.id,{depot:d,modules:1});
}
const h2Plans=[...h2ByDepot.values()].sort((a,b)=>a.depot.z-b.depot.z||a.depot.id-b.depot.id).map(({depot:d,modules})=>{
 const incoming=(d.incoming??[]).reduce((sum,x)=>sum+(x.amount??0),0);
 const capacity=Math.max(0,d.capacity-d.stock-incoming-(physicalFuelAdd[d.id]??0));
 return {depot:d,modules,mw:Math.min(modules*depot.h2MW,capacity*.054/STEP)};
});
const h2Limit=h2Plans.reduce((sum,x)=>sum+x.mw,0);
let h2MW=0,h2Import=0;const h2MarketValue=prices.h2/.054-6;
if(inventory.h2Mode!=="off"&&missing<1e-8&&h2Limit>0){
 const netValue=s.marketOn?Math.max(0,powerPrice):0;
 for(const {depot:d,mw,modules} of h2Plans){
  const room=ownRoom(d.z), sellable=Math.min(ownRoom(0),saleRoom());
  const own=Math.min(mw,h2MarketValue>netValue?room:Math.max(0,room-sellable));
  const buy=inventory.h2Mode==="market"&&s.marketOn&&h2MarketValue>importPrice&&room-own<=1e-8?
   Math.min(mw-own,importRoom(d.z)):0;
  const supplied=own+buy;
  if(supplied>1e-9){spend(d.z,supplied,buy);physicalFuelAdd[d.id]=(physicalFuelAdd[d.id]??0)+supplied*STEP/.054;}
  h2MW+=supplied;h2Import+=buy;h2ModuleUsed[d.id]=supplied/modules;
 }
}
excess=ownRoom(0);
const compute=typeof gpuDispatch==="function"?gpuDispatch(s,{served:missing<=1e-8,spare:excess,importRoom:s.marketOn?Math.max(0,exchange-imported):0,tariff:importPrice,exportRoom:s.marketOn?exchange:0,exportPrice:powerPrice,spotPaused},STEP):{mw:0,own:0,buy:0,service:0,work:[]};
spend(0,compute.mw,compute.buy);excess=ownRoom(0);
const chia=chiaDispatch(s,{spare:excess,siteTemp:z=>w.loc?.[z]?.temp??w.temp,importRoom:Math.max(0,exchange-imported),served:missing<=1e-8,spotPaused,
 siteRoom:z=>ownRoom(z)+importRoom(z),
 allocate:(z,need,alreadyBought)=>{
  if(!s.linked.includes(z))return null;
  const own=Math.min(need,ownRoom(z)),buy=need-own;
  const agreed=mineContractBySite[z];
  const remaining=agreed?(mineContractCanBuy(z)?mineContractRemaining(z)-alreadyBought:0):s.marketOn?Infinity:0;
  if(buy>1e-12&&(s.cash<=0||buy>Math.min(importRoom(z),remaining)+1e-12))return null;
  spend(z,need,buy);return {own,buy};
 }});
// Charge from the actual residual only after public, PPA and other fixed uses.
for(const h of h2Hubs){
 const online=s.linked.includes(h.z),prior=h2Discharge[h.z];
 let plan=prior?.plan, dischargeMW=prior?.mw??0,chargeMW=0,greenChargeMW=0;
 if(!plan){
  const local=online?ownRoom(h.z):0;
  // Conservative provenance: certify only residual from exclusively renewable
  // dispatch with neither imported electricity nor prior storage output.
  const renewable=imported<1e-8&&h2AdvancedMW<1e-8&&discharged<1e-8&&thoriumMW<1e-8&&!mix7Rows.some(r=>r.kind==="biomass_chp"&&r.generatedMWh>1e-8)&&
   s.plants.every(a=>["solar","wind","hydro","battery"].includes(a.k)||(powers[a.id]??0)<1e-8);
  plan=H2_ADV.plan(h,{dt:STEP,surplusMW:local,renewableSurplusMW:renewable?local:0,
   spotEUR:online&&s.marketOn&&!spotPaused?importPrice:null,deficitMW:online?missing:0});
  // An explicit price mode can also export if no public demand remains. For
  // backup scoring above, only metered power to deficit was used.
  if(online&&h.z===0&&missing<1e-8&&s.marketOn&&saleRoom()>1e-8&&["auto","price"].includes(h.dischargeMode)&&powerPrice>=h.sellMinEUR){
   const salePlan=H2_ADV.plan(h,{dt:STEP,spotEUR:powerPrice,deficitMW:0});
   const netRoom=h.z===0?saleRoom()-ownRoom(0):Math.min(saleRoom()/ratios[h.z],limits[h.z]-Math.max(0,residual[h.z]));
   const exportMW=Math.max(0,Math.min(salePlan.maxDischargeMW,netRoom));
   if(exportMW>1e-8){plan=salePlan;dischargeMW=exportMW;h2AdvancedMW+=exportMW;residual[h.z]+=exportMW;}
  }
  if(plan.direction==="charge"&&online&&missing<1e-8&&!spotPaused){
   const own=Math.min(local,plan.maxChargeMW),before=imported;
   const extra=plan.allowMarketCharge&&s.cash>0?Math.max(0,Math.min(plan.maxChargeMW-own,importRoom(h.z),s.cash*1000/(Math.max(importPrice,.01)*STEP))):0;
   chargeMW=own+extra;greenChargeMW=Math.min(own,plan.greenChargeMW);
   if(chargeMW>1e-8)spend(h.z,chargeMW,extra);
   h2AdvancedImportMW+=imported-before;h2AdvancedChargeMW+=chargeMW;h2Charge[h.z]=chargeMW;
  }
 }
 h2Advanced[h.z]=H2_ADV.apply(h,plan,{chargeMW,greenChargeMW,dischargeMW});
}
const mixAux=(z,request,allowImport)=>{
 if(missing>1e-8||!s.linked.includes(z)||!(request>0))return 0;
 const own=Math.min(request,ownRoom(z)), bought=allowImport&&s.marketOn&&!spotPaused&&s.cash>0?
  Math.max(0,Math.min(request-own,importRoom(z),s.cash*1000/(Math.max(.01,importPrice)*STEP))):0;
 const before=imported;
 spend(z,own+bought,bought);mix7Input+=own+bought;mix7Import+=imported-before;
 return own+bought;
};
for(const a of MUTATION7.assets(s).filter(x=>["thalasso","geothermal","biomethane"].includes(x.kind))){
 const m=planMix(a,1e4);if(!m)continue;
 const load=mixAux(a.z,(m.electricInputMWh??0)/STEP,true);
 const settled=MIX7.settle(a,m,{actualElectricInputMWh:load*STEP,acceptedHeatMWh:m.heatMWh,acceptedGasMWh:m.gasMWh});
 const depot=settled.gasInjectedMWh>0?fuelChainDepot(s,a.z,"gas"):null;
 if(depot)mixGasAssigned[depot.id]=(mixGasAssigned[depot.id]??0)+settled.gasInjectedMWh;
 mix7Gas+=settled.gasInjectedMWh;mix7Heat+=settled.heatDeliveredMWh;
 heat7Room[a.z]=Math.max(0,(heat7Room[a.z]??0)-settled.heatDeliveredMWh);
 mix7Rows.push({id:a.id,kind:a.kind,depotId:depot?.id??null,...settled});
}
if(research7Plan)for(const p of research7Plan.rows)if(p.maxAuxMW>0)research7Aux[p.id]=mixAux(p.z,p.maxAuxMW,true);
const compute7Alloc=[], renewable7=imported<1e-8&&h2AdvancedMW<1e-8&&discharged<1e-8&&thoriumMW<1e-8&&
 !mix7Rows.some(r=>r.kind==="biomass_chp"&&r.generatedMWh>1e-8)&&s.plants.every(a=>["solar","wind","hydro","battery"].includes(a.k)||(powers[a.id]??0)<1e-8);
const compute7ContextNow=s.compute7?compute7Context(s,w,Object.fromEntries(s.linked.map(z=>[z,renewable7?(z===0?Math.max(0,ownRoom(z)-saleRoom()):Math.max(0,ownRoom(z)-saleRoom()/ratios[z]))*1000:0])),Object.fromEntries(s.linked.map(z=>[z,Math.max(0,heat7Room[z]??0)/STEP*1000]))):null;
if(compute7ContextNow)for(const a of COMPUTE7.plan(s,compute7ContextNow)){
 const use=mixAux(a.sectorId,a.powerKW/1000,a.link==="heat");
 compute7Alloc.push({id:a.id,powerKW:use*1000});
}
excess=ownRoom(0);exported=Math.min(saleRoom(),excess);
const marketRoom=missing<=1e-8?Math.max(0,saleRoom()-exported):0;
const zonePower=Object.fromEntries(residual.map((p,z)=>[z,Math.max(0,Math.min(p,limits[z]))]));
const auxiliary=gasSurplusDispatch(s,{prices,powerPrice,marketRoom,zonePower,physicalFuelUse,physicalGroupMW,batteries,batteryBalances,spotPaused});

const auxMW=auxiliary.sale+auxiliary.input;
fleetCO2+=auxiliary.co2;fleetCosts+=auxiliary.service;
const deliveredInjection=residual.map((p,z)=>p+clientBalance.sectors[z].servedPowerMW);
for(const group of s.fuelInfrastructure??[]){
 const r=auxiliary.results[group.id];
 if(r)deliveredInjection[group.z]+=r.soldMW;
}
const finalBalance=transportSectorBalance(deliveredInjection,requests,limits,exported+auxiliary.sale,STEP,lossRatios);
exported=finalBalance.exportedPowerMW-auxiliary.sale;
const sectorTransport=finalBalance.sectors.map((x,z)=>({...x,
 ...(ratios[z]<1?{voltage:s.gridRoutes[z].voltage,lossRate:1-ratios[z]}:{}),
 h2InputPowerMW:h2Charge[z]??0,
 productionPowerMW:(mix7ByZone[z]??0)+(h2Advanced[z]?.flow.dischargeMW??0)+s.plants.filter(a=>a.z===z).reduce((sum,a)=>sum+(powers[a.id]??0),0)+
    offshorePower.filter(x=>x.shoreZone===z).reduce((sum,x)=>sum+x.offeredMW,0)+
    (s.fuelInfrastructure??[]).filter(g=>g.z===z).reduce((sum,g)=>sum+(auxiliary.results[g.id]?.soldMW??0)+(auxiliary.results[g.id]?.storedMW??0),0),
 chargePowerMW:batteries.filter(b=>b.z===z).reduce((sum,b)=>sum+b.charging,0),
 dischargePowerMW:batteries.filter(b=>b.z===z).reduce((sum,b)=>sum+b.discharging,0)
}));

for(const x of offshorePower){x.deliveredMW=x.offeredMW;x.publicCurtailmentMW=0;}
for(const row of sectorTransport)if(row.curtailedPowerMW>1e-9){
 let left=row.curtailedPowerMW;
 for(const a of s.plants.filter(a=>a.z===row.z&&storageSupplier(a.k))){
  const reserved=batteries.flatMap(b=>b.sources).filter(x=>x.id===a.id).reduce((sum,x)=>sum+x.mw,0);
  const v=Math.min(left,Math.max(0,(powers[a.id]??0)-reserved));
  if(v>0){powers[a.id]-=v;renew-=v;bottlenecks[a.id]=v;left-=v;}
 }
 for(const x of offshorePower.filter(o=>o.shoreZone===row.z)){
  const c=Math.min(left,x.offeredMW);
  if(c>0){x.deliveredMW-=c;x.publicCurtailmentMW=c;renew-=c;left-=c;}
 }
}
let privateRecoveredMW=0,privateGroupOutput=0,privateGroupCO2=0,privateHistoricalGas=0,privateHistoricalOil=0;const privateGroupMW={};
const privateRows=[];
if(s.privateLinks?.length&&typeof PRIVATE_LINKS!=="undefined"){
 const {sources,targets}=privateLinkEndpoints(s),sourceKeys=new Set(sources.map(x=>x.key)),targetKeys=new Set(targets.map(x=>x.key));
 const sourcePower={},targetPower={},allOrNothing={},metas={},targetMetas={},fuelGroups={},fuelBudgets={},tankGroups={},tankBudgets={};
 for(const [id,v] of Object.entries(bottlenecks))sourcePower["plant:"+id]=v;
 for(const x of offshorePower)if(x.shoreConnected)sourcePower["offshore:"+x.site]=x.publicCurtailmentMW;
 for(const {a,p:capacity,dep,eff} of units){
  const key="plant:"+a.id;
  sourcePower[key]=Math.max(0,capacity-(powers[a.id]??0));
  metas[key]={kind:a.k,id:a.id,dep,eff};
  if(dep){const dk=fuelGroups[key]="depot:"+dep.id;fuelBudgets[dk]=Math.min(fuelBudgets[dk]??Infinity,Math.max(0,dep.stock-(physicalFuelUse[dep.id]??0))*eff/STEP);}
 }
 for(const g of s.fuelInfrastructure??[])if(g.key==="group"&&g.on&&g.at<=s.t&&g.feedAt!=null&&g.feedAt<=s.t&&s.linked.includes(g.z)){
  const dep=fuelChainDepot(s,g.z,"gas"),spec=MINE_BOOK.power.gas;
  if(!fuelChainReady(dep,s.t))continue;
  const key="group:"+g.id;
  // Gas turbines and autonomous groups may use the same physical depot.
  // Use its conservative electrical-equivalent limit with the lower yield.
  const eff=spec.energy,groupKey="depot:"+dep.id,limit=Math.max(0,dep.stock-(physicalFuelUse[dep.id]??0))*eff/STEP;
  sourcePower[key]=Math.max(0,g.power-(physicalGroupMW[g.id]??0));metas[key]={kind:"group",id:g.id,dep,eff};
  fuelGroups[key]=groupKey;fuelBudgets[groupKey]=Math.min(fuelBudgets[groupKey]??Infinity,limit);
 }
 chiaFarms(s).forEach((farm,i)=>{
  const row=chia.rows[i];
  if(spotPaused||!row||row.kw>0||farm.paused||farm.readyAt>s.t)return;
  const key="chia:"+row.id,kit=chiaFarmKit(farm),temp=w.loc?.[row.site]?.temp??w.temp;
  targetPower[key]=chiaRequested(farm)/1000;allOrNothing[key]=true;
  targetMetas[key]={kind:"chia",row,pace:kit.hardware?Math.max(.35,1-Math.max(0,temp-kit.hardware.ceiling)*.04):1};
 });
 for(const b of batteries)if(canCharge(b)){
  const key="battery:"+b.id;
  targetPower[key]=Math.max(0,Math.min(b.maxMW-b.charging,(b.ceilingMWh-batteryBalances[b.id])/(STEP*b.eta)));
  targetMetas[key]={kind:"battery",battery:b};
 }
 if(inventory.h2Mode!=="off")inventory.h2Plants.forEach((h,i)=>{
  if(!h||typeof h!=="object"||!h.on||h.at>s.t||!wired(h,s.t))return;
  const f=fuelFeedView(s,h,"h2",h.z??0);if(!f.ready)return;
  const d=f.depot,key="h2:"+(i+1),tank="h2-depot:"+d.id;
  const ownPlan=h2ModuleUsed[d.id]??0;
  // A common per-depot budget also deducts electricity already provided by public connections.
  targetPower[key]=Math.max(0,depot.h2MW-ownPlan);tankGroups[key]=tank;
  tankBudgets[tank]=Math.max(0,d.capacity-d.stock-(physicalFuelAdd[d.id]??0)-(d.incoming??[]).reduce((sum,r)=>sum+r.amount,0))*.054/STEP;
  targetMetas[key]={kind:"h2",depot:d};
 });
 const active=s.privateLinks.filter(x=>x.readyAt<=s.t&&sourceKeys.has(x.sourceKey)&&targetKeys.has(x.targetKey));
 const allocated=new Map(PRIVATE_LINKS.dispatch(active,sourcePower,targetPower,allOrNothing,STEP,fuelGroups,fuelBudgets,tankGroups,tankBudgets).map(x=>[x.id,x]));
 for(const l of s.privateLinks){
  const x=allocated.get(l.id);
  privateRows.push({...l,active:!!x,...(x??{sentMW:0,receivedMW:0,lossMW:0,sentMWh:0,receivedMWh:0,lossMWh:0})});
  if(!(x?.sentMW>1e-12))continue;
  const m=metas[l.sourceKey],z=l.sourceZ;
  if(m){
   const burn=x.sentMW*STEP/m.eff;
   if(m.dep)physicalFuelUse[m.dep.id]=(physicalFuelUse[m.dep.id]??0)+burn;
   if(m.kind==="group"){
    const spec=MINE_BOOK.power.gas;
    physicalGroupMW[m.id]=(physicalGroupMW[m.id]??0)+x.sentMW;
    privateGroupMW[m.id]=(privateGroupMW[m.id]??0)+x.sentMW;
    privateGroupOutput+=x.sentMW;const emissions=x.sentMW*STEP*spec.emission;privateGroupCO2+=emissions;fleetCO2+=emissions;
    // Fuel stock was acquired or produced upstream. Only service and CO₂ are new costs.
    fleetCosts+=x.sentMW*spec.service*STEP/1000;
   }else{
    powers[m.id]=(powers[m.id]??0)+x.sentMW;
    if(gasThermal(m.kind)){gas+=x.sentMW;if(m.kind==="ccgt")ccgt+=x.sentMW;if(m.dep)physicalGas+=burn;else privateHistoricalGas+=burn;}
    else{oil+=x.sentMW;if(m.dep)physicalOil+=burn;else privateHistoricalOil+=burn;}
   }
  }else{
   renew+=x.sentMW;privateRecoveredMW+=x.sentMW;
   sectorTransport[z].curtailedPowerMW=Math.max(0,sectorTransport[z].curtailedPowerMW-x.sentMW);
   sectorTransport[z].curtailedEnergyMWh=sectorTransport[z].curtailedPowerMW*STEP;
   if(l.sourceKey.startsWith("plant:")){
    const id=Number(l.sourceKey.slice(6));powers[id]=(powers[id]??0)+x.sentMW;bottlenecks[id]=Math.max(0,bottlenecks[id]-x.sentMW);
   }else{
    const off=offshorePower.find(o=>"offshore:"+o.site===l.sourceKey);
    off.publicCurtailmentMW=Math.max(0,off.publicCurtailmentMW-x.sentMW);off.privateDeliveredMW=(off.privateDeliveredMW??0)+x.sentMW;
   }
  }
  const target=targetMetas[l.targetKey];
  if(target.kind==="chia"){
   const row=target.row;row.privateKW=(row.privateKW??0)+x.receivedMW*1000;
   row.kw+=x.receivedMW*1000;row.reason=null;row.bottleneck=null;row.pace=target.pace;
   chia.kw+=x.receivedMW*1000;chia.privateMW=(chia.privateMW??0)+x.receivedMW;
  }else if(target.kind==="battery"){
   const b=target.battery;
   b.charging+=x.receivedMW;b.intent="charge";b.reason=null;b.sources.push({id:null,privateLinkId:l.id,mw:x.receivedMW});
   batteryBalances[b.id]=Math.min(b.ceilingMWh,batteryBalances[b.id]+x.receivedMW*STEP*b.eta);charged+=x.receivedMW;
  }else{
   const id=target.depot.id;physicalFuelAdd[id]=(physicalFuelAdd[id]??0)+x.receivedMW*STEP/.054;h2MW+=x.receivedMW;
  }
 }
}
const charge=Object.values(batteryBalances).reduce((sum,value)=>sum+value,0);
const curtailed=Math.max(0,finalBalance.curtailedPowerMW-privateRecoveredMW);
const h2Issue=h2MW>1e-8?"producing":!h2Ready?"not-ready":inventory.h2Mode==="off"?"stopped":h2Limit<=0?"storage-full":
 missing>=1e-8?"network-first":inventory.h2Mode!=="market"||!s.marketOn?"no-surplus":
 h2MarketValue<=importPrice?"import-unprofitable":"no-import-capacity";
const h2made=h2MW*STEP/.054,gasReserveUse=powerGas+Math.min(privateHistoricalGas,Math.max(0,inventory.gas-powerGas-fleetGas)),oilReserveUse=powerOil+Math.min(privateHistoricalOil,Math.max(0,inventory.oil-powerOil-fleetOil));
const storageLines=sectorTransport.filter(x=>x.z&&s.linked.includes(x.z))
 .map(x=>({z:x.z,mw:Math.abs(x.netExportPowerMW),netMW:x.netExportPowerMW,capacity:x.capacityPowerMW}));
const preservedSales=residual.slice();
preservedSales[0]-=exported;
const bySite=zoneDemand.map((_,z)=>{
 const own=ownRoom(z),free=transportLoadRoom(preservedSales,limits,z,0,lossRatios);
 const agreement=mineContractBySite[z];
 const boughtByChia=(chia.rows??[]).filter(f=>f.site===z).reduce((sum,f)=>sum+f.boughtKW/1000,0);
 const allowed=agreement?(mineContractCanBuy(z)?Math.max(0,mineContractRemaining(z)-boughtByChia):0):s.marketOn?Infinity:0;
 return {own,curtailed:free,exported:Math.max(0,own-free),import:Math.min(allowed,importRoom(z)),
  loadRoom:z?Math.max(0,residual[z]+limits[z]):null};
});
const fleetOfferSupply={...bySite[0],bySite};
const shortage=finalBalance.deficitPowerMW,served=finalBalance.servedPowerMW,sold=served*STEP,generated=(renew+gas+oil+auxMW+privateGroupOutput+h2AdvancedMW)*STEP;
const slice=(requested,band)=>{const sw=finalBalance.sectors.reduce((sum,x)=>sum+x.servedByPriority[band],0);return {requested,served:sw,unserved:Math.max(0,requested-sw)};};
const client={critical:slice(critical,0),domestic:slice(domestic,1),industry:{...slice(industrial-flexMW,2),flex:flexMW}};
const flexCost=flexMW*STEP*FLEX_RATE/1000;
const em=Object.entries(powers).reduce((n,[id,v])=>n+v*STEP*assetSpec(s.plants.find(x=>x.id===Number(id))).co2/1000,0)+auxiliary.co2+privateGroupCO2;
const direct=(.497*(gas-ccgt)+gasDirectFactor("ccgt")*ccgt+.76*oil)*STEP+fleetCO2,carbonGap=Math.max(0,direct-(s.carbon?.bank??0)),carbonCost=s.carbon?.auto===false?0:carbonGap*prices.co2/1000;
const gasDispatchCost=(gas-ccgt)*marginal+ccgt*ccgtMarginal;
// One snapshot for dispatch preview, diagnostic and the ledger at this tick.
const dealSalesFactor=dealBuffK(s),contractPrice=105,miningFiat=mine.m.autosell?btc*(w.btcEUR??0)/1000:0,gross=(served*contractPrice+(exported+auxiliary.sale)*powerPrice)*STEP/1000*dealSalesFactor+miningFiat+fleetSales+ppa.revenueCents/100000,fine=(shortage*.32+client.critical.unserved*.48)*STEP, fuel=((gasDispatchCost+oil*oilMarginal+(imported-fixedMW)*importPrice+fixedMW*(s.hedge?.rate??0))*STEP-(gasReserveUse+physicalGas)*prices.gas-(oilReserveUse+physicalOil)*prices.oil-(direct-fleetCO2)*prices.co2)/1000, overhead=(upkeep+(legacyMW*miningUnit.working+h2MW*6+h2AdvancedChargeMW*5)/1000)*STEP+fleetCosts+fleetHostedFees+advancedNuclearCost, interest=legacyDebt(s)*levelOf(s).rate/8760*STEP,hqFees=hqRecurring(s)/720*STEP,auxFees=s.offshore?14/720*STEP:0,net=gross-fine-fuel-overhead-interest-flexCost-carbonCost-hqFees-auxFees-compute.service-ppa.penaltyCents/100000;
const fuelBreakdown={
 gasMarket:gasDispatchCost*STEP/1000,oilMarket:oil*oilMarginal*STEP/1000,
 importSpot:(imported-fixedMW)*importPrice*STEP/1000,importFixed:fixedMW*(s.hedge?.rate??0)*STEP/1000,
 gasStock:-(gasReserveUse+physicalGas)*prices.gas/1000,oilStock:-(oilReserveUse+physicalOil)*prices.oil/1000,
 carbonDeducted:-(direct-fleetCO2)*prices.co2/1000};
const plantNotes=plantTelemetry(s,w,{powers,dispatch,bottlenecks,marginal,ccgtMarginal,oilMarginal,importPrice});
// Each asset reports directly assigned costs only. Market imports for public loads are not assigned to generators.
const byBattery=new Map(batteries.map(b=>[b.id,b]));
const assets=Object.fromEntries(s.plants.map(a=>{
 const b=byBattery.get(a.id), k=assetSpec(a), output=powers[a.id]??0, variable=a.k==="ccgt"?ccgtMarginal:a.k==="gas"?marginal:a.k==="oil"?oilMarginal:null;
 const ready=a.readyAt<=s.t&&wired(a,s.t)&&s.linked.includes(a.z)&&!needsHighLine(s,a)&&!(a.repairUntil>s.t)&&!(a.inspection?.until>s.t)&&event?.id!==a.id;
 return [a.id,{mw:b?b.discharging:output,marginal:ready&&a.on&&a.wear<100?variable:null,
  costHour:ready?1000*k.up*(a.on?1:.4)+output*(variable??0)+(b?.importMW??0)*importPrice:null,importMW:b?.importMW??null}];
}));
return{w,demand,compute,chia,ppa,dealSalesFactor,accordMaintenance:upkeep*STEP,thoriumMW,mix7Output,mix7Input,mix7Import,mix7Gas,mix7Heat,legacyComputeHeatMWh,mix7Rows,research7Plan,research7Power,research7Aux,compute7Alloc,compute7Context:compute7ContextNow,nuclearAdvanced,h2Advanced,h2AdvancedChargeMW,h2AdvancedImportMW,h2AdvancedMW,advancedNuclearCost,spotProtection:{...dispatchRule,paused:spotPaused,importPrice,publicSpotMW:Math.max(0,dispatchRouteMo.find(x=>x.key==="spot")?.mobilizedMW??0),stages:dispatchRouteMo},lineLossPowerMW:finalBalance.lineLossPowerMW??0,marketOn:s.marketOn,crisis,competitionPressure,privateLinks:privateRows,privateGroupMW,offshorePower,sectorTransport,plantNotes,fuelBreakdown,priceImpact,chargeImports,physicalGroupMW,gasSurplus:auxiliary.results,batteries,batteryBalances,assets,physicalFuelUse,physicalFuelAdd,plantEvent:event,output:renew+gas+oil+auxMW+privateGroupOutput+h2AdvancedMW,capacity:batteryCap,batteryMW,charge,charged:charged+auxiliary.input,discharged,storageMode,storageLines,normalExchange,served,shortage,spot:exported+auxiliary.sale,imported,curtailed,em,sold,generated,gross,fine,net,fuel,overhead,interest,hqFees,auxFees,marginal,ccgtMarginal,importPrice,powers,mine,mineMW,mineImport,legacyMW,legacyImport,btc,miningFiat,fleetRows,fleetTokens,fleetProduction,fleetOfferSupply,fleetCosts,fleetHostedFees,fleetSales,fleetRemote,fleetIsolated,fleetGas,fleetOil,fleetCO2,client,flexMW,flexCost,fixedMW,exchange,originalDemand,zoneDemand,prices,powerPrice,aiPriceDelta,h2Made:h2made,h2MW,h2Import,h2Ready,h2Issue,h2MarketValue,oilReserveUse,gasReserveUse,direct,carbonCost,carbonGap,coverage:demand>0?100*served/demand:100};}
// Read-only counterfactuals: reuse exactly the same dispatch/ledger preview
// at the same tick. Independent take-up alternatives, never added together.
function crisisEconomics(s,p){
 const c=ENERGY_CRISIS.cents, hr=1000/STEP;
 const chiaF=chiaFarms(s);
 const chiaEURPerHour=(p.chia.rows??[]).reduce((v,r,i)=>r.kw>0?
   v+(chiaF[i]?.plots??0)*CHIA_PLOT_BYTES/1e12*chiaRate(s)/24*(1-CHIA_POOL_FEE)*(xchReferencePriceCents(s.t)/100)*.99:v,0);
 const cryptoEURPerHour=p.fleetRows.reduce((sum,l)=>sum+(l.valuePerHour||0),0)+p.btc*(p.w.btcEUR??0)/STEP+chiaEURPerHour;
 // Remove booked crypto proceeds before adding the value of production.
 const cryptoCashEURPerHour=(p.fleetSales+p.miningFiat)*hr;
 const miningPowerMW=p.mineMW+p.fleetRemote+p.fleetIsolated+p.chia.kw/1000;
 const depletionMWh=p.batteries.reduce((sum,b)=>sum+b.discharging/b.eta-b.charging*b.eta,0);
 const spotImportPowerMW=Math.max(0,p.imported-p.fixedMW);
 const spotImportCentsPerHour=c(spotImportPowerMW*p.importPrice),fixedImportCentsPerHour=c(p.fixedMW*(s.hedge?.rate??0));
 const fuels=p.physicalFuelUse, gasStock=(p.gasReserveUse+p.fleetGas)+
  (s.fuelInfrastructure??[]).filter(d=>d.key===fuelDepotKey.gas).reduce((a,d)=>a+(fuels[d.id]??0),0);
 const oilStock=(p.oilReserveUse+p.fleetOil)+
  (s.fuelInfrastructure??[]).filter(d=>d.key===fuelDepotKey.oil).reduce((a,d)=>a+(fuels[d.id]??0),0);
 const fuelStockValueEURPerHour=(gasStock*p.prices.gas+oilStock*p.prices.oil)/STEP;
 // State the battery replacement proxy separately. Energy from stocks is
 // not free. No wear/capex change or future price is forecast.
 const storageValueEURPerHour=Math.max(0,depletionMWh)*Math.max(0,p.importPrice);
 return {marginCentsPerHour:c(p.net*hr-cryptoCashEURPerHour+cryptoEURPerHour-fuelStockValueEURPerHour-storageValueEURPerHour),
  operatingCashCentsPerHour:c(p.net*hr),cryptoCentsPerHour:c(cryptoEURPerHour),
  storageCentsPerHour:c(storageValueEURPerHour),fuelStockCentsPerHour:c(fuelStockValueEURPerHour),
  miningPowerMW,chiaPowerMW:p.chia.kw/1000,batteryDischargePowerMW:p.discharged,batteryNetDepletionMWhPerHour:depletionMWh,
  gasStockMWhThermalPerHour:gasStock/STEP, oilStockBarrelsPerHour:oilStock/STEP,
  spotImportPowerMW,spotImportCentsPerHour,fixedImportCentsPerHour,
  fixedImportPowerMW:p.fixedMW,privateReceivedPowerMW:(p.privateLinks??[]).reduce((sum,q)=>sum+(q.receivedMW??0),0),
  servedPowerMW:p.served,deficitPowerMW:p.shortage};
}
function crisisView(s,p,details=false,withHistory=details){
 if(typeof ENERGY_CRISIS==="undefined")return null;
 const c=ENERGY_CRISIS, active=c.activePolicy(s), compare=p.crisis.active||p.importPrice>=150||p.shortage>.01||active!==null;
 const base=details&&compare?crisisEconomics(s,p):null;
 const variant=(k,target=null)=>{
  const selected=k===active&&(k!=="storage"||target===s.crisisPolicy?.target),
   alt=selected?p:preview(s,false,k,target);
  const worse=c.worseService(p.sectorTransport,alt.sectorTransport);
  const out=crisisEconomics(s,alt);
  const useful=k==="sleep"?out.miningPowerMW<base.miningPowerMW-1e-8:k==="storage"?
   target==="fuel"?(out.gasStockMWhThermalPerHour>base.gasStockMWhThermalPerHour+1e-8||out.oilStockBarrelsPerHour>base.oilStockBarrelsPerHour+1e-8):
   target==="private"?out.privateReceivedPowerMW>base.privateReceivedPowerMW+1e-8:
   out.batteryDischargePowerMW>base.batteryDischargePowerMW+1e-8:
   !s.marketOn||active!==null;
  return {...out,k,target,eligible:!worse&&!selected&&(useful||k==="market"&&active!==null),
   reason:worse?"Desserte publique réduite : arbitrage interdit.":selected?"Consigne en cours.":!useful?
    k==="sleep"?"Aucun minage local à délester.":k==="storage"?target==="fuel"?"Aucun combustible raffiné mobilisable en plus sur une centrale raccordée.":target==="private"?"Aucun groupe raccordé ne peut augmenter le flux privé maintenant.":"Pas de batterie mobilisable en plus de la consigne actuelle.":"Marché déjà activé ; couverture au prix contractuel dans sa capacité.":null,
   token:c.token(target??k,s.t,base,out), deltaMarginCentsPerHour:out.marginCentsPerHour-base.marginCentsPerHour,
   freedMiningKWhPerHour:Math.max(0,base.miningPowerMW-out.miningPowerMW)*1000,
   lostCryptoCentsPerHour:Math.max(0,base.cryptoCentsPerHour-out.cryptoCentsPerHour)};
 };
 const scenarios=details&&compare?[variant("sleep"),...c.reserveTargets.map(target=>variant("storage",target)),variant("market")]:[];
 const forecast={...p.crisis,tick:s.t,profile:s.energyCrisis?.profile??null,activePolicy:active,policyHeld:!!p.crisisHeld,policyEndsAtTick:active?s.crisisPolicy.until:null,compare,
  baseGasEURPerMWhThermal:p.prices.gas-p.crisis.gasDeltaEURPerMWhThermal,gasEURPerMWhThermal:p.prices.gas,
  thermalEURPerMWh:p.marginal,spotEURPerMWh:p.powerPrice,importEURPerMWh:p.importPrice,competitionEURPerMWh:p.aiPriceDelta,
  interconnectPowerMW:p.exchange,normalInterconnectPowerMW:p.normalExchange,importPowerMW:p.imported,exportPowerMW:p.spot};
 return {...forecast,...(details?{base,scenarios,canStart:!p.crisis.active,startToken:"ec1:start:"+s.t,
  hedge:s.hedge?.at>s.t?{powerMW:s.hedge.mw,priceEURPerMWh:s.hedge.rate,endsAtTick:s.hedge.at}:null,
  indices:zoneList(s).map((zone,z)=>({z,name:zone.name,priceEURPerMWh:z===0?p.powerPrice:Math.round((p.powerPrice-(p.competitionPressure?.deltaEURPerMWh??0)+competitionMarketPressure(s,p.w,z).deltaEURPerMWh)*100)/100})),
  }:null),...(withHistory?{history:s.energyCrisis?.history??[]}:null)};
}
function fleetOffer(s,p,request){
 const q=mineOrderQuote(s,request);if(!q)return null;
 const h=MINE_BOOK.hosts[q.host],m=MINE_BOOK.machines[q.machine],local=q.host==="local",site=q.site;
 const building=s.mining.buildings.find(x=>x.id===q.building&&x.z===site&&x.stage==="ready"&&(x.end===null||x.end>s.t));
 const hangar=building&&MINE_BOOK.buildings[building.kind], physical=mineRig(q,p.w.loc?.[site]?.temp??p.w.temp,hangar);
 const [price,network,reward]=mineReprice(q.asset,p.w),unitHours=network>0&&price>0?physical.hash/network*reward/24*.98:0;
 const incomePerMW=physical.watts?unitHours*(price??0)*.99/physical.watts:0,service=miningUnit.working+physical.service;
 let mw=0, rate=0, exportCost=0, importMW=0, hours=24, warning="", canOrder=true;
 const remainingSite=p.fleetOfferSupply.bySite[site]?.loadRoom??Infinity;
 if(local&&!building){canOrder=false;warning="Aucun hangar opérationnel sélectionné. Le devis n’inclut ni acquisition ni aménagement.";}
 else if(building&&minePowerReserve(q,hangar)+warehouseUse(s,building.id)>hangar.cap+1e-8){canOrder=false;warning="Puissance de raccordement du hangar insuffisante.";}
 if(!local){
  rate=h.rate;hours=24*(1-mineDowntime(q));
  if(q.plan==="growth"||incomePerMW>=rate+service)mw=physical.watts;
 }else if(q.source==="grid"){
  if(s.linked.includes(site)&&p.shortage<1e-8){
   const balance=p.fleetOfferSupply.bySite[site], maxMW=Math.min(physical.watts,remainingSite), onlyOwn=q.plan==="own"||q.plan==="surplus";
   const lost=Math.max(0,p.powerPrice), force=q.plan==="growth";
   const noExport=Math.min(balance.curtailed,onlyOwn?balance.own:Infinity), availableOther=Math.min(balance.exported,onlyOwn?Math.max(0,balance.own-noExport):Infinity);
   const free=(force||incomePerMW>service)?Math.min(maxMW,noExport):0;
   const diverted=q.plan!=="surplus"&&(force||incomePerMW>service+lost)?Math.min(maxMW-free,availableOther):0;
   importMW=!onlyOwn&&(force||incomePerMW>service+p.importPrice)?Math.min(maxMW-free-diverted,balance.import):0;
   mw=free+diverted+importMW;rate=mw?importMW*p.importPrice/mw:0;exportCost=diverted*lost*24/1000;
  }
  if(!warning&&(!s.linked.includes(site)||p.shortage>1e-8))warning="Pas de puissance disponible : priorité au réseau et aux clients.";
 }else{
  const power=MINE_BOOK.power[q.source],isGas=q.source==="gas",chain=fuelChainForLot(s,q);
  const physicalReserve=chain.depot?Math.max(0,chain.depot.stock-(p.physicalFuelUse?.[chain.depot.id]??0)):0;
  const availableGroup=chain.group?Math.max(0,(chain.group.power??power.cap)-(p.physicalGroupMW?.[chain.group.id]??0)):0;
  const reserve=chain.ready?physicalReserve:0;
  rate=(isGas?p.prices.gas:p.prices.oil)/power.energy+power.emission*p.prices.co2+power.service;
  if(q.plan==="growth"||incomePerMW>rate+service){
   mw=chain.ready?Math.min(physical.watts,availableGroup):0;
   hours=mw?Math.min(24,reserve*power.energy/mw):0;
  }
  if(!warning&&!chain.ready)warning=(chain.reason||"Dépôt et groupe raccordés requis.")+" Aucune production tant que la chaîne n’est pas en service. Équipements chiffrés séparément dans Énergie.";
  else if(!warning&&reserve<=1e-8)warning="Aucun combustible mobilisable dans le dépôt. Ajoute du stock dans Énergie.";
  else if(!warning&&availableGroup<=1e-8)warning="Puissance du groupe déjà utilisée. Aucun débit supplémentaire à cet instant.";
  else if(!warning&&q.plan!=="growth"&&incomePerMW<=rate+service)warning="Marge d’abord : le combustible, le CO₂ et l’entretien dépassent la valeur des récompenses au relevé. Le lot resterait à l’arrêt.";
  else if(!warning&&hours<24)warning="Le stock du dépôt limite la durée sans réapprovisionnement.";
 }
 if(local&&q.profile==="overclock"&&(p.w.loc?.[site]?.temp??p.w.temp)>=43){mw=0;warning="Protection thermique active : le lot reste à l’arrêt."; }
 const energy=mw*hours, electricity=energy*rate/1000, maintenance=energy*service/1000;
 const proceeds=energy*incomePerMW/1000, wire=local?(q.source==="grid"?42:28):0, upfront=q.cost+wire;
 const daily=proceeds-electricity-maintenance-exportCost;
 return {host:q.host,company:h.label,machine:q.machine,model:m.label,rigs:q.rigs,profile:q.profile,cooling:q.cooling,
  supplyChain:q.supplyChain,cost:q.cost,hardware:q.hardware,coolingFee:q.coolingFee,installation:q.installation,wire,upfront,days:q.days,delay:q.delay,
  mw:physical.watts,pue:physical.pue,efficiency:physical.efficiency,activeHoursDay:mw>0?hours:0,energy,electricity,maintenance,exportCost,proceeds,daily,
  horizon:daily*q.days-upfront,price,breakeven:incomePerMW-service,rate,importMW,canOrder:canOrder&&price>0,warning};
}
function fleetResizeQuote(s,id,rigs){
 const l=Number.isSafeInteger(id)&&id>0?s.mining.fleet.find(x=>x.id===id):null;
 const m=l&&Object.hasOwn(MINE_BOOK.machines,l.machine)?MINE_BOOK.machines[l.machine]:null;
 const h=l&&Object.hasOwn(MINE_BOOK.hosts,l.host)?MINE_BOOK.hosts[l.host]:null;
 const oldRigs=l?.rigs??m?.n??null, clean=Number.isSafeInteger(rigs)?rigs:null, delta=oldRigs!=null&&clean!=null?clean-oldRigs:0;
 const base={id:Number.isSafeInteger(id)?id:null,rigs:clean,oldRigs,delta,cost:0,refund:0,hours:0,token:null,eligible:false,reason:""};
 const reject=reason=>({...base,reason});
 if(!l||!m||!h||!["buy","lease"].includes(l.deal))return reject("Lot introuvable ou contrat incompatible.");
 if(l.host==="territorialsite")return reject("Ce premier lot est dimensionné par le raccordement territorial. La modification de capacité n’est pas encore proposée.");
 const maxRigs=Math.min(m.n,h.max??m.n);
 if(clean==null||clean<Math.max(1,h.min??1)||clean>maxRigs)return reject("Quantité hors limites : "+Math.max(1,h.min??1)+" à "+maxRigs+" machines pour ce matériel et cet hébergeur.");
 if(!delta)return reject("Le lot contient déjà cette quantité.");
 if(l.rewardAllocation&&l.rewardAllocation.pool+l.rewardAllocation.solo>clean)return reject("Mets d’abord assez de machines en réserve avant de réduire le lot.");
 let madrid=null;
 if(l.host==="madridsite"){
  if(!madridOperational(s))return reject("Le site espagnol doit être autorisé et raccordé.");
  const mdSite=madridSiteKey(l),available=Math.max(0,madridSiteCapacity(s,mdSite)-madridReserved(s,l.id,mdSite)), draw=rigs=>madridRigDraw({...l,rigs},s,mdSite);
  const maxHere=mineMaxRigs(l,m.n,available,draw), needKw=draw(clean)*1000;
  const research=l.rdProject&&(!l.rdTune||l.rdProject.replaces&&!l.rdProject.installed)?"Dossier prototype ouvert : termine ou clôture l’étude avant de redimensionner.":l.rdTune&&delta>0?"Les nouvelles machines ne peuvent pas reprendre l’adaptation de ce lot : commande un lot complémentaire.":null;
  madrid={maxHere,needKw,availableKw:available*1000,madridUpgrade:mdSite==="main"&&madridCapacity(s)<3.2,madridResearch:research,madridSite:true};
  if(needKw>available*1000+1e-6)return {...reject("La puissance disponible à Madrid est insuffisante."),...madrid};
  if(!madridThermalFits(s,{...l,rigs:clean},l.id,mdSite))return {...reject("La capacité thermique du bâtiment est insuffisante pour agrandir ce lot."),...madrid};
  if(research)return {...reject(research),...madrid};
 }
 if(l.at>s.t)return reject("Attends la livraison du matériel avant de modifier le lot.");
 if(l.end!=null&&l.end<=s.t)return reject("Le contrat est terminé.");
 if(l.resizeUntil>s.t||l.serviceUntil>s.t)return reject("Une intervention sur le lot est déjà en cours.");
 if(l.rdProject&&(!l.rdTune||l.rdProject.replaces&&!l.rdProject.installed))return reject("Termine ou clôture le dossier constructeur avant de redimensionner.");
 if(l.rdTune&&delta>0)return reject("L’adaptation ne couvre que les machines testées. Crée un lot complémentaire pour agrandir.");
 if(l.wireAt>s.t)return reject("Attends la fin des essais de raccordement.");
 const cooling=MINE_BOOK.cooling[l.cooling??"air"];
 if(!cooling)return reject("Configuration de refroidissement inconnue.");
 let hostEnd=null;
 if(l.host==="local"){
  const b=s.mining.buildings.find(b=>b.id===l.building);
  if(!b||b.z!==(l.site??0)||b.stage!=="ready"||b.end!=null&&b.end<=s.t)return reject("Hangar indisponible : contrôle son aménagement ou son bail.");
  const spec=MINE_BOOK.buildings[b.kind];
  if(!spec)return reject("Caractéristiques du hangar indisponibles.");
  hostEnd=b.end??null;
  const reserve=minePowerReserve({...l,rigs:clean},spec), other=Math.max(0,warehouseUse(s,b.id)-minePowerReserve(l,spec));
  if(other+reserve>spec.cap+1e-8){
   const available=Math.max(0,spec.cap-other);
   const maxHere=mineMaxRigs(l,m.n,available,rigs=>minePowerReserve({...l,rigs},spec));
   const extra=Math.max(1,clean-Math.max(oldRigs,maxHere));
   const options=s.mining.fleet.length<24?mineWarehouseAlternatives(s,{...l,rigs:extra,rdTune:null}):[];
   return {...reject("La puissance électrique admissible du hangar serait dépassée."),
    site:b.z,needKw:reserve*1000,availableKw:available*1000,maxHere,extra,options};
  }
 }
 const hours=delta<0?3:Math.ceil(((l.deal==="buy"?288:12)+h.lead+cooling.lead)/12)+3;
 const deadline=Math.min(l.end??Infinity,hostEnd??Infinity);
 if(s.t+hours*12>=deadline)return reject("La location du matériel ou le bail du hangar se termine avant la fin des travaux.");
 let cost=0,refund=0;
 if(delta>0){
  const added=m.cost*delta/m.n;
  if(l.deal==="buy")cost=Math.ceil(added)+Math.ceil(added*cooling.factor);
  else{
   const term=MINE_BOOK.terms[l.term??"medium"], days=l.days??term?.days, remaining=l.end==null?0:Math.ceil((l.end-s.t)/288);
   if(!term||!days||remaining<=0)return reject("Les conditions de ce contrat ne permettent pas de chiffrer l’ajout.");
   cost=Math.ceil(added*term.price*Math.min(1,remaining/days))+Math.ceil(added*cooling.factor);
  }
 }else if(l.deal==="buy")refund=mineResale({...l,rigs:-delta},s.t);
 // Only material terms invalidate a quote. Advancing the clock alone does not stale it unless
 // a price, deadline, or transition changes. The server still rechecks funds and feasibility.
 const token=["resize1",id,oldRigs,clean,l.resizeSeq??0,l.wireAt??"none",cost,refund,hours].join(":");
 const result={...base,...madrid,cost,refund,hours,token};
 return Number.isFinite(s.cash)&&s.cash>=cost||cost===0?{...result,eligible:true}:{...result,reason:"Trésorerie insuffisante pour agrandir ce lot."};
}
function fleetOrderMaximum(s,request){
 const host=MINE_BOOK.hosts[request.host],machine=MINE_BOOK.machines[request.machine];
 if(!host||!machine)return {rigs:0,reason:"Configuration du lot non disponible."};
 const min=Math.max(1,host.min??1),check=rigs=>act(s,{...request,type:"fleetOrder",rigs,slot:null});
 // act evaluates the exact order rules on a cloned state; never persist the result here.
 const first=check(min);
 if(first[0]===s)return {rigs:0,reason:first[1]};
 let low=min,high=Math.min(machine.n,host.max??machine.n);
 while(low<high){
  const candidate=Math.ceil((low+high)/2);
  if(check(candidate)[0]!==s)low=candidate;
  else high=candidate-1;
 }
 return {rigs:low,reason:null};
}
function mineWarehouseAlternatives(s,q){
 const z=q.site??0;if(!s.owned.includes(z))return [];
 return ["rent","buy"].flatMap(deal=>{
  const choices=Object.entries(MINE_BOOK.buildings).flatMap(([kind,sp])=>{
   const t=warehouseRegionalTerms(s,s.hq,z,kind),needed=minePowerReserve(q,sp);
   return t&&t.cap+1e-8>=needed?[{kind,label:sp.label,deal,capacityKw:t.cap*1000,needKw:needed*1000,entry:t[deal]+t.fee,work:t.work,total:t[deal]+t.fee+t.work,hours:t.review+t.days*24,risk:t.risk,renew:deal==="rent"?t.rent:null}]:[];
  }).sort((a,b)=>a.total-b.total||a.capacityKw-b.capacityKw);
  return choices.slice(0,1);
 });
}
function miningReadiness(s,p,request){
 const q=mineQuote({...request,supplyChain:true});
 if(!q||q.host!=="local"||!s.owned.includes(q.site))return null;
 const z=q.site, rows=s.mining.buildings.filter(b=>b.z===z), active=b=>b.stage==="ready"&&(b.end==null||b.end>s.t);
 const need=b=>minePowerReserve(q,MINE_BOOK.buildings[b?.kind]);
 const free=b=>b?Math.max(0,warehouseContractSpec(b).cap-warehouseUse(s,b.id)):0;
 const fits=b=>active(b)&&free(b)+1e-8>=need(b)&&rackRoom(s,b.id).size<ROOM_SLOTS;
 const selected=rows.find(b=>b.id===q.building&&active(b)),preferred=rows.filter(fits).sort((a,b)=>free(a)-free(b)||a.id-b.id)[0];
 const pending=rows.find(b=>["review","question","decision","approved","work"].includes(b.stage)&&warehouseContractSpec(b).cap+1e-8>=need(b));
 const options=mineWarehouseAlternatives(s,q);
 const hangar={needKw:need(selected)*1000,freeKw:free(selected)*1000,selected:selected?.id??null,
  status:s.mining.fleet.length>=24?"quota":selected&&fits(selected)?"ok":preferred?"alternative":pending?"pending":options.length?"new":"oversize",
  alternative:preferred?.id??null,pending:pending?{id:pending.id,stage:pending.stage,at:pending.at}:null,options};
 const phys=mineRig(q,p.w.loc?.[z]?.temp??p.w.temp,MINE_BOOK.buildings[selected?.kind]);
 const availableLink=p.fleetOfferSupply.bySite[z]?.loadRoom??null;
 const currentOwn=p.fleetOfferSupply.bySite[z]?.own??0;
 let power={kind:"wire",wire:42};
 if(q.source==="grid"){
  if(!s.linked.includes(z))power={kind:"network",cost:linkCost(z,s),wire:42};
  else if(availableLink!=null&&availableLink+1e-8<phys.watts)power={kind:"line",freeKw:availableLink*1000,wire:42};
  else if(q.plan==="own"&&currentOwn+1e-8<phys.watts)power={kind:"own",freeKw:currentOwn*1000,wire:42};
 }else{
  const chain=fuelChainForLot(s,q),fuel=chain.key,dept=FUEL_CHAIN[fuelDepotKey[fuel]],grp=FUEL_CHAIN[fuelGroupKey[fuel]];
  const left=chain.group?Math.max(0,(chain.group.power??grp.power)-(p.physicalGroupMW?.[chain.group.id]??0)):0;
  const stock=chain.depot?Math.max(0,chain.depot.stock-(p.physicalFuelUse?.[chain.depot.id]??0)):0;
  const qx=gasExtensionQuote(s,chain.group);
  power={kind:"fuel",fuel,missingDepot:!chain.depot,missingGroup:!chain.group,needStock:stock<=1e-8,groupFull:left+1e-8<phys.watts,
   depot:{cost:dept.cost,rent:dept.rent??null},group:{cost:grp.cost},reason:chain.reason,ready:chain.ready,wire:28,
   extension:qx?{cost:qx.cost,target:qx.target,hours:qx.hours}:null};
 }
 return {site:z,place:zoneAt(s,z).name,hangar,power,currentKw:phys.watts*1000,machine:q.machine,rigs:q.rigs};
}
// Cash provisioning is distinct from economic expense. A first fuel delivery
// ties up cash; its commodity value is already represented in modeled operating costs.
function mineFullCost(s,p,request,offer){
 const q=mineOrderQuote(s,request);
 if(!q)return null;
 const provider=MINE_BOOK.hosts[q.host], local=q.host==="local", parts=[], notes=[], gaps=[];
 let depositState="none", advance=null;
 const put=(key,label,cost)=>{if(Number.isFinite(cost)&&cost>=0)parts.push({key,label,cost});};
 const quoteHours=Math.max(0,q.days*24-(local&&q.deal==="lease"?FUEL_CHAIN.electricHours:0));
 const rentHorizon=s.t+q.delay+FUEL_CHAIN.electricHours*12+q.days*288;
 if(local){
  const plan=miningReadiness(s,p,request);
  if(!plan)gaps.push("Secteur non exploitable : concession et infrastructures à chiffrer.");
  else{
   const wh=plan.hangar, b=wh.selected&&s.mining.buildings.find(x=>x.id===wh.selected);
   if(wh.status==="ok"){
    notes.push("Hangar sélectionné déjà disponible ; coût passé non recompté.");
    if(b?.end!=null&&b.end<rentHorizon)gaps.push("Renouvellement du hangar à contrôler : le bail peut finir avant l’horizon du lot.");
   }else if(wh.status==="alternative"){
    gaps.push("Le hangar choisi ne convient pas. Sélectionne l’alternative disponible avant de retenir ce montant.");
   }else if(wh.status==="pending"){
    gaps.push("Le hangar est en instruction ou en travaux ; les montants restant à payer dépendent du dossier.");
   }else if(wh.status==="new"){
    const h=wh.options.find(x=>x.deal==="rent")??wh.options[0];
    put("hangar","Hangar à ouvrir · "+h.label+" ("+(h.deal==="rent"?"location initiale":"achat")+", dossier et aménagement)",h.total);
    notes.push("Hypothèse : nouveau hangar compatible le moins cher dans le mode indiqué ; commande séparée, sous réserve de validation.");
   }else gaps.push("Aucun emplacement de hangar confirmé pour cette puissance et cette quantité.");
   if(q.source==="grid"){
    if(!s.linked.includes(q.site)){
     const route=lineQuoteSector(s,q.site,[],"standard");
     if(route?.valid)put("network","Liaison secteur · tracé direct estimé",route.cost);
     else gaps.push("Liaison secteur non chiffrée : trace et valide un itinéraire dans Raccordements.");
    }
    if(plan.power.kind==="line"||plan.power.kind==="own")gaps.push("Le secteur ou le surplus ne fournit pas encore toute la puissance ; renforcement ou autre source à étudier.");
   }else{
    const chain=fuelChainForLot(s,q),key=chain.key,ds=FUEL_CHAIN[fuelDepotKey[key]],gs=FUEL_CHAIN[fuelGroupKey[key]];
    if(!chain.depot){
     depositState="new";
     put("depot",ds.rent==null?ds.name+" à construire":ds.name+" · première location de 30 j",ds.rent??ds.cost);
     if(q.days>30)gaps.push("Le bail initial du dépôt ne couvre pas tout l’horizon ; renouvellement éventuel non chiffré.");
    }else{
     depositState="existing";
     notes.push("Dépôt déjà identifié dans le secteur ; aucun coût d’installation répété.");
     if(chain.depot.leaseEnd!=null&&chain.depot.leaseEnd<rentHorizon)gaps.push("Bail du dépôt : renouvellement à contrôler avant la fin de l’horizon.");
    }
    if(!chain.group)put("generator",gs.name+" à commander",gs.cost);
    if(chain.group?.feedAt==null)put("fuelFeed","Conduite entre le groupe et le dépôt",FUEL_CHAIN.feedCost);
    if(chain.group&&offer.mw>(chain.group.power??gs.power)+1e-8)gaps.push("Le groupe ne peut pas couvrir la puissance nominale ; chiffrer le renforcement séparément.");
    if(!chain.ready)notes.push("La chaîne n’est pas opérationnelle : le scénario central garde la production observée, sans créditer de recettes après travaux.");
    const fuel=MINE_BOOK.power[q.source], required=offer.mw*24/fuel.energy;
    const stocked=Math.max(0,(chain.depot?.stock??0)-(p.physicalFuelUse?.[chain.depot?.id]??0));
    const pending=(chain.depot?.incoming??[]).reduce((a,b)=>a+(b.amount??0),0);
    const free=Math.max(0,(chain.depot?.capacity??ds.capacity)-(chain.depot?.stock??0)-pending);
    const quantity=Math.min(Math.floor(free),Math.ceil(Math.max(0,required-stocked-pending)));
    if(quantity>0){
     const shipment=fuelOrderQuote(s,chain.depot??{key:fuelDepotKey[key],z:q.site,capacity:ds.capacity},"market",quantity,p.prices);
     if(shipment)advance={quantity,unit:key==="gas"?"MWh PCI":"barils",commodity:shipment.commodity,freight:shipment.freight};
    }
   }
  }
 }else if(provider.internal){
  if(!madridOperational(s))gaps.push("Titre, autorisations et travaux du site de Madrid à chiffrer séparément.");
  else notes.push("Site madrilène déjà autorisé et raccordé ; son investissement passé n’est pas compté ici.");
 }
 const setup=offer.cost+offer.wire+parts.reduce((v,x)=>v+x.cost,0), freight=advance?.freight??0;
 const cashNeed=setup+(advance?.commodity??0)+freight, surcharge=local ? .15 : 0;
 // A snapshot is an upper bound, not an availability guarantee. Hosted lots
 // already include host/profile outages in their daily quote; do not apply them twice.
 const activeLimit=quoteHours*offer.activeHoursDay/24;
 const localFactor=local ? .9 : 1, stressFactor=.75;
 const scenario=(value,energy,availability)=>{
  // À prix constants, le mode Marge d’abord coupe un lot devenu déficitaire dans ce scénario.
  if(q.plan==="margin"&&offer.proceeds*value<=offer.electricity*energy+offer.maintenance+offer.exportCost)availability=0;
  const period=quoteHours/24*availability;
  const revenue=offer.proceeds*period*value;
  const operating=(offer.electricity*energy+offer.maintenance+offer.exportCost)*period;
  return {hours:activeLimit*availability,revenue,operating,margin:revenue-operating,total:revenue-operating-setup-freight};
 };
 const deliveredAt=s.t+q.delay;
 const residue=q.deal==="buy"?{value:mineResale({...q,at:deliveredAt},deliveredAt+Math.ceil(quoteHours*12))}:null;
 const central=scenario(1,1,localFactor),operatingPerDay=quoteHours>0?central.margin*24/quoteHours:0;
 const breakEvenDays=q.settle==="sell"&&operatingPerDay>0?(setup+freight)/operatingPerDay:null;
 return {order:offer.cost,laterWire:offer.wire,parts,notes,gaps,depositState,advance,setup,cashNeed,quoteHours,
  minRigs:provider.min??0,minDays:provider.minDays??0,prepaid:q.deal==="lease",paysRewards:q.settle==="sell",surcharge,
  activeLimit,localFactor,stressFactor,residue,breakEvenDays,central,downside:scenario(.8,1+surcharge,localFactor*stressFactor)};
}
function fleetComparison(s,p,request){
 const main=fleetOffer(s,p,request);if(!main)return null;
 main.fullCost=mineFullCost(s,p,request,main);
 const columns=[];
 for(const host of Object.keys(MINE_BOOK.hosts)){
  const own=host==="local";
  const cooling=mineHostCooling(host).includes(request.cooling)?request.cooling:"air";
  const cfg={...request,host,source:own?request.source:"grid",plan:!own&&["own","surplus"].includes(request.plan)?"margin":request.plan,cooling};
  for(const machine of Object.keys(MINE_BOOK.machines)){
   const profile=cfg.profile==="overclock"&&!mineOverclock(machine,cooling)?"normal":cfg.profile;
   const offer=fleetOffer(s,p,{...cfg,machine,profile,offer:machine===request.machine?request.offer:null});
   if(offer)columns.push(offer);
  }
 }
 return {at:s.t,main,columns};
}
const bids=(z,t=0)=>Math.round(zones[z].fee*(1.12+.18*hash(z+Math.floor(t/288)*8)));
const goals=[["Première extension",s=>s.linked.length>=2,"Raccordez un deuxième territoire.",380],["Capacité de réserve",s=>s.plants.some(p=>p.k==="battery"&&p.on&&p.readyAt<=s.t&&wired(p,s.t)),"Mettez en service une batterie.",220],["Production diversifiée",s=>new Set(s.plants.filter(p=>p.on&&p.k!=="battery"&&p.readyAt<=s.t).map(p=>p.k)).size>=4,"Exploitez quatre filières.",400]];
const localLimit=s=>s.difficulty==="legacy"?Math.min(90000,30000+(s.linked.length-1)*10000+Math.floor(s.rep)*200):s.difficulty==="realistic"?(s.creditLine??0):levelOf(s).limit+(s.linked.length-1)*5000;
const loanUnit=s=>s.difficulty==="realistic"?5000:levelOf(s).tranche;
function drawLimits(s,basis=creditBasis(s)){
 return {operation:loanUnit(s),bank:Math.max(0,Math.floor(localLimit(s)-bankExposure(s))),group:basis.unsecuredRoom};
}
const drawMinimum=l=>Math.max(0,Math.floor(Math.min(l.operation,l.bank,l.group)));
const authorizedDraw=s=>drawMinimum(drawLimits(s));
const drawAvailable=s=>s.creditWatch?.freeze||termArrears(s)?0:authorizedDraw(s);
const CREDIT_DAY=288, CREDIT_CASES=14*CREDIT_DAY;
const TERM_MONTH=30*CREDIT_DAY;
const termPrincipal=s=>(s.termLoans??[]).reduce((sum,l)=>sum+l.balance,0);
const restrictedRescueDebt=s=>(s.rescue?.kind==="secured"&&!s.rescue.paid?s.rescue.amount/1000:0)+(s.insolvency?.bridgeLeftK??0);
const legacyDebt=s=>Math.max(0,(s.debt??0)-termPrincipal(s)-restrictedRescueDebt(s));
const termArrears=s=>(s.termLoans??[]).some(l=>l.balance>0&&l.lateSince!=null);
const loanLender=(s,l)=>l.lender??Object.keys(BANKS).find(k=>BANKS[k].name===l.lenderName)??(s.bank??"meridienne");
const bankTermExposure=(s,id=s.bank??"meridienne")=>(s.termLoans??[]).reduce((sum,l)=>sum+(loanLender(s,l)===id?l.balance:0),0);
const bankExposure=(s,id=s.bank??"meridienne")=>bankTermExposure(s,id)+(id===(s.bank??"meridienne")?legacyDebt(s):0);
const foreignLoanExposure=s=>Math.max(0,(s.debt??0)-bankExposure(s));
function creditBasis(s,w=weather(s.t,s.archiveOffset,s.hq)){
 const debt=(s.debt??0)+(s.hqBill?.total??0),netValue=groupValue(s),gross=Math.max(0,netValue+debt);
 const loans=(s.termLoans??[]).filter(l=>l.balance>1e-8);
 let pledgedMarket=0,securedPrincipal=0;
 for(const l of loans){
  if(!l.collateral)continue;
  const {key,units,share}=l.collateral;
  const value=Math.max(0,(mineReprice(key,w)[0]??0)*units/1000);
  pledgedMarket+=value;
  securedPrincipal+=Math.min(l.balance,value*share);
 }
 const riskBase=Math.max(0,gross-pledgedMarket),unsecuredDebt=Math.max(0,debt-securedPrincipal);
 const interestPerMonth=legacyDebt(s)*levelOf(s).rate/12+loans.reduce((a,l)=>a+l.balance*(l.rate??0)/12,0);
 return {netValue,gross,pledgedMarket,securedPrincipal,riskBase,unsecuredDebt,interestPerMonth,
  unsecuredRoom:Math.max(0,Math.floor(.80*riskBase-unsecuredDebt))};
}
const creditRiskRoom=s=>creditBasis(s).unsecuredRoom;
const bankRoomFor=s=>Math.max(0,Math.floor(Math.min(35000-(s.creditLine??0)-bankTermExposure(s),creditRiskRoom(s))));
const termAmount=(principal,annual,n)=>annual?principal*(annual/12)/(1-(1+annual/12)**-n):principal/n;
const REFI_MARKET={
 meridienne:{rate:.043,fee:.008,max:65000,minRep:55,ratio:1.14,terms:[120,180]},
 neon:{rate:.056,fee:.006,max:95000,minRep:44,ratio:1.06,terms:[120,180]},
 sillon:{rate:.039,fee:.008,max:42500,minRep:62,ratio:1.23,terms:[120,180]},
 boreal:{rate:.047,fee:.006,max:105000,minRep:50,ratio:1.10,terms:[120,180,240]},
 rhenane:{rate:.041,fee:.009,max:75000,minRep:66,ratio:1.25,terms:[120,180]},
 oriel:{name:"Oriel Capital",rate:.063,fee:.018,max:120000,minRep:40,ratio:1,terms:[120,180],reserve:.5},
 selene:{name:"Sélène Dette Privée",rate:.072,fee:.010,max:135000,minRep:33,ratio:.96,terms:[180,240],reserve:1}
};
function refinanceDesk(s,p){
 const total=legacyDebt(s), current=s.bank??"meridienne", currentRate=levelOf(s).rate, loans=(s.termLoans??[]).filter(l=>l.balance>1e-8);
 const historical=(s.history??[]).filter(x=>Number.isFinite(x.m)).map(x=>(x.m+p.interest)/STEP).sort((a,b)=>a-b);
 const sampled=historical.length>=8, median=sampled?historical[Math.floor(historical.length/2)]:(p.net+p.interest)/STEP;
 const estimate=median*720, supported=estimate>0?estimate*.65:estimate;
 const committed=loans.reduce((n,l)=>n+l.payment,0), at=s.t, window=Math.floor(at/288);
 const block=s.funding?"Un dossier de financement est encore en instruction.":s.termOffer?.expires>at?"Une offre de prêt attend ta décision.":
  s.bankAudit?"Le contrôle de conformité doit être clos.":s.creditWatch?.freeze?"Le service des risques a suspendu les crédits.":
  termArrears(s)?"Une échéance est impayée. Régularise-la avant de renégocier.":loans.length>=8?"Huit prêts à terme sont déjà en cours.":
  s.projects?.some(q=>q.credit>0&&!["done","refused","cancelled"].includes(q.stage))?"Un crédit affecté à un chantier encore ouvert ne peut pas être repris.":"";
 const offers=total>=100?Object.entries(REFI_MARKET).flatMap(([id,b])=>b.terms.map(term=>{
  const isPrivate=!!b.name,name=b.name??BANKS[id].name, transfer=!isPrivate&&id!==current, fee=Math.ceil(total*b.fee)+(transfer?35:0);
  const rate=Math.round((b.rate+(s.difficulty==="realistic"?.004:0)+(s.rep<55?.007:0))*1e6)/1e6;
  const payment=termAmount(total,rate,term), reserve=Math.ceil(payment*(b.reserve??0)), ratio=supported/(payment+committed);
  const reason=block||(total>b.max?"Encours supérieur au plafond de reprise.":s.rep<b.minRep?"Réputation insuffisante pour ce prêteur.":ratio<b.ratio?"Le flux d’exploitation estimé ne couvre pas assez les échéances.":s.cash<fee+reserve?"Frais ou trésorerie minimale insuffisants.":"");
  const quote=["refi",current,id,window,Math.round(total*1000),term,Math.round(rate*1e6),fee].join("-");
  return {id,name,transfer,private:isPrivate,cap:b.max,minRep:b.minRep,term,rate,fee,reserve,payment,interest:payment*term-total,amount:total,ratio,neededRatio:b.ratio,ok:!reason,reason,quote,until:(window+1)*288};
 })): [];
 return {amount:total,fixed:termPrincipal(s),currentRate,currentInterest:total*currentRate/12,committed,sampled,supported,offers,block};
}
function multiCreditView(s,p){
 const account=s.bank??"meridienne", atBank=bankExposure(s), otherDebt=foreignLoanExposure(s), loans=(s.termLoans??[]).filter(l=>l.balance>1e-8);
 const exposure=Object.fromEntries(Object.keys(BANKS).map(id=>[id,bankExposure(s,id)]));
 const all=new Map([[account,legacyDebt(s)]]);
 for(const l of loans){const id=loanLender(s,l);all.set(id,(all.get(id)??0)+l.balance);}
 const breakdown=[...all].filter(([,amount])=>amount>1e-8).map(([id,amount])=>({id,amount,name:BANKS[id]?.name??REFI_MARKET[id]?.name??loans.find(l=>loanLender(s,l)===id)?.lenderName??id,account:id===account}));
 const hist=(s.history??[]).filter(x=>Number.isFinite(x.m)).map(x=>(x.m+p.interest)/STEP).sort((a,b)=>a-b);
 const base=(hist.length>=8?hist[Math.floor(hist.length/2)]:(p.net+p.interest)/STEP)*720*.65;
 const committed=loans.reduce((n,l)=>n+l.payment,0)+legacyDebt(s)*levelOf(s).rate/12;
 const room=creditRiskRoom(s), window=Math.floor(s.t/288);
 const profiles={meridienne:[12000,84,1.18],neon:[16000,60,1.10],sillon:[8000,84,1.25],boreal:[18000,120,1.15],rhenane:[10000,84,1.24]};
 const block=rescueProjectBlock(s,{type:"externalCreditSign"})||(s.bankAudit?"Contrôle de conformité en cours.":termArrears(s)?"Une échéance est impayée.":s.creditWatch?.freeze?"Financements suspendus.":loans.length>=8?"Huit prêts actifs au maximum.":"");
 const establishments=[];
 const offers=Object.entries(profiles).filter(([id])=>id!==account).flatMap(([id,[cap,term,minimum]])=>{
  const bank=BANKS[id],rate=Math.round((.052+bank.delta+(s.difficulty==="realistic"?.005:0)+(s.rep<55?.009:0))*1e6)/1e6;
  const max=Math.max(0,Math.floor(Math.min(cap-exposure[id],room,(base/minimum-committed)/termAmount(1,rate,term),Math.floor(s.cash)/.009)));
  const maxOffer=block||s.rep<45||s.cash<12||max<500?null:max;
  establishments.push({id,name:bank.name,cap,remaining:Math.max(0,cap-exposure[id]),mobilisable:maxOffer??0,term,rate,
   security:"unsecured",reason:block||(s.rep<45?"Réputation insuffisante.":s.cash<12?"Frais non couverts.":max<500?"Capacité inférieure au premier montant proposé.":null)});
  return [...new Set([500,2000,5000,...(maxOffer==null?[]:[maxOffer])])].sort((a,b)=>a-b).map(amount=>{
  const fee=Math.max(12,Math.ceil(amount*.009)),payment=termAmount(amount,rate,term),ratio=base/(committed+payment);
  const check=block?"hold":s.rep<45?"reputation":exposure[id]+amount>cap?"cap":room<amount?"debt":ratio<minimum?"income":s.cash<fee?"fees":"";
  const reason=block||({reputation:"Réputation insuffisante.",cap:"Plafond de ce prêteur atteint.",debt:"Endettement global trop élevé pour cet emprunt.",income:"Tes revenus ne couvrent pas assez les échéances de tous les prêteurs.",fees:"Trésorerie insuffisante pour les frais."}[check]??"");
  const quote=["multi",account,id,window,amount,Math.round(exposure[id]*1000),Math.round(s.debt*1000),Math.round(rate*1e6)].join("-");
  return {id,name:bank.name,cap,remaining:Math.max(0,cap-exposure[id]),amount,term,rate,fee,payment,ratio,minimum,interest:Math.max(0,payment*term-amount),isMax:amount===maxOffer&&!reason,ok:!reason,reason,check,quote};
 });});
 return {atBank,otherDebt,breakdown,room,committed,offers,establishments};
}
function nextInstallment(l){
 const interest=l.balance*l.rate/12, principal=l.paid+1>=l.term?l.balance:clamp(l.payment-interest,0,l.balance);
 return {interest,principal,total:interest+principal};
}
// Forecast only: use exactly the same amortization rule as the actual debit.
function termSchedule(l,until=Infinity){
 const rows=[];
 let balance=l.balance+(l.graceInterest??0),paid=l.paid??0;
 for(let at=l.due;paid<l.term&&balance>1e-8&&Number.isFinite(at)&&at<=until;at+=TERM_MONTH){
  const next=nextInstallment({...l,balance,paid});
  balance-=next.principal;
  rows.push({...next,at,number:++paid,remaining:Math.max(0,balance)});
 }
 return rows;
}

// Amounts are expressed in euro cents at the desk/ledger boundary. The
// existing amortisation engine stores k€; simulations reuse termSchedule.
const debtCents=k=>Math.round(k*100000);
const debtRef=ref=>typeof ref==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(ref);
const debtReceipt=(s,ref)=>debtRef(ref)?(s.debtReceipts??[]).find(x=>x.id===ref)??null:null;
const debtInput=x=>{
 if(!x||!Number.isSafeInteger(x.id)||x.id<1)return null;
 if(x.kind==="prepay"&&(x.principalCents===null||Number.isSafeInteger(x.principalCents)&&x.principalCents>0))return {id:x.id,kind:x.kind,principalCents:x.principalCents};
 if(x.kind==="refinance"&&typeof x.bank==="string"&&Object.hasOwn(BANKS,x.bank)&&Object.hasOwn(REFI_MARKET,x.bank))return {id:x.id,kind:x.kind,bank:x.bank};
 return null;
};
const debtIntent=a=>JSON.stringify([a.id,a.kind,a.principalCents??null,a.bank??null,a.quote]);
const debtInterest=l=>debtCents(termSchedule(l).reduce((a,r)=>a+r.interest,0));
function debtQuote(s,input,p){
 const a=debtInput(input),deny=reason=>({ok:false,reason});
 if(!a)return deny("Saisie de remboursement ou de refinancement invalide.");
 const l=(s.termLoans??[]).find(x=>x.id===a.id&&x.balance>0);
 if(!l||!Number.isFinite(l.rate)||!Number.isSafeInteger(l.term)||(l.paid??0)>=l.term||!Number.isSafeInteger(l.due))return deny("Aucun prêt amortissable actif.");
 if(s.insolvency?.phase==="hearing")return deny("Une audience est ouverte. Choisis d’abord une issue.");
 if(l.graceInterest!=null)return deny("Remboursement ou refinancement disponible après le différé de l’accord Nordhavn.");
 if(l.nordhavnProject&&s.projects.some(q=>q.seq===l.nordhavnProject&&["finance","blocked","permit","approved"].includes(q.stage)))return deny("La ligne Nordhavn est réservée au dossier actif ; finalise ou annule le dossier avant de modifier ce prêt.");
 if(l.lateSince!=null||l.due<=s.t)return deny("Attends le règlement de l’échéance exigible avant cette opération.");
 if((s.debtReceipts??[]).length>=256)return deny("Registre des opérations plein. Les reçus existants sont conservés.");
 const oldBalanceCents=debtCents(l.balance),term=l.term-(l.paid??0);
 const principalCents=a.kind==="refinance"||a.principalCents===null?oldBalanceCents:a.principalCents;
 if((principalCents<1&&!(a.kind==="prepay"&&a.principalCents===null&&oldBalanceCents===0))||principalCents>oldBalanceCents)return deny("Le capital remboursé doit être positif et ne pas dépasser le solde.");
 // Conditions du jeu, pas un plafond légal applicable aux prêts professionnels.
 const iraCents=Math.min(Math.round(principalCents*.01),Math.round(principalCents*l.rate/4));
 let bank=loanLender(s,l),rate=l.rate,feeCents=0,balanceCents=oldBalanceCents-principalCents,block="";
 if(a.kind==="refinance"){
  if(l.collateral||l.restructuring||l.restructure)return deny("Ce prêt garanti ou restructuré n’est pas éligible à un rachat standard.");
  if(a.bank===bank)return deny("Choisis un établissement différent du prêteur actuel.");
  bank=a.bank;
  const b=REFI_MARKET[bank];
  rate=Math.round((b.rate+(s.difficulty==="realistic"?.004:0)+(s.rep<55?.007:0))*1e6)/1e6;
  feeCents=Math.round(principalCents*b.fee)+3500000;
  balanceCents=oldBalanceCents;
  const otherPayment=(s.termLoans??[]).filter(x=>x!==l&&x.balance>0).reduce((n,x)=>n+x.payment,0)+legacyDebt(s)*levelOf(s).rate/12;
  const supported=refinanceDesk(s,p??preview(s)).supported;
  const proposed=termAmount(balanceCents/100000,rate,term);
  block=rescueProjectBlock(s,{type:"externalCreditSign"})||(s.bankAudit||s.creditWatch?.freeze||termArrears(s)?"Nouveaux financements suspendus par la banque.":
   s.funding||s.termOffer?.expires>s.t?"Un dossier bancaire est déjà en instruction.":
   s.rep<b.minRep?"Réputation insuffisante pour cet établissement.":
   bankExposure(s,bank)+l.balance>b.max?"Le plafond de reprise de cet établissement est atteint.":
   supported/(otherPayment+proposed)<b.ratio?"Flux d’exploitation insuffisant pour ce rachat.":"");
 }
 const balance=balanceCents/100000,payment=balanceCents?termAmount(balance,rate,term):0;
 const interestBeforeCents=debtInterest(l),interestAfterCents=balanceCents?debtInterest({...l,balance,payment,rate}):0;
 const interestSavedCents=interestBeforeCents-interestAfterCents;
 const totalCents=(a.kind==="prepay"?principalCents:0)+iraCents+feeCents;
 const until=Math.min(l.due,(Math.floor(s.t/144)+1)*144);
 const token=["db1",a.kind,a.id,bank,until,l.due,l.paid??0,l.term,oldBalanceCents,principalCents,
  Math.round(l.rate*1e6),Math.round(rate*1e6),debtCents(l.payment),iraCents,feeCents].join(":");
 return {ok:true,canConfirm:!block&&s.cash>=totalCents/100000,reason:block||(! (s.cash>=totalCents/100000)?"Trésorerie insuffisante pour le débit annoncé.":""),
  id:a.id,kind:a.kind,bank,bankName:BANKS[bank]?.name??REFI_MARKET[bank]?.name??bank,oldBalanceCents,balanceCents,principalCents,rate,
  oldPaymentCents:debtCents(l.payment),paymentCents:debtCents(payment),payment,iraCents,feeCents,totalCents,
  interestBeforeCents,interestAfterCents,interestSavedCents,netGainCents:interestSavedCents-iraCents-feeCents,
  term,due:balanceCents?l.due:null,until,token};
}
function mix7Site(s,z){
 // Fictional regional siting categories, never a real-world site assessment.
 const aix=s.hq==="aix";
 return {coastal:aix&&(z===1||z===3),estuary:aix&&z===1,geothermal:z===2||z===0,
  river:z===2,tidalCurrent:aix&&(z===1||z===3),phase:z/9};
}
function mutationContext(s){
 return {site:z=>mix7Site(s,z),researchSite:(k,z)=>{
  const site=mix7Site(s,z);return k==="osmosis"?site.estuary:k==="wave"?site.coastal:k==="geothermal"?site.geothermal:k==="whiteH2"?z>0:true;
 },post:(c,l)=>bankPost(s,c/100000,l)};
}
function compute7Context(s,w,remaining={},heatRemaining={}){
 const racks=(s.compute?.racks??[]).map(r=>({id:r.id,sectorId:0,label:GPU_BOOK[r.model]?.label??"Baie GPU",
  powerKW:(GPU_BOOK[r.model]?.kw??0)*r.count,bandwidthMbps:r.count*12,storageGB:r.count*128,
  pqEnrolled:r.energyIntegration?.required===true,ready:gpuReady(s,r)&&r.mode!=="off",busy:(s.compute?.jobs??[]).some(j=>j.rack===r.id&&j.status==="running"),endTick:r.end}));
 for(const r of s.mining?.fleet??[])racks.push({id:"asic-"+r.id,sectorId:r.host==="local"?r.site:0,label:"Lot minier n° "+r.id,
  powerKW:0,bandwidthMbps:0,storageGB:0,ready:r.at<=s.t&&(r.end==null||r.end>s.t),pqEnrolled:r.pqEnrolled===true,busy:false,upgradeOnly:true});
 for(const [i,f] of chiaFarms(s).entries())racks.push({id:"chia-"+chiaFarmId(f,i),sectorId:f.site??0,label:"Parc Chia n° "+chiaFarmId(f,i),powerKW:0,bandwidthMbps:0,storageGB:0,ready:true,pqEnrolled:f.pqEnrolled===true||f.plotJob?.pqEnrolled===true,busy:false,upgradeOnly:true});
 if(s.mining?.racks?.length)racks.push({id:"historic-asic",sectorId:0,label:"Parc minier historique",powerKW:0,bandwidthMbps:0,storageGB:0,ready:true,busy:false,upgradeOnly:true});
 const links=s.linked.map(sectorId=>{
  const temp=w.loc?.[sectorId]?.temp??w.temp;
  const recoverable=s.owned.includes(sectorId)?80:0;
  const renewable=s.plants.some(a=>a.z===sectorId&&["solar","wind","hydro"].includes(a.k)&&a.on);
  const heatKW=Math.min(recoverable*Math.max(0,Math.min(1,(22-temp)/12)),heatRemaining[sectorId]??Infinity);
  return {sectorId,heatCapacityKW:recoverable,heatKW,curtailmentCapacityKW:renewable?1e6:0,curtailmentKW:renewable?Math.max(0,remaining[sectorId]??0):0};
 });
 return {tick:s.t,cashCents:Math.round(s.cash*100000),pqDeadlineTick:MUTATION7.pqDeadlineTick,racks,links};
}
function miningIntegration(s,action,q){
 const type=action.type, site=type==="fleetOrder"&&q.host==="local"?q.site:type==="chiaOrder"?q.site:0;
 if(!s.linked.includes(site)||!s.owned.includes(site))return null;
 return {sectorId:site,link:type==="fleetOrder"&&q.host==="local"&&q.source!=="grid"?"heat":"curtailment",required:true};
}
function mutationView(s,p){
 const fission=LOT7_FISSION_FINANCE.view(s.fission7,MUTATION7.phase(s));
 const cycle=(s.plants??[]).filter(a=>NUCLEAR_ADV.key(a)).map(a=>({id:a.id,model:a.model,
  creditMWh:p.nuclearAdvanced[a.id]?.fuelMWh??0}));
 fission.uraniumCreditCycleMWh=cycle.reduce((n,x)=>n+x.creditMWh,0);
 fission.uraniumCycle=cycle;
 const c=p.compute7Context??compute7Context(s,p.w);
 return {
  compute7:{...COMPUTE7.view(s,c),racks:c.racks,links:c.links,miningRecoveredHeatMWh:p.legacyComputeHeatMWh,lastRows:s.compute7?.lastRows??[]},
  mix7:{specs:MUTATION7.specs,zones:s.linked.filter(z=>s.owned.includes(z)).map(z=>({z,name:zoneAt(s,z).name})),
   assets:MUTATION7.assets(s).map(a=>({...a,zoneName:zoneAt(s,a.z).name})),projects:MUTATION7.projects(s).map(q=>({...q,zoneName:zoneAt(s,q.z).name})),
   research:{specs:RESEARCH7.specs,projects:(s.research7?.pilots??[]).map(({seed,...x})=>({...x,zoneName:zoneAt(s,x.z).name}))},fission}
 };
}
function lot7Finance(s,project,remaining){
 const k=project.kind;
 if(!LOT7_INFRA.nuclear(k))return {ok:false,reason:"Financement dédié réservé aux nouveaux projets nucléaires."};
 if(s.creditWatch?.freeze||s.bankAudit||s.funding||s.termOffer?.expires>s.t||termArrears(s)||(s.termLoans??[]).filter(l=>l.balance>0).length>=8||
    rescueProjectBlock(s,{type:"projectCreditDraw"}))return {ok:false,reason:"Dossier bancaire ou capacité d’endettement à régulariser."};
 const principalCents=Math.floor(Math.min(remaining*.40,100000*bankRoomFor(s))), principal=principalCents/100000;
 if(!Number.isSafeInteger(principalCents)||principal<500)return {ok:false,reason:"Capacité bancaire disponible insuffisante."};
 const rate=.048,term=180,payment=termAmount(principal,rate,term),p=preview(s),supported=refinanceDesk(s,p).supported;
 const already=(s.termLoans??[]).filter(l=>l.balance>0).reduce((n,l)=>n+l.payment,legacyDebt(s)*levelOf(s).rate/12);
 if(supported<1.15*(already+payment))return {ok:false,reason:"Les flux d’exploitation ne couvrent pas l’échéance dédiée."};
 return {ok:true,principalCents,rate,term,paymentCents:Math.round(payment*100000),feeCents:0,bank:s.bank??"meridienne"};
}
function lot7Fund(s,project,q){
 const principal=q.principalCents/100000,id=nextCryptoLoanId(s);
 const l={id,amount:principal,balance:principal,term:q.term,rate:q.rate,payment:termAmount(principal,q.rate,q.term),
  due:s.t+TERM_MONTH,paid:0,lateSince:null,interestPaid:0,lender:q.bank,lenderName:bankOf(s).name,infraProjectId:project.id};
 (s.termLoans??=[]).push(l);s.termSeq=id+1;s.debt+=principal;
 project.fundingCents=q.principalCents;project.loanId=id;
 add(s,"Financement nucléaire dédié : banque → chantier, sans crédit de trésorerie.");
}
const lot7InfraContext=s=>({finance:lot7Finance,fund:lot7Fund,post:(c,l)=>bankPost(s,c/100000,l)});
function lot7InfraView(s,p){
 const projects=LOT7_INFRA.projects(s).map(q=>({...q,zoneName:zoneAt(s,q.z).name}));
 const zones=s.linked.filter(z=>s.owned.includes(z)).map(z=>({z,name:zoneAt(s,z).name}));
 return {
  greenH2:{specs:H2_ADV.specs,zones,projects:projects.filter(q=>!LOT7_INFRA.nuclear(q.kind)),hubs:LOT7_INFRA.hubs(s).map(h=>({...h,...H2_ADV.inventory(h),
   zoneName:zoneAt(s,h.z).name,flow:h.lastFlow??null,preview:p.h2Advanced[h.z]?.flow??null}))},
  nuclearAdvanced:{specs:NUCLEAR_ADV.specs,zones,projects:projects.filter(q=>LOT7_INFRA.nuclear(q.kind)),
   assets:s.plants.filter(a=>NUCLEAR_ADV.key(a)).map(a=>({id:a.id,z:a.z,zoneName:zoneAt(s,a.z).name,model:a.model,
    name:assetSpec(a).name,nominalMW:assetSpec(a).cap,...p.nuclearAdvanced[a.id]}))}
 };
}
const forwardCents=x=>Math.round(x*100);
function forwardMarketContext(s,p){
 const cap=x=>Math.max(0,Math.floor((Number.isFinite(x)?x:0)*1000+1e-8));
 const physicalGas=Object.entries(p.physicalFuelUse??{}).reduce((n,[id,mwh])=>
  n+((s.fuelInfrastructure??[]).some(d=>d.id===Number(id)&&d.key==="depot")?mwh:0),0);
 const runningGas=(s.plants??[]).reduce((n,a)=>n+(p.powers[a.id]??0)*(a.k==="ccgt"?1/.58:a.k==="gas"?1/.41:0),0);
 const gasMW=Math.max(runningGas,(physicalGas+(p.gasReserveUse??0)+(p.fleetGas??0))/STEP);
 return {tick:s.t,cashCents:Math.round(s.cash*100000),
  prices:{electricityBuy:forwardCents(p.importPrice),electricitySell:forwardCents(p.powerPrice),gas:forwardCents(p.prices.gas)},
  capacityKW:{electricityBuy:cap(s.marketOn?Math.min(p.exchange,p.imported-p.fixedMW):0),
   electricitySell:cap(s.marketOn?Math.min(p.exchange,p.spot):0),gasBuy:cap(gasMW)}};
}
function forwardPublic(s,p){
 const c=forwardMarketContext(s,p);
 return {...FORWARDS.view(s,c),prices:c.prices,capacityKW:c.capacityKW};
}
const forwardCommodity=x=>x.product==="gas"?"gaz":"électricité";
function forwardLabel(x){
 if(x.kind==="forward-margin")return "À terme · dépôt de garantie";
 if(x.kind==="forward-release")return "À terme · retour de garantie";
 return "À terme "+forwardCommodity(x)+" · "+(x.kind==="forward-close"?"dénouement":"règlement");
}
function forwardAction(s,p,op,body){
 const context=forwardMarketContext(s,p);
 const post=(amount,m)=>bankPost(s,amount/100000,forwardLabel(m));
 return op==="forwardOpen"?FORWARDS.open(s,context,body.quote,body.requestRef,post,body.token):
  FORWARDS.close(s,context,body.id,body.requestRef,post,body.token);
}
function diagnosticView(s,p){
 const refinance=DIAGNOSTIC.bestRefinance(s.termLoans,Object.keys(REFI_MARKET).filter(k=>Object.hasOwn(BANKS,k)),
  (id,bank)=>debtQuote(s,{id,kind:"refinance",bank},p));
 const sectors=p.sectorTransport.filter(x=>s.linked.includes(x.z)).map(x=>({
  name:zoneAt(s,x.z).name,servedMW:x.servedPowerMW,deficitMW:x.deficitPowerMW,
  transitMW:x.netExportPowerMW,limitMW:x.capacityPowerMW,lossMW:x.lineLossPowerMW??0
 }));
 return {...DIAGNOSTIC.report(s.diagnosticHistory,{at:s.t,refinance,ledgerRows:s.bankLedger?.rows,ledgerNext:s.bankLedger?.next,cashK:s.cash}),network:{publicServedMW:p.served,publicDeficitMW:p.shortage,
  criticalDeficitMW:p.client.critical.unserved,importPrice:p.importPrice,spotCap:p.spotProtection.spotCeil,sectors}};
}
function debtDesk(s,p){
 return {loans:(s.termLoans??[]).filter(x=>x.balance>0).map(l=>({id:l.id,lender:l.lenderName??BANKS[loanLender(s,l)]?.name??loanLender(s,l),
  balanceCents:debtCents(l.balance),paymentCents:debtCents(l.payment),rate:l.rate,term:l.term-(l.paid??0),due:l.due,
  refinance:Object.keys(BANKS).filter(id=>id!==loanLender(s,l)&&Object.hasOwn(REFI_MARKET,id)).map(bank=>({bank,bankName:BANKS[bank].name,...debtQuote(s,{id:l.id,kind:"refinance",bank},p)}))})),
  receipts:(s.debtReceipts??[]).slice(-6).reverse().map(({intent,...r})=>r)};
}

const COLLATERAL_ELIGIBLE=new Set(["BTC","BCH","LTC","XMR"]);
const COLLATERAL_TERM=12,COLLATERAL_MAX=2000;
const activeCryptoPledges=s=>(s.termLoans??[]).filter(l=>l.balance>1e-8&&l.collateral);
const usedCryptoCredit=s=>activeCryptoPledges(s).reduce((sum,l)=>sum+l.balance,0);
const remainingCryptoCredit=s=>Math.max(0,COLLATERAL_MAX-usedCryptoCredit(s));
const nextCryptoLoanId=s=>Math.max(s.termSeq??1,1+Math.max(0,...(s.termLoans??[]).map(l=>l.id),s.termOffer?.id??0));
function cryptoPledged(s,k){
 return (s.termLoans??[]).reduce((sum,l)=>sum+(l.balance>1e-8&&l.collateral?.key===k?l.collateral.units:0),0);
}
function cryptoAdvance(_s,k){return COLLATERAL_ELIGIBLE.has(k)?1:0;}
const cryptoSweepOn=s=>s.mining.bankSweep!==false;
function cryptoBankReserved(s,k){
 const held=Math.max(0,(s.mining.sideWallet[k]??0)-cryptoPledged(s,k));
 return Math.max(0,Math.min(held,s.mining.bankCustody?.[k]??0));
}
function cryptoRetainMined(s,k,units){
 const reserve=cryptoBankReserved(s,k);
 s.mining.sideWallet[k]=(s.mining.sideWallet[k]??0)+units;
 if(units>0&&cryptoSweepOn(s)&&cryptoAdvance(s,k)>0)(s.mining.bankCustody??={})[k]=reserve+units;
}
function cryptoBankReduce(s,k,spent,held=s.mining.sideWallet[k]??0){
 if(s.mining.bankCustody)s.mining.bankCustody[k]=Math.min(cryptoBankReserved(s,k),Math.max(0,held-cryptoPledged(s,k)-spent));
}
function cryptoBankRestore(s,q){
 if(q?.fromCustody>0)(s.mining.bankCustody??={})[q.key]=cryptoBankReserved(s,q.key)+q.fromCustody;
}
const issuerChangePercent=(value,base)=>Math.round((value/base-1)*10000)/100;
function cryptoIssuerHealth(s,value){
 const current=groupValueDetail(s);
 value??=current.value;
 const start=(s.companyValueTape??[]).findLast(row=>Number.isFinite(row.value)&&row.value>0&&
  row.at<=s.t-7*288&&row.at>=s.t-8*288);
 const change7=start?issuerChangePercent(value,start.value):null;
 const signal=value<=0?"négative":change7===null?"historique":change7<=-10?"baisse":change7>=5?"hausse":"stable";
 const ratio=signal==="hausse"?.18:signal==="baisse"||signal==="négative"?0:.12;
 const lendingCeiling=Math.max(0,Math.floor(value*ratio+1e-10));
 const reference=start?{at:start.at,value:start.value}:null;
 const delta=start?round(value-start.value):null;
 const keys=Object.keys(current.parts);
 const changes=start?.parts&&keys.every(k=>Number.isFinite(start.parts[k]))
  ?Object.fromEntries(keys.map(k=>[k,round(current.parts[k]-start.parts[k])])):null;
 if(changes){
  const adjustment=round(delta-Object.values(changes).reduce((sum,n)=>sum+n,0));
  if(adjustment)changes.rounding=adjustment;
 }
 let recovery=null;
 if(signal==="baisse"||signal==="négative"){
  // The model values the group in steps of 0.1 k€. Check the exact rounded
  // decision rule, rather than showing -10.00% as an eligible target.
  let target=start?Math.max(.1,Math.floor(start.value*.90005*10)/10):.1;
  if(start&&issuerChangePercent(target,start.value)<=-10)target=round(target+.1);
  recovery={target,gap:round(Math.max(0,target-value)),referenceAt:start?.at??null};
 }
 return {value,at:s.t,parts:current.parts,reference,delta,changes,change7,signal,window:7,limit:-10,ratio,lendingCeiling,recovery,lendingRoom:Math.max(0,lendingCeiling-usedCryptoCredit(s))};
}
function cryptoCollateralBlock(s,issuer){

 if(!s.hq)return "Installe d’abord le siège de l’entreprise.";
 if(s.creditWatch?.freeze||termArrears(s))return "Financements suspendus : consulte le service des risques et les échéances.";
 if(remainingCryptoCredit(s)<1)return "Plafond cumulé de 2 M€ atteint pour les prêts garantis.";
 if((s.termLoans??[]).filter(l=>l.balance>0).length>=8)return "Trop de prêts en cours.";
 const risk=issuer??cryptoIssuerHealth(s);
 if(risk.signal==="négative")return "Nouveaux prêts suspendus : la valeur nette du groupe est nulle ou négative.";
 if(risk.signal==="baisse")return "Nouveaux prêts suspendus : la valeur nette du groupe a baissé d’au moins 10 % sur 7 jours.";
 if(risk.lendingRoom<1)return "Plafond atteint compte tenu de la valeur nette et des crédits garantis déjà en cours.";
 return "";
}
function collateralCapacity(s,k,w,issuer=cryptoIssuerHealth(s)){
 const [raw]=mineReprice(k,w),price=Number.isFinite(raw)&&raw>0?raw:null;
 const share=cryptoAdvance(s,k),held=s.mining.sideWallet[k]??0,pledged=cryptoPledged(s,k);
 const free=Math.max(0,held-pledged),bankReserved=cryptoBankReserved(s,k);
 const tradable=Math.floor(free*1e8)/1e8, custody=Math.min(tradable,Math.floor(bankReserved*1e8)/1e8);
 // New pledges use the market value. Existing signed pledges retain their original terms.
 const custodyShare=share;
 const grossFree=price===null?null:free*price/1000,bankMarket=price===null?null:bankReserved*price/1000;
 const uncapped=price===null?0:((tradable-custody)*share+custody*custodyShare)*price/1000;
 const max=Math.floor(Math.min(remainingCryptoCredit(s),issuer.lendingRoom,uncapped)+1e-10);
 return {price,share,held,pledged,free,bankReserved,custodyShare,grossFree,bankMarket,uncapped,max,
  bankCovered:bankMarket===null?null:bankMarket*custodyShare,tradable,custody};
}
function cryptoCollateralQuote(s,k,amount,w=weather(s.t,s.archiveOffset,s.hq)){
 const issuer=cryptoIssuerHealth(s),error=cryptoCollateralBlock(s,issuer),share=cryptoAdvance(s,k);
 if(error)return {ok:false,reason:error};
 if(!Object.hasOwn(MINE_BOOK.assets,k)||!share)return {ok:false,reason:"Cet actif n’est pas accepté par la banque."};
 if(!Number.isInteger(amount)||amount<1||amount>COLLATERAL_MAX)return {ok:false,reason:"Le montant doit être compris entre 1 et 2 000 k€."};
 if(amount>remainingCryptoCredit(s)+1e-9)return {ok:false,reason:"Le montant dépasse le plafond cumulé des crédits garantis."};
 if(amount>issuer.lendingRoom+1e-9)return {ok:false,reason:"Le montant dépasse le plafond lié à la valeur nette de l’entreprise."};
 const c=collateralCapacity(s,k,w,issuer),{price}=c;
 if(price===null)return {ok:false,reason:"Cotation de campagne indisponible."};
 if(amount>c.max)return {ok:false,reason:"La valeur au cours actuel des jetons libres est insuffisante."};
 const required=amount*1000/price,custodyRaw=Math.min(c.custody,required/c.custodyShare);
 const walletRaw=Math.max(0,(required-custodyRaw*c.custodyShare)/share);
 const units=Math.ceil((custodyRaw+walletRaw)*1e8-1e-8)/1e8;
 const fromCustody=Math.min(c.custody,units),fromWallet=units-fromCustody;
 const effective=(fromCustody*c.custodyShare+fromWallet*share)/units;
 if(units>c.tradable+1e-10||units*price*effective/1000+1e-9<amount)return {ok:false,reason:"La valeur au cours actuel des jetons libres est insuffisante."};
 const rate=Math.round((levelOf(s).rate+.012)*1e6)/1e6, payment=termAmount(amount,rate,COLLATERAL_TERM);
 // Consuming one quote advances the loan ID, even if its collateral or amount
 // would otherwise leave an identical quote available for a second contract.
 const token=[k,amount,price.toFixed(8),units.toFixed(8),rate,share,fromCustody.toFixed(8),c.custodyShare,s.bank??"meridienne",nextCryptoLoanId(s)].join(":");
 return {ok:true,key:k,ticker:mineTicker(k),amount,price,share:effective,walletShare:share,custodyShare:c.custodyShare,fromCustody,units,term:COLLATERAL_TERM,rate,payment,interest:Math.max(0,payment*COLLATERAL_TERM-amount),market:units*price/1000,token};
}
function cryptoCollateralPayoff(s,l){
 const elapsed=clamp(1-(l.due-s.t)/TERM_MONTH,0,1);
 return Math.ceil((l.balance+l.balance*l.rate/12*elapsed)*1e5-1e-8)/1e5;
}
function cryptoCollateralView(s,w=weather(s.t,s.archiveOffset,s.hq)){
 const issuer=cryptoIssuerHealth(s),blocker=cryptoCollateralBlock(s,issuer);
 const options=Object.keys(MINE_BOOK.assets).map(k=>{
  const {tradable,custody,...c}=collateralCapacity(s,k,w,issuer);
  return {ticker:mineTicker(k),label:MINE_BOOK.assets[k].label,...c};
 }).filter(x=>x.share>0||x.held>0);
 const activeLoans=activeCryptoPledges(s).map(l=>{
  const q=l.collateral,[price]=mineReprice(q.key,w),value=price>0?price*q.units/1000:null,covered=value==null?null:value*q.share;
  return {id:l.id,ticker:mineTicker(q.key),units:q.units,share:q.share,origin:l.amount,balance:l.balance,value,covered,
   shortfall:covered==null?null:Math.max(0,l.balance-covered),payoff:cryptoCollateralPayoff(s,l),rate:l.rate};
 });
 return {blocker,options,issuer,active:activeLoans[0]??null,activeLoans,available:Math.min(remainingCryptoCredit(s),issuer.lendingRoom),sweep:cryptoSweepOn(s),term:COLLATERAL_TERM,cap:COLLATERAL_MAX};
}
function termBankDesk(s,includeSchedule=false){
 const stored=s.termOffer, offer=stored&&stored.expires>s.t&&stored.bank===(s.bank??"meridienne")?{...stored,
  payment:termAmount(stored.amount,stored.rate,stored.term),
  canAccept:!(s.creditWatch?.freeze||termArrears(s))&&s.cash>=stored.equity+stored.reserve&&stored.amount<=bankRoomFor(s)}:null;
 return {offer,legacy:legacyDebt(s),loans:(s.termLoans??[]).map(l=>({...l,next:l.balance>0?nextInstallment(l):null,...(includeSchedule?{schedule:termSchedule(l)}:{})})),arrears:termArrears(s)};
}
function termTick(s){
 for(const l of s.termLoans??[]){
  if(l.balance<=0||l.due>s.t)continue;
  if(l.graceInterest!=null){
   const accrued=l.graceInterest;
   l.balance+=accrued;s.debt+=accrued;delete l.graceInterest;
   add(s,"Accord Nordhavn · intérêts du différé ajoutés au capital ; début du remboursement.");
  }
  const due=nextInstallment(l);
  if(s.cash+1e-8<due.total){
   if(l.lateSince==null){l.lateSince=l.due;add(s,"Prêt #"+l.id+" · Échéance impayée. Aucun nouveau crédit avant régularisation.");}
   continue;
  }
  bankPost(s,-due.principal,"Prêt #"+l.id+" · capital remboursé");bankPost(s,-due.interest,"Prêt #"+l.id+" · intérêts prélevés");
  s.debt=Math.max(0,s.debt-due.principal);
  l.balance=Math.max(0,l.balance-due.principal);
  l.paid=(l.paid??0)+1;l.interestPaid=(l.interestPaid??0)+due.interest;
  if(l.balance<1e-8)l.balance=0;
  if(!l.balance&&l.collateral){const q=l.collateral;delete l.collateral;cryptoBankRestore(s,q);add(s,"Prêt #"+l.id+" : garantie crypto libérée.");}
  l.due+=TERM_MONTH;l.lateSince=l.balance>0&&l.due<=s.t?l.due:null;
  add(s,"Prêt #"+l.id+" · "+(l.balance?"Échéance prélevée : "+round(due.total)+" k€ dont "+round(due.principal)+" k€ de capital.":"Capital soldé."));
 }
}

function creditHoldNote(w){
 return w.reason==="compliance"?"Deux jugements financiers confirmés en quatorze jours.":"Trésorerie négative depuis au moins 24 h simulées.";
}
function reviewCredit(s,incident=false){
 let w=s.creditWatch;
 if(!w&&!incident&&s.cash>=0)return;
 w=s.creditWatch??={negativeSince:null,confirmed:[],lastRestored:null,freeze:null};
 w.confirmed=(w.confirmed??[]).filter(x=>s.t-x<CREDIT_CASES&&x>=(w.lastRestored??0));
 if(incident)w.confirmed.push(s.t);
 w.negativeSince=s.cash<0?(w.negativeSince??s.t):null;
 const compliance=w.confirmed.length>=2,distress=w.negativeSince!=null&&s.t-w.negativeSince>=CREDIT_DAY;
 if(!w.freeze&&(compliance||distress)){
  w.freeze={reason:compliance?"compliance":"cash",at:s.t,reviewAt:s.t+(compliance?7:2)*CREDIT_DAY};
  add(s,"Crédit suspendu : "+creditHoldNote(w.freeze)+" Le compte et les remboursements restent ouverts.");
 }else if(w.freeze&&compliance&&(w.freeze.reason!=="compliance"||incident)){
  w.freeze.reason="compliance";w.freeze.reviewAt=s.t+7*CREDIT_DAY;
  add(s,"Réexamen du crédit reporté après un nouveau jugement financier.");
 }
 if(w.freeze&&s.t>=w.freeze.reviewAt&&s.cash>=1000&&(!s.bankAudit)&&s.rep>=(w.freeze.reason==="compliance"?45:0)){
  w.freeze=null;w.lastRestored=s.t;w.confirmed=[];add(s,"Crédit rétabli par la banque : les nouveaux financements sont de nouveau autorisés.");
 }
}
function creditStatus(s){
 const w=s.creditWatch,f=w?.freeze;
 return f?{...f,label:creditHoldNote(f),minCash:1000,minReputation:f.reason==="compliance"?45:0,cashOk:s.cash>=1000,reputationOk:s.rep>=(f.reason==="compliance"?45:0),auditOk:!s.bankAudit}:
  {negativeSince:w?.negativeSince??null,incidents:w?.confirmed?.length??0};
}
const CREDIT_USES={investment:{name:"Investissement à long terme",doc:"budget"},asset:{name:"Installations et raccordements",doc:"budget"},working:{name:"Trésorerie et contrats",doc:"cash"},mining:{name:"Hangar et parc de minage",doc:"site"}};
const CREDIT_DOCS={accounts:"Relevé des comptes de l’exploitation",budget:"Plan de dépenses et de raccordement",cash:"Prévision de trésorerie",site:"Étude du site et de l’alimentation"};
const CREDIT_TERMS=[24,36,60,84,120], CREDIT_RESERVES=[0,500,1500,3000];
function creditQuote(s,a){
 if(!Number.isInteger(a.amount)||a.amount<500||a.amount>15000||!CREDIT_TERMS.includes(a.term)||typeof a.use!=="string"||!Object.hasOwn(CREDIT_USES,a.use)||!Array.isArray(a.docs)||a.docs.length!==2||new Set(a.docs).size!==2||!a.docs.every(x=>typeof x==="string"&&Object.hasOwn(CREDIT_DOCS,x)))return null;
 const equity=a.equity===undefined?0:a.equity,reserve=a.reserve===undefined?0:a.reserve;
 if(!Number.isInteger(equity)||equity<0||equity>15000||!CREDIT_RESERVES.includes(reserve))return null;
 const bankroll=equity+reserve+40, equityShare=equity/(equity+a.amount);
 const bankRoom=bankRoomFor(s),book=levelOf(s),monthlyRate=book.rate/12;
 const payment=termAmount(a.amount,book.rate,a.term);
 const monthly=payment+termAmount(legacyDebt(s),book.rate,a.term)+(s.termLoans??[]).filter(l=>l.balance>0).reduce((n,l)=>n+l.payment,0);
 const p=preview(s),historic=(s.history??[]).filter(x=>Number.isFinite(x.m)).map(x=>x.m/STEP+p.interest/STEP).sort((a,b)=>a-b);
 const basis=historic.length>=6?"history":"instant",hourly=basis==="history"?historic[Math.floor(historic.length/2)]:(p.net+p.interest)/STEP;
 const monthlyFlux=hourly*24*30;
 const supported=Math.round(monthlyFlux>0?monthlyFlux*.65:monthlyFlux);
 const ratio=monthly>0?Math.round(supported/monthly*100)/100:null;
 const match=a.docs.includes("accounts")&&a.docs.includes(CREDIT_USES[a.use].doc);
 return {amount:a.amount,term:a.term,use:a.use,monthly:Math.round(monthly),payment,rate:book.rate,supported,basis,ratio,match,bankRoom,fee:40,equity,reserve,bankroll,equityShare,funded:s.cash>=bankroll,
  stress:ratio==null?null:Math.round(ratio*(ratio>0?.75:1)*100)/100,interestCost:Math.max(0,payment*a.term-a.amount),frozen:!!s.creditWatch?.freeze||termArrears(s)};
}
function creditDecision(s,includeSchedule=false){
 const basis=creditBasis(s),limits=drawLimits(s,basis),authorized=drawMinimum(limits);
 return {available:s.creditWatch?.freeze||termArrears(s)?0:authorized,authorized,basis,limits,status:creditStatus(s),reserves:CREDIT_RESERVES,room:bankRoomFor(s),termBank:termBankDesk(s,includeSchedule),uses:Object.fromEntries(Object.entries(CREDIT_USES).map(([k,v])=>[k,v.name])),docs:CREDIT_DOCS,terms:CREDIT_TERMS,last:s.creditDecision??null};
}
const equity=r=>Math.max(17000,Math.round(9000+r.cap*220+r.cash*.39));
// Un million d’actions par émetteur : 1 euro par action = 1 000 k€ de capitalisation.
function sharePrice(s,r,w=weather(s.t,s.archiveOffset,s.hq)){
 const w0=Number.isFinite(w.price)?w.price:61;
 const weatherEdge=r.gen==="solar"?clamp(((w.loc?.[2]?.ghi??200)-220)/15000,-.018,.035):r.gen==="hydro"?clamp(((w.flow??.6)-.6)*.075,-.03,.03):clamp((w0-67)/1400,-.04,.065);
 const pricing=clamp((w0-65)/1700,-.055,.065);
 const orderFlow=(hash(Math.floor(s.t/12)*11.71+r.i*41.2)-.5)*.026+Math.min(.05,r.won*.008)-Math.min(.035,r.lost*.006);
 return Math.round(equity(r)*(1+weatherEdge+pricing+orderFlow-(r.projectAt>s.t?.019:0))/10)/100;
}
function stockPrints(s,p){
 if(s.rules?.equity===false||s.rule==="solo"||s.t%12)return;
 for(const r of s.rivals){if(r.acquired&&!groupPublicFloat(s,r.i))continue;
  const tape=r.tape??=[];const px=sharePrice(s,r,p.w);
  if(tape.at(-1)?.t===s.t)tape[tape.length-1]={t:s.t,px};else tape.push({t:s.t,px});
  if(tape.length>85)tape.splice(0,tape.length-85);
 }
}
function quote(s,r,w=weather(s.t,s.archiveOffset,s.hq)){
 const owned=s.stakes[r.i]??0, stock=sharePrice(s,r,w),worth=Math.round(stock*1000),d=rivalDefs[r.i],{ticker,listing:place,country}=d;
 const book=s.stakeBook?.[r.i],units=owned*10000,known=book?.known??0,bookCost=book?.cost??0;
 const cost=owned&&Math.abs(known-units)<.000001?bookCost:null, value=units*stock/1000;
 const tape=(r.tape??[]).filter(pt=>pt.t<s.t);
 const last24=tape.findLast(pt=>pt.t<=s.t-288);
 const prices=tape.slice(-71).concat({t:s.t,px:stock});
 return {worth,owned,ticker,place,country,scope:d.scope,stock,block:Math.ceil(stock*50*1.012),blockSale:Math.floor(stock*50*.988),
  floor:Math.max(1000,Math.ceil(worth*(1-owned/100))),units,avg:cost==null?null:cost*1000/units,cost,value,
  unrealized:cost==null?null:value-cost,realized:book?.realized??0,
  change:last24?.px?100*(stock/last24.px-1):null,prices};
}
const CRYPTO_VENUES={
 atlantic:{name:"Lutèce Numérique",zone:"Europe",currency:"EUR",fee:.006,spread:.002,fx:0,lot:200,depth:200,note:"Règlement en euros. Écart de cotation réduit ; commission de courtage plus élevée."},
 liberty:{name:"Hudson Digital Exchange",zone:"États-Unis",currency:"USD → EUR",fee:.0022,spread:.0015,fx:.0036,lot:200,depth:1200,note:"Carnet plus profond. La conversion au règlement réduit l’avantage des frais d’exécution."},
 aurora:{name:"Bourse de l’Aurore",zone:"Russie",currency:"RUB → EUR",fee:.0027,spread:.0036,fx:.0021,lot:50,depth:100,note:"Tickets plus petits. Règlement suspendu pendant la maintenance de la chambre, tous les 3 jours de 22 h à minuit."}
};
function cryptoDesk(s,id=s.cryptoVenue??"atlantic"){
 const key=Object.hasOwn(CRYPTO_VENUES,id)?id:"atlantic",v=CRYPTO_VENUES[key],hour=weather(s.t,s.archiveOffset,s.hq).hourInt??0;
 return {id:key,...v,live:key!=="aurora"||Math.floor(s.t/288)%3!==2||hour<22};
}
function cryptoVenueBook(s){return Object.keys(CRYPTO_VENUES).map(id=>cryptoDesk(s,id));}
function cryptoExecution(quote,desk,notional){
 const fee=desk?desk.fee+desk.spread+desk.fx+Math.min(.012,Math.max(0,notional)/desk.depth*.003):.01;
 return {buy:quote*(1+fee),sell:quote*(1-fee),fee};
}
const CRYPTO_FISCAL_HQ=Object.freeze({
 France:{rate:25,label:"IS de droit commun",source:"https://www.impots.gouv.fr/international-professionnel/fiscalite-des-entreprises",note:"Taux normal ; abattements et régimes particuliers non calculés."},
 Belgique:{rate:25,label:"Impôt des sociétés · taux ordinaire",source:"https://finances.belgium.be/fr/entreprises/impot_des_societes/declaration",note:"Le taux réduit sous conditions n’est pas appliqué d’office."},
 Allemagne:{rate:15,label:"Körperschaftsteuer fédérale · jusqu’en 2027",source:"https://www.gesetze-im-internet.de/kstg_1977/__23.html",note:"Repère fédéral seulement, hors impôt commercial communal et autres contributions."},
 Espagne:{rate:25,label:"Impuesto sobre Sociedades · taux général",source:"https://sede.agenciatributaria.gob.es/Sede/impuesto-sobre-sociedades/que-base-imponible-se-determina-sociedades/tipo-impositivo.html",note:"Les barèmes selon le statut de la société ne sont pas inclus."}
});
function cryptoFiscalProfile(s){
 const country=regionBook[s.hq]?.country??null,profile=CRYPTO_FISCAL_HQ[country];
 return profile?{country,...profile}:null;
}
function cryptoTradeQuote(s,k,w,side,selection){
 const [price]=mineReprice(k,w),desk=cryptoDesk(s);
 if(!Number.isFinite(price)||price<=0)return null;
 const buy=side==="buy";
 if(buy?![10,50,200].includes(selection):side!=="sell"||![25,50,100].includes(selection))return null;
 const free=Math.max(0,(s.mining.sideWallet[k]??0)-cryptoPledged(s,k));
 const unitsToSell=buy?0:Math.min(free*selection/100,desk.lot*1000/price);
 const notional=buy?selection:unitsToSell*price/1000, execution=cryptoExecution(price,desk,notional);
 const units=buy?selection*1000/execution.buy:unitsToSell, cash=buy?-selection:units*execution.sell/1000;
 const blocker=!desk.live?"Règlement suspendu sur cette place.":buy&&selection>desk.lot?"Ce montant dépasse le plafond de la place.":
  buy&&s.cash<selection?"Trésorerie insuffisante.":!buy&&units<=1e-12?"Aucun solde libre à céder.":null;
 // Bind the player's confirmation to both the market and their position.
 const token=["ct",s.cryptoTradeSeq??0,k,desk.id,side,selection,price,free].join(":");
 const unwind=buy?cryptoExecution(price,desk,units*price/1000).sell*units/1000:null;
 return {side,selection,units,cash,fee:execution.fee,reference:price,execution:buy?execution.buy:execution.sell,token,blocker,
  place:desk.name,freeAfter:buy?free+units:Math.max(0,free-units),cashAfter:s.cash+cash,capLimited:!buy&&unitsToSell<free*selection/100-1e-12,roundTrip:buy?selection-unwind:null};
}
function groupValueDetail(s){
 const assets=s.plants.reduce((n,p)=>n+assetSpec(p).cost*(1-(p.wear??0)*.004)*(p.readyAt>s.t?.57:.76),0);
 const mines=s.mining.racks.length*miningUnit.capex*.72+(s.mining.buildings??[]).filter(b=>b.deal==="buy"&&b.stage!=="refused").reduce((v,b)=>v+warehouseContractSpec(b).buy*.7,0)+(s.mining.fleet??[]).filter(l=>l.deal==="buy").reduce((v,l)=>v+mineResale(l,s.t),0);
 const w=weather(s.t,s.archiveOffset,s.hq);
 const stakes=s.rivals.reduce((n,r)=>n+(r.acquired&&!groupPublicFloat(s,r.i)?0:sharePrice(s,r,w)*(s.stakes[r.i]??0)*10),0);
 const crypto=Object.entries(s.mining.sideWallet??{}).reduce((v,[k,n])=>v+(mineReprice(k,w)[0]??0)*n/1000,0)+(s.mining.wallet*(w.btcEUR??0)+chiaPortfolio(s).balance*(typeof xchReferencePriceCents==="function"?xchReferencePriceCents(s.t)/100:CHIA_PRICE))/1000;
 const buildingValue=hqPropertyValues(s)+(s.madridExclave?.solar?madridSolarAssetValue(s):0);
 const escrow=s.concessionBook?.transfer?.amount??0;
 const finance=(s.concessionBook?.funds??[]).reduce((total,f)=>total+(f.status==="active"?Math.min(f.amount*f.floor/100,s.rivals[f.i]?.cash??0):0),0);
 const subsidiaries=(s.subsidiaries??[]).reduce((v,d)=>v+(d.kind==="euroControl"?(d.worthAtClose??0)*(d.share??0)/100:0),0);
 const bills=s.hqBill?.total??0;
 const value=round(s.cash-s.debt-bills+assets+mines+stakes+crypto+buildingValue+escrow+finance+subsidiaries);
 const parts={cash:s.cash,debt:-s.debt-bills,installations:assets+mines+buildingValue,crypto,shares:stakes+subsidiaries,other:escrow+finance};
 return {value,parts};
}
function groupValue(s){return groupValueDetail(s).value;}
function groupPublicFloat(s,id){
 const d=s.subsidiaries?.find(x=>x.i===id&&x.kind==="euroControl");
 return d?Math.max(0,100-d.share):0;
}
function groupEconomicShare(s,d){return Math.min(100,(d.share??100)+Math.min(groupPublicFloat(s,d.i),Math.max(0,s.stakes?.[d.i]??0)));}
function groupMarketView(s,value=groupValue(s)){
 const listing=playerListing(s),filiales=[],events=[];
 for(const d of s.subsidiaries??[]){
  const r=s.rivals[d.i],def=rivalDefs[d.i];if(!r||!def)continue;
  const share=groupEconomicShare(s,d),control=d.share??100,float=Math.max(0,100-share);
  const f=d.kind==="euroControl";
  filiales.push({id:d.i,name:d.name,ticker:def.ticker,kind:d.kind,country:d.country??def.country,share,control,float,
   wrapper:d.structure?.form??"integrated",wrapperName:d.structure?.name??null,
   fundShare:f&&def.ticker==="NDH"?share:null,paid:d.accounts?.last?.paid??null,
   retained:d.accounts?.retained??null,lastDistribution:d.accounts?.last?.at??null,at:d.at});
  const age=s.t-d.at;
  if(age<0||age>=14*288)continue;
  const framed=d.structure?.form==="spv",stressed=s.cash<0||s.debt>2*Math.max(1,value);
  const raw=(framed?500:1200)-(stressed?(framed?1000:1800):0);
  events.push({id:d.i,name:d.name,until:d.at+14*288,pressure:Math.round(raw*(14*288-age)/(14*288)),
   cause:stressed?"Pression de trésorerie ou de dette après intégration":framed?"Acquisition avec véhicule dédié":"Prise de contrôle ou fusion annoncée",
   exit:"S’atténue jusqu’à 14 jours après la clôture ; la tension financière est recalculée à chaque relevé."});
 }
 const pressure=Math.max(-2000,Math.min(2000,events.reduce((n,x)=>n+x.pressure,0)));
 const benchmark=Math.max(0,value)/1000;
 return {holding:{...listing,value,pressure,benchmark,price:Math.round(benchmark*(1+pressure/10000)*100)/100},
  filiales,events:events.sort((a,b)=>a.until-b.until)};
}
const lessons=[
 {key:"clock",title:"Prends la main sur l’horloge",text:"Essaie ×1, puis mets en pause. L’horloge continue même quand tu ne prends aucune décision.",nav:"map",action:"Voir le poste de contrôle",check:s=>s.t>0},
 {key:"grid",title:"Repère la demande et tes voisins",text:"Lis les secteurs sur le fond IGN, repère les concurrents et compare demande, météo et production ; une concession ne fournit rien tant qu’elle n’est pas raccordée.",nav:"map",action:"Voir l’atlas",check:s=>s.learned?.grid||s.linked.length>=2},
 {key:"build",title:"Suis un dossier jusqu’au raccordement",text:"Ouvre un dossier et suis son financement, son permis et son chantier. La livraison ne raccorde pas l’installation.",nav:"projects",action:"Ouvrir les dossiers",check:s=>s.plants.some(p=>p.wireAt!==undefined&&wired(p,s.t))},
 {key:"fuels",title:"Comprends le coût des ressources",text:"Compare le prix du courant, le gaz, le pétrole et l’hydrogène. Un groupe autonome doit puiser dans un stock ; regarde aussi le coût des quotas.",nav:"fuels",action:"Voir la bourse de l’énergie",check:s=>s.learned?.fuels},
 {key:"mining",title:"Décide comment miner",text:"Compare les ASIC et les CPU. En propre, il faut un hangar autorisé et aménagé ; en colocation, vérifie le contrat et le prix de l’électricité.",nav:"mining",action:"Ouvrir l’atelier",check:s=>(s.mining.fleetEnergy??0)>=1},
 {key:"stocks",title:"Lis la bourse des sociétés",text:"Compare la valorisation à ton budget. Un bloc donne une participation, pas le contrôle ; l’OPA et la fusion ont leurs risques.",nav:"rivals",action:"Voir la bourse des sociétés",check:s=>s.learned?.stocks},
 {key:"clock",title:"Prépare ta relève",text:"Essaie la veille ou garde le jeu ouvert. Les décisions importantes peuvent déclencher une pause de sécurité ; retrouve les notions dans le wiki.",nav:"ops",action:"Ouvrir la conduite",check:s=>s.learned?.shift}
];
function tutorialState(s){
 if(s.hq===null)return null;
 if(Number.isInteger(s.guideReplay)&&s.guideReplay>0&&s.guideReplay<=lessons.length){
  const {key,title,text,nav,action}=lessons[s.guideReplay-1];return {key,title,text,nav,action,step:s.guideReplay,total:lessons.length,replay:true,all:s.guideReplayAll===true};
 }
 if(s.tutorial==="off")return null;
 let step=s.guideStep??0;
 while(step<lessons.length&&lessons[step].check(s))step++;
 if(step>=lessons.length)return null;
 const {key,title,text,nav,action}=lessons[step];return {key,title,text,nav,action,step:step+1,total:lessons.length};
}
function resolveFunding(n){
 const f=n.funding;
 if(!f||f.at>n.t)return;
 n.funding=null;n.fundingSeenAt=n.t;
 const green=n.plants.filter(p=>p.id>=4&&["wind","solar","hydro","battery"].includes(p.k)).length;
 const filed=f.quote??null;
 const burden=filed?clamp(filed.ratio??0,-1,3):0;
 const priorLoanScore=.44+(n.rep-65)*.007+(n.linked.length-1)*.12-n.debt/110000;
 const adjustment=filed?(filed.match ? .12 : -.14)-.10+.11*burden+clamp(n.cash/filed.amount,0,2)*.065-filed.amount/150000:0;
 const stakeAdjustment=filed?Math.min(.18,(filed.equityShare??0)*.30)+Math.min(.12,(filed.reserve??0)/25000)-(filed.term>84?.07:0):0;
 const fundingFrozen=f.kind==="loan"&&(!!n.creditWatch?.freeze||termArrears(n)), enoughFunds=!filed||n.cash>=(filed.equity??0)+(filed.reserve??0);
 const score=f.kind==="grant"?green*.18+(n.rep-50)*.009+(n.linked.length-1)*.10:priorLoanScore+adjustment+stakeAdjustment;
 const ok=hash(f.at+n.plants.length*47+(f.kind==="grant"?8:15))<clamp(score,.07,.93)&&n.cash>=0&&!fundingFrozen&&enoughFunds&&(f.kind==="loan"||green>0);
 if(ok&&f.kind==="grant"){bankPost(n,4800,"Subvention versée au groupe");n.grantsWon++;add(n,"Dossier accepté : subvention de 4,8 M€ versée.");}
 else if(f.kind==="loan"){
  const fixed=filed?.use==="investment",authorized=ok?Math.max(0,Math.min(filed?.amount??15000,bankRoomFor(n))):0;
  if(fixed&&authorized>=500){
   const term=filed.term,rate=filed.rate??levelOf(n).rate, id=n.termSeq??1;
   n.termSeq=id+1;n.termOffer={id,amount:authorized,term,rate,expires:n.t+10*CREDIT_DAY,bank:n.bank??"meridienne",equity:filed.equity??0,reserve:filed.reserve??0};
   const reason="Offre d’investissement à signer ; aucun versement ni dette avant signature.";
   n.creditDecision={at:n.t,approved:true,amount:authorized,requested:filed.amount,reason,kind:"term"};
   staffTrust(n,"market","credit-"+f.at);
   add(n,"Offre de prêt à terme : "+authorized+" k€. "+reason);return;
  }
  const reason=authorized&&!fixed?"Plafond augmenté : aucun emprunt signé.":ok?"Le plafond maximal est déjà atteint.":fundingFrozen?"Les financements sont suspendus.":!enoughFunds?"L’apport ou la réserve annoncé n’est plus disponible.":n.cash<0?"Trésorerie négative lors de l’examen.":filed&&!filed.match?"Pièces insuffisantes pour justifier l’affectation.":filed&&filed.ratio<1.2?"Flux estimés trop faibles au regard de l’échéance.":"La banque a refusé le risque lors de l’examen.";
  if(authorized&&!fixed){n.creditLine=(n.creditLine??0)+authorized;if(filed?.match)staffTrust(n,"market","credit-"+f.at);}
  n.creditDecision={at:n.t,approved:authorized>0&&!fixed,amount:fixed?0:authorized,requested:filed?.amount??15000,reason};
  add(n,(authorized&&!fixed?"Dossier accepté : ligne relevée de "+authorized+" k€. ":"Dossier refusé : ")+reason);
 }
 else {add(n,green===0?"Dossier refusé : pas de nouveau projet bas carbone.":"Dossier refusé : les critères du financeur n’ont pas été suffisamment remplis.");}
}
function dealBuffK(s){
 const up=(s.relaunch&&s.relaunch.until>s.t?s.relaunch.mult:1);
 const dn=(s.debuff&&s.debuff.until>s.t?s.debuff.mult:1);
 return up*dn;
}
function dealExpiryTick(n){
 if(n.relaunch&&n.relaunch.until<=n.t){add(n,"Fin du bonus d’intégration "+n.relaunch.name+" : les recettes de vente d’électricité hors PPA retrouvent leur niveau ordinaire.");n.relaunch=null;}
 if(n.debuff&&n.debuff.until<=n.t){add(n,"Fin de la décote liée à "+n.debuff.name+" : les recettes de vente d’électricité hors PPA retrouvent leur niveau ordinaire.");n.debuff=null;}
}
function resolveDeal(n){
 const d=n.deal;if(!d||d.at>n.t)return;
 const r=n.rivals[d.i];n.deal=null;
 const q=quote(n,r),worth=q.worth, groupSpace=24-n.plants.filter(x=>x.z===0).length;
 const qualified=d.kind==="opa"?d.amount>=Math.ceil(worth*(1-q.owned/100)*(1.07+hash(d.at+r.i)*.12)):(n.linked.length>=2&&n.rep>=72&&hash(d.at+73*r.i)<clamp(.61+(n.rep-72)*.008+q.owned*.004,.5,.94));
 if(!qualified||groupSpace<2||r.acquired){bankPost(n,d.amount,"Restitution · opération de capital refusée");n.debuff={name:r.name,until:n.t+25920,mult:.86,since:n.t,kind:"deal"};n.rep=Math.max(0,n.rep-2);add(n,"Opération refusée : "+r.name+". Mise restituée, mais les recettes de vente d’électricité hors PPA baissent de 14 % pendant 90 jours et réputation entamée.");return;}
 const mix=r.gen==="solar"?["solar","battery"]:r.gen==="hydro"?["hydro","wind"]:["gas","battery"];
 for(const k of mix)n.plants.push({...asset(n.uid++,k,0),readyAt:n.t+288,on:false,wireAt:null});
 if(d.kind==="fusion"){bankPost(n,Math.round(r.cash*.5),"Trésorerie intégrée · fusion avec "+r.name);n.debt-=Math.min(legacyDebt(n),Math.round(worth*.10));n.relaunch={name:r.name,until:n.t+25920,mult:1.6,since:n.t,kind:d.kind};}else{bankPost(n,Math.round(r.cash*.4),"Trésorerie intégrée · OPA sur "+r.name);n.relaunch={name:r.name,until:n.t+25920,mult:1.35,since:n.t,kind:d.kind};}
 r.acquired=true;delete n.stakes[r.i];rivalPublicNote(r,n.t,"capital","Intégré au groupe.");n.subsidiaries.push({i:r.i,kind:d.kind,at:n.t,name:r.name});for(const k of Object.keys(n.holds))if(n.holds[k].i===r.i)delete n.holds[k];
 add(n,(d.kind==="opa"?"OPA réussie : ":"Fusion approuvée : ")+r.name+". Trésorerie intégrée, deux actifs en cours, bonus d’intégration : recettes de vente d’électricité hors PPA majorées de "+Math.round((n.relaunch.mult-1)*100)+" % pendant "+Math.round((n.relaunch.until-n.t)/288)+" jours.");
}
const tenders=[
 {k:"service",name:"Continuité des services publics",desc:"Fournir une part de la demande locale avec un secteur client actif.",hours:12,target:.98,award:1050,bond:90},
 {k:"h2",name:"Hydrogène pour la flotte publique",desc:"Livrer un lot d’hydrogène destiné aux véhicules du réseau public.",hours:48,target:600,award:660,bond:45},
 {k:"oil",name:"Réserve de combustible liquide",desc:"Livrer des barils à la réserve stratégique.",hours:24,target:500,award:220,bond:35},
 {k:"gas",name:"Stock saisonnier de gaz",desc:"Acheminer un lot de gaz à la réserve territoriale.",hours:24,target:2000,award:200,bond:35},
 {k:"renew",name:"Pointe renouvelable",desc:"Tenir une part de production solaire, éolienne ou hydroélectrique.",hours:16,target:.55,award:710,bond:55},
 {k:"flex",name:"Effacement de pointe",desc:"Effacer de la demande industrielle sans couper les services prioritaires.",hours:48,target:6,award:390,bond:45},
 {k:"storage",name:"Réserve de pointe sur batterie",desc:"Redistribuer l’électricité stockée pendant le marché.",hours:24,target:14,award:470,bond:55}
];
const tenderFuel=new Set(["oil","gas","h2"]), tenderCycle=432;
const tenderLookup=k=>tenders.find(x=>x.k===k);
const tenderUnits={h2:"kg",gas:"MWh PCI",oil:"barils",storage:"MWh",flex:"MWh"};
const tenderBuyer={
 service:["Régie des réseaux","Établissement public de santé"],renew:["Office de transition","Syndicat des territoires"],flex:["Régie des réseaux","Coordination industrielle"],
 storage:["Office de secours du réseau","Syndicat des territoires"],gas:["Office des réserves","Régie thermique"],oil:["Direction des approvisionnements","Office des réserves"],h2:["Agence des transports publics","Direction des mobilités"]
};
function tenderBook(s){
 const slot=Math.floor(s.t/tenderCycle), issue=slot*tenderCycle, until=issue+tenderCycle;
 const kept=(s.missionOffers??[]).filter(o=>o.until>s.t&&tenderLookup(o.k));
 if(kept.length)return {offers:kept,next:Math.min(...kept.map(x=>x.until))};
 const salt=[...(s.hq??"aix")].reduce((a,x)=>((a*33+x.charCodeAt(0))%39107),1), wall=slot*37+salt;
 const rows=tenders.map((q,i)=>({...q,score:hash(wall+i*37.7)}));
 const basic=rows.filter(q=>q.k==="gas"||q.k==="oil").sort((a,b)=>a.score-b.score)[0];
 const network=rows.filter(q=>!tenderFuel.has(q.k)).sort((a,b)=>a.score-b.score);
 const remaining=rows.filter(q=>q.k!==basic.k&&q.k!==network[0].k).sort((a,b)=>a.score-b.score);
 return {next:until,offers:[basic,network[0],...remaining.slice(0,3)].map((x,i)=>{
  const z=i===0?0:Math.floor(hash(wall*2.4+i*12.15)*4), buyers=tenderBuyer[x.k], rng=hash(wall*1.3+i*9.1), sector=zoneAt(s,z);
  // Volumes of the guaranteed logistics offer fit one wholesale stock purchase.
  const target=x.k==="service"?.94+Math.round(rng*5)/100:x.k==="renew"?.42+Math.round(rng*24)/100:tenderFuel.has(x.k)?Math.round(x.target*(.72+.67*rng)/25)*25:Math.round(x.target*(.68+.76*rng));
  const hours=x.hours+[0,6,12][Math.floor(hash(wall*.8+i*11.6)*3)], award=Math.round(x.award*(.80+.54*rng)), bond=Math.round(x.bond*(.85+.42*rng));
  return {id:200001+slot*20+i,k:x.k,until,z,place:sector.name,buyer:buyers[Math.floor(rng*buyers.length)],target,hours,award,bond};
 })};
}
function tenderTerms(x){
 if(!x)return null;const base=tenderLookup(x.k);
 if(!base)return null;return {...base,...x};
}
function tenderUnsignedTerms(s,x){
 const m=tenderTerms(x);if(m?.k!=="storage")return m;
 return {...m,hours:Math.max(m.hours,(s.difficulty==="realistic"?48:s.difficulty==="easy"?60:54)+(m.target>=18?12:0))};
}
function tenderProgress(m){
 return ["service","renew"].includes(m.k)?(m.need>0?m.value/m.need:0):m.value;
}
function sourceQuote(s,m,p){
 if(!m||!tenderFuel.has(m.k)||m.deliveryAt)return null;
 const volume=Math.max(0,m.target-m.value);if(!volume)return null;
 const hours={oil:4,gas:5,h2:9}[m.k], markup={oil:1.19,gas:1.18,h2:1.28}[m.k], price=p?.prices?.[m.k]??crisisCommodities(s,marketWeather(s))[m.k];
 return {volume,hours,cost:Math.round((price*volume*markup/1000+17)*10)/10,fits:s.t+hours*12<=m.at};
}
// Charter bids for the signed public contract only. Do not modify the group's grid or the rival's assets.
const tenderDestination=(s,m)=>Number.isInteger(m?.z)?m.z:Math.max(0,zoneList(s).findIndex(x=>x.name===m?.place));
function tenderBatteryBuild(s,m){
 if(m?.k!=="storage")return null;
 const z=tenderDestination(s,m), q=buildQuote(s,"battery",z);
 if(!q)return null;
 const linked=s.linked.includes(z), canBuild=s.owned.includes(z)&&q.allowed, nominal=q.totalDays*24;
 const hours=nominal+(s.difficulty==="realistic"?34:16)+6+(linked?0:24);
 return {z,place:zoneAt(s,z).name,canBuild,hours,cost:q.cost+wireCost({k:"battery"})+(linked?0:linkCost(z,s)),fits:s.t+hours*12<m.at};
}
function tenderRouteQuotes(s,m){
 if(!m||m.at<=s.t||m.route||m.deliveryAt||(!tenderFuel.has(m.k)&&!["service","storage"].includes(m.k)))return [];
 const material=tenderFuel.has(m.k), remaining=Math.max(0,m.target-(m.value??0));
 if((material||m.k==="storage")&&remaining<=1e-8)return [];
 const z=tenderDestination(s,m);
 const rivals=s.rule==="rivals"?(s.rivals??[]).filter(r=>!r.acquired&&rivalDefs[r.i]?.scope==="local").slice():[];
 rivals.sort((a,b)=>(rivalDefs[a.i].focus===z?0:1)-(rivalDefs[b.i].focus===z?0:1)||b.cap-a.cap||a.i-b.i);
 const rival=rivals[0], region=zoneAt(s,z)?.name;
 if(m.k==="storage")return ["public","rival","mandate"].map(key=>{
  const privateRoute=key==="rival", opaque=key==="mandate",hours=privateRoute?2:opaque?1:4;
  const provider=privateRoute?rival&&rivalDefs[rival.i].name:opaque?"Intermédiaire non référencé":"Régie publique"+(region?" · "+region:"");
  const maxMW=privateRoute?rival?Math.round(clamp(rival.cap*.052,1.4,5.8)*10)/10:0:opaque?4.4:3.2;
  const volume=Math.round(m.target*(privateRoute?clamp((rival?.cap??0)/40,.63,1.22):opaque?1.18:1.08)*10)/10;
  const cost=Math.round((privateRoute?37+volume*1.8:opaque?61+volume*1.2:28+volume*1.55)*10)/10;
  const risk=opaque?(s.difficulty==="realistic"?41:32):0, fine=opaque?Math.round(85+m.bond*1.35):0;
  const aux=opaque?Math.round(m.award*.12):0,supplement=opaque?Math.round(m.award*.07):0;
  const reason=!provider?"Aucun concurrent indépendant n’a proposé de réserve."
   :opaque&&!s.offshore?"Un compte auxiliaire dans le jeu est requis."
   :s.t+hours*12>=m.at?"Le délai restant ne permet plus cette réservation."
   :s.cash<cost?"Trésorerie insuffisante pour cette réservation.":null;
  const beforeDeadline=Math.max(0,Math.min(volume,maxMW*(m.at-s.t-hours*12)*STEP));
  const token=[m.k,m.at,key,privateRoute?rival?.i??"none":"aux",cost,hours,volume,maxMW,risk,fine,supplement,aux,beforeDeadline.toFixed(3)].join("|");
  return {key,label:privateRoute?"Louer une batterie concurrente":opaque?"Mandat opaque": "Réserver auprès de la régie publique",provider:provider??"Aucun prestataire",cost,hours,volume,maxMW,unit:"MWh",eligible:!reason,reason,token,risk,fine,aux,supplement,beforeDeadline,partial:beforeDeadline+1e-8<remaining};
 });
 return ["rival","public"].map(key=>{
  const privateRoute=key==="rival", hours=privateRoute?(material?3:1):(material?6:3);
  const provider=privateRoute?rival&&rivalDefs[rival.i].name:"Régie publique"+(region?" · "+region:"");
  const volume=material?Math.max(0,Math.min(remaining,contractFuelStock(s,m.k))):null;
  const maxMW=material?null:privateRoute?(rival?Math.round(Math.max(1,rival.cap*.16)*10)/10:0):12;
  const physicalScale={gas:.011,oil:.026,h2:.002};
  const cost=Math.round(((privateRoute?32:22)+(material?volume*physicalScale[m.k]*(privateRoute?1:.82):maxMW*Math.max(1,m.hours??12)*(privateRoute?.155:.12)))*10)/10;
  let reason=null;
  if(!provider)reason="Aucun opérateur concurrent indépendant ne propose de liaison.";
  else if(s.t+hours*12>m.at||!material&&s.t+hours*12>=m.at)reason="Le délai restant ne permet pas cet acheminement.";
  else if(material&&volume<=1e-8)reason="Aucun stock mobilisable. Le transport n’achète pas le combustible.";
  else if(s.cash<cost)reason="Trésorerie insuffisante pour réserver cette option.";
  const token=[m.k,m.at,key,rival&&privateRoute?rival.i:"etat",cost,hours,volume??maxMW].join("|");
  return {key,label:privateRoute?"Louer une liaison concurrente":"Coordonner avec l’État",provider:provider??"Aucun prestataire",cost,hours,volume,maxMW,unit:material?tenderUnits[m.k]:"MW",eligible:!reason,reason,token};
 });
}
function takeTenderFuel(n,k,volume,z=null){
 let rest=volume;
 for(const d of n.fuelInfrastructure??[])if(d.key===fuelDepotKey[k]&&(z===null||d.z===z)&&fuelChainReady(d,n.t)){
  const v=Math.min(rest,d.stock);d.stock-=v;rest-=v;if(rest<=1e-8)break;
 }
 if(z===null||z===0)n.fuels[k]=Math.max(0,n.fuels[k]-rest);
}
const tenderDay=288;
const tenderScopes={
 service:["commune","department"],renew:["region","local"],flex:["commune","local"],
 storage:["state","local"],gas:["state","commune"],oil:["state","state"],h2:["state","department"]
};
const tenderScopeName={commune:"Collectivité",local:"Intercommunalité",department:"Département",region:"Région",state:"État"};
function tenderAuthority(s,m){
 const buyer=tenderBuyer[m.k]?.indexOf(m.buyer), scope=tenderScopes[m.k]?.[buyer];
 if(!scope)return null;
 const hub=s.hq??"aix", territory=regionBook[hub]?.country??"France", z=tenderDestination(s,m);
 const zone=scope==="state"?territory:scope==="commune"||scope==="local"?zoneAt(s,z)?.name:regionBook[hub]?.name;
 return {key:[scope,scope==="state"?territory:hub,scope==="commune"||scope==="local"?z:"all",buyer,m.k].join(":"),scope:tenderScopeName[scope],buyer:m.buyer,territory:zone??territory};
}
function tenderOwnerName(s,owner){
 return owner==="player"?"Ton groupe":rivalDefs[Number(owner.slice(1))]?.name??"Concurrent";
}
function tenderAffiliation(s,m,ok,owner){
 const a=tenderAuthority(s,m),term=tenderTerms(m);
 if(!a||!term)return;
 const key=owner+"|"+a.key;
 const store=s.tenderAffinities??={};
 let relation=store[key];
 if(!ok||m.route?.key==="mandate"){
  if(relation?.until>s.t){
   Object.assign(relation,{until:0,suspendedUntil:s.t+7*tenderDay,offer:null});
   if(owner==="player")add(s,"Priorité suspendue pendant sept jours · "+a.buyer+" · "+term.name+".");
  }
  return;
 }
 if(relation?.until>s.t||relation?.suspendedUntil>s.t)return;
 // One repeat order per mandate. Historic statistics do not grant rights retroactively.
 const seq=(s.tenderFollowSeq??0)+1;s.tenderFollowSeq=seq;
 relation={owner,authority:a,family:term.name,until:s.t+14*tenderDay,suspendedUntil:0,announced:s.t,
   exclusiveUntil:s.t+3*tenderDay,offer:{id:1500000000+seq,k:term.k,buyer:term.buyer,place:term.place,z:tenderDestination(s,m),
   target:term.target,hours:term.hours,award:term.award,bond:term.bond,until:s.t+5*tenderDay}};
 store[key]=relation;
 for(const [k,r] of Object.entries(store))
  if(k!==key&&Math.max(r.until,r.suspendedUntil)<s.t-30*tenderDay)delete store[k];
 if(owner==="player")add(s,"Mandat de suite · "+a.buyer+" : première offre pendant 72 h pour "+term.name+".");
}
function tenderAvailable(s,owner="player",book=tenderBook(s)){
 const claimed=s.tenderClaims?.cycle===Math.floor(s.t/tenderCycle)?s.tenderClaims.ids:[];
 const publicRows=book.offers.filter(o=>!claimed.includes(o.id));
 const follow=Object.entries(s.tenderAffinities??{}).flatMap(([key,r])=>{
  if(!r.offer||r.takenBy||r.offer.until<=s.t)return [];
  const priority=s.t<r.exclusiveUntil;
  if(priority&&r.owner!==owner)return [];
  return [{...r.offer,followOn:true,affinityKey:key,priority,priorityUntil:r.exclusiveUntil,normalBond:r.offer.bond,
    bond:priority?Math.max(1,Math.floor(r.offer.bond*.75)):r.offer.bond}];
 });
 return [...publicRows,...follow];
}
function tenderClaim(s,offer,owner,book){
 if(offer.followOn){s.tenderAffinities[offer.affinityKey].takenBy=owner;return;}
 const cycle=Math.floor(s.t/tenderCycle);
 if(s.tenderClaims?.cycle!==cycle)s.tenderClaims={cycle,ids:[]};
 s.tenderClaims.ids.push(offer.id);
 s.missionOffers=book.offers.filter(o=>o.id!==offer.id);s.nextMission=book.next;
}
function tenderRelations(s){
 return Object.values(s.tenderAffinities??{}).filter(r=>r.until>s.t||r.suspendedUntil>s.t).map(r=>({
  owner:r.owner==="player"?"player":"rival",name:tenderOwnerName(s,r.owner),scope:r.authority.scope,buyer:r.authority.buyer,territory:r.authority.territory,
  family:r.family,until:r.until,offerId:r.offer?.id??null,offerPriorityUntil:r.exclusiveUntil??null,
  available:!!r.offer&&!r.takenBy&&r.offer.until>s.t,takenBy:r.takenBy?tenderOwnerName(s,r.takenBy):null,
  status:r.suspendedUntil>s.t?"suspended":"active",suspendedUntil:r.suspendedUntil
 })).sort((a,b)=>(a.owner==="player"?0:1)-(b.owner==="player"?0:1)||b.until-a.until);
}
const tenderRivalMin=m=>({service:18,renew:16,flex:15,storage:17,gas:12,oil:12,h2:18}[m.k]??20);
const tenderRivalEligible=(r,m)=>r&&!r.acquired&&r.cap>=tenderRivalMin(m);
function tenderRivalTick(s){
 for(const job of s.tenderRivalJobs??[]){
  if(job.at>s.t)continue;
  const r=s.rivals[job.index], ok=tenderRivalEligible(r,job.offer)&&r.cash>=0;
  if(r&&!r.acquired){
   if(ok){r.cash+=job.offer.award+job.offer.bond;r.tendersDelivered=(r.tendersDelivered??0)+1;}
   else r.tendersFailed=(r.tendersFailed??0)+1;
   tenderAffiliation(s,job.offer,ok,"r"+job.index);
   rivalPublicNote(r,s.t,"marché public",tenderLookup(job.offer.k).name+(ok?" livré.":" non tenu."));
   competitionNote(s,r,"marché public",(ok?"Livraison confirmée · ":"Marché non tenu · ")+job.offer.name,{z:job.offer.z,place:job.offer.place,amountCents:ok?(job.offer.award+job.offer.bond)*100000:0});
  }
 }
 if(s.tenderRivalJobs)s.tenderRivalJobs=s.tenderRivalJobs.filter(job=>job.at>s.t);
 if(s.rule!=="rivals"||s.t%72!==0)return;
 const book=tenderBook(s), candidates=[];
 const nowOpen=s.t%tenderCycle===tenderCycle/2;
 for(const r of s.rivals??[]){
  if(r.acquired||rivalDefs[r.i]?.scope!=="local"||s.tenderRivalJobs?.some(j=>j.index===r.i))continue;
  const owner="r"+r.i;
  for(const x of tenderAvailable(s,owner,book)){
   if(!x.followOn&&!nowOpen)continue;
   if(x.followOn){
    const rel=s.tenderAffinities[x.affinityKey], opened=x.priority?rel.announced:rel.exclusiveUntil;
    if(opened+72>s.t)continue;
   }
   const o=tenderUnsignedTerms(s,x),cost=Math.round(o.award*.58);
   if(!tenderRivalEligible(r,o)||r.cash<cost+o.bond)continue;
   const score=typeof COMPETITION==="undefined"?(o.priority?8:o.followOn?4:0)+Math.min(3,r.cap/tenderRivalMin(o))+(rivalDefs[r.i]?.focus===o.z?.2:0):COMPETITION.tenderScore(r,o,tenderRivalMin(o),{priceEURPerMWh:s.history?.at(-1)?.price,z:rivalDefs[r.i]?.focus});
   candidates.push({r,o,cost,owner,score});
  }
 }
 candidates.sort((a,b)=>b.score-a.score||a.o.id-b.o.id||a.r.i-b.r.i);
 const c=candidates[0];if(!c)return;
 tenderClaim(s,c.o,c.owner,book);
 c.r.cash-=c.cost+c.o.bond;
 (s.tenderRivalJobs??=[]).push({index:c.r.i,offer:c.o,at:s.t+c.o.hours*12});
 rivalPublicNote(c.r,s.t,"marché public",(c.o.priority?"Mandat prioritaire signé : ":"Marché signé : ")+c.o.name+".");
 competitionNote(s,c.r,"marché public","Marché signé · "+c.o.name,{z:c.o.z,place:c.o.place,amountCents:-(c.cost+c.o.bond)*100000});
}

function recordTender(n,m,ok,state,at){
 const term=tenderTerms(m), bonus=ok&&m.route?.key==="mandate"?m.route.supplement??0:0, aux=ok&&m.route?.key==="mandate"?m.route.aux??0:0;
 const result={name:term.name,k:term.k,buyer:term.buyer??null,place:term.place??null,at,status:state,net:(ok?term.award+bonus:-term.bond)-(m.sourcingCost??0),volume:tenderProgress(m),target:term.target,aux,bonus};
 (n.tenderJournal??=[]).unshift(result);n.tenderJournal=n.tenderJournal.slice(0,12);
 tenderAffiliation(n,m,ok,"player");
 if(ok){n.missionDone++;bankPost(n,term.award,"Règlement du marché public · "+(term.name??"Livraison"));bankPost(n,term.bond,"Restitution de la caution publique");bankPost(n,bonus,"Supplément du marché public");n.rep=clamp(n.rep+.65,0,100);if(aux){n.tenderAuxBalance=(n.tenderAuxBalance??0)+aux;add(n,"Marché réglé : "+bonus+" k€ de supplément à l’entreprise et "+aux+" k€ au compte auxiliaire.");}add(n,"Marché public livré : "+term.name+" · règlement "+term.award+" k€, caution restituée.");}
 else {n.failedMissions++;n.rep=clamp(n.rep-.75,0,100);add(n,(state==="Abandonné"?"Marché abandonné : ":"Engagement non tenu : ")+term.name+". Caution non restituée.");}
}
function updateTender(n,p){
 if(n.mission){
  const m=n.mission,def=tenderTerms(m);if(!def){n.mission=null;return;}
  m.need??=0;m.value??=0;m.critical??=0;
  if(m.k==="service"){
   m.need+=p.demand*STEP;m.value+=p.sold;
   // Bought backup service can cover a shortfall, never increase normal grid sales.
   if(m.route?.maxMW>0&&n.t-1>=m.route.startAt){
    const rescue=Math.min(m.route.maxMW,Math.max(0,p.demand-p.sold/STEP))*STEP;
    m.value+=rescue;m.route.used=(m.route.used??0)+rescue;
   }
  }
  if(m.k==="renew"){m.need+=p.generated;m.value+=Object.entries(p.powers).reduce((v,[id,out])=>v+(["solar","wind","hydro"].includes(n.plants.find(x=>x.id===Number(id))?.k)?out*STEP:0),0);}
  if(m.k==="flex"){m.value+=p.flexMW*STEP;m.critical+=p.client.critical.unserved*STEP;}
  if(m.k==="storage"){
   const r=m.route;
   if(r?.key==="mandate"&&n.t>=r.startAt&&r.reviewed!==true){
    r.reviewed=true;
    if(hash((n.geoSeed??491)*83+m.at*41+(m.z??0)*7)<r.risk/100){
     bankPost(n,-r.fine,"Sanction · acheminement du marché public");n.rep=clamp(n.rep-4,0,100);m.sourcingCost=(m.sourcingCost??0)+r.fine;
     n.mission=null;recordTender(n,m,false,"Mandat sanctionné",n.t);add(n,"Mandat sanctionné : "+r.fine+" k€ d’amende et −4 points de réputation, en plus de la caution perdue.");
     return;
    }
    add(n,"Mandat validé. La batterie réservée répondra aux demandes de ce marché.");
   }
   m.value+=p.discharged*STEP;
   if(r?.maxMW>0&&n.t-1>=r.startAt&&n.t-1<r.endAt){
    const delivered=Math.max(0,Math.min(r.maxMW*STEP,r.volume-(r.used??0),def.target-m.value));
    r.used=(r.used??0)+delivered;m.value+=delivered;
   }
  }
  if(tenderFuel.has(m.k)&&m.deliveryAt&&m.deliveryAt<=n.t){m.value=Math.min(def.target,m.value+m.ordered);m.deliveryAt=0;m.ordered=0;add(n,(m.route?.volume>0&&m.route.startAt===n.t?"Livraison par acheminement réservé : ":"Livraison du fournisseur confirmée : ")+def.name+".");}
  if(m.at<=n.t){const ratio=["service","renew"].includes(m.k);const ok=ratio?m.need>=1&&tenderProgress(m)>=def.target-1e-8:m.value>=def.target-1e-8&&(m.k!=="flex"||m.critical<=.01);
   n.mission=null;recordTender(n,m,ok,ok?"Livré":"Échéance manquée",n.t);
  }
 }
 if(n.t>=n.nextMission){
  const {offers,next}=tenderBook(n);n.missionOffers=offers;n.nextMission=next;add(n,"Nouveaux marchés publics publiés : "+(regionBook[n.hq]?.country??"France")+".");
 }
}
const contractFuelStock=(s,k,z=null)=>(z===null||z===0?s.fuels?.[k]??0:0)+(s.fuelInfrastructure??[]).filter(d=>d.key===fuelDepotKey[k]&&(z===null||d.z===z)&&fuelChainReady(d,s.t)).reduce((sum,d)=>sum+(d.stock??0),0);
function publicTenders(s,p){
 const m=tenderTerms(s.mission), book=tenderBook(s);
 const offers=tenderAvailable(s,"player",book).map(x=>tenderUnsignedTerms(s,x)).filter(Boolean).map(x=>{
  const candidate={...x,at:s.t+x.hours*12,value:0}, supplier=sourceQuote(s,candidate,p);
  let readiness="Vérifier les conditions";
  if(tenderFuel.has(x.k))readiness=contractFuelStock(s,x.k,tenderDestination(s,x))>=x.target?"Stock au point de réception":contractFuelStock(s,x.k)>=x.target?"Stock à acheminer":"Achat ou stock à mobiliser";
  if(x.k==="service")readiness=s.supplyHome||s.linked?.length>1?"Secteur client actif":"Fourniture à activer";
  if(x.k==="storage")readiness=s.plants?.some(y=>y.k==="battery"&&y.on)?"Batterie en service":"Batterie ou capacité externe";
  if(x.k==="renew")readiness=s.plants?.some(y=>["wind","solar","hydro"].includes(y.k)&&y.on)?"Parc renouvelable disponible":"Parc renouvelable requis";
  if(x.k==="flex")readiness=s.flex?"Effacement autorisé":"Effacement à activer";
  return {...x,authority:tenderAuthority(s,x),unit:tenderUnits[x.k]??"%",readiness,supplierCost:supplier?.cost??null};
 });
 return {country:regionBook[s.hq]?.country??"France",done:s.missionDone,failed:s.failedMissions,next:book.next,offers,relationships:tenderRelations(s),rivalTenders:(s.tenderRivalJobs??[]).map(j=>({
  name:tenderOwnerName(s,"r"+j.index),market:j.offer.name,buyer:j.offer.buyer,at:j.at,priority:!!j.offer.priority
 })),active:m?{...m,authority:tenderAuthority(s,m),unit:tenderUnits[m.k]??"%",stock:contractFuelStock(s,m.k),directStock:contractFuelStock(s,m.k,tenderDestination(s,m)),supplier:sourceQuote(s,m,p),routes:tenderRouteQuotes(s,m),investment:tenderBatteryBuild(s,m)}:null,journal:s.tenderJournal??[],auxBalance:s.tenderAuxBalance??0};
}
// Old saves used municipalPaid for both approval and cash. Keep their cooldown,
 // but never infer a payment from that timestamp alone.
const municipalLastActivity=(s,z)=>Math.max(s.municipalPaid?.[z]??-50000,s.municipalCaseWindow?.[z]?.at??-50000);
function municipal(s,z,w=weather(s.t,s.archiveOffset,s.hq)){
 const last=municipalLastActivity(s,z), closed=last+1440>s.t, zone=zoneAt(s,z);
 const legacy=(s.projects??[]).find(q=>q.z===z&&q.aids?.municipal?.decided===last&&["approved","withdrawn"].includes(q.aids.municipal.status));
 const record=s.municipalCaseWindow?.[z];
 const assigned=record?.at===last?(s.projects??[]).find(q=>q.seq===record.project&&q.z===z)?.aids?.municipal:legacy?.aids.municipal;
 const paid=(s.projects??[]).find(q=>q.z===z&&q.rewardPaid&&(q.rewardPaidAt??q.caseRecord?.online)===last);
 const activity=!closed?null:paid?"paid":assigned?.status==="approved"?"assigned":assigned?.status==="withdrawn"?"withdrawn":"unverified";
 const status=({paid:"Prime municipale encaissée sur le compte",assigned:"Aide accordée et affectée au chantier · aucun versement",withdrawn:"Aide retirée · guichet fermé",unverified:"Guichet temporairement fermé · versement non confirmé"})[activity];
 const demand=zone.d*w.peak, appetite=clamp(demand/100+(s.linked.includes(z)?-.15:.12),0,1), h=hash(Math.floor(s.t/576)*17+z*13+(s.hq?.length??0));
 const priority=(z%2===0?(h>.58?"hydro":"solar"):(h>.6?"battery":"wind"));
 return {z,place:zone.name,priority,reward:closed?0:Math.round(180+appetite*690+h*320),activity,activityAt:closed?last:null,status:status??(appetite>.64?"Recherche d’un nouvel opérateur":appetite>.37?"Appel à projets ciblé":"Soutien limité"),demand};
}
const MATERIAL_CATALOG={
 steel:{label:"Acier de construction",reference:900}, copper:{label:"Cuivre conducteur",reference:8500}
};
// Fictional weekly industrial quotes. Prices are in €/t; a tonne is never added to an electrical volume.
function constructionMaterialMarket(s){
 const days=7,span=days*288,week=Math.floor(s.t/span),at=week*span;
 const w=weather(at,s.archiveOffset,s.hq??"aix"),power=Number.isFinite(w.price)?w.price:60;
 const stress=clamp((power-60)/400,-.12,.18);
 return {week,until:at+span,items:Object.entries(MATERIAL_CATALOG).map(([key,row],i)=>{
  const change=week===0?0:clamp(stress*(i?.58:.8)+((hash(week*(29.7+i*14.1)+13.8)*2-1)*(i?.19:.14)),-.25,.25);
  return {key,...row,price:Math.round(row.reference*(1+change))};
 })};
}
function constructionMaterialQuote(s,k,z,model,type){
 const market=constructionMaterialMarket(s);
 // Share of the manufacturer's base equipment price, not a second bill.
 const mixes={solar:[.075,.055],wind:[.145,.062],hydro:[.125,.067],battery:[.065,.105],gas:[.12,.045],ccgt:[.14,.055],oil:[.12,.04],nuclear:[.12,.04]};
 const mix=mixes[k]??[.08,.04];
 const items=market.items.map((row,i)=>{
  const base=Math.round(type.cost*mix[i]),tonnes=base*1000/row.reference,cost=Math.round(tonnes*row.price/1000);
  return {...row,base,tonnes,cost};
 });
 const reference=items.reduce((n,r)=>n+r.base,0),current=items.reduce((n,r)=>n+r.cost,0);
 return {items,reference,current,delta:current-reference,other:type.cost-reference,until:market.until,
  token:["mat",s.hq??"aix",z,k,model||"standard",market.week,...items.map(x=>x.price)].join(":")};
}
function buildQuote(s,k,z,model=""){
 const type=assetSpec({k,model}),here=zoneAt(s,z),terrain=localLand(s.hq,z);
 if(!validModel(k,model)||!here)return null;
 if(k==="hvdc"){
  const route=hvdcRoute(s,z), transport=Math.round((route?.distanceKm??0)*750), materials=constructionMaterialQuote(s,k,z,model,type);
  return {terrain:route?"Corridor réseau · deux convertisseurs":"Secteur distant requis",km:route?.distanceKm??0,transport,materials,
   cost:type.cost+transport+materials.delta,extraHours:0,allowed:!!route,reason:route?null:"La liaison relie le siège à un autre secteur.",
   totalDays:type.days,loadMW:type.cap,gridMW:z&&s.linked.includes(z)?lineCapacity(s,z):null,needsHighVoltage:false,networkRoute:route};
 }
 const code=AREA_SITE[s.hq]?.[z]??"plain", site=type.site;
 const reason=site==="coast"&&code!=="shore"?"Secteur littoral requis : le raccordement part du port côtier.":
  site==="flat"&&code!=="plain"?"Terrain plat requis pour ce modèle.":
  site==="urban"&&z!==0&&code!=="urban"?"Choisis le secteur du siège ou une zone urbaine.":
  site==="rural"&&["urban","mountain"].includes(code)?"Hors zone urbaine et relief montagneux pour ce modèle.":null;
 const km=siteRoad(zoneAt(s,0).geo,here.geo,terrain.access),weight=(({wind:1.65,hydro:1.28,nuclear:1.15,gas:1.03,ccgt:1.35,oil:.94,solar:.74,battery:.54})[k]??1)*(type.logistics??1);
 const transport=Math.round(type.cost*terrain.rate*weight+km*weight*(k==="wind"?4.8:1.15));
 const extraHours=Math.round(terrain.delay*(model?Math.min(2.5,weight):Math.min(1.45,weight))+(model&&site==="coast"?36:0));
 const loadMW=k==="battery"?type.power:type.cap,gridMW=z>0&&s.linked.includes(z)?lineCapacity(s,z):null;
 const materials=constructionMaterialQuote(s,k,z,model,type);
 return {terrain:terrain.label,km,transport,materials,cost:type.cost+transport+materials.delta,extraHours,allowed:!reason,reason,totalDays:type.days+extraHours/24,
  loadMW,gridMW,needsHighVoltage:needsHighLine(s,{k,z,model})};
}
const projectCost=q=>q.budget??assetSpec(q).cost;
const NDH_PROJECT_RATE=.05, NDH_PROJECT_TERM=180;
function nordhavnProjectOffer(s,k,quote){
 const accord=accordNDHActive(s);
 if(k!=="nuclear"||!quote?.allowed||!accord||accord.renewals?.length||s.nordhavnNuclearProject!=null||s.bankAudit||s.insolvency?.phase==="hearing")return null;
 const deposit=Math.min(1500,Math.round(quote.cost*.06));
 return {deposit,budget:quote.cost,rate:NDH_PROJECT_RATE,term:NDH_PROJECT_TERM,until:accord.end,maxOwn:Math.max(0,Math.floor(Math.min(s.cash,quote.cost-deposit))),maxPayment:termAmount(quote.cost,NDH_PROJECT_RATE,NDH_PROJECT_TERM)};
}
function nordhavnProjectDraw(s,q,amount){
 if(amount<=0)return;
 const f=q.nordhavnFinance,loans=s.termLoans??=[];
 let l=loans.find(x=>x.id===f.loanId&&x.nordhavnProject===q.seq);
 if(!l){
  const id=Math.max(s.termSeq??1,1+Math.max(0,...loans.map(x=>x.id),s.termOffer?.id??0));
  s.termSeq=id+1; f.loanId=id;
  l={id,amount:0,balance:0,term:NDH_PROJECT_TERM,rate:NDH_PROJECT_RATE,payment:0,due:f.firstDue,paid:0,lateSince:null,interestPaid:0,
   lender:"nordhavn-project",lenderName:"Fonds Nordhavn · Premier nucléaire",nordhavnProject:q.seq};
  (s.termLoans??=[]).push(l);
 }
 l.amount+=amount;l.balance+=amount;l.payment=termAmount(l.balance,l.rate,Math.max(1,l.term-l.paid));
 f.drawn+=amount;s.debt+=amount;
 add(s,"Fonds Nordhavn · "+round(amount)+" k€ affectés au dossier nº "+q.seq+" ; aucun crédit de trésorerie.");
}
const PROJECT_AID_NAMES={municipal:"Commune / mairie",intercommunal:"Intercommunalité",department:"Département",region:"Région",state:"État"};
const publicAidKeys=()=>Object.keys(PROJECT_AID_NAMES);
const AID_CUMUL=.30;
const aidWindow=(s,cycle,openDays)=>{
 const span=cycle*288,end=(Math.floor(s.t/span)+1)*span,closesAt=end-(cycle-openDays)*288;
 return {open:s.t<closesAt,closesAt,reopensAt:end,cycle:Math.floor(s.t/span)};
};
function projectAidOffer(s,k,z,budget=buildQuote(s,k,z).cost){
 const local=municipal(s,z), green=["solar","wind","hydro","battery"].includes(k), terrain=AREA_SITE[s.hq]?.[z]??"plain";
 const counts=(key,match=()=>true)=>(s.projects??[]).filter(p=>{
  const x=p.aids?.[key];
  if(["refused","cancelled"].includes(p.stage)||!match(p))return false;
  if(p.stage==="done"&&(!Number.isFinite(p.caseRecord?.done)||s.t-p.caseRecord.done>=1440))return false;
  return x?["pending","approved"].includes(x.status):key==="municipal"&&p.reward&&!p.rewardPaid;
 }).length;
 const base=(key,program,conditions,allowed,cap,rate,ticks,why,bonus=0,window=null,limit=false)=>{
  const amount=Math.min(cap,Math.floor(budget*rate)),open=window?.open??true;
  const availability=!open?"closed":limit?"budget":!allowed?"criteria":amount<=0?"limit":"eligible";
  const reason=!open?"Guichet fermé pour cette campagne.":limit?"L’enveloppe du guichet est déjà engagée dans d’autres dossiers.":!allowed?why:amount<=0?"Montant non mobilisable pour ce projet.":"Le projet remplit les critères de dépôt, sans garantie d’accord.";
  return {label:PROJECT_AID_NAMES[key],program,conditions,availability,eligible:open&&!limit&&allowed&&amount>0,amount:open&&!limit&&allowed?amount:0,ticks,reason,bonus,open,closesAt:window?.closesAt??null,reopensAt:window?.reopensAt??null};
 };
 const localWindow=aidWindow(s,6,5), depWindow=aidWindow(s,9,8), regWindow=aidWindow(s,12,11);
 const regionPrograms=[
  ["Plan régional de transition",["solar","wind","hydro","battery"],"Renouvelables ou stockage ; budget d’au moins 3 M€."],
  ["Réseaux plus souples",["battery","hydro"],"Stockage ou hydraulique ; budget d’au moins 3 M€."],
  ["Production renouvelable de proximité",["solar","wind"],"Solaire ou éolien ; budget d’au moins 3 M€."]
 ];
 const [regName,regTypes,regCriteria]=regionPrograms[regWindow.cycle%regionPrograms.length];
 const deptPriority=["hydro","battery","solar"][depWindow.cycle%3];
 const deptLabel={hydro:"Hydraulique et accès",battery:"Réserve et continuité",solar:"Équipements solaires de proximité"}[deptPriority];
 const linked=s.linked.includes(z), rural=terrain!=="urban";
 return {
  municipal:base("municipal","Soutien de proximité","Projets utiles au secteur ; priorité locale variable.",k!=="oil"&&k!=="nuclear"&&local.reward>0,2400,k===local.priority?.095:green?.055:k==="gas"?.035:.02,144,k==="oil"||k==="nuclear"?"Le programme communal exclut le fioul et le nucléaire.":"Le guichet communal est temporairement fermé après une attribution ou une prime.",k===local.priority?.18:k==="gas"?-.07:0,null,counts("municipal",p=>p.z===z)>0),
  intercommunal:base("intercommunal","Continuité territoriale","Stockage, solaire ou hydraulique sur un secteur déjà raccordé.",linked&&["battery","solar","hydro"].includes(k),3000,.08,216,!linked?"Le secteur doit avoir une liaison en service.":"Filière non retenue par ce programme.",k==="battery"?.12:.05,localWindow,counts("intercommunal")>=1),
  department:base("department",deptLabel,"Secteur hors zone urbaine ; hydraulique ou filière prioritaire du cycle.",rural&&(k==="hydro"||k===deptPriority),3500,.095,336,!rural?"Ce programme demande un secteur hors zone urbaine.":"Cette filière n’est pas prioritaire dans la fenêtre actuelle.",k===deptPriority?.17:.05,depWindow,counts("department")>=1),
  region:k==="hvdc"?base("region","Renforcement des réseaux de transport","Interconnexion HVDC entre deux secteurs concédés ; versement affecté au chantier.",z>0&&s.owned.includes(z),12000,.12,480,"Deux secteurs concédés requis.",.05,regWindow,counts("region")>=2):base("region",regName,regCriteria,budget>=3000&&regTypes.includes(k),6500,.13,480,budget<3000?"Le budget doit atteindre 3 M€.":"Filière hors du programme régional en cours.",.035,regWindow,counts("region")>=2),
  state:base("state","Investissement bas carbone","Renouvelables ou stockage ; pas de gaz, fioul ou nucléaire.",green,4800,k==="battery"?.14:.11,288,"Ce programme couvre les renouvelables et le stockage.",.08,null,counts("state")>=2)
 };
}
function projectSiting(s,k,z,model=""){
 if(!assetSpec({k,model})||!zoneAt(s,z)||!s.owned.includes(z))return {reason:"Concession requise."};
 if(!validModel(k,model))return {reason:"Modèle incompatible avec cette filière."};
 if(k==="hvdc"){
  if(!s.owned.includes(0)||!s.linked.includes(0))return {reason:"Siège raccordé et concédé requis."};
  if(!z)return {reason:"Sélectionne un secteur distant du siège."};
  if(s.gridRoutes?.[z]?.voltage==="hvdc")return {reason:"Interconnexion HVDC déjà en service."};
  if(hvdcPermitOpen(s).some(q=>q.z===z)||s.links.some(q=>q.z===z))return {reason:"Un dossier réseau couvre déjà ce secteur."};
  const quote=buildQuote(s,k,z,model);
  if(quote.loadMW<=lineCapacity(s,z)&&s.linked.includes(z))return {reason:"Ce projet n’augmente pas le plafond de transit."};
  return {quote,reason:quote.reason};
 }
 const pending=s.projects.filter(q=>q.z===z&&["finance","blocked","permit","approved"].includes(q.stage)).length;
 if(s.plants.filter(p=>p.z===z).length+pending>=24)return {reason:"Limite de 24 installations pour ce territoire."};
 const quote=buildQuote(s,k,z,model);
 return {quote,reason:quote?.allowed?null:quote?.reason??"Implantation indisponible."};
}
function projectAidDesk(s){
 if(!s.hq)return null;
 const sectors=zoneList(s).map((o,z)=>({z,name:o.name,owned:s.owned.includes(z),linked:s.linked.includes(z)}));
 // Rescue projections are shared between all variants in this read, not recomputed for each.
 const facts=typeof VD_RESCUE!=="undefined"&&s.insolvency?.phase!=="hearing"&&(s.rescue?.veto===true||s.insolvency?.phase==="supervision")?rescueFacts(s):null;
 // Transmit common terms once, with compact market quotes for each territory.
 const aidTerms=[], aidTermIds=new Map(), blockerTerms=[], blockerTermIds=new Map(),terrainTerms=[],terrainIds=new Map(),aidKeys=publicAidKeys();
 const ref=(table,ids,v)=>{
  const key=typeof v==="string"?v:JSON.stringify(v);
  if(!ids.has(key)){ids.set(key,table.length);table.push(v);}
  return ids.get(key);
 };
 const packAids=offers=>aidKeys.map(key=>{
  const {amount,...terms}=offers[key];return [ref(aidTerms,aidTermIds,terms),amount];
 });
 const catalog=catalogue().map(({k,model,name,cost,cap,power=null,days,hint,site=null,detail="",chemistry=null,rte=.9})=>{
  let materials=null;
  const quotes=Object.fromEntries(sectors.map(({z})=>{
   const siting=projectSiting(s,k,z,model),q=siting.quote??buildQuote(s,k,z,model);
   const deposit=Math.min(1500,Math.round(q.cost*.06));
   const {token,...commonMaterials}=q.materials;materials??=commonMaterials;
   const blockers=[rescueProjectBlock(s,{type:"build",k,z,model},null,facts),siting.reason,
    s.cash<deposit?"Trésorerie insuffisante pour déposer le dossier.":null].filter(Boolean);
   return [z,[q.cost,deposit,Math.floor(q.cost*AID_CUMUL),token,ref(terrainTerms,terrainIds,q.terrain),q.km,q.transport,q.extraHours,q.totalDays,
    q.loadMW,q.gridMW,q.needsHighVoltage,blockers.map(x=>ref(blockerTerms,blockerTermIds,x)),packAids(projectAidOffer(s,k,z,q.cost)),...(q.networkRoute?[q.networkRoute.lossRate]:[])]];
  }));
  return {k,model,name,cost,cap,power,days,...(detail?{detail}:{hint}),site,chemistry,rte:k==="battery"?rte:null,materials,quotes};
 });
 return {at:s.t,sectors,catalog,aidTerms,blockerTerms,terrainTerms,aidKeys};
}

const approvedProjectAid=q=>Object.values(q.aids??{}).reduce((sum,a)=>sum+(a.status==="approved"?a.amount:0),0);
function projectAidApply(s,q,k,offer){
 if(!offer?.eligible||q.aids?.[k])return false;
 const aid=q.aids??={};
 aid[k]={status:"pending",amount:offer.amount,at:s.t+offer.ticks,program:offer.program,bonus:offer.bonus,reason:offer.reason};
 if(k==="municipal")q.reward=0;
 if(q.aidFinanceFloor==null)q.aidFinanceFloor=q.stage==="finance"?Math.min(q.at??0,(q.caseRecord?.finance??s.t)+(s.difficulty==="realistic"?120:96)):0;
 q.stage="finance";q.at=Math.max(q.at??0,aid[k].at);q.detail="Demandes d’aides en cours. Réserve calculée après décision.";
 return true;
}
function projectAidPriorityQuote(s,q,key){
 const x=q?.aids?.[key], left=x?.at-s.t;
 if(q?.stage!=="finance"||x?.status!=="pending"||x.priority||!(left>=48))return null;
 const at=s.t+Math.max(24,Math.ceil(left/2)), fee=clamp(Math.ceil(x.amount*.025),15,120);
 return {key,at,from:x.at,fee,affordable:s.cash>=fee};
}
function settleProjectAid(s,q){
 const place=zoneAt(s,q.z).name;
 for(const [key,x] of Object.entries(q.aids??{})){
  if(x.status!=="pending"||x.at>s.t)continue;
  const easy=s.difficulty==="easy", realistic=s.difficulty==="realistic", tech=key==="state"?.08:q.k===municipal(s,q.z).priority?.18:q.k==="gas"?-.07:0;
  const chance=clamp((easy?.67:realistic?.43:.56)+(x.bonus??tech)+(s.rep-70)*.002,.16,.91);
  const accepted=hash((x.priority?.from??x.at)+q.seq*307+q.z*17+({state:29,municipal:67,intercommunal:83,department:109,region:137}[key]??67))<chance;
  x.status=accepted?"approved":"refused";x.decided=s.t;
  x.reason=accepted?"Aide affectée au chantier ; pas de versement sur le compte courant.":"Le guichet n’a pas retenu ce dossier. Le reste à financer augmente d’autant.";
  if(accepted&&key==="municipal")(s.municipalCaseWindow??={})[q.z]={at:s.t,project:q.seq};
  add(s,PROJECT_AID_NAMES[key]+" · "+assetSpec(q).name+" à "+place+" : "+(accepted?x.amount+" k€ d’aide accordée.":"aide refusée."));
 }
}
const INTEGRITY_MANDATE={stake:680,payout:1550,hours:12,success:.44,control:.62};
const INTEGRITY_CYCLE=4*288;
const INTEGRITY_SIGNALS=[
 ["Variation inexpliquée","Un relevé de sous-traitance ne concorde pas avec le dernier communiqué public."],
 ["Pièce rectifiée","Une attestation commerciale a été remplacée après la clôture, sans note explicative."],
 ["Écart de déclaration","Le registre fait apparaître un écart entre deux déclarations de la même période."],
 ["Réclamation d’un fournisseur","Une réclamation est inscrite au registre mais les éléments publics sont incomplets."]
];
function integrityStore(s){return s.integrity??={player:[],reports:[],next:0};}
function integrityMandateQuote(s){
 const h=s.integrity, staff=staffGet(s,"market"), active=(h?.player??[]).some(x=>["pending","exposed","audit"].includes(x.status));
 const reason=s.shadow?.stage==="pending"||active||s.bankAudit?"Un dossier sensible est déjà ouvert.":(h?.next??0)>s.t?"Un nouveau mandat n’est pas encore disponible.":
  ["quit","sulk","rebel"].includes(staff.state)?"L’assistante n’accepte pas ce mandat actuellement.":s.cash<INTEGRITY_MANDATE.stake?"La trésorerie ne couvre pas la mise.":null;
 return {...INTEGRITY_MANDATE,ready:!reason,reason};
}
function integrityLeads(s){
 if(s.rule==="solo")return [];
 const cycle=Math.floor((s.t+96)/INTEGRITY_CYCLE),until=(cycle+1)*INTEGRITY_CYCLE-96, reports=s.integrity?.reports??[];
 const pending=reports.some(x=>x.state==="pending");
 return (s.rivals??[]).filter(r=>!r.acquired).map(r=>{
  const a=hash(cycle*59.3+r.i*21.41+17.6),key="sig-"+cycle+"-"+r.i,copy=INTEGRITY_SIGNALS[Math.floor(a*4)];
  const strength=.25+a*.57,fee=Math.ceil((22+strength*42)/5)*5;
  const reason=reports.some(x=>x.key===key)?"Ce signalement a déjà été traité.":pending?"Un signalement est en instruction.":s.cash<fee?"La trésorerie ne couvre pas les frais.":null;
  return {id:r.i,key,rival:r.name,title:copy[0],description:copy[1],strength,fee,canReport:!reason,reason,until,score:a};
 }).sort((a,b)=>b.score-a.score).slice(0,4).map(({score,...x})=>x);
}
function integrityView(s){
 const h=s.integrity??{};
 return {mandate:integrityMandateQuote(s),leads:integrityLeads(s),
  player:(h.player??[]).map(({at,name,status,result})=>({at,name,status,result})),
  reports:(h.reports??[]).map(({rival,at,state,summary})=>({rival,at,state,summary}))};
}
function integrityTick(n){
 const h=n.integrity;if(!h)return;
 for(const m of h.player){
  if(m.at>n.t)continue;
  if(m.status==="pending"){
   const success=m.roll<INTEGRITY_MANDATE.success;delete m.roll;
   if(!success){m.status="failed";m.result="Mandat échoué : mise perdue.";delete m.auditRoll;staffBlunder(n,"market",m.result);add(n,m.result);continue;}
   bankPost(n,INTEGRITY_MANDATE.payout,"Encaissement du mandat");add(n,"Mandat opaque : produit reçu. Il demeure susceptible d’être repris.");
   const ar=m.auditRoll;delete m.auditRoll;
   if(ar>=INTEGRITY_MANDATE.control){m.status="cleared";m.result="Aucune instruction ouverte à la clôture de ce mandat.";staffSet(n,"market",{state:"glam",detail:m.result});continue;}
   m.status="exposed";m.at=n.t+120+Math.floor(ar*150);
   const rivals=n.rivals.filter(r=>!r.acquired&&rivalDefs[r.i]?.scope==="local");
   m.witness=ar<.36&&rivals.length?rivals[Math.floor(hash(n.t*.17)*rivals.length)].name:null;
   m.result="Produit versé ; examen éventuel.";staffSet(n,"market",{state:"glam",detail:m.result});
  }else if(m.status==="exposed"&&!n.bankAudit){
   const sourceLabel=m.witness?"Signalement de "+m.witness:"Alerte du service conformité";
   n.bankAudit={i:Math.floor(hash(n.t*.43)*AUDIT_EVIDENCE.length),at:n.t+432,stage:"evidence",chosen:[],confirmed:true,clawback:INTEGRITY_MANDATE.payout,integrityId:m.id,sourceLabel};
   m.status="audit";m.at=n.bankAudit.at;m.result=sourceLabel+" · Deux pièces demandées.";
   add(n,m.result+" Consulte Banque → Conformité.");
  }
 }
 for(const t of h.reports){
  if(t.state!=="pending"||t.at>n.t)continue;
  const rival=n.rivals[t.id],hit=rival&&!rival.acquired&&t.roll<t.strength;delete t.roll;
  t.state=hit?"confirmed":"dismissed";
  if(hit){
   const penalty=Math.min(rival.cash,Math.round(550+rival.cap*4));
   rival.cash-=penalty;rivalPublicNote(rival,n.t,"conformité","Contrôle clos : sanction publique prononcée.");
   t.summary="Contrôle confirmé : "+penalty+" k€ de sanction contre "+rival.name+". Aucun versement à ton groupe.";
  }else{
   if(t.strength<.55&&rival&&!rival.acquired)n.rep=Math.max(0,n.rep-2);
   t.summary="Classement sans suite : les éléments n’établissent pas un manquement."+(t.strength<.55&&rival&&!rival.acquired?" Crédibilité du groupe : −2 points.":"");
  }
  add(n,"Chambre d’intégrité · "+t.summary);
 }
}
// Journal of the group's current account. Values use the engine's k€ unit.
const BANK_KEEP=400;
const BANK_FLOW_LABELS={mix7Heat:"Mix C4 · chaleur utile livrée",compute7HPC:"Calcul C4 · service HPC livré",compute7SLA:"Calcul C4 · pénalité SLA",forwardElectricitySettlement:"À terme électricité · règlement",forwardGasSettlement:"À terme gaz · règlement",ppaSales:"Fourniture PPA industriels",ppaPenalty:"Pénalités de non-livraison PPA",mining:"Exploitation minière et hangars",hostedAuto:"Pilotage des lots par les hébergeurs",compute:"Exploitation des baies GPU",supply:"Vente d’électricité aux clients",spot:"Vente d’électricité sur le marché",crypto:"Vente automatique de cryptos",fuel:"Énergie, combustible et imports",running:"Exploitation et entretien",interest:"Intérêts de la ligne de crédit",penalty:"Pénalités de fourniture",flex:"Effacement industriel",carbon:"Achats automatiques de quotas",hq:"Frais du siège",aux:"Frais des comptes auxiliaires"};
function bankLedger(s){return s.bankLedger??={start:s.t, opening:s.cash, clipped:false, rows:[]};}
function bankAppend(j,row){
 row.id=j.next=(j.next??0)+1;
 j.rows.push(row);
 if(j.rows.length>BANK_KEEP){
  const discarded=j.rows.shift();j.opening=discarded.balance;j.clipped=true;
 }
}
function bankNote(s,amount,label){
 if(!Number.isFinite(amount)||Math.abs(amount)<1e-10)return null;
 const j=s.bankLedger??={start:s.t,opening:s.cash-amount,clipped:false,rows:[]};
 const row={at:s.t,label,amount,balance:s.cash};
 bankAppend(j,row);return row;
}
function bankPost(s,amount,label){
 s.cash+=amount;
 return bankNote(s,amount,label);
}
function bankOperatingFlows(p){
 const k=p.dealSalesFactor;
 return {supply:p.sold*105/1000*k,...(p.ppa?.rows.length?{ppaSales:p.ppa.revenueCents/100000,ppaPenalty:-p.ppa.penaltyCents/100000}:{}),spot:p.spot*p.powerPrice*STEP/1000*k,crypto:p.miningFiat+p.fleetSales,
  fuel:-p.fuel,running:-(p.overhead-p.fleetHostedFees-p.fleetCosts),mining:-p.fleetCosts,hostedAuto:-p.fleetHostedFees,interest:-p.interest,penalty:-p.fine,flex:-p.flexCost,carbon:-p.carbonCost,hq:-p.hqFees,aux:-p.auxFees,compute:-(p.compute?.service??0)};
}
// Read side only: physical units and the exact cash terms used by bankRun are displayed separately.
function energyCashTrace(s,p){
 const electric=mw=>({power:mw,energy:mw*STEP});
 const eur=k=>k*1000;
 const physical={gas:0,oil:0,h2:0}, stock={gas:0,oil:0,h2:0};
 const keys={depot:"gas",oilDepot:"oil",h2Depot:"h2"};
 for(const d of s.fuelInfrastructure??[]){
  if(!Object.hasOwn(keys,d.key))continue;
  const k=keys[d.key];stock[k]+=d.stock??0;
  physical[k]+=k==="h2"?(p.physicalFuelAdd?.[d.id]??0):(p.physicalFuelUse?.[d.id]??0);
 }
 const chiaMW=(p.chia?.kw??0)/1000;
 const loads={
  mining:electric(p.mineMW+chiaMW+p.fleetRemote+p.fleetIsolated),
  miningGrid:electric(p.mineMW+chiaMW-(p.chia?.privateMW??0)),miningDedicated:electric(p.chia?.privateMW??0),miningChia:electric(chiaMW),miningHosted:electric(p.fleetRemote),miningIsolated:electric(p.fleetIsolated),
  ppa:electric(p.ppa?.deliveredMW??0),gpu:electric(p.compute?.mw??0),hydrogen:electric(p.h2MW+(p.h2AdvancedChargeMW??0)),
  batteryCharge:electric(p.charged),batteryDischarge:electric(p.discharged)};
 const spotMining=p.mineImport??0,spotGpu=p.compute?.buy??0,spotH2=(p.h2Import??0)+(p.h2AdvancedImportMW??0),spotBattery=p.chargeImports??0;
 // Chia is a subdivision of spot imports already paid by bankRun, not an extra debit.
 const spotChia=p.chia?.buy??0;
 const spotOther=p.imported-p.fixedMW-spotMining-spotGpu-spotH2-spotBattery-spotChia;
 const cashMap=bankOperatingFlows(p), byFuel=p.fuelBreakdown;
 const reconciled=eur(Object.values(cashMap).reduce((a,b)=>a+b,0));
 const fuelReconciled=eur(Object.values(byFuel).reduce((a,b)=>a+b,0));
 const returned=Object.fromEntries(Object.entries(byFuel).map(([k,v])=>[k,eur(v)]));
 return {at:s.t,stepMinutes:STEP*60,loads,priceImpact:p.priceImpact,spotUsage:{
   mining:electric(spotMining),miningChia:{...electric(spotChia),amountEUR:spotChia*STEP*p.importPrice},
   gpu:electric(spotGpu),hydrogen:electric(spotH2),
   battery:electric(spotBattery),other:electric(Math.abs(spotOther)<1e-8?0:spotOther)
  },
  electricity:{generation:electric(p.output),served:electric(p.served),importSpot:{...electric(p.imported-p.fixedMW),rate:p.importPrice},
   importFixed:{...electric(p.fixedMW),rate:s.hedge?.rate??null},export:{...electric(p.spot),rate:p.powerPrice},deficit:electric(p.shortage),lineLoss:electric(p.lineLossPowerMW??0)},
  stocks:{gas:{global:s.fuels.gas,depots:stock.gas,usedGlobal:p.gasReserveUse+p.fleetGas,usedDepots:physical.gas,price:p.prices.gas},
   oil:{global:s.fuels.oil,depots:stock.oil,usedGlobal:p.oilReserveUse+p.fleetOil,usedDepots:physical.oil,price:p.prices.oil},
   h2:{global:s.fuels.h2,depots:stock.h2,produced:p.h2Made,injected:physical.h2,price:p.prices.h2}},
  co2:{emitted:p.direct,bought:s.carbon?.auto===false?0:p.carbonGap,marketPrice:p.prices.co2},
  waitingSales:(s.fuelDispatches??[]).map(d=>({kind:d.key,quantity:d.amount,at:d.at,cash:eur(d.proceeds)})),
  cash:{expected:eur(p.net),reconciled,delta:eur(p.net)-reconciled,
   lines:Object.entries(cashMap).map(([key,v])=>({key,label:BANK_FLOW_LABELS[key],amount:eur(v)})),
   fuel:returned,fuelExpected:eur(p.fuel),fuelReconciled,fuelDelta:eur(p.fuel)-fuelReconciled,
   cryptoValueApart:p.fleetRows.reduce((a,l)=>a+(Number.isFinite(l.valuePerHour)?l.valuePerHour*STEP:0),0)}};
}
function bankRun(s,p,forwardFlows={}){
 const j=bankLedger(s), last=j.rows.at(-1), hour=Math.floor(s.t/12);
 const flows={...bankOperatingFlows(p),...forwardFlows};
 const movement=p.net+Object.values(forwardFlows).reduce((a,x)=>a+x,0);
 s.cash+=movement;
 if(!Object.values(flows).some(x=>Math.abs(x)>1e-10))return;
 const same=last?.flows&&last.hour===hour;
 const row=same?last:{at:s.t,hour,label:"Flux d’exploitation",amount:0,balance:s.cash,income:0,expense:0,flows:{}};
 for(const [key,value] of Object.entries(flows))if(Math.abs(value)>1e-10){
  row.flows[key]=(row.flows[key]??0)+value;
  if(value>0)row.income+=value;else row.expense-=value;
 }
 row.amount+=movement;row.at=s.t;row.balance=s.cash;
 if(!same)bankAppend(j,row);
}
// Only establishments operated by the group can employ staff. Hosting abroad is not establishment ownership.
function hrTaxSites(s){
 const country={France:"FR",Espagne:"ES",Allemagne:"DE",Belgique:"BE",Suisse:"CH"}[regionBook[s.hq]?.country], places=[];
 if(country)places.push({id:"hq:"+s.hq,country,label:regionBook[s.hq].name+" · siège"});
 if(madridOperational(s)&&s.hq!=="madrid")places.push({id:"es:henares",country:"ES",label:madridPlace(s,"main")+" · site détenu"});
 if(madridOperational(s)&&madridSiteCapacity(s,"relief")>0)places.push({id:"es:guadarrama",country:"ES",label:"Guadarrama · site détenu"});
 return places;
}
function hrTaxAuditQuote(s,site){
 const period=Math.floor(s.t/HR_TAX.month), net=Math.round(consultingPrice(s,"bank")*100000),
  vat=HR_TAX.vatFor(site.country,net), seq=s.consulting?.next??1;
 return {site:site.id,country:site.country,net,vat,total:net+vat,seq,ref:["taxaudit",site.id,period,net,vat,seq].join(":")};
}
function hrTaxView(s){
 if(typeof HR_TAX==="undefined")return null;
 const own=hrTaxSites(s), ledger=s.hrTax??HR_TAX.create(), list=HR_TAX.overview(ledger,s.t),
  quotes={...ledger,sites:ledger.sites.slice()};
 for(const site of own)HR_TAX.establish(quotes,site.id,site.country,s.t);
 return {...list,sites:quotes.sites.map(q=>{
  const site=own.find(x=>x.id===q.id), regime=HR_TAX.countries[q.country], established=list.sites.find(x=>x.id===q.id);
  return {...q,label:site?.label??q.id,countryLabel:regime.label,vatPercent:regime.vatBp/100,employerPercent:regime.employerBp/100,
   payrollLag:regime.payrollLag,vatLag:regime.vatLag,headcount:established?.headcount??0,payroll:established?.payroll??0,
   vat:established?.vat??{collected:0,deductible:0,balance:0,count:0}, audit:site?hrTaxAuditQuote(s,site):null,
   vatPast:[...new Set(ledger.invoices.filter(x=>x.site===q.id&&x.period<list.period).map(x=>x.period))].sort((a,b)=>a-b).map(period=>({
    ...HR_TAX.vatStatement(ledger,q.id,period),declaration:ledger.liabilities.find(x=>x.ref==="vat:"+q.id+":"+period)??null
   })),
   recruit:site&&list.headcount<24?Object.entries(HR_TAX.roles).map(([role,label])=>({...HR_TAX.quoteHire(quotes,q.id,role,s.t),label})):[]};
 })};
}
function hrTaxTick(s){
 if(!s.hrTax||s.t%HR_TAX.day)return;
 HR_TAX.accruePayroll(s.hrTax,s.t);
 const cash=Math.floor(s.cash*100000+1e-6);
 for(const x of HR_TAX.settle(s.hrTax,s.t,cash).movements)bankPost(s,x.amount/100000,x.label);
}
const MINE_POWER_MONTH=30*288, MINE_POWER_AUTO_SPOT_MAX=75;
const minePowerAuthority={commune:{label:"Commune",max:1000,rate:18},region:{label:"Région",max:20000,rate:24}};
const minePowerLabel=(s,q)=>"Capacité minage · "+minePowerAuthority[q.authority].label+" · "+zoneAt(s,q.z).name;
function minePowerLimits(s,z){
 if(!Number.isSafeInteger(z)||z<0||!s.owned.includes(z)||!s.linked.includes(z))return null;
 return Object.fromEntries(Object.entries(minePowerAuthority).map(([id,x])=>[id,{label:x.label,rate:x.rate,
  maxKW:Math.max(0,Math.min(x.max,Math.floor((z===0?s.exchange:Math.min(s.exchange,lineCapacity(s,z)))*1000)))}]));
}
function minePowerPriority(p,z){
 const local=p.sectorTransport?.[z]?.deficitPowerMW;
 return {priorityShortageMW:p.shortage,sectorPriorityShortageMW:Number.isFinite(local)?Math.max(0,local):null};
}
function minePowerQuote(s,{z,authority,mode,kw}={},projection=null){
 const offer=minePowerLimits(s,z)?.[authority];
 if(!Object.hasOwn(minePowerAuthority,authority)||!offer||!["manual","auto"].includes(mode)||!Number.isSafeInteger(kw)||kw<1||kw>offer.maxKW)return null;
 const monthlyCents=kw*offer.rate*(mode==="auto"?130:100);
 return {z,authority,mode,kw,spotCeiling:mode==="auto"?MINE_POWER_AUTO_SPOT_MAX:null,monthly:monthlyCents/100000,monthlyCents,token:["mp",s.mining.powerSeries??0,z,authority,mode,kw,monthlyCents].join(":"),due:s.t+MINE_POWER_MONTH,...(projection?minePowerPriority(projection,z):{})};
}
function minePowerDesk(s,p){
 return s.owned.map(z=>({z,label:zoneAt(s,z).name,limits:minePowerLimits(s,z),contract:s.mining.powerContracts?.[z]??null,
  ...minePowerPriority(p,z),importedKW:1000*p.fleetRows.filter(r=>r.grid&&r.site===z).reduce((a,r)=>a+r.bought,0)+(p.chia.rows??[]).filter(r=>r.site===z).reduce((a,r)=>a+r.boughtKW,0),suppliedKW:1000*p.fleetRows.filter(r=>r.grid&&r.site===z).reduce((a,r)=>a+r.mw,0)+(p.chia.rows??[]).filter(r=>r.site===z).reduce((a,r)=>a+r.kw,0)}));
}
function minePowerTick(s){
 for(const q of Object.values(s.mining.powerContracts??{})){
  if(!q.active||q.due>s.t)continue;
  if(!s.linked.includes(q.z)||s.cash+1e-8<q.monthly){
   q.active=false;q.suspendedAt=s.t; add(s,minePowerLabel(s,q)+" : abonnement suspendu (paiement ou raccordement indisponible).");
  }else {bankPost(s,-q.monthly,minePowerLabel(s,q));q.due=s.t+MINE_POWER_MONTH;}
 }
}
function cashRunway(s,p,includeAgenda=false){
 const day=288, t=s.t, cap=t+30*day, currentHour=Math.floor(t/12), seen=new Map();
 const book=s.bankLedger;
 const earliest=Math.max(book?.start??t,book?.clipped?book.rows[0]?.at??t:0,t-7*day);
 for(const r of book?.rows??[]){
  if(!r.flows||r.hour*12<earliest||r.hour>=currentHour)continue;
  seen.set(r.hour,(seen.get(r.hour)??0)+r.amount);
 }
 const history=seen.size>=12;
 const daily=history?[...seen.values()].reduce((n,v)=>n+v,0)/seen.size*24:p.net*day;
 const stressDaily=daily>=0?daily*.75:daily*1.25;
 const events=[],projects=[];
 const reserved=(s.projects??[]).filter(x=>!["done","refused","cancelled"].includes(x.stage)).reduce((sum,x)=>sum+(x.funded??0),0);
 const event=(part,at,label,amount,details={})=>{
  if(Number.isFinite(at)&&at<=cap&&Number.isFinite(amount)&&Math.abs(amount)>1e-8)events.push({part,at:Math.max(t,at),originalAt:at,label,amount,...details});
 };
 for(const q of Object.values(s.mining.powerContracts??{}))if(q.active)event("minePower",q.due,minePowerLabel(s,q),q.monthly,{id:q.z});
 for(const l of s.termLoans??[])for(const next of termSchedule(l,cap)){
  event("loan",next.at,"Prêt #"+l.id+" · "+(l.lenderName??"Établissement prêteur"),next.total,{id:l.id,principal:next.principal,interest:next.interest});
 }
 if(s.nuclearProgram?.stage==="construction")for(const line of s.nuclearProgram.plan??[]){
  if(line.paidAt===null)event("nuclear",line.at,"VD-N24 · "+line.label,line.cost-line.aid);
 }
 const bridge=s.insolvency;
 if(bridge?.bridgeLeftK>0)event("loan",bridge.bridgeDue,"Avance publique · échéance",Math.min(bridge.bridgeLeftK,bridge.bridgeInstK),{id:"public-advance",principal:Math.min(bridge.bridgeLeftK,bridge.bridgeInstK)});
 if(s.hqBill)event("hq",s.hqBill.due,"Solde différé du siège",s.hqBill.total,{id:"bill",fee:s.hqBill.fee});
 if(s.rescue?.kind==="secured"&&!s.rescue.paid){
  const q=s.rescue, principal=q.amount/1000, interest=principal*Math.round(q.annualBps*q.termDays/365)/10000;
  event("loan",q.due,"Prêt de sauvetage garanti",principal+interest,{id:"rescue",principal,interest});
 }
 for(const [i,sale] of (s.fuelDispatches??[]).entries()){
  const exact=!!sale.ref&&Number.isSafeInteger(sale.depotId)&&Number.isSafeInteger(sale.z)&&sale.depotKey===fuelDepotKey[sale.key];
  event("sale",sale.at,"Vente à encaisser · "+({gas:"Gaz naturel",oil:"Fioul",h2:"Hydrogène"}[sale.key]??"Combustible"),-sale.proceeds,
   {id:exact?sale.ref:"legacy-sale-"+i, ...(exact?{fuelAgenda:true}:{})});
 }
 for(const {a,at,q} of inspectionAgenda(s,t+1))event("check",at,"Contrôle · "+assetSpec(a).name,q.fee,{id:a.id});
 for(const q of s.projects??[]){
  if(!["finance","blocked"].includes(q.stage))continue;
  const needed=Math.max(0,projectCost(q)-(q.deposit??0)-(q.funded??0)-approvedProjectAid(q));
  const pendingAid=Object.values(q.aids??{}).some(a=>a.status==="pending");
  const due=q.stage==="finance"&&Number.isFinite(q.at)&&q.at>0?Math.max(t,q.at):null;
  if(needed>0)projects.push({seq:q.seq,name:assetSpec(q).name,remaining:needed,due,pendingAid,
   automatic:q.stage==="finance"&&q.financeChoice!=="credit"&&!pendingAid&&due!==null});
 }
 // Rejouer les engagements connus sans simuler la météo, les crédits ni les aides en instruction.
 if(s.hrTax){
  const future={...s.hrTax,liabilities:s.hrTax.liabilities.slice()};
  HR_TAX.accruePayroll(future,cap);
  for(const entry of future.liabilities)if(entry.settledAt===null)event(entry.kind,entry.due,entry.label,-entry.amount/100000,{id:entry.ref});
 }
 const order={sale:0,loan:1,reserve:2,hq:3,minePower:3,check:4,nuclear:4,salary:5,contribution:6,vat:7};
 const chronological=(a,b)=>a.at-b.at||order[a.part]-order[b.part];
 events.sort(chronological);
 const conditional=events.concat(projects.filter(q=>q.automatic&&q.due<=cap).map(q=>({part:"reserve",at:q.due,id:q.seq,amount:q.remaining,label:"Réservation · "+q.name}))).sort(chronological);
 const horizon=(days,includeProjects=false,writeBalances=false)=>{
  const end=t+days*day; let charges=0,receivables=0,principal=0,interest=0,reserved=0,low=s.cash,lowAt=t,lowCause=null,firstRisk=s.cash<0?t:null,last=t,countReserved=0,countSkipped=0;
  const balance=(at,rate=stressDaily)=>s.cash+rate*(at-t)/day-charges+receivables-reserved;
  function check(at,cause=null){
   const cash=balance(at);
   if(cash< -1e-8&&firstRisk==null){
    const previous=balance(last);
    firstRisk=stressDaily<0&&at>last&&previous>=0?Math.min(at,last+Math.floor(previous/(-stressDaily/day)+1e-8)+1):at;
   }
   if(cash<low-1e-8){low=cash;lowAt=at;lowCause=cause?{part:cause.part,id:cause.id,label:cause.label,amount:cause.amount}:null;}
   last=at;
  }
  for(const e of includeProjects?conditional:events){
   if(e.at>end)break;
   check(e.at);
   if(e.part==="reserve"){
    if(balance(e.at)+1e-8<e.amount){countSkipped++;continue;}
    reserved+=e.amount;countReserved++;
   }else if(e.amount<0)receivables-=e.amount;else charges+=e.amount;
   principal+=e.principal??0;interest+=e.interest??0;
   check(e.at,e);
   if(writeBalances)e.after=balance(e.at);
  }
  check(end);
  return {days,charges,receivables,principal,interest,stress:balance(end),low,lowAt,lowCause,firstRisk,
   ...(includeProjects?{reserved,countReserved,countSkipped}:{base:balance(end,daily)})};
 };
 const horizons=[7,30].map(days=>({...horizon(days,false,days===30),withProjects:horizon(days,true)}));
 return {asOf:t,reserved,daily,stressDaily,hours:history?seen.size:0,basis:history?"ledger":"instant",horizons,count:events.length,events:events.slice(0,includeAgenda?160:18),nextCharge:events.find(e=>e.amount>0)??null,
  projectTotal:projects.reduce((n,q)=>n+q.remaining,0),projects:projects.sort((a,b)=>(a.due??Infinity)-(b.due??Infinity)||a.seq-b.seq).slice(0,6)};
}
// A completed order records the charge, not the physical delivery or sale proceeds.
function gasOrderFulfillment(s,q){
 if(q?.status!=="completed"||!["gas-market","gas-stock","gas-sale"].includes(q.family))return {};
 const key=fuelDepotKey[q.fuel], exact=(r,op)=>r.ref===q.id&&r.op===op&&r.key===key&&r.id===q.assetId&&
  r.z===q.z&&r.value===q.quantity&&Number.isSafeInteger(r.at)&&Number.isSafeInteger(q.at)&&r.at>=q.at;
 const result=(state,fields={})=>({fulfillment:{state,...fields}});
 if(q.family==="gas-sale"){
  const paid=(s.bankLedger?.rows??[]).find(r=>r.ref===q.id&&r.amount>0&&Number.isSafeInteger(r.at)&&
   Number.isSafeInteger(q.at)&&r.at>=q.at&&toMoneyCents(r.amount)===q.proceedsCents);
  if(paid)return result("settled",{at:paid.at,amountCents:q.proceedsCents});
  const pending=(s.fuelDispatches??[]).some(r=>r.ref===q.id&&r.depotId===q.assetId&&r.depotKey===key&&
   r.z===q.z&&r.key===q.fuel&&r.amount===q.quantity&&r.at===q.at&&toMoneyCents(r.proceeds)===q.proceedsCents);
  return result(pending?"pending":"unknown");
 }
 const received=(s.fuelAgendaDone??[]).find(r=>exact(r,"delivery"));
 if(received)return result("received",{at:received.at});
 const pending=(s.fuelInfrastructure??[]).find(r=>r.key===key&&r.id===q.assetId&&r.z===q.z)?.incoming?.some(r=>
  r.ref===q.id&&r.at===q.at&&r.amount===q.quantity);
 return result(pending?"pending":"unknown");
}
function bankAccountView(s){
 const j=s.bankLedger??{start:s.t,opening:s.cash,rows:[],clipped:false};
 const sales=new Map((s.gasMarketOrders??[]).filter(d=>d.family==="gas-sale"&&d.status==="completed").map(d=>[d.id,d]));
 const settled=new Map(j.rows.filter(r=>r.amount>0&&sales.has(r.ref)&&toMoneyCents(r.amount)===sales.get(r.ref).proceedsCents).map(r=>[r.ref,r.at]));
 const pending=new Set((s.fuelDispatches??[]).map(d=>d.ref));
 const network=new Map((s.lineOrders??[]).filter(d=>d.status==="completed"&&["cable","line","turnkey"].includes(d.family)).map(d=>[d.id,d]));
 const supplies=new Map((s.supplyOrders??[]).filter(d=>d.family==="supply"&&d.status==="completed").map(d=>[d.id,d]));
 const deliveries=new Map((s.gasMarketOrders??[]).filter(d=>d.status==="completed"&&["gas-market","gas-stock"].includes(d.family)).map(d=>[d.id,d]));
 const leases=new Map((s.gasMarketOrders??[]).filter(d=>d.status==="completed"&&["gas-renew","gas-extend"].includes(d.family)).map(d=>[d.id,d]));
 const hardware=new Map((s.hardwareOrders??[]).filter(d=>d.status==="completed"&&["asic","gpu","chia"].includes(d.family)).map(d=>[d.id,d]));
 const hedges=new Map((s.hedgeOrders??[]).filter(d=>d.status==="completed"&&d.family==="hedge").map(d=>[d.id,d]));
 const gpuContracts=new Map((s.gpuOrders??[]).filter(d=>d.status==="signed"&&gpuSettlementMatch(d,d.settlement)).map(d=>[d.id,d]));
 const rows=j.rows.slice().reverse().map(r=>{
  if(r.amount!==0&&gpuContractRef(r.ref)){
   const d=gpuContracts.get(r.ref), kind=r.amount>0?"paid":"penalty",cents=toMoneyCents(Math.abs(r.amount));
   if(d&&d.settlement.status===kind&&d.settlement.at===r.at&&cents!==null&&cents>0&&cents===d.settlement.cents)
    return {...r,gpuReceiptRef:d.id,gpuReceiptKind:kind,gpuReceiptClient:d.client,gpuReceiptRack:d.rack,
     gpuReceiptJob:d.contract,gpuReceiptCents:cents};
  }
  if(r.amount<0&&typeof r.ref==="string"&&/^hg-[0-9a-f]{32}$/.test(r.ref)){
   const d=hedges.get(r.ref),cents=toMoneyCents(-r.amount);
   if(d&&Number.isSafeInteger(d.chargedAt)&&r.at===d.chargedAt&&Number.isSafeInteger(d.at)&&d.at>d.chargedAt&&
      cents!==null&&cents>0&&cents===toMoneyCents(d.cost))return {...r,hedgeReceiptRef:d.id,hedgeReceiptCents:cents,hedgeReceiptEnd:d.at};
  }
  if(r.amount<0&&typeof r.ref==="string"&&/^hw-[0-9a-f]{32}$/.test(r.ref)){
   const d=hardware.get(r.ref), cents=toMoneyCents(-r.amount);
   if(d&&Number.isSafeInteger(d.chargedAt)&&r.at===d.chargedAt&&cents!==null&&cents>0&&cents===toMoneyCents(d.cost)&&
      (d.family==="chia"?d.assetId==null:Number.isSafeInteger(d.assetId)&&d.assetId>0))
    return {...r,hardwareReceiptRef:d.id,hardwareReceiptFamily:d.family,hardwareReceiptAssetId:d.assetId??null,
     hardwareReceiptName:d.model,hardwareReceiptCents:cents};
  }
  if(r.amount<0&&typeof r.ref==="string"&&/^gm-[0-9a-f]{32}$/.test(r.ref)){
   const d=deliveries.get(r.ref);
   if(d&&Number.isSafeInteger(d.chargedAt)&&r.at===d.chargedAt&&Number.isSafeInteger(d.totalCents)&&d.totalCents>0&&toMoneyCents(-r.amount)===d.totalCents){
    const key=fuelDepotKey[d.fuel];
    const received=(s.fuelAgendaDone??[]).find(x=>x.ref===d.id&&x.op==="delivery"&&x.key===key&&x.id===d.assetId&&x.z===d.z&&x.value===d.quantity&&Number.isSafeInteger(x.at)&&x.at>=d.at);
    const pending=(s.fuelInfrastructure??[]).find(x=>x.key===key&&x.id===d.assetId&&x.z===d.z)?.incoming?.some(x=>x.ref===d.id&&x.at===d.at&&x.amount===d.quantity);
    return {...r,deliveryReceiptRef:d.id,deliveryReceiptFamily:d.family,deliveryReceiptAssetId:d.assetId,deliveryReceiptZone:d.z,
     deliveryReceiptName:d.model,deliveryReceiptFuel:d.fuel,deliveryReceiptUnit:d.unit,deliveryReceiptCents:d.totalCents,
     deliveryReceiptState:received?"received":pending?"pending":"unknown",deliveryReceiptAt:received?.at??null};
   }
  }
  if(r.amount<0&&typeof r.ref==="string"&&/^gm-[0-9a-f]{32}$/.test(r.ref)){
   const d=leases.get(r.ref);
   if(d&&Number.isSafeInteger(d.chargedAt)&&r.at===d.chargedAt&&Number.isSafeInteger(d.totalCents)&&d.totalCents>0&&toMoneyCents(-r.amount)===d.totalCents){
    const extension=d.family==="gas-extend", key=d.unit==="MW électriques"?"group":"depot";
    const delivered=extension&&(s.fuelAgendaDone??[]).find(x=>x.ref===d.id&&x.op==="extension"&&x.key===key&&x.id===d.assetId&&x.z===d.z&&x.value===d.target&&Number.isSafeInteger(x.at)&&x.at>=d.at);
    const active=extension&&(s.fuelInfrastructure??[]).find(x=>x.key===key&&x.id===d.assetId&&x.z===d.z)?.extension;
    const pending=active?.ref===d.id&&active?.until===d.at&&active?.target===d.target&&active?.tier===d.tier;
    return {...r,leaseReceiptRef:d.id,leaseReceiptFamily:d.family,leaseReceiptAssetId:d.assetId,leaseReceiptZone:d.z,
     leaseReceiptName:d.model,leaseReceiptUnit:d.unit,leaseReceiptCents:d.totalCents,
     leaseReceiptState:!extension?"renewed":delivered?"completed":pending?"pending":"unknown",leaseReceiptAt:delivered?.at??null};
   }
  }
  const supply=supplies.get(r.ref), payment=supplyPaymentCents(r,supply);
  if(payment!==null)return {...r,supplyReceiptRef:supply.id,supplyReceiptName:supply.model,supplyReceiptCents:payment};
  if(r.amount<0&&typeof r.ref==="string"&&/^ln-[0-9a-f]{32}$/.test(r.ref)){
   const d=network.get(r.ref), cents=toMoneyCents(-r.amount);
   if(!d||cents===null||cents!==toMoneyCents(d.cost)||!Number.isInteger(d.z)||
      (d.family==="line"?d.assetId!==d.z:!Number.isSafeInteger(d.assetId)||d.assetId<1))return r;
   return {...r,lineReceiptRef:d.id,lineReceiptFamily:d.family,lineReceiptModel:d.model,lineReceiptSector:d.family==="line"?d.model:d.supply,
    lineReceiptZone:d.z,lineReceiptAssetId:d.family==="line"?null:d.assetId};
  }
  if(typeof r.ref!=="string"||!/^gm-[0-9a-f]{32}$/.test(r.ref)||r.amount===0)return r;
  const receipt=sales.get(r.ref), debit=r.amount<0;
  if(!receipt||(debit?receipt.freightCents:receipt.proceedsCents)!==toMoneyCents(Math.abs(r.amount)))return r;
  return {...r,receiptRef:receipt.id,receiptDepot:receipt.model,receiptAssetId:receipt.assetId,
   receiptSettlementAt:settled.get(receipt.id)??null,receiptInTransit:pending.has(receipt.id)};
 });

 return {since:j.start,opening:j.opening,clipped:j.clipped,labels:BANK_FLOW_LABELS,rows};
}
const hqOwned=h=>h&&["leasehold","freehold","build"].includes(h.key);
const hqHeldRent=s=>(s.hqHeld??[]).reduce((n,h)=>n+hqQuote(s.hq,h.key).rent,0);
function hqRecurring(s){
 const h=s.hqPlace;
 return hqHeldRent(s)+(h?(hqQuote(s.hq,h.key)?.rent??0)+(h.stage!=="active"&&h.key!=="domiciliation"?8:0):0);
}
function hqPropertyValues(s){
 return [s.hqPlace,s.hqPending,...(s.hqHeld??[])].filter(hqOwned).reduce((value,h)=>{
  const q=hqQuote(s.hq,h.key), work=h.key==="build"&&["work","ready","active"].includes(h.stage);
  return value+(q.fee+(work?q.work:0))*.76;
 },0);
}
function hqDeferred(s,q){
 const deposit=Math.ceil(q.fee*.25), principal=q.fee-deposit;
 const fee=round(principal*.02), total=round(principal+fee);
 return {deposit,principal,fee,total,due:s.t+TERM_MONTH,allowed:principal>0&&!s.hqBill&&s.cash>=deposit,
  reason:s.hqBill?"Règle d’abord le solde immobilier déjà différé.":s.cash<deposit?"Trésorerie insuffisante pour l’acompte.":""};
}
function hqPayBill(s){
 const b=s.hqBill;
 if(!b||s.cash+1e-8<b.total)return false;
 bankPost(s,-b.total,"Siège social · règlement du solde différé");delete s.hqBill;return true;
}
function hqPropertyOptions(s){
 if(!s.hq)return [];
 const h=s.hqPlace, pending=!!(s.hqPending||h&&h.stage!=="active");
 return Object.keys(HQ_OPTIONS).map(k=>{
  const q=hqQuote(s.hq,k), active=h?.key===k&&h.stage==="active";
  return {...q,active,canCommit:!pending&&!active&&s.cash>=q.fee,deferred:hqDeferred(s,q),
   worksDelay:k==="build"?576+12*localLand(s.hq,0).delay:0};
 });
}
function rescueFacts(s,p=preview(s),runway=cashRunway(s,p)){
 const eur=x=>Math.round((Number.isFinite(x)?x:0)*1000);
 const seven=runway.horizons[0],thirty=runway.horizons[1],daily=eur(runway.daily);
 const operatingBuffer=Math.max(100000,eur(Math.max(0,-runway.stressDaily)*7+seven.charges));
 const termOverdue=(s.termLoans??[]).filter(l=>l.balance>0&&l.lateSince!=null).reduce((v,l)=>v+Math.min(l.balance,l.payment),0);
 const lenderOverdue=s.rescue?.kind==="secured"&&s.rescue.arrears===true?s.rescue.amount:0;
 const bridgeOverdue=s.insolvency?.bridgeArrears===true?Math.min(s.insolvency.bridgeLeftK,s.insolvency.bridgeInstK):0;
 const overdue=eur(termOverdue+(s.hqBill?.overdue?s.hqBill.total:0)+bridgeOverdue)+lenderOverdue;
 const lien=s.plants.filter(x=>!x.statePilot&&x.readyAt<=s.t&&x.on&&x.wear<80&&x.k!=="battery")
  .map(x=>({id:x.id,value:eur(plantDisposal(x).resale)})).sort((a,b)=>b.value-a.value||a.id-b.id)[0]??null;
 return {tick:s.t,cash:eur(s.cash),low7:eur(seven.low),low30:eur(thirty.low),daily,operatingBuffer,overdue,
  uncovered:Math.max(overdue,0,-eur(seven.low)),
  confirmedFunding:0, // Only cash already posted is credited; applications and draft offers are not money.
  value:Math.max(0,eur(groupValue(s))),critical:s.supplyHome===true||!!s.nuclearProgram?.asset,
  active:!!s.rescue,phase:s.insolvency?.phase??"normal",lien};
}
// In the fictional takeover, the Treasury pays participating lenders and
// waives those claims. Only a disclosed equity contribution enters cash.
function stateTakeoverOffers(s){
 const d=s.insolvency;
 const legacy=d?.stateControl!==true&&["supervision","released"].includes(d?.phase)&&Number.isFinite(d?.bridgeK);
 if(!d||d.phase!=="hearing"&&!legacy)return [];
 const euro=x=>Math.max(0,Math.floor((x??0)*1000+1e-7));
 const advance=legacy?euro(d.bridgeLeftK):0;
 const unsecured=[{id:0,balance:euro(legacyDebt(s))},
  ...(s.termLoans??[]).filter(l=>!l.collateral&&l.balance>0).map(l=>({id:l.id,balance:euro(l.balance)}))];
 const previous=capitalInitial(s), holding=previous?capitalHolding(previous):null;
 const legacyPrivateBps=holding?.privateBps??0;
 const previousStateBps=holding?.stateBps??0;
 const debtEUR=euro(s.debt), priorCash=Math.round(s.cash*1000), buffer=d.continuityEUR??0;
 const fingerprint=unsecured.map(x=>x.id+"-"+x.balance).join(".");
 const levels=[
  ["pacte","Pacte public minoritaire",2500,3400,"veto",0],
  ["tutelle","Tutelle stratégique",5000,4900,"direction",1],
  ["reprise","Reprise majoritaire",7000,6500,"administration",2],
 ];
 return levels.map(([mode,label,waiverBps,targetShare,governance,buffers])=>{
  const shareBps=Math.max(targetShare,previousStateBps);
  const privateBps=Math.floor(legacyPrivateBps*(10000-shareBps)/10000);
  const founderBps=10000-shareBps-privateBps;
  const writeoff=unsecured.map(x=>({id:x.id,amount:Math.floor(x.balance*waiverBps/10000)})).filter(x=>x.amount>0);
  const waivedEUR=writeoff.reduce((total,x)=>total+x.amount,0)+advance;
  const cashEUR=legacy?0:Math.max(0,buffers*buffer-priorCash);
  const key=["etat",mode,d.openedAt,priorCash,debtEUR,advance,waivedEUR,cashEUR,shareBps,privateBps,fingerprint].join(":");
  return {key,mode,label,governance,waiverBps,legacy,shareBps,privateBps,founderBps,debtEUR,waivedEUR,
   remainingEUR:Math.max(0,debtEUR-waivedEUR),cashEUR,advance,writeoff};
 });
}
function rescueFollowup(s,facts){
 const d=s.rescue;
 if(!d)return null;
 const label={public:"Apport public souscrit",equity:"Apport privé souscrit",secured:"Prêt garanti de sauvetage versé"}[d.kind];
 const booked=label?(s.bankLedger?.rows??[]).find(r=>r.at===d.at&&r.amount>0&&r.label?.startsWith(label)):null;
 const before=Number.isFinite(d.cashBeforeK)?d.cashBeforeK:booked?booked.balance-booked.amount:null;
 const after=Number.isFinite(d.cashAfterK)?d.cashAfterK:booked?.balance??null;
 const reviewAt=Number.isSafeInteger(d.at)?d.at+7*288:null;
 const protectedCash=d.buffer??facts.operatingBuffer;
 const gap=Math.max(0,protectedCash-facts.low7);
 return {cashBeforeK:before,cashAfterK:after,cashNowK:s.cash,debtChangeK:d.kind==="secured"?d.amount/1000:0,
  debtNowK:s.debt,lowestNext7K:facts.low7/1000,bufferK:protectedCash/1000,gapK:gap/1000,
  bookRow:booked?.id??null,reviewAt,review:d.followupReview??null,preferenceAt:d.nextPreference??null,maturityAt:d.due??null,
  governance:s.insolvency?.stateControl?s.insolvency.governance:d.kind==="public"?"veto":"owner"};
}
function rescueRequestView(s,f){
 const phase=s.insolvency?.phase;
 const reason=!s.hq?"L’entreprise n’est pas encore établie.":
  phase==="hearing"?"Une audience existe déjà.":phase==="supervision"?"L’entreprise est déjà sous tutelle.":
  f.cash>-100000&&f.overdue<=0?"Réservé à un découvert d’au moins 100 k€ ou à une échéance réellement impayée.":
  f.low7>=0&&f.overdue<=0?"Les liquidités prévues à sept jours couvrent les engagements.":"";
 return {allowed:!reason,reason};
}
function capitalRecoveryView(s){return capitalDeal(s,rescueFacts(s));}
function publicRestructuring(s,p,runway){
 if(typeof VD_RESCUE==="undefined")return null;
 const facts=rescueFacts(s,p,runway), d=s.insolvency;
 return {phase:facts.phase,request:rescueRequestView(s,facts),offers:VD_RESCUE.offers(facts),signed:s.rescue??null,record:d??null,takeovers:stateTakeoverOffers(s),
  recovery:capitalDeal(s,facts),followup:rescueFollowup(s,facts),cashGap:Math.max(0,-facts.low30),archives:(s.rescueArchives??[]).map(x=>({id:x.id,t:x.game.t,cash:x.game.cash,debt:x.game.debt}))};
}
function rescueTick(n,p){
 if(typeof VD_RESCUE==="undefined")return;
 const d=n.rescue, bridge=n.insolvency;
 if(bridge?.bridgeLeftK>0&&bridge.bridgeDue<=n.t){
  const payment=Math.min(bridge.bridgeLeftK,bridge.bridgeInstK);
  if(n.cash>=payment){
   bankPost(n,-payment,"Avance publique · échéance remboursée");n.debt=Math.max(0,n.debt-payment);
   bridge.bridgeLeftK-=payment;bridge.bridgeDue=n.t+30*288;bridge.bridgeArrears=false;
  }else if(!bridge.bridgeArrears){
   bridge.bridgeArrears=true;add(n,"Avance de continuité : échéance non couverte, tutelle prolongée si elle est en cours.");
  }
 }
 if(d?.kind==="secured"&&n.t>=d.due&&!d.paid){
  const principal=d.amount/1000;
  const unpaid=principal*Math.round(d.annualBps*d.termDays/365)/10000+principal;
  if(n.cash>=unpaid){
   bankPost(n,-unpaid,"Remboursement du prêt garanti de sauvetage");n.debt=Math.max(0,n.debt-principal);
   d.paid=true;d.arrears=false;add(n,"Prêt de sauvetage remboursé : la garantie est libérée.");
  }else if(!d.arrears){d.arrears=true;add(n,"Le prêt de sauvetage garanti arrive à échéance et reste impayé.");}
 }
 const dueReview=d&&!d.followupReview&&Number.isSafeInteger(d.at)&&n.t>=d.at+7*288;
 if(n.t%288!==0&&!dueReview)return;
 const f=rescueFacts(n,p);
 if(dueReview){
  const floor=d.buffer??f.operatingBuffer;
  d.followupReview={at:n.t,cashK:n.cash,lowestNext7K:f.low7/1000,shortfallK:Math.max(0,floor-f.low7)/1000};
  add(n,d.followupReview.shortfallK>0?"Suivi du sauvetage à J+7 : la réserve de liquidité n’est pas couverte. Consulte Banque.":"Suivi du sauvetage à J+7 : la réserve de liquidité est couverte.");
 }
 if(n.t%288!==0)return;
 const milestone=capitalTrack(n,f);
 if(milestone)add(n,"Redressement · "+milestone+" jours stables. Réexamine tes options dans la Banque.");
 if(d?.kind==="equity"&&d.shareBps>0&&n.t>=d.nextPreference){
  // No accrual when operations are unable to fund a distribution.
  d.nextPreference=n.t+30*288;
  const amount=Math.min(Math.floor(d.amount*d.preferenceBps*30/365/10000*(d.preferenceScale??1)),Math.max(0,f.daily*30),Math.max(0,f.cash-f.operatingBuffer),Math.max(0,f.low7-f.operatingBuffer));
  if(amount>0&&(!n.insolvency?.stateControl||n.insolvency.governance==="veto"))bankPost(n,-amount/1000,"Dividende prioritaire du partenaire privé");
 }
 const before=n.insolvency?.phase, next=VD_RESCUE.procedure(n.insolvency,f);
 if(!next.phase||(!before&&next.phase==="normal"))return;
 n.insolvency=next;
 if(next.phase===before)return;
 if(next.phase==="alert")add(n,"Alerte de solvabilité : sept jours pour sécuriser les liquidités et les échéances.");
 if(next.phase==="workout")add(n,"Plan de redressement : encore sept jours pour régulariser ou signer un financement.");
 if(next.phase==="hearing"){
  n.safeFlag={heading:"Audience de restructuration",detail:"Choisis une nouvelle campagne ou poursuis sous tutelle de l’État. Rien n’a été cédé ni effacé.",tab:"market"};
  add(n,"Audience ouverte : l’exploitation attend ton choix dans la banque.");
 }
 if(next.phase==="released")add(n,"La tutelle prend fin après régularisation et retour à une trésorerie suffisante.");
}
const EURO_COUNTRIES={fr:{name:"France",legal:120,delta:0},de:{name:"Allemagne",legal:155,delta:2},es:{name:"Espagne",legal:110,delta:-1},be:{name:"Belgique",legal:105,delta:1}};
const EURO_REGIMES={standard:{name:"Standard",tax:25,admin:10,payout:100},integration:{name:"Intégration de groupe",tax:18,admin:45,payout:100},reinvest:{name:"Réinvestissement",tax:12,admin:20,payout:45}};
const EURO_FORMS={company:{name:"Rachat direct via société d’exploitation",extra:0,adminExtra:0,days:0},holding:{name:"Sous-holding régionale",extra:45,adminExtra:12,days:0},spv:{name:"Société d’acquisition dédiée",extra:225,adminExtra:25,days:2}};
function europeanCompanyOptions(){return {countries:EURO_COUNTRIES,regimes:EURO_REGIMES,forms:EURO_FORMS};}
function euroCompanyTerms(country,regime,form){
 const c=Object.hasOwn(EURO_COUNTRIES,country)?EURO_COUNTRIES[country]:null,t=Object.hasOwn(EURO_REGIMES,regime)?EURO_REGIMES[regime]:null,f=Object.hasOwn(EURO_FORMS,form)?EURO_FORMS[form]:null;
 if(!c||!t||!f)return null;
 return {fee:c.legal+f.extra,tax:t.tax+c.delta,admin:t.admin+f.adminExtra,days:f.days,payout:t.payout,countryName:c.name,regimeName:t.name,formName:f.name};
}
function europeanSubsidiaryDay(s){
 const list=(s.subsidiaries??[]).filter(x=>x.kind==="euroControl"&&x.structure);
 for(const d of list){
  const r=s.rivals[d.i], spec=rivalDefs[d.i], c=d.structure;if(!r||!spec?.hub)continue;
  const w=marketWeather(s,Math.max(0,s.t-1),spec.hub), f=rivalDayMetrics(spec,d.capacity,w);
  const book=d.accounts??={days:0,earned:0,retained:0,last:null};
  book.days++;book.earned+=f.revenue-f.operatingCosts;
  if(book.days<30)continue;
  const base=Math.max(0,book.earned-c.admin), tax=base*c.tax/100;
  const net=Math.max(0,base-tax)*groupEconomicShare(s,d)/100, payout=Math.round(net*c.payout)/100;
  book.retained+=Math.max(0,net-payout);
  book.last={at:s.t,margin:round(book.earned),tax:round(tax),paid:payout};
  book.earned=0;book.days=0;
  if(payout>0)bankPost(s,payout,"Distribution de la filiale · "+d.name);
 }
}
function europeanProgress(s){
 const stage=s.hqPlace?.stage,key=s.hqPlace?.key, rep=s.rep??0, sites=new Set(s.linked??[]).size;
 const hqReady=stage==="active"&&["lease","leasehold","freehold","build"].includes(key);
 const needs=[...(rep<70?["Réputation : 70 sur 100."]:[]),...(sites<2?["Au moins deux secteurs raccordés, siège compris."]:[]),
  ...(!hqReady?["Siège actif dans un bâtiment loué ou détenu ; la domiciliation ne suffit pas."]:[])];
 const advanced=[...(rep<80?["Réputation : 80 sur 100."]:[]),...(stage!=="active"||!["leasehold","freehold","build"].includes(key)?["Bâtiment du siège détenu et en service."]:[])];
 return {tier:"Groupe établi",needs,ready:needs.length===0,auxiliaryNeeds:[...new Set([...needs,...advanced])],rep,sites,hqReady};
}
const EURO_PRIVATE_RATE=.08, EURO_PRIVATE_TERM=24, EURO_COOLDOWN=7*CREDIT_DAY;
const NDH_PERIOD=9*CREDIT_DAY, NDH_DURATION=10*NDH_PERIOD, NDH_REST=200*CREDIT_DAY, NDH_YEAR=365*CREDIT_DAY;
const NDH_FLOOR=2000*100000, NDH_REBATES=["Combustible −35 %","Transit −40 %","Entretien −30 %"];
function accordNDHActive(s,t=s.t){
 const x=s.nordhavnAccord;
 return x&&t>=x.start&&t<x.end&&s.rivals?.[x.id]?.acquired===true?x:null;
}
function accordNDHPerk(x,t){return Math.min(2,Math.floor(hash((x.seed??0)*.1349+x.id*7.193+Math.floor((t-x.start)/NDH_PERIOD)*.7813)*3));}
function accordNDHView(s){
 const x=s.nordhavnAccord;if(!x)return null;
 const renewals=(x.renewals??[]).filter(t=>t>s.t-NDH_YEAR);
 const next=Math.max(x.end+NDH_REST,renewals.length>=2?renewals[0]+NDH_YEAR:0);
 const active=!!accordNDHActive(s);
 return {active,end:x.end,next,eligible:!active&&s.t>=next&&s.rivals?.[x.id]?.acquired===true&&!s.bankAudit&&s.insolvency?.phase!=="hearing",
  periods:x.settled??0,total:(x.total??0)/100000,pending:(x.pendingSales??0)/100000,rebate:(x.pendingRebate??0)/100000,
  projectFacility:active&&!(x.renewals??[]).length&&s.nordhavnNuclearProject==null,perk:active&&(x.renewals??[]).length?NDH_REBATES[accordNDHPerk(x,s.t)]:"",nextPayment:active?x.start+((x.settled??0)+1)*NDH_PERIOD:null,renewals:renewals.length};
}
function accordNDHStart(s,id,renew){
 const previous=s.nordhavnAccord, past=(previous?.renewals??[]).filter(t=>t>s.t-NDH_YEAR);
 s.nordhavnAccord={id,start:s.t,end:s.t+NDH_DURATION,seed:s.t,settled:0,lastTick:s.t-1,pendingSales:0,pendingRebate:0,total:0,renewals:renew?[...past,s.t]:[]};
}
function accordNDHSettle(s,p,t){
 const x=accordNDHActive(s,t);if(!x||t<=x.lastTick)return;
 x.lastTick=t;
 const perk=accordNDHPerk(x,t),transit=Math.max(0,(p.imported-p.fixedMW)*12*STEP/1000);
 const directFuel=Math.max(0,p.fuel-(p.imported-p.fixedMW)*p.importPrice*STEP/1000-p.fixedMW*(s.hedge?.rate??0)*STEP/1000);
 const cost=perk===0?directFuel*.35:perk===1?transit*.40:(p.accordMaintenance??0)*.30;
 x.pendingSales+=Math.round(Math.max(0,p.sold)*105*.35*100);
 x.pendingRebate=(x.pendingRebate??0)+((x.renewals??[]).length?debtCents(cost):0);
 if(t+1!==x.start+(x.settled+1)*NDH_PERIOD)return;
 const amount=Math.max(NDH_FLOOR,x.pendingSales), period=x.settled+1;
 bankPost(s,amount/100000,"Accord Nordhavn · prime de livraison "+period+"/10");
 if(x.pendingRebate)bankPost(s,x.pendingRebate/100000,"Accord Nordhavn · remise "+period+"/10");
 x.total+=amount;x.pendingSales=0;x.pendingRebate=0;x.settled=period;
 if(t+1===x.end)add(s,"Accord Nordhavn terminé : fin des primes et des bonus de production.");
}
function europeanClosed(s){
 return (s.subsidiaries??[]).filter(x=>x.kind==="euroControl");
}
function europeanPrivateTerms(s,deal,nordhavn=false){
 if(s.euroLastClose!=null||europeanClosed(s).length||s.rivals.some(r=>r.acquired&&rivalDefs[r.i]?.scope==="europe")||s.cash<0||s.creditWatch?.freeze||termArrears(s))return null;
 const total=debtCents(deal.total), cash=Math.floor(s.cash*100000+1e-6);
 const max=nordhavn?total:Math.floor(total*95/100), principal=total-cash;
 if(principal<=0||principal>max)return null;
 const amount=principal/100000, term=nordhavn?48:EURO_PRIVATE_TERM;
 const graceInterest=nordhavn?Math.round(principal*EURO_PRIVATE_RATE/4)/100000:0;
 const payment=termAmount(amount+graceInterest,EURO_PRIVATE_RATE,term);
 return {key:(nordhavn?"n":"")+principal,principal,amount,upfront:cash/100000,residual:s.cash-cash/100000,rate:EURO_PRIVATE_RATE,term,payment,
  interest:Math.max(0,payment*term-amount),nordhavn,graceInterest,
  firstDue:s.t+(nordhavn?NDH_DURATION:TERM_MONTH)};
}
function europeanDealView(s,r){
 const d=r&&rivalDefs[r.i];
 if(d?.scope!=="europe"||s.rule!=="rivals"||r.acquired)return null;
 const q=quote(s,r), previous=s.euroOffers?.[r.i];
 const deal=previous&&previous.expires>s.t&&previous.owned===q.owned?previous:null;
 const reference=Math.ceil(q.worth*Math.max(0,51-q.owned)/100*1.08),progress=europeanProgress(s);
 const lastClose=Math.max(-Infinity,s.euroLastClose??-Infinity,...europeanClosed(s).map(x=>x.at??-Infinity));
 const nextClose=lastClose+EURO_COOLDOWN> s.t?lastClose+EURO_COOLDOWN:null;
 let reason="", financing=null;
 if(!progress.ready)reason=progress.needs.join(" ");
 else if(s.insolvency?.phase==="hearing")reason="Audience en cours : l’exploitation est suspendue.";
 else if(s.deal)reason="Une autre opération de capital est déjà en cours.";
 else if(deal&&deal.stage!=="refused"){
  if(!s.euroCompanies?.[r.i])reason="Mandate un avocat et enregistre la structure avant de signer.";
  else if((s.euroCompanies[r.i].readyAt??0)>s.t)reason="Immatriculation de la société d’acquisition en cours.";
  else if(s.bankAudit)reason="Contrôle bancaire en cours : régularise l’origine des fonds avant de signer.";
  else if(nextClose!==null)reason="Un délai de 7 jours simulés sépare deux rachats européens.";
  else if(typeof VD_RESCUE!=="undefined"&&(s.insolvency?.phase==="supervision"||s.rescue?.veto)){
   const f=rescueFacts(s);
   reason=VD_RESCUE.review({phase:s.insolvency?.phase,veto:s.rescue?.veto,stateControl:s.insolvency?.stateControl,low7:f.low7,buffer:s.insolvency?.continuityEUR??s.rescue?.buffer??f.operatingBuffer},
    {strategic:true,cost:deal.total*1000,risk:"moderate"});
  }
 }
 if(!reason&&deal&&deal.stage!=="refused"&&s.cash<deal.total){
  financing=europeanPrivateTerms(s,deal,d.ticker==="NDH");
  reason="Fonds propres insuffisants : il manque "+round(deal.total-s.cash)+" k€.";
 }
 const structures=Object.keys(EURO_FORMS).map(kind=>({kind,...euroCompanyTerms(d.hub==="berlin"?"de":"fr","standard",kind)}));
 return {i:r.i,name:r.name,country:d.country,city:d.city,reference,owned:q.owned,progress,stage:deal?.stage??"available",structures,company:s.euroCompanies?.[r.i]??null,funds:{declared:s.cash,auxiliary:s.tenderAuxBalance??0,hasAuxiliary:!!s.offshore,review:!!s.bankAudit},reason,financing,nextClose,...(deal??{})};
}
function atlasDealAccess(s,r){
 const d=rivalDefs[r.i];
 return d.scope==="europe"?null:d.scope!=="local"?"Rachat hors Europe non ouvert ; le titre reste négociable.":
  s.deal?"Un dossier de rapprochement est déjà en cours.":s.plants.filter(x=>x.z===0).length>22?"Libère de la place au siège avant le rachat.":rescueProjectBlock(s,{type:"opa"});
}
function atlasCreditAccess(s){return rescueProjectBlock(s,{type:"loan"});}
function rescueProjectBlock(s,a,p,facts=null){
 if(typeof VD_RESCUE==="undefined")return "";
 const onLien=s.rescue?.kind==="secured"&&!s.rescue.paid&&s.rescue.securityId===p?.id;
 if(onLien&&["plantSell","plantRetire"].includes(a.type))return "Cet ouvrage garantit le prêt de sauvetage. La cession est suspendue jusqu’au remboursement.";
 if(s.insolvency?.phase==="hearing"&&a.type!=="agendaSeen"&&!["rescueSupervise","rescueRestart","rescueWithdraw"].includes(a.type))
  return "Audience en cours : ouvre Banque et choisis la suite de la campagne.";
 const guarded=s.rescue?.veto===true||s.insolvency?.phase==="supervision";
 if(!guarded)return "";
 const stateControl=s.insolvency?.stateControl===true;
 const governance=s.insolvency?.governance;
 const directs=stateControl&&governance!=="veto";
 if(directs&&["loan","termAccept","bankRefinance","externalCreditSign","multiCreditAccept","projectCreditDraw"].includes(a.type))
  return "L’État décide du nouvel endettement. Cet emprunt n’est pas autorisé sous ce régime.";

 let project=null;
 if(a.type==="build")project={cost:assetSpec(a).cost,strategic:["nuclear","gas","ccgt","oil","hvdc"].includes(a.k),risk:a.k==="nuclear"?"high":""};
 if(a.type==="prospectStudy"&&Number.isSafeInteger(a.cost))project={cost:a.cost,strategic:false};
 if(a.type==="heatWork"&&Number.isSafeInteger(a.cost))project={cost:a.cost,strategic:a.cost>=250};
 if(a.type==="upgrade")project={cost:5200,strategic:true};
 if(["opa","fusion","madridTitle","concessionCapital","concessionBuy"].includes(a.type))project={cost:250,strategic:true,risk:"high"};
 if(a.type==="nuclearCampaign"&&["file","standard","accelerated"].includes(a.k))
  project={cost:a.k==="file"?250:a.k==="standard"?1000:1140,strategic:true,risk:"high"};
 if(["hqContract","hqBuild","hqMove","lineBuild"].includes(a.type))project={cost:250,strategic:true};
 if(directs&&["fleetOrder","madridCustomOrder","madridOrder","madridPowerUp","madridSolar","warehouseFile","warehouseWork"].includes(a.type))
  project={cost:250,strategic:true,risk:"high"};
 if(directs&&p&&["plantSell","plantRetire"].includes(a.type)&&assetSpec(p).cost>=5000)
  project={cost:250,strategic:true,risk:"high"};
 if(directs&&a.type==="nuclearCampaign"&&a.k==="cancel")
  project={cost:250,strategic:true,risk:"high"};
 if(governance==="administration"&&a.type==="build")project={...project,strategic:true};
 if(!project)return "";
 const f=facts??rescueFacts(s);
 return VD_RESCUE.review({phase:s.insolvency?.phase,veto:s.rescue?.veto,stateControl,low7:f.low7,buffer:s.insolvency?.continuityEUR??s.rescue?.buffer??f.operatingBuffer},
  {...project,cost:Math.round(project.cost*1000)});
}
// Consolidated snapshot. The state uses k€; values crossing this projection use €.
function patrimonyView(s,p,wallet=mineLedgerView(s,p.w)){
 const day=288,t=s.t,positive=x=>Number.isFinite(x)?Math.max(0,x):0;
 const rounded=x=>Math.round((x+Number.EPSILON)*100)/100;
 const eur=k=>rounded(k*1000), total=(a,k)=>rounded(a.reduce((n,x)=>n+x[k],0));
 const fixedLines=[],workLines=[],unpriced=[];
 const cash=eur(positive(s.cash)),overdraft=eur(positive(-s.cash));
 const push=(kind,label,costK,started,years,estimated=false)=>{
  if(!(costK>0)||!Number.isFinite(started)||!Number.isFinite(years)){unpriced.push(label);return;}
  if(started>t){workLines.push({kind,label,amountEUR:eur(costK)});return;}
  const grossEUR=eur(costK),netEUR=eur(costK*(1-clamp((t-started)/(365*day*years),0,1)));
  fixedLines.push({kind,label,from:started,years,grossEUR,netEUR,estimated});
 };
 const lives={wind:25,solar:25,hydro:45,gas:25,ccgt:30,oil:20,nuclear:40,battery:10};
 for(const a of s.plants??[]){
  const model=assetSpec(a);if(!model)continue;
  const q=s.projects?.find(x=>x.asset===a.id);
  if(q&&q.stage!=="done")continue; // separately disclosed committed capex below
  if(a.statePilot&&a.readyAt>t){const spent=positive(s.nuclearProgram?.spent);if(spent)workLines.push({kind:a.k,label:model.name,amountEUR:eur(spent)});continue;}
  const booked=NUCLEAR_ADV.key(a)?positive((s.lot7Infra?.projects??[]).find(x=>x.assetId===a.id)?.paidCents)/100000:a.statePilot?positive(s.nuclearProgram?.spent):positive(q?.budget);
  const ready=Number.isFinite(a.readyAt)?a.readyAt:null;
  const commenced=q?.caseRecord?.online??(a.wireAt===null?null:Number.isFinite(a.wireAt)?Math.max(ready??0,a.wireAt):ready);
  if(commenced===null){if(booked)workLines.push({kind:a.k,label:model.name,amountEUR:eur(booked)});else unpriced.push(model.name);continue;}
  push(a.k,model.name+" nº "+a.id,booked||model.cost,commenced,lives[a.k]??20,!booked||q?.caseRecord?.online==null);
 }
 for(const q of s.projects??[]){
  if(!["finance","blocked","permit","approved","build"].includes(q.stage))continue;
  const value=positive(q.deposit)+positive(q.funded);
  if(value)workLines.push({kind:q.k,label:(assetSpec(q)?.name??"Ouvrage")+" · dossier nº "+q.seq,amountEUR:eur(value)});
 }
 for(const [z,r] of Object.entries(s.gridRoutes??{}))
  push(r.voltage==="hvdc"?"hvdc":"line","Réseau · "+zoneAt(s,Number(z))?.name,r.cost,r.at,40,false);
 for(const l of s.links??[])if(l.upgrade&&l.route)
  push("line","Renforcement · "+zoneAt(s,l.z)?.name,l.route.cost,l.at,40,false);
 for(const l of s.privateLinks??[])
  push("privateLink","Câble privé nº "+l.id,l.amountCents/100000,l.readyAt,30,false);
 for(const d of s.fuelInfrastructure??[]){
  if(d.kind==="leased"||!FUEL_CHAIN[d.key]?.cost)continue;
  const terms=FUEL_CHAIN[d.key],extras=(GAS_CAPACITY[d.key]??[]).slice(0,d.extensionTier??0).reduce((n,x)=>n+x.cost,0);
  push(d.key,terms.name+" nº "+d.id,terms.cost,d.at,20,true);
  if(extras)push(d.key,"Extension · "+terms.name+" nº "+d.id,extras,d.at,20,true);
  if(d.extension?.tier){const pending=GAS_CAPACITY[d.key]?.[d.extension.tier-1];if(pending)push(d.key,"Extension en travaux · "+terms.name,pending.cost,d.extension.until,20,false);}
 }
 for(const [i,h] of (s.fuels?.h2Plants??[]).entries())
  push("electrolyser","Électrolyseur nº "+(i+1),depot.h2Plant,typeof h==="number"?h:Math.max(h.at,h.wireAt??h.at),20,true);
 for(const h of s.compute?.racks??[])if(h.deal==="buy")
  push("compute","Baie GPU professionnelle nº "+h.id,h.cost,h.at,5,false);
 for(const h of s.mining?.fleet??[])if(h.deal==="buy")
  push("mining","Lot de matériel de minage nº "+h.id,h.cost,h.at,5,false);
 for(const h of s.mining?.buildings??[])if(h.deal==="buy"&&["approved","work","ready"].includes(h.stage)){
  const cost=warehouseContractSpec(h),label="Hangar de minage nº "+h.id;
  if(h.stage==="approved")workLines.push({kind:"warehouse",label,amountEUR:eur(cost.buy)});
  else push("warehouse",label,cost.buy+cost.work,h.at,30,!h.terms||!h.at);
 }
 for(const d of s.upstream?.sites??[]){
  const spec=typeof UPSTREAM_FUELS!=="undefined"?UPSTREAM_FUELS.spec(d.formation):null;
  if(spec)push("upstream",spec.label+" nº "+d.id,spec.capex/100000,d.readyAt,20,true);
 }
 for(const [key,d] of Object.entries(s.offshoreProjects??{})){
  if(!d.journal?.length)continue;
  const paid=d.journal.reduce((n,x)=>n+positive(x.paidCents),0)/100000;
  const stage=typeof offshoreCampaignProgress==="function"?offshoreCampaignProgress(s,d):null;
  if(stage?.stage==="online")push("offshore","Parc offshore · "+key,paid,d.journal.at(-1).due,25,false);
  else if(paid)workLines.push({kind:"offshore",label:"Lots payés · "+key,amountEUR:eur(paid)});
 }
 for(const h of [s.hqPlace,s.hqPending,...(s.hqHeld??[])].filter(hqOwned)){
  const q=hqQuote(s.hq,h.key),work=h.key==="build"&&["work","ready","active"].includes(h.stage);
  const cost=positive(q?.fee)+(work?positive(q?.work):0);
  if(h.stage==="active"||h.stage==="ready")push("hq","Immobilier du siège",cost,h.boughtAt??h.onlineAt??0,30,true);
  else if(cost)workLines.push({kind:"hq",label:"Immobilier du siège · non exploité",amountEUR:eur(cost)});
 }
 for(const q of MUTATION7.projects(s)){
  if(q.status==="denied"||!(q.paidCents>0))continue;
  const label=MUTATION7.specs[q.kind]?.name??q.kind;
  if(q.status==="online"&&q.kind!=="thorium")push(q.kind,label,q.paidCents/100000,q.onlineAt,25,true);
  else if(q.kind!=="thorium")workLines.push({kind:q.kind,label,amountEUR:q.paidCents/100});
 }
 const infraAssets=LOT7_INFRA_FINANCE.assets(s.lot7Infra?.projects,t,z=>zoneAt(s,z)?.name);
 fixedLines.push(...infraAssets.fixedLines);workLines.push(...infraAssets.workLines);unpriced.push(...infraAssets.unpriced);
 const hubStock=LOT7_INFRA_FINANCE.h2Stock(s.greenH2Hubs);
 const prices=p.prices;
 const stockLines=[["gas","Gaz naturel","MWh PCI","depot"],["oil","Fioul","barils","oilDepot"],["h2","Hydrogène","kg","h2Depot"]].map(([key,label,unit,depotKey])=>{
  const sites=(s.upstream?.sites??[]).filter(d=>d.formation===key);
  const upstreamProductQuantity=sites.reduce((n,d)=>n+positive(d.product)/1000,0),upstreamRawQuantity=sites.reduce((n,d)=>n+positive(d.raw)/1000,0);
  const downstreamQuantity=(key==="h2"?hubStock.kg:0)+positive(s.fuels?.[key])+(s.fuelInfrastructure??[]).filter(d=>d.key===depotKey).reduce((n,d)=>n+positive(d.stock),0);
  const spec=typeof UPSTREAM_FUELS!=="undefined"?UPSTREAM_FUELS.spec(key):null;
  const price=Number.isFinite(prices[key])?prices[key]:null;
  const rawPrice=price===null||!spec?null:Math.max(0,price*spec.yieldPermille/1000-(spec.treatCost+spec.haulCost)/100);
  return {key,label,unit,downstreamQuantity,...(key==="h2"?{hubStock}:{}),upstreamProductQuantity,upstreamRawQuantity,price,rawPrice,
   valueEUR:price===null?null:rounded((downstreamQuantity+upstreamProductQuantity)*price+upstreamRawQuantity*(rawPrice??0))};
 });
 const stock=total(stockLines,"valueEUR");
 const crypto=eur(wallet.value),pledged=eur(Object.keys(MINE_BOOK.assets).reduce((n,k)=>{
  const price=positive(mineReprice(k,p.w)[0]),units=Math.min(positive(s.mining?.sideWallet?.[k]),cryptoPledged(s,k));
  return n+price*units/1000;
 },0));
 const escrow=s.concessionBook?.transfer?.status==="pending"?positive(s.concessionBook.transfer.amount):0;
 const forwards=s.forwards?forwardPublic(s,p):{marginBlockedCents:0,assetCents:0,liabilityCents:0,markCents:0,contracts:[]};
 const forwardMargin=forwards.marginBlockedCents/100,forwardAsset=forwards.assetCents/100,forwardLiability=forwards.liabilityCents/100;
 const fission=LOT7_FISSION_FINANCE.view(s.fission7,MUTATION7.phase(s));
 const wasteReserve=(fission.reserveCents??0)/100, wasteProvision=(fission.obligationCents??0)/100;
 const pledgedCash=eur(positive(s.mission?.bond)+escrow),cashRestricted=rounded(pledgedCash+eur(positive(s.tenderAuxBalance))+forwardMargin+wasteReserve);
 const saleReceivables=eur((s.fuelDispatches??[]).reduce((sum,x)=>sum+positive(x.proceeds),0));
 const fixed=total(fixedLines,"netEUR"), work=total(workLines,"amountEUR");
 const mixStock=MUTATION7.assets(s).reduce((v,a)=>v+(a.stockMWh??0)*(MIX7.specs[a.kind]?.purchaseEURPerMWh??0),0);
 const whiteStockMWh=(s.research7?.pilots??[]).reduce((v,x)=>v+(x.whiteStockMWh??0),0);
 const whiteValue=rounded(whiteStockMWh*30*(prices.h2??0)), biomassValue=rounded(mixStock);
 const tokenStock=COMPUTE7.view(s,{tick:s.t}).tokens;
 const tokenValue=rounded(Object.entries(tokenStock).reduce((v,[k,n])=>v+n/1e6*COMPUTE7.specs[k].markCents/100,0));
 // Participation values are not added to carrying-value totals: no consolidated subsidiary ledger is available.
 const equityMemo=(s.subsidiaries??[]).filter(d=>d.kind==="euroControl"&&s.rivals[d.i]).map(d=>({
  name:d.name,share:groupEconomicShare(s,d),bookValue:eur(positive(d.worthAtClose)*d.share/100),
  listedBlocks:eur((s.stakes?.[d.i]??0)*sharePrice(s,s.rivals[d.i],p.w)*10),lastDistribution:eur(d.accounts?.last?.paid??0)}));
 const assets={cash,cashRestricted,wasteReserve,forwardMargin,forwardAsset,fixed,work,stock,crypto,equityMemo,
  whiteStockMWh,whiteValue,biomassValue,tokenValue,tokenStock,fission,unpricedCrypto:wallet.unpriced,fixedLines,workLines,stockLines,unpriced,
  receivables:saleReceivables,total:rounded(cash+cashRestricted+forwardAsset+fixed+work+stock+crypto+saleReceivables+whiteValue+biomassValue+tokenValue)};
 const term=(s.termLoans??[]).filter(x=>x.balance>0),bankLoans=eur(termPrincipal(s)),drawnCredit=eur(legacyDebt(s)),rescueDebt=eur(restrictedRescueDebt(s));
 const financialDebt=rounded(bankLoans+drawnCredit+rescueDebt+overdraft),hqPayable=eur(positive(s.hqBill?.total));
 const hrPayable=rounded((s.hrTax?.liabilities??[]).filter(q=>q.settledAt==null).reduce((sum,q)=>sum+positive(q.amount)/100,0));
 const liabilities={bankLoans,drawnCredit,rescueDebt,overdraft,financialDebt,hqPayable,hrPayable,forwardLiability,
  wasteProvision,blockedCash:pledgedCash,blockedCrypto:pledged,total:rounded(financialDebt+hqPayable+hrPayable+forwardLiability+wasteProvision)};
 const horizon=t+TERM_MONTH;
 const termDue=term.reduce((sum,l)=>sum+termSchedule(l,l.due<=t?t:horizon).reduce((n,x)=>n+x.total,0),0);
 const bridge=s.insolvency,d=s.rescue;
 const bridgeDue=bridge?.bridgeDue<=horizon?Math.min(positive(bridge.bridgeLeftK),positive(bridge.bridgeInstK)):0;
 const rescueDue=d?.kind==="secured"&&!d.paid&&d.due<=horizon?
  positive(d.amount)/1000*(1+Math.round(d.annualBps*d.termDays/365)/10000):0;
 const lineInterest=legacyDebt(s)*levelOf(s).rate*30/365,monthlyDebtService=eur(termDue+bridgeDue+rescueDue+lineInterest);
 // Use seven full simulated days, never mix the current partial hour in the numerator.
 const end=Math.floor(t/12)*12,from=end-7*day,j=s.bankLedger;
 let margin=0,interest=0,rescueInterestKnown=true;const hours=new Set();
 for(const x of j?.rows??[]){
  if(!(x.at>=from&&x.at<end))continue;
  if(x.flows&&Number.isSafeInteger(x.hour)&&x.hour>=from/12&&x.hour<end/12){
   hours.add(x.hour);margin+=Object.entries(x.flows).reduce((sum,[k,v])=>sum+(k!=="interest"&&!k.startsWith("forward")&&Number.isFinite(v)?v:0),0);
   interest+=positive(-x.flows.interest);
  }else if(/^Prêt #\d+ · intérêts prélevés$|^Prêt garanti · intérêts/.test(x.label??""))interest+=positive(-x.amount);
  else if(x.label==="Remboursement du prêt garanti de sauvetage"){
   const recordedPrincipal=d?.kind==="secured"&&d.paid&&x.at>=d.due?positive(d.amount)/1000:NaN;
   const expected=recordedPrincipal*(1+Math.round(d?.annualBps*d?.termDays/365)/10000);
   if(Math.abs(expected+x.amount)<.001)interest+=positive(-x.amount-recordedPrincipal);
   else rescueInterestKnown=false;
  }
  else if(/^Éolien offshore · entretien|^Amont · (exploitation|incident)/.test(x.label??""))margin+=Number.isFinite(x.amount)?x.amount:0;
 }
 const covered=rescueInterestKnown&&from>=0&&j?.start<=from&&hours.size===168&&(!j.clipped||j.rows[0]?.at<from);
 const netDebt=rounded(financialDebt-cash),netAssets=rounded(assets.total-liabilities.total);
 const ratios={netAssets,netDebt,netDebtToAssets:assets.total>0?netDebt/assets.total*100:null,monthlyDebtService,
  termDue:eur(termDue),otherDue:eur(bridgeDue+rescueDue),lineInterest:eur(lineInterest),interestCoverage:covered&&interest>0?margin/interest:null,
  coverageHours:hours.size,coverageComplete:!!covered,coverageFrom:from,coverageUntil:end,marginEUR:covered?eur(margin):null,interestEUR:covered?eur(interest):null};
 return {at:t,unit:"EUR",assets,liabilities,ratios,forwards:{open:forwards.contracts.filter(c=>c.status==="open").length,
  markEUR:forwards.markCents/100,realizedEUR:forwards.contracts.reduce((a,c)=>a+c.settledCents,0)/100}};
}
function bankingView(s,statement=false){
 const b=bankOf(s),policy=levelOf(s),loan=s.debt,prop=s.hqPlace;
 return {...(statement?{bankStatement:bankAccountView(s)}:{}),bankActive:s.bank??"meridienne",bankProfile:b,bankBook:bankList(),bankEvent:s.bankEvent??null,bankSwitch:legacyDebt(s)<=1e-8&&!s.funding&&!(s.termOffer?.expires>s.t)&&!termArrears(s)&&!s.bankAudit,bankRate:policy.rate,
  property:prop?{...prop,...hqQuote(s.hq,prop.key)}:null,
  ...(statement?{propertyOptions:hqPropertyOptions(s),propertyCity:regionBook[s.hq]?.name??null,
   propertyPending:s.hqPending?{...s.hqPending,...hqQuote(s.hq,s.hqPending.key)}:null,
   propertyHeld:(s.hqHeld??[]).map(x=>({...x,...hqQuote(s.hq,x.key)})),propertyCharges:hqRecurring(s),propertyBill:s.hqBill??null}:{}),
 offshore:!!s.offshore,auxiliaryNeeds:europeanProgress(s).auxiliaryNeeds,tenderAuxBalance:s.tenderAuxBalance??0,shadow:s.shadow?{stage:s.shadow.stage,at:s.shadow.at,...SHADOW_DECK[s.shadow.i]}:null,
 integrity:integrityView(s),bankAudit:s.bankAudit?{at:s.bankAudit.at,stage:s.bankAudit.stage,sourceLabel:s.bankAudit.sourceLabel??null,prompt:AUDIT_EVIDENCE[s.bankAudit.i].prompt,docs:AUDIT_EVIDENCE[s.bankAudit.i].docs,chosen:s.bankAudit.chosen}:null};
}
function auditFinish(n,complete){
 const a=n.bankAudit,correct=AUDIT_EVIDENCE[a.i].right,hits=complete?a.chosen.filter(i=>correct.includes(i)).length:0;
 const rate=a.confirmed?.52:.25;
 if(hits===2&&!a.confirmed){staffTrust(n,"market","audit-"+Math.floor(n.t/288));add(n,"La banque a clos le contrôle : pièces cohérentes.");n.bankAudit=null;return;}
 const fine=Math.round((a.confirmed?500:260)*(1.35+.2*rate-hits*.24));
 const reclaim=a.confirmed?(a.clawback??0):0;
 bankPost(n,-fine,"Pénalité de conformité");bankPost(n,-reclaim,"Restitution de fonds après contrôle");
 const mandate=n.integrity?.player?.find(m=>m.id===a.integrityId);
 if(mandate){mandate.status="sanctioned";mandate.at=n.t;mandate.result=fine+" k€ d’amende + "+reclaim+" k€ repris.";}
 if(reclaim)add(n,"Reprise du produit du mandat : "+reclaim+" k€.");
 n.rep=Math.max(0,n.rep-(a.confirmed?8:4)+(hits===2?2:0));if(a.confirmed){staffBlunder(n,"market","Le jugement a engagé "+fine+" k€ d’amende.");reviewCredit(n,true);}
 add(n,(a.confirmed||hits<2?"La banque a transmis le dossier. ":"")+"Jugement financier : "+fine+" k€ d’amende. L’exploitation reste ouverte.");n.bankAudit=null;
}
function bankAndPropertyTick(n){
 if(n.hqBill&&n.hqBill.due<=n.t){
  if(hqPayBill(n))add(n,"Siège social : le solde différé a été prélevé.");
  else if(!n.hqBill.overdue){n.hqBill.overdue=true;add(n,"Solde immobilier impayé : approvisionne le compte. Aucun découvert automatique.");}
 }
 const h=n.hqPending??n.hqPlace;
 if(h&&h.at>0&&h.at<=n.t){
  if(h.stage==="permit"){h.stage="approved";h.at=0;add(n,"Le permis du siège social est accordé. Tu peux lancer les travaux depuis la banque.");}
  else if(h.stage==="contract"||h.stage==="work"){h.at=0;h.stage="ready";add(n,"Le siège est disponible. Confirme l’emménagement depuis la banque.");}
 }
 if(n.shadow?.at<=n.t){
  const d=n.shadow;
  if(d.stage==="pending"){
   const spec=SHADOW_DECK[d.i],r=d.roll;delete d.roll;
   if(r<.5){bankPost(n,spec.credit,"Encaissement du mandat contesté");add(n,"Le mandat contesté a versé "+spec.credit+" k€. Le versement reste susceptible d’être contrôlé.");}
   else{add(n,"La contrepartie n’a rien livré. La mise est perdue.");}
   if(r>=.5)staffBlunder(n,"market","La contrepartie n’a rien livré. La mise de "+spec.stake+" k€ est perdue.");
   else staffSet(n,"market",{state:"glam",detail:"Le mandat a versé "+spec.credit+" k€. Un contrôle reste possible."});
   if(r<.28||(r>=.5&&r<.72)){
    if(!n.bankAudit){
     n.bankAudit={i:(d.i+Math.floor(r*7))%AUDIT_EVIDENCE.length,at:n.t+432,stage:"evidence",chosen:[],confirmed:r<.18||r>.60};
     add(n,bankOf(n).name+" a détecté une opération atypique. Deux pièces sont demandées.");
    }
   }
  }else add(n,"Une proposition non signée a expiré.");
  n.shadow=null;
 }
 integrityTick(n);
 if(n.bankAudit?.at<=n.t)auditFinish(n,false);
 if(!n.shadow&&!n.bankAudit&&n.t>=(n.nextShadow??1152)){
  const r=hash(n.t*.63+n.rep*1.3),i=Math.floor(r*SHADOW_DECK.length);
  if(i!==0||n.offshore)n.shadow={i,at:n.t+576,stage:"offer"};
  n.nextShadow=n.t+1728+Math.floor(r*5)*288;
  if(n.shadow)add(n,"Une contrepartie inconnue a laissé une proposition dans la banque.");
 }
 if(n.bankEvent&&n.bankEvent.at<=n.t){n.bankEvent=null;add(n,"Une proposition bancaire a expiré.");}
 if(!n.bankEvent&&n.t>=(n.nextBankEvent??576)){
  const chance=hash(n.t*37+n.rep*.27+(n.bank??"meridienne").length);
  const type=chance<.36?"credit":chance<.7?"rebate":"review";
  n.bankEvent={type,at:n.t+576};
  n.nextBankEvent=n.t+1440+Math.floor(chance*4)*288;add(n,bankOf(n).name+" : un nouveau message bancaire t’attend.");
 }
}
function consultingPrice(s,k){
 const a=AUDIT_BOOK[k];if(!a)return null;
 const recent=(s.consulting?.dates??[]).filter(t=>s.t-t<30*288).length;
 return a.cost+Math.min(6,recent)*55;
}
function consultingMemo(s,k,site){
 const p=preview(s), numeric=(n,u,d=1)=>Number.isFinite(n)?new Intl.NumberFormat("fr-FR",{maximumFractionDigits:d}).format(n)+" "+u:"Indisponible";
 const z=zoneAt(s,site), climate=p.w.loc?.[site], asset=buildQuote(s,"wind",site);
 const marketNote=p.importPrice>fixedOffer().rate?"Le tarif à terme est inférieur au coût d’achat observé, mais il ne protège pas contre une ligne saturée.":"Le marché est actuellement sous le prix couvert. La prime de couverture ne se justifie que si tu anticipes des épisodes plus chers.";
 const liquids=p.net/STEP, energy= p.mineMW+(p.fleetIsolated??0)+(p.fleetRemote??0);
 const owned=(s.rivals??[]).filter(x=>!x.acquired);
 const active=s.missionActive??s.mission??s.contract;
 const wallet=Object.entries(s.mining.sideWallet??{}).reduce((a,[coin,qty])=>a+qty*(mineReprice(coin,p.w)[0]??0)/1000,0)+s.mining.wallet*(p.w.btcEUR??0)/1000;
 const base={
  atlas:{scope:z.name,facts:[["Demande du secteur",numeric(p.zoneDemand[site]?.projected,"MW")],["Vent observé à 100 m",numeric(climate?.wind,"m/s")],["Logistique d’un parc éolien",numeric(asset.transport,"k€",0)]],reading:asset.extraHours>=12?"L’accès est contraint : chiffre le surcoût de la route et du levage avant de retenir ce secteur.":"L’accès pèse moins que sur un site montagneux. Compare les volumes livrables au coût du raccordement.",limit:"Le vent observé ne garantit pas la production annuelle."},
  project:{scope:z.name,facts:[["Dossiers ouverts",String(s.projects.filter(q=>!["done","refused","cancelled"].includes(q.stage)).length)],["Transport d’un parc éolien",numeric(asset.transport,"k€",0)],["Trésorerie",numeric(s.cash,"k€",0)]],reading:"Réserve une marge pour l’accès, le raccordement de l’installation et les frais après livraison.",limit:"Un créneau prioritaire réduit un délai. Il ne donne aucun droit au permis ni à la prime municipale."},
  energy:{scope:p.w.bzn,facts:[["Import avec frais",numeric(p.importPrice,"€/MWh",2)],["Prix couvert",numeric(fixedOffer().rate,"€/MWh",2)],["Capacité de ligne",numeric(p.exchange,"MW")]],reading:marketNote,limit:"Le prix d’une heure ne suffit pas à juger un contrat sur plusieurs jours."},
  mining:{scope:z.name,facts:[["Import avec frais",numeric(p.importPrice,"€/MWh",2)],["Puissance de tes fermes",numeric(energy,"MW",2)],["Prix du Bitcon",numeric(p.w.btcEUR,"€",2)]],reading:"Compare la marge hors électricité du lot au coût total du courant, puis ajoute le loyer, les interruptions et le coût du capital.",limit:"La récompense, le cours et le prix du courant peuvent évoluer séparément."},
  bank:{scope:bankOf(s).name,facts:[["Trésorerie après honoraires",numeric(s.cash,"k€",0)],["Encours de dette",numeric(s.debt,"k€",0)],["Taux actuel",numeric(levelOf(s).rate*100,"%",2)],["Résultat d’exploitation au rythme actuel",numeric(liquids,"k€/h",2)]],reading:liquids<0?"Au rythme actuel, l’exploitation consomme de la trésorerie. Vérifie les coûts fixes avant de tirer un crédit.":"Ce rythme est favorable, mais la charge de la dette continue si les prix se retournent.",limit:"Les revenus observés ne constituent ni une garantie de prêt ni une prévision."},
  equities:{scope:"Marché des capitaux",facts:[["Concurrents indépendants",String(owned.length)],["Valeur du groupe",numeric(groupValue(s),"k€",0)],["Trésorerie mobilisable",numeric(s.cash,"k€",0)]],reading:"Compare la prime proposée sur le solde des titres à ta capacité de financer les contrats existants après le rachat.",limit:"L’acceptation dépend des actionnaires. Les frais de dépôt peuvent rester dus."},
  crypto:{scope:"Actifs numériques",facts:[["Portefeuille au dernier cours",numeric(wallet,"k€",0)],["Cours du Bitcon",numeric(p.w.btcEUR,"€",2)],["Frais par ordre","Selon la place et le montant"]],reading:"Une plus-value latente ne règle pas une facture. Calcule le produit net d’une vente avant d’engager ta trésorerie.",limit:"L’évaluation repose sur les derniers cours, pas sur leur évolution à venir."},
  carbon:{scope:"Chambre de compensation",facts:[["Solde de quotas",numeric(s.carbon.bank,"t",1)],["Émissions au rythme actuel",numeric(p.direct/STEP,"t/h",2)],["Prix du quota",numeric(p.prices.co2,"€/t",2)]],reading:s.carbon.bank<0?"Le compte est déjà déficitaire. Contrôle les émissions directes et le montant à restituer avant la clôture.":"Le solde ne dit pas combien il en restera à la clôture. Compare-le à la consommation prévue des installations thermiques.",limit:"Le rythme d’émissions varie avec le recours au gaz, au fioul et aux groupes autonomes."},
  tender:{scope:"Contrats et concessions",facts:[["Demande non servie",numeric(p.shortage,"MW",2)],["Trésorerie",numeric(s.cash,"k€",0)],["Contrat de fourniture",active?"Engagement en cours":"Aucun engagement de ce type"]],reading:"Compare la prime annoncée au coût de la livraison et réserve de la capacité pour les clients prioritaires.",limit:"Une forte demande ou un incident après signature peut rendre le contrat déficitaire."}
 };
 return base[k];
}
function consultingStore(s){
 const c=s.consulting??={total:0,reports:[],dates:[]};
 c.next=Math.max(c.next??1,...c.reports.map(r=>(r.id??0)+1));
 for(const r of c.reports){
  r.id??=c.next++;
  r.kind??=Object.keys(AUDIT_BOOK).find(k=>AUDIT_BOOK[k].label===r.title)??null;
  r.site??=0;
 }
 return c;
}
function consultingOptions(s,r,p=preview(s)){
 const z=r.site??0,sectorPlants=s.plants.filter(a=>a.z===z&&a.readyAt<=s.t);
 const wiredCandidate=sectorPlants.find(a=>a.wireAt===null&&s.linked.includes(z)&&!needsHighLine(s,a));
 const worn=sectorPlants.filter(a=>(a.wear??0)>=.25&&!(a.repairUntil>s.t)&&!(a.inspection?.until>s.t)).sort((a,b)=>b.wear-a.wear)[0];
 const repair=worn?plantMaintenance(worn).find(x=>x.k==="certified"&&x.enabled):null;
 const project=s.projects.filter(q=>q.stage==="blocked"&&q.z===z).sort((a,b)=>b.seq-a.seq)[0],fund=project?projectMoney(s,project):null;
 const fleet=s.mining.fleet.filter(l=>(l.end==null||l.end>s.t)&&(l.site??0)===z).sort((a,b)=>Number(a.plan==="margin")-Number(b.plan==="margin"))[0];
 const common={cash:s.cash,z,linked:s.linked.includes(z),owns:s.owned.includes(z),linkCost:linkCost(z,s),linkBusy:s.links.some(a=>a.z===z),
  directLink:z>0&&!!lineQuoteSector(s,z,[],"standard")?.valid,hedge:fixedOffer(),hedgeActive:!!s.hedge,marketOn:s.marketOn,exchange:p.exchange,importPrice:p.importPrice,
  carbonPrice:p.prices.co2,carbonRoom:Number.isFinite(p.prices.co2),carbonAuto:s.carbon.auto,carbonBank:s.carbon.bank,credit:drawAvailable(s),
  wire:wiredCandidate?{id:wiredCandidate.id,fee:wireCost(wiredCandidate),name:assetSpec(wiredCandidate).name}:null,
  project:project?{id:project.seq,cost:fund.needed,eligible:!fund.creditPending&&fund.gap===0,name:assetSpec(project).name}:null,
  maintenance:repair?{id:worn.id,name:assetSpec(worn).name,fee:repair.fee,key:repair.k}:null,
  fleet:fleet?{id:fleet.id,name:"Lot "+fleet.id,plan:fleet.plan,bridgeActive:mineBridgeState(s,fleet)?.active}:null};
 return auditOptionMenu(r.kind,common).map(x=>{
  const receipt=r.done?.find(t=>t.key===x.key);
  if(receipt)return {...x,price:receipt.price,enabled:false,reason:"Cette mesure a déjà été appliquée pour ce rapport.",action:null};
  if(!x.action)return x;
  const a=x.action, token=[r.id,x.key,a.type,a.id??0,a.z??0,a.k??"x",Math.round(x.price*1e6)].join(".");
  return {...x,token};
 });
}
function consultingView(s){
 const c=consultingStore(s),p=c.reports.length?preview(s):null;
 return {total:c.total,reports:c.reports.map(r=>({...r,options:consultingOptions(s,r,p).map(({action,...o})=>o)}))};
}
function legacyProject(s,p){
 if(!p||!Number.isSafeInteger(p.id)||p.id<1||!Number.isFinite(p.readyAt)||!Object.hasOwn(types,p.k)||s.projects.some(q=>q.asset===p.id))return null;
 const done=p.readyAt<=s.t;if(done&&!p.legacyExpressReceipt)return null;
 return {seq:-p.id,asset:p.id,z:p.z,k:p.k,model:p.model,at:done?0:p.readyAt,deposit:0,stage:done?"done":"build",caseRecord:done?{done:p.readyAt}:undefined,
  reward:0,express:p.legacyExpress?{build:true}:undefined,expressHistory:p.legacyExpressReceipt?{build:p.legacyExpressReceipt}:undefined,
  detail:done?"Chantier historique livré.":p.legacyExpress??"Chantier antérieur au registre. Son échéance est suivie ici."};
}
function priorityQuote(s,q){
 if(q?.stage==="finance"&&Object.values(q.aids??{}).some(a=>a.status==="pending"))return null;
 if(!q?.at||q.at-s.t<=84||!["finance","permit","build"].includes(q.stage)||q.express?.[q.stage])return null;
 const fee=Math.max(75,Math.min(800,Math.round(assetSpec(q).cost*.027)));
 const left=q.at-s.t, saving=ratio=>Math.min(left-72,Math.round(left*ratio));
 const price=weather(s.t,s.archiveOffset,s.hq).btcEUR,cryptoValue=Math.ceil(fee*1.6),crypto=price>0?Math.ceil(cryptoValue*1000/price*1e6)/1e6:null;
 return {fee,crypto,cryptoValue,broker:Math.ceil(fee*.58),saving:saving(.48),brokerSaving:saving(.62),brokerRisk:.28,cashAvailable:s.cash};
}
function permitRisk(q){const base=q.k==="nuclear"?.43:q.k==="oil"?.34:q.k==="hvdc"?.27:q.k==="wind"?.22:.09;return Math.max(.01,base-(q.reward>0?.06:0)-(q.permitDocument?.effect??0));}
function permitExtras(s,q){
 if(s.difficulty!=="realistic"||q.stage!=="permit"||q.at<=s.t||q.permitDocument||permitRisk(q)<=.01)return [];
 const cost=Math.max(36,Math.min(300,Math.round(projectCost(q)*.011))), strong=["oil","nuclear","wind","hvdc"].includes(q.k);
 return [
  {key:"desserte",title:"Plan d’accès et de desserte",fee:cost,effect:.035,description:"Documente les accès au site et le tracé de desserte."},
  {key:"impact",title:"Étude des impacts locaux",fee:Math.round(cost*1.65),effect:strong?.085:.055,description:"Précise les nuisances et les mesures prévues."}
 ].map(o=>({...o,points:Math.round(1000*Math.min(o.effect,permitRisk(q)-.01))/10,affordable:s.cash>=o.fee}));
}
function projectMoney(s,q){
 const aidApproved=approvedProjectAid(q),needed=Math.max(0,projectCost(q)-(q.deposit??0)-(q.funded??0)-aidApproved);
 const pending=Object.values(q.aids??{}).filter(a=>a.status==="pending");
 const balance=s.cash,gap=needed?Math.max(0,needed-balance):0,creditSelected=q.financeChoice==="credit",bankRequest=s.funding?.kind==="loan";
 const creditAvailable=Math.floor(Math.min(needed,drawAvailable(s),10000)),creditPending=pending.length>0;
 const status=creditPending?"aid-pending":q.nordhavnFinance?"nordhavn":creditSelected&&needed>0?"credit-confirmation":gap>0?"cash-gap":q.stage==="blocked"?"ready":"preparing";
 const hold=s.creditWatch?.freeze?creditStatus(s):null;
 return {aidApproved,needed,creditAvailable,creditRate:levelOf(s).rate,creditPending,gap,balance,bankRequest,status,
  aidPendingAt:creditPending?Math.max(...pending.map(a=>a.at)):null,
  bankHold:hold?{label:hold.label,reviewAt:hold.reviewAt}:termArrears(s)?{label:"Une échéance de prêt est impayée.",reviewAt:null}:null,bankDecisionAt:bankRequest?s.funding.at:null,
  lastBankDecision:s.creditDecision?{approved:s.creditDecision.approved,amount:s.creditDecision.amount,at:s.creditDecision.at}:null,
  suggestedCredit:creditAvailable>=100?Math.min(creditAvailable,gap>0?Math.max(100,Math.ceil(gap)):creditAvailable):null};
}
function outstandingProjectAid(s,q){
 const {needed}=projectMoney(s,q);
 const encumbered=Object.values(q.aids??{}).filter(x=>x.status==="pending").reduce((sum,a)=>sum+a.amount,0);
 return Math.max(0,Math.min(Math.floor(needed-encumbered),Math.floor(projectCost(q)*AID_CUMUL-approvedProjectAid(q)-encumbered)));
}
function projectCurrentAidOffers(s,q){
 const room=outstandingProjectAid(s,q);
 return Object.fromEntries(Object.entries(projectAidOffer(s,q.k,q.z,projectCost(q))).map(([k,x])=>[k,room>0?{...x,amount:Math.min(room,x.amount)}:{...x,amount:0,eligible:false,availability:"limit",reason:"Le plafond de cumul ou le montant restant à financer est déjà couvert."}]));

}
const projectCashRound=n=>Math.round(n*1000)/1000;
function projectCancelQuote(s,q){
 if(!q||q.seq<1||!["finance","blocked","permit","approved","build"].includes(q.stage))return null;
 const works=q.stage==="build";
 let progress=null;
 if(works){
  const asset=s.plants.find(x=>x.id===q.asset);
  if(q.at<=s.t||q.k!=="hvdc"&&(!asset||asset.readyAt<=s.t))return null;
  const start=q.caseRecord?.build??q.at-Math.max(1,Math.round(assetSpec(q).days*288)+(q.siteInfo?.extraHours??0)*12);
  progress=clamp(Math.ceil((s.t-start)/Math.max(1,q.at-start)*20)*5,0,100);
 }
 const reserve=Math.max(0,q.funded??0),deposit=Math.max(0,q.deposit??0);
 const reserveRefund=projectCashRound(works?reserve*.8*(1-progress/100):reserve);
 const depositRefund=projectCashRound(["finance","blocked"].includes(q.stage)?deposit*.5:0);
 const refund=projectCashRound(reserveRefund+depositRefund);
 const loan=q.nordhavnFinance&&(s.termLoans??[]).find(l=>l.id===q.nordhavnFinance.loanId&&l.nordhavnProject===q.seq);
 const debt=q.nordhavnFinance?Math.max(0,loan?.balance??0):Math.min(legacyDebt(s),Math.max(0,q.credit??0)),repay=projectCashRound(Math.min(refund,debt));
 const cashBack=projectCashRound(refund-repay),creditLeft=projectCashRound(debt-repay);
 const key=[q.stage,progress??0,depositRefund*1000,reserveRefund*1000,repay*1000,creditLeft*1000].map(x=>typeof x==="number"?Math.round(x):x).join(".");
 return {key,depositRefund,reserveRefund,depositLoss:projectCashRound(deposit-depositRefund),reserveLoss:projectCashRound(reserve-reserveRefund),repay,cashBack,creditLeft,progress};
}
const PROJECT_WINDOW=5*288;
const PROJECT_EVENTS=[
 {k:"battery",title:"Réserve pour les heures de pointe",brief:"Le territoire cherche une batterie pour limiter sa dépendance aux importations aux heures de pointe.",time:12},
 {k:"solar",title:"Programme de production locale",brief:"La collectivité cherche un parc solaire pour renforcer son offre électrique en journée.",time:13},
 {k:"wind",title:"Renfort du mix régional",brief:"Le territoire cherche une production complémentaire aux centrales existantes et ouvre un dossier éolien.",time:15},
 {k:"hydro",title:"Valorisation d’un ouvrage hydraulique",brief:"Un programme local cherche à exploiter une capacité hydraulique supplémentaire.",time:17}
];
function projectOpportunities(s){
 if(s.hq==null)return [];
 const cycle=Math.max(0,Math.floor(s.t/PROJECT_WINDOW)),expires=(cycle+1)*PROJECT_WINDOW;
 return s.owned.flatMap(z=>{
  const id="proj-"+cycle+"-"+z, previous=s.projects.find(q=>q.opportunity?.id===id);
  if(previous)return [{...previous.opportunity,z,k:previous.k,model:previous.model??"",name:assetSpec(previous).name,place:zoneAt(s,z).name,status:"filed",seq:previous.seq}];
  const start=(cycle+z+Math.floor(hash(z*47+23)*PROJECT_EVENTS.length))%PROJECT_EVENTS.length;
  for(let i=0;i<PROJECT_EVENTS.length;i++){
   const event=PROJECT_EVENTS[(start+i)%PROJECT_EVENTS.length],k=event.k,model="";
   const quote=buildQuote(s,k,z,model);
   if(!quote?.allowed)continue;
   const bonus=Math.min(1250,Math.floor(quote.cost*(.08+((cycle+z)%3)*.02)));
   return [{id,k,z,model,title:event.title,brief:event.brief,expires,deadline:expires+event.time*288,bonus,
    cost:quote.cost,deposit:Math.min(1500,Math.round(quote.cost*.06)),name:assetSpec({k,model}).name,place:zoneAt(s,z).name,status:"open"}];
  }
  return [];
 });
}
function projectsTick(n){
 if(n.hq!=null&&n.t>0&&n.t%PROJECT_WINDOW===0){
  const count=projectOpportunities(n).filter(x=>x.status==="open").length;
  if(count)add(n,"Nouvelles opportunités de chantier : "+count+" proposition(s) dans Projets & Contrats.");
 }
 for(const q of n.projects){
  settleProjectAid(n,q);
  if(!q.at||q.at>n.t)continue;
  const k=assetSpec(q), place=zoneAt(n,q.z).name;
  if(q.stage==="finance"){
   const pending=Object.values(q.aids??{}).filter(x=>x.status==="pending");
   if(pending.length){q.at=Math.max(...pending.map(x=>x.at));continue;}
   if(q.financeChoice==="credit"&&projectMoney(n,q).needed>0){q.stage="blocked";q.at=0;(q.caseRecord??={}).blocked=n.t;q.detail="En attente de ton accord sur le crédit affecté. Aucun tirage exécuté.";continue;}
   const reserve=q.nordhavnFinance?0:projectMoney(n,q).needed;
   if(reserve>0&&n.cash<reserve){q.stage="blocked";q.at=0;(q.caseRecord??={}).blocked=n.t;q.detail="Trésorerie insuffisante : dossier suspendu.";add(n,k.name+" · financement incomplet à "+place+".");continue;}
   bankPost(n,-reserve,"Budget réservé · "+k.name+" à "+place);q.funded=(q.funded??0)+reserve;q.stage="permit";q.at=n.t+(n.difficulty==="realistic"?288:96);(q.caseRecord??={}).permit=n.t;
   if(q.financeDecisionAt!=null){q.permitDecisionAt=q.financeDecisionAt+(n.difficulty==="realistic"?288:96);delete q.financeDecisionAt;}
   q.detail=q.nordhavnFinance?"Dépôt financé par Nordhavn. Le solde ne sera tiré qu’au lancement, après autorisation.":"Dossier déposé et examen municipal en cours.";add(n,k.name+" · permis déposé à "+place+".");continue;
  }
  if(q.stage==="permit"){
   if(n.difficulty==="realistic"&&hash(q.seq*41+(q.permitDecisionAt??q.at)+q.z*7)<permitRisk(q)){
    q.released=q.funded;const repay=Math.min(legacyDebt(n),q.credit??0);n.debt-=repay;bankPost(n,q.funded-repay,"Fonds libérés après refus du permis · "+k.name);q.creditReturned=repay;for(const x of Object.values(q.aids??{}))if(x.status==="approved"){x.status="withdrawn";x.reason="Aide annulée après le refus du permis.";}q.stage="refused";q.at=0;(q.caseRecord??={}).refused=n.t;q.detail="Autorisation refusée. Financement libéré ; frais de dossier non remboursés.";add(n,k.name+" · permis refusé à "+place+".");continue;
   }
   q.stage="approved";q.at=0;(q.caseRecord??={}).approved=n.t;q.detail="Permis accordé. Tu peux lancer le chantier.";add(n,k.name+" · permis obtenu à "+place+".");continue;
  }
  if(q.stage==="build"){
   q.stage="done";q.at=0;(q.caseRecord??={}).done=n.t;
   if(q.k==="hvdc"){
    const route=q.siteInfo?.networkRoute;
    if(!route){q.detail="Réception bloquée : tracé contractuel manquant.";continue;}
    if(n.gridRoutes?.[q.z]?.voltage!=="hvdc"){
     (n.gridRoutes??={})[q.z]={...route,at:n.t,cost:q.budget,project:q.seq};
     if(!n.linked.includes(q.z))n.linked.push(q.z);
     q.caseRecord.online=n.t;add(n,place+" · interconnexion HVDC en service.");
    }
    q.detail="Interconnexion HVDC réceptionnée et en service. Relève le transit et les pertes dans Conduite.";
   }else q.detail="Chantier livré. Raccorde l’installation dans Installations, puis démarre-la.";
  }
 }
 // Terminal cases are archived in the register, not deleted from the campaign.
}
function publicProjects(s){
 const legacy=s.plants.map(p=>legacyProject(s,p)).filter(Boolean);
 return {fleetTicker:mineTicker("BTC"),orivoltTotal:(s.mining.sideWallet?.BTC??0)+s.mining.wallet,offers:zoneList(s).map((_,z)=>municipal(s,z)),opportunities:projectOpportunities(s),projects:[...legacy,...s.projects].map(({financeDecisionAt,permitDecisionAt,...q})=>{
  const a=s.plants.find(p=>p.id===q.asset),working=["finance","blocked"].includes(q.stage);
  const aidOptions=working?Object.entries(projectCurrentAidOffers(s,q)).flatMap(([key,x])=>{
   if(q.aids?.[key])return [];
   if(key==="municipal"&&(q.reward||q.opportunity))return [{...x,key,eligible:false,amount:0,availability:"criteria",
    reason:q.reward?"Ce dossier prévoit déjà une prime municipale conditionnée à la mise en service.":"Ce dossier relève d’une opportunité territoriale avec sa propre prime."}];
   return [{key,...x}];
  }):[];
  const aidBlocker=!working?(q.seq<0?"Cet ouvrage existait avant l’ouverture d’un dossier de financement.":"Les nouvelles demandes se déposent au montage financier, avant le permis.") :
    !aidOptions.length?"Tous les guichets ont déjà été sollicités pour ce dossier.":null;
  return {...q,cancelOffer:projectCancelQuote(s,q),name:assetSpec(q).name,place:zoneAt(s,q.z).name,cost:projectCost(q),baseCost:assetSpec(q).cost,capacity:assetSpec(q).cap,terrain:q.siteInfo??null,
   capital:working?projectMoney(s,q):null,aidCap:Math.floor(projectCost(q)*AID_CUMUL),aidPriority:working?Object.keys(q.aids??{}).map(key=>projectAidPriorityQuote(s,q,key)).filter(Boolean):[],aidOptions,aidBlocker,permitExtras:permitExtras(s,q),permitRisk:s.difficulty==="realistic"&&q.stage==="permit"?Math.round(1000*permitRisk(q))/10:null,
   worksPlan:q.stage==="approved"?Math.round(assetSpec(q).days*288)+(q.siteInfo?.extraHours??0)*12:null,
   connection:a?{id:a.id,on:a.on,ready:a.readyAt,wireAt:a.wireAt??null,needsHighVoltage:needsHighLine(s,a),legacy:a.wireAt===undefined,linked:s.linked.includes(a.z),price:wireCost(a),affordable:s.cash>=wireCost(a),repairUntil:a.repairUntil??0,wear:a.wear??0}:null,
   expressOffer:priorityQuote(s,q),detail:q.stage==="done"&&a?(a.on?"Installation en service.":a.wireAt===null?"Chantier livré. Raccordement manuel requis.":a.wireAt>s.t?"Raccordement en cours.":"Raccordée, en attente d’un démarrage manuel."):q.detail};})};
}
const defenseCost=420, attackRiskCost=1500;
const BUSINESS_THREATS={
 legacy:{title:"Offensive commerciale",move:"Le concurrent tente de reprendre tes contrats existants.",response:"Déposer une contre-offre",closed:"Contre-offre déposée",base:1500,ratio:.28,rep:8,gain:2,hours:18},
 discount:{title:"Guerre des prix",move:"Des contrats de fourniture arrivent à renouvellement. Le concurrent propose un prix inférieur sur le secteur.",response:"Garantir les tarifs clients",closed:"Offre de fidélisation déposée",base:740,ratio:.34,rep:7,gain:2,hours:15},
 tender:{title:"Contestation d’un appel d’offres",move:"Le concurrent conteste la solidité de ton offre. Un dossier technique indépendant peut rétablir sa recevabilité.",response:"Faire vérifier l’offre",closed:"Vérification mandatée",base:1160,ratio:.25,rep:5,gain:1,hours:24},
 supply:{title:"Pression sur l’approvisionnement",move:"Le concurrent réserve des volumes auprès du fournisseur local. Tes prochains achats passent sur un tarif de remplacement.",response:"Sécuriser un second fournisseur",closed:"Fournisseur de réserve mandaté",base:1270,ratio:.47,rep:2,gain:0,hours:12},
 capacity:{title:"Bataille pour la capacité réseau",move:"Le concurrent fait une offre prioritaire sur un créneau de transit déjà convoité. Sans alternative, tu paieras le surcoût d’acheminement.",response:"Réserver un trajet de repli",closed:"Capacité de repli réservée",base:930,ratio:.25,rep:3,gain:0,hours:14},
 financing:{title:"Pression sur les créanciers",move:"Le concurrent tente de capter les financements disponibles du secteur. Tes renouvellements seraient renégociés avec un surcoût.",response:"Fournir les garanties",closed:"Garanties complémentaires déposées",base:580,ratio:.32,rep:4,gain:1,hours:30}
};
function publicThreat(s){
 const h=s.hostile,r=h&&s.rivals[h.i];
 if(!r||r.acquired)return null;
 const spec=BUSINESS_THREATS[h.kind]??BUSINESS_THREATS.legacy;
 return {name:r.name,at:h.at,defended:!!h.defended,title:spec.title,move:spec.move,response:spec.response,closed:spec.closed,
  cost:h.cost??defenseCost,risk:h.risk??attackRiskCost,rep:h.rep??8,place:Number.isInteger(h.z)?zoneAt(s,h.z).name:null};
}
const RIVAL_GRACE_DAYS=10, RIVAL_REPEAT_DAYS=28;
function scheduleRivalThreat(s,day,p,rivals){
 const lastSettled=Number.isSafeInteger(s.hostileResult?.at)?Math.floor(s.hostileResult.at/288):null;
 const next=Math.max(s.hostileNextDay??3,lastSettled===null?3:lastSettled+RIVAL_GRACE_DAYS);
 if(s.hostile||day<next||!rivals.length||hash(day*32+s.rep)>=.48)return;
 const w=p.w,r=rivals[Math.floor(hash(day*53+s.rep*17)*rivals.length)]??rivals[0];
 const focus=rivalDefs[r.i]?.focus??0, z=s.owned.includes(focus)?focus:s.owned[Math.floor(hash(day*43+r.i)*s.owned.length)]??0;
 const contested=p.exchange>0&&p.imported>=p.exchange*.85;
 const seenAt=k=>s.hostileHistory?.[k+":"+z]??-Infinity;
 const eligible=Object.keys(BUSINESS_THREATS).filter(k=>k!=="legacy"&&k!==s.hostileLast&&day-seenAt(k)>=RIVAL_REPEAT_DAYS&&
  (k!=="discount"||s.supplyHome)&&(k!=="financing"||s.debt>0||s.funding)&&(k!=="capacity"||contested));
 if(!eligible.length)return;
 const context={discount:r.gen==="solar"?1.8:1,tender:r.gen==="hydro"||s.missionActive?2:1,supply:r.gen==="gas"||p.imported>15?2:1,capacity:s.linked.length>1?1.8:1,financing:s.debt>5000?1.7:1};
 let point=hash(day*67+r.i*19)*eligible.reduce((v,k)=>v+context[k],0);
 const kind=eligible.find(k=>(point-=context[k])<0)??eligible.at(-1), spec=BUSINESS_THREATS[kind];
 const pressure=clamp((w.price+40)/155,.65,1.6),weight=clamp((zoneAt(s,z).d??30)/55,.55,1.6),rival=clamp(r.cap/52,.68,1.55);
 const multiplier=kind==="supply"?pressure*rival:kind==="capacity"?pressure*weight:kind==="financing"?clamp((s.debt+3200)/9000,.62,1.9):weight*rival;
 const risk=Math.round(spec.base*multiplier*(.86+hash(day*89+r.i)*.35)/10)*10;
 const severity=Math.max(1,Math.min(12,spec.rep+(s.difficulty==="realistic"?1:0)+(z===focus?1:0)));
 const cost=Math.max(kind==="capacity"?25:100,Math.round(risk*spec.ratio/5)*5);
 s.hostile={i:r.i,z,kind,at:s.t+(spec.hours+Math.floor(hash(day*31+r.i)*5))*12,defended:false,cost,risk,rep:severity};
 (s.hostileHistory??={})[kind+":"+z]=day;
 s.hostileLast=kind;s.hostileNextDay=day+RIVAL_GRACE_DAYS+Math.floor(hash(day*59+r.i)*9);
 rivalPublicNote(r,s.t,"concurrence",spec.title+" · "+zoneAt(s,z).name+".",z);
 add(s,r.name+" : "+r.last+" Voir la décision à prendre dans Incidents.");
 if(!s.safeFlag){
  criticalPause(s,r.last,r.name+" a lancé une opération. Consulte le coût, l’échéance et les options dans Incidents.");
  if(s.clockNotice?.at===s.t&&s.clockNotice.heading===r.last)s.clockNotice.rival=true;
  if(s.safeFlag?.heading===r.last)s.safeFlag.rival=true;
 }
}
function criticalPause(s,heading,detail,tab="ops"){
 if(s.rule==="solo"||s.rule==="rivals"){if(s.clockPolicy==="notify"&&!s.shift)s.clockNotice={heading,detail,tab,at:s.t};else s.safeFlag={heading,detail,tab};}
}
const NUCLEAR_DAY=288, NUCLEAR_CONTROL=350;
const nuclearPilotSpec={name:"Pilote nucléaire VD-N24",cap:24,cost:5200,days:45,hint:"24 MW installés ; la puissance réelle dépend du moteur et de la disponibilité."};
const nuclearTerms={
 file:["Déposer le dossier · 250 k€","250 k€ seront débités. Étude réseau et consultation locale prennent jusqu’à 14 jours de campagne. Aucune aide immédiate."],
 priority:["Passer l’étude en priorité","Sans frais. L’État ramène à 48 h maximum le délai restant de l’étude réseau et de la consultation, sans sauter la licence."],
 permit:["Demander la licence de construction","8 jours d’instruction. 1,2 M€ à la délivrance de la licence."],
 standard:["Signer le chantier standard · 45 j","4,2 M€ d’aide et 5,2 M€ de travaux, répartis sur quatre jalons. Garde une marge totale de 1,35 M€, contrôle inclus."],
 accelerated:["Signer le chantier accéléré · 32 j","4,2 M€ d’aide et 5,34 M€ de travaux, répartis sur quatre jalons. Garde une marge totale de 1,49 M€, contrôle inclus."],
 resume:["Reprendre le chantier","Le prochain jalon peut être réglé si la trésorerie couvre sa part nette. Le calendrier est décalé du temps de suspension."],
 cancel:["Examiner l’abandon du pilote","Les travaux et les versements futurs s’arrêtent. Le décompte ci-dessous est confirmé séparément."],
 delay:["Accepter le retard · 7 j","Aucun débit. La livraison est repoussée de 7 jours."],
 expedite:["Changer de transporteur · 90 k€","90 k€ seront débités, sans toucher à la réserve de contrôle. Les sept jours de retard sont évités."],
 inspect:["Commander le contrôle · 350 k€","350 k€ seront débités ; cinq jours d’essais réseau et d’instruction de l’autorisation d’exploiter."],
 commission:["Mettre le pilote en service","Le pilote rejoint ton réseau. L’État verse la dernière tranche de 3 M€. L’exploitation aura ses propres coûts."],
};
// Explicit program accounting. A plan is created only when signing a new
// construction contract; old pre-paid programs never replay these milestones.
function nuclearConstructionPlan(k,start){
 const accelerated=k==="accelerated",days=accelerated?32:45,cost=accelerated?5340:5200;
 const aids=[1260,1260,1050,630], portions=[.30,.30,.25];
 const bills=portions.map(x=>Math.round(cost*x));bills.push(cost-bills.reduce((a,b)=>a+b,0));
 return ["Commande des travaux","Ingénierie validée","Équipements réceptionnés","Livraison de l’ouvrage"].map((label,i)=>({
  label,at:start+[0,Math.floor(days/3),Math.floor(days*2/3),days][i]*NUCLEAR_DAY,aid:aids[i],cost:bills[i],paidAt:null}));
}
const nuclearNext=d=>d.plan?.find(x=>x.paidAt===null);
function nuclearSettle(s,d,line){
 if(!line||line.paidAt!==null||s.t<line.at||(line.cost>line.aid&&s.cash<line.cost-line.aid))return false;
 line.paidAt=s.t;d.paid+=line.aid;d.spent=(d.spent??250)+line.cost;
 bankPost(s,line.aid,"VD-N24 · aide de chantier : "+line.label);
 bankPost(s,-line.cost,"VD-N24 · facture de chantier : "+line.label);
 add(s,"VD-N24 · "+line.label+" : "+line.aid+" k€ d’aide et "+line.cost+" k€ de travaux enregistrés.");
 return true;
}
function nuclearShift(d,delta){
 d.at+=delta;
 for(const line of d.plan??[])if(line.paidAt===null)line.at+=delta;
 if(d.incidentAt!=null)d.incidentAt+=delta;
}
function nuclearCancelQuote(s,d){
 if(!d||!["studies","permit","licensing","build","construction","funding","incident","delivered","inspection","licensed"].includes(d.stage))return null;
 const asset=d.asset==null?null:s.plants.find(p=>p.id===d.asset&&p.k==="nuclear"&&p.statePilot===true);
 if(d.asset!=null&&(!asset||asset.on))return null;
 const legacy=d.asset!=null&&!Array.isArray(d.plan);
 const paid=d.paid??0,spent=legacy?null:d.spent??250;
 const aidToReturn=legacy?0:Math.max(0,paid-spent);
 const pending=(d.plan??[]).filter(line=>line.paidAt===null);
 const remainingCost=pending.reduce((total,line)=>total+line.cost,0);
 const fee=Math.min(250,Math.ceil(remainingCost*.05));
 const total=aidToReturn+fee;
 return {key:["vdn",d.stage,d.asset??0,paid,spent??0,fee,d.openedAt??0].join(":"),paid,spent,legacy,aidToReturn,fee,total,
  aidCancelled:8400-paid,remainingCost,asset:d.asset??null,cashAfter:s.cash-total};
}
function nuclearEligible(s){return s.hq==="aix"&&s.owned.includes(0)&&s.linked.includes(0);}
function nuclearDecision(s,k){
 const d=s.nuclearProgram, stage=d?.stage??"offer";
 if(!Object.hasOwn(nuclearTerms,k))return "Décision inconnue.";
 if(k==="cancel")return nuclearCancelQuote(s,d)?"":"Aucun règlement d’abandon disponible à cette étape.";
 if(!nuclearEligible(s))return "Le programme requiert le siège et une concession raccordée au Pays d’Aix.";
 switch(k){
 case "file":
  if(stage!=="offer")break;
  return s.cash>=250?"":"Il manque de trésorerie pour les études.";
 case "priority":
  if(stage!=="studies")break;
  if(d.studyPrioritized)return "Le dossier est déjà prioritaire.";
  return d.at-s.t>2*NUCLEAR_DAY?"":"Il reste déjà 48 h ou moins ; la priorité ne ferait pas gagner de temps.";
 case "permit": if(stage==="permit")return "";break;
 case "standard":case "accelerated":
  if(stage!=="build")break;
  if(s.plants.filter(p=>p.z===0).length+s.projects.filter(q=>q.z===0&&["finance","blocked","permit","approved"].includes(q.stage)).length>=24)return "Le secteur a atteint sa limite d’installations.";
  return s.cash>=((k==="standard"?5200:5340)-4200)+NUCLEAR_CONTROL?"":"Il manque de trésorerie pour les travaux et le contrôle.";
 case "resume": {
  if(stage!=="funding")break;
  const line=nuclearNext(d);
  return line&&s.cash>=Math.max(0,line.cost-line.aid)?"":"La trésorerie ne couvre pas encore la prochaine facture nette.";
 }
 case "delay": if(stage==="incident")return "";break;
 case "expedite":
  if(stage!=="incident")break;
  return s.cash>=NUCLEAR_CONTROL+90?"":"La trésorerie ne permet pas de garder la réserve de contrôle.";
 case "inspect":
  if(stage!=="delivered")break;
  return s.cash>=NUCLEAR_CONTROL?"":"Il manque de trésorerie pour le contrôle.";
 case "commission":{
  if(stage!=="licensed")break;
  const p=s.plants.find(p=>p.id===d.asset&&p.statePilot===true);
  return p&&!p.on&&p.readyAt<=s.t&&p.wear<100&&!p.inspection&&p.repairUntil<=s.t?"":"Le pilote n’est pas disponible pour la mise en service.";
 }
 }
 return "Cette étape ne peut pas être exécutée à l’état actuel du dossier.";
}
function publicNuclearCampaign(s,p){
 const d=s.nuclearProgram,stage=d?.stage??"offer";
 const cancel=nuclearCancelQuote(s,d);
 const ids={offer:["file"],studies:d?.studyPrioritized?[]:["priority"],permit:["permit"],build:["standard","accelerated"],funding:["resume"],incident:["delay","expedite"],delivered:["inspect"],licensed:["commission"]}[stage]??[];
 return {stage,at:d?.at??null,openedAt:d?.openedAt??null,asset:d?.asset??null,
   paid:d?.paid??0,studyPrioritized:!!d?.studyPrioritized,power:d?.asset?p?.powers?.[d.asset]??0:0,eligible:nuclearEligible(s),
   plan:d?.plan??null,legacy:!!d?.asset&&!d.plan,cancel,cancellation:d?.cancellation??null,
   canRushClock:!["cancelled","funding","incident"].includes(stage),
   steps:[...ids,...(cancel?["cancel"]:[])].map(k=>({k,label:nuclearTerms[k][0],detail:nuclearTerms[k][1],reason:nuclearDecision(s,k),
     ...(k==="cancel"?{quote:cancel.key}:{} )}))};
}
function nuclearStateTick(s){
 const d=s.nuclearProgram;
 if(!d)return;
 if(d.stage==="studies"){
  if(s.t===(d.opinionAt??d.openedAt+7*NUCLEAR_DAY))add(s,"VD-N24 · avis du réseau favorable. La consultation se poursuit.");
  if(s.t>=d.at){d.stage="permit";d.at=null;add(s,"VD-N24 · consultation terminée. Tu peux demander la licence.");}
 }else if(d.stage==="licensing"&&s.t>=d.at){
  d.stage="build";d.at=null;d.paid=1200;
  bankPost(s,1200,"VD-N24 · tranche 1 : licence de construction");
  add(s,"VD-N24 · licence de construction délivrée, 1 200 k€ versés.");
 }else if(d.stage==="construction"){
  const next=nuclearNext(d);
  if(next&&s.t>=next.at&&(!d.incidentAt||next.at<=d.incidentAt)){
   if(!nuclearSettle(s,d,next)){
    d.stage="funding";d.holdSince=s.t;
    add(s,"VD-N24 · chantier suspendu : trésorerie insuffisante pour "+next.label.toLowerCase()+". Les prochains paiements restent en attente.");
   }
  }
  if(d.stage==="construction"&&d.incidentAt&&s.t>=d.incidentAt){
   d.stage="incident";d.remaining=Math.max(1,d.at-s.t);d.holdSince=s.t;d.incidentAt=null;d.at=null;
   add(s,"VD-N24 · retard fournisseur. Choisis de maintenir la livraison ou de changer de transporteur.");
  }else if(d.stage==="construction"&&s.t>=d.at&&!nuclearNext(d)){d.stage="delivered";d.at=null;}
  else if(d.stage==="construction"&&s.t>=d.at){
   // Drafts can be resumed after a clock jump. Still post one milestone at a time.
   const p=s.plants.find(p=>p.id===d.asset);
   if(p)p.readyAt=s.t+1;
  }
 }else if(d.stage==="inspection"&&s.t>=d.at){
  d.stage="licensed";d.at=null;
  add(s,"VD-N24 · essais acceptés et autorisation d’exploiter délivrée. Le démarrage reste manuel.");
 }
 if(d.stage==="incident"||d.stage==="funding"){
  const p=s.plants.find(p=>p.id===d.asset);
  if(p)p.readyAt=s.t+(d.stage==="incident"?d.remaining+7*NUCLEAR_DAY:Math.max(1,d.at-d.holdSince));
 }
}

// Keep metered load and output on the same simulated clock; no interpolated spikes.
function recordIndustrialTelemetry(s,key,t,powerMW,dt,output){
 const book=s.industrialTelemetry??={};
 const series=book[key]??=[];
 series.push({tick:t,powerKW:powerMW*1000,energyKWh:powerMW*1000*dt,output});
 if(series.length>12)series.splice(0,series.length-12);
}
// Observation only: record the same settled sales as fleetSales; never attribute
// a later wallet sale to a lot. Allocated operating costs are not a bank debit.
function recordMineObservedFinance(n,rows,dt){
 for(let i=0;i<rows.length;i++){
  const lot=n.mining.fleet[i],r=rows[i];
  if(!lot||lot.id!==r.id)continue;
  const d=lot.observedFinance??={from:n.t,through:n.t,soldEUR:0,operatingEUR:0,opportunityEUR:0,activeMWh:0};
  d.through=n.t+1;
  d.soldEUR+=r.soldEURStep;
  d.operatingEUR+=r.runningCostPerHour*dt;
  d.opportunityEUR+=r.opportunityHour*dt;
  d.activeMWh+=r.mw*dt;
  if(lot.poolContract&&lot.poolContract!=="legacy"){
   const readings=lot.telemetry??=[];
   readings.push({tick:n.t,powerKW:r.mw*1000,energyKWh:r.mw*1000*dt,hash:r.effectiveRate,acceptedHash:r.poolContract.acceptedHash});
   if(readings.length>12)readings.splice(0,readings.length-12);
  }

 }
}
function tick(n){
enrich(n);if(n.hq===null)return n;const p=preview(n,true), prev=n.t;
const diagnosticStart={cash:n.cash,debt:n.debt,ledgerNext:n.bankLedger?.next??0};
const fissionEnergy={at:prev,legacyNuclearMWh:0,smrMWh:0,advancedNuclearMWh:0,thoriumMWh:p.thoriumMW*STEP,phase:MUTATION7.phase(n)};
for(const a of n.plants)if(a.k==="nuclear"){
 const key=a.model==="smr"?"smrMWh":a.model==="base_tranche"?"advancedNuclearMWh":"legacyNuclearMWh";
 fissionEnergy[key]+=(p.powers[a.id]??0)*STEP;
}
if(n.fission7||fissionEnergy.thoriumMWh||fissionEnergy.legacyNuclearMWh||fissionEnergy.smrMWh||fissionEnergy.advancedNuclearMWh){
 const f=LOT7_FISSION_FINANCE.tick(n.fission7,fissionEnergy);
 if(!f.ok)throw Error(f.reason);n.fission7=f.state;
}
if(p.research7Plan){
 const v=RESEARCH7.tick(n.research7,p.research7Plan,{auxByPilot:p.research7Aux,outputByPilot:p.research7Power});
 n.research7=v.portfolio;
}
if(n.mix7){
 MUTATION7.milestones(n);
 n.mix7.assets=n.mix7.assets.map(x=>{
  const row=p.mix7Rows.find(r=>r.id===x.id);if(!row)return x;
  const {next,...lastFlow}=row;return {...next,lastFlow};
 });
}
const mutationCashFlows={};
if(n.compute7&&p.compute7Context)n.compute7.lastRows=COMPUTE7.settle(n,p.compute7Context,p.compute7Alloc,(c,m)=>{
 const key=m.kind==="compute7-reward"?"compute7HPC":"compute7SLA";
 mutationCashFlows[key]=(mutationCashFlows[key]??0)+c;
});
if(p.mix7Heat>0)mutationCashFlows.mix7Heat=Math.round(p.mix7Heat*38*100);
if(p.mix7Gas>0)for(const f of p.mix7Rows)if(f.depotId!=null&&f.gasInjectedMWh>0){
 const depot=n.fuelInfrastructure.find(d=>d.id===f.depotId);
 if(depot)depot.stock+=f.gasInjectedMWh;
}
for(const a of n.plants)if(p.nuclearAdvanced[a.id]){
 a.nuclearAdvanced=NUCLEAR_ADV.advance(a,p.nuclearAdvanced[a.id],p.powers[a.id]??0);
 if(a.lot7Maintenance?.readyAt<=prev){delete a.lot7Maintenance;a.wear=Math.min(a.wear??0,5);add(n,assetSpec(a).name+" : maintenance planifiée terminée.");}
}
if(n.greenH2Hubs)n.greenH2Hubs=n.greenH2Hubs.map(h=>{
 const applied=p.h2Advanced[h.z];return applied?{...applied.hub,lastFlow:applied.flow}:h;
});
// A bounded presentation history. No value is read back by the simulation.
const uiTicks=Array.isArray(n.uiTickHistory)?n.uiTickHistory.slice(-23):[];
uiTicks.push([prev,p.demand,p.output,p.powerPrice,p.prices.co2,p.mineMW,
 (p.chia.rows??[]).reduce((watts,r)=>watts+r.kw,0)*1000,
 (typeof xchReferencePriceCents==="function"?xchReferencePriceCents(prev)/100:null)]);
n.uiTickHistory=uiTicks;
if(n.energyCrisis){
 if(p.crisis.active&&prev%12===0){
  const history=Array.isArray(n.energyCrisis.history)?n.energyCrisis.history:[];
  n.energyCrisis.history=[...history.slice(-47),[prev,p.prices.gas,p.powerPrice,p.imported,p.exchange]];
 }
 const phase=p.crisis.phase;
 if(n.energyCrisis.lastPhase!==phase){
  add(n,p.crisis.active?"Choc 2022 · "+phase+" : gaz "+round(p.prices.gas)+" €/MWh thermique, électricité "+p.powerPrice+" €/MWh.":"Choc 2022 terminé : prime gazière et contrainte d’interconnexion levées.");
  n.energyCrisis.lastPhase=phase;
 }
}
for(const r of p.fleetRows)if(r.auto||r.hostedAuto?.enabled){
 const lot=n.mining.fleet.find(l=>l.id===r.id), cfg=r.auto?lot?.autoDispatch:lot?.hostedAutoDispatch, mode=(r.auto??r.hostedAuto).mode;
 if(cfg&&cfg.lastMode!==mode){cfg.lastMode=mode;cfg.since=prev;}
}
if(n.fuels.h2Plants.length)recordIndustrialTelemetry(n,"h2",n.t,p.h2MW,STEP,p.h2Made);
recordMineObservedFinance(n,p.fleetRows,STEP);mineRecordBlocks(n,p.fleetRows,STEP);mineRecordBridge(n,p.fleetRows);mineWearTick(n,p.fleetRows,STEP);
if(typeof mineResearchRunning==="function")mineResearchRunning(n,p.fleetRows);
if(typeof mineMarketResearchTick==="function")mineMarketResearchTick(n,{notify:t=>add(n,t),publicNote:rivalPublicNote,
 roll:(i,opened)=>hash(i*11.2+opened*.007+19.7),canRun:a=>{const v=mineReprice(a,p.w);return v[0]>0&&v[1]>0&&v[2]>0;}});
const forwardVariation={},forwardOther=[];
if(n.forwards?.contracts.some(x=>x.status==="open"&&prev>=x.startTick)){
 FORWARDS.tick(n,forwardMarketContext(n,p),(amount,m)=>{
  if(m.kind==="forward-difference"){
   const key=m.product==="gas"?"forwardGasSettlement":"forwardElectricitySettlement";
   forwardVariation[key]=(forwardVariation[key]??0)+amount;
  }else forwardOther.push([amount,m]);
 });
}
bankRun(n,p,Object.fromEntries(Object.entries({...forwardVariation,...mutationCashFlows}).map(([k,v])=>[k,v/100000])));
for(const [amount,m] of forwardOther)bankPost(n,amount/100000,forwardLabel(m));
accordNDHSettle(n,p,prev);
ppaSettle(n,p);chiaTick(n,STEP,bankPost,p.chia,p.importPrice);if(typeof gpuTick==="function")gpuTick(n,p.compute,(amount,label)=>bankPost(n,amount,label),msg=>add(n,msg));n.carbon.bank+=n.carbon.auto?p.carbonGap-p.direct:-p.direct;n.carbon.direct+=p.direct;n.carbon.expense+=p.carbonCost;n.fuels.gas-=p.gasReserveUse+p.fleetGas;n.fuels.oil-=p.oilReserveUse+p.fleetOil;n.fuels.h2Made+=p.h2Made;n.unservedCritical+=p.client.critical.unserved*STEP;n.flexEnergy+=p.flexMW*STEP;if(p.flexMW>.001)n.flexTicks++;systemAlerts(n,p);n.mining.totalBTC+=p.btc;n.mining.totalMWh+=p.legacyMW*STEP;n.mining.fleetEnergy+=(p.mineMW-p.legacyMW+p.fleetRemote+p.fleetIsolated)*STEP;n.mining.fleetFiat+=p.fleetSales;for(const [a,o] of Object.entries(p.fleetProduction))mineLedgerMined(n,a,o.units,o.autoUnits,o.autoCash);if(n.mining.autosell&&p.miningFiat>0)mineLedgerLegacyAuto(n,p.btc,p.miningFiat);for(const [a,u] of Object.entries(p.fleetTokens))if(u>0)cryptoRetainMined(n,a,u);n.mining.totalFiat+=p.miningFiat;if(!n.mining.autosell)n.mining.wallet+=p.btc;n.sold+=p.sold;n.demand+=p.demand*STEP;n.dailyServed+=p.sold;n.dailyDemand+=p.demand*STEP;n.em+=p.em;n.generated+=p.generated;n.charge=p.charge;n.batteryBalances=p.batteryBalances;
n.rep=clamp(n.rep+(p.coverage>=99.9?.12:-.8*(1-p.coverage/100))*STEP,0,100);
n.plants.forEach(a=>{if(a.k==="wind"){const wind=p.w.loc?.[a.z].wind??p.w.wind*zoneAt(n,a.z).wind;if(wind>=22.5)a.storm=true;else if(wind<=20)a.storm=false;}if(a.on&&a.readyAt<=prev&&wired(a,prev)&&a.repairUntil<=prev&&n.linked.includes(a.z)){const out=p.powers[a.id]??0;if(out>0||a.k==='battery')a.wear=Math.min(100,a.wear+(a.k==="gas"?.026:.01)*STEP);if(a.wear>=100&&a.on){a.on=false;add(n,assetSpec(a).name+" : arrêt, révision nécessaire.");}}});n.t++;
if(typeof xchCampaignScheduledTick==="function")xchCampaignScheduledTick(n,bankPost);
hrTaxTick(n);
minePowerTick(n);
fuelChainTick(n,p);
if(typeof lot4UpstreamTick==="function")lot4UpstreamTick(n,lot4UpstreamDeps());
if(typeof lot4OffshoreUpkeep==="function")lot4OffshoreUpkeep(n,bankPost);
plantEventTick(n);
if(n.t%288===0){
 const briefing=geopolitical(n,n.t,n.hq);
 if(briefing?.start===n.t)add(n,"Département des risques · "+briefing.title+". "+briefing.news);
 if(p.w.geo?.end===n.t)add(n,"Département des risques · Fin du choc : "+p.w.geo.title+".");
}
if(n.hostile&&n.hostile.at<=n.t){
 const threat=publicThreat(n),opponent=n.rivals[n.hostile.i];
 if(threat){
  const spec=BUSINESS_THREATS[n.hostile.kind]??BUSINESS_THREATS.legacy;
  if(threat.defended){n.rep=Math.min(100,n.rep+spec.gain);rivalPublicNote(opponent,n.t,"concurrence",spec.title+" : réponse adverse acceptée.",n.hostile.z);add(n,threat.name+" · "+spec.title+" : protection confirmée. Perte évitée ("+threat.risk+" k€).");}
  else{bankPost(n,-threat.risk,"Perte après opération concurrente · "+opponent.name);n.rep=Math.max(0,n.rep-threat.rep);opponent.cash+=threat.risk*(["supply","capacity","financing"].includes(n.hostile.kind)?.25:1);rivalPublicNote(opponent,n.t,"concurrence",spec.title+" : opération aboutie.",n.hostile.z);add(n,threat.name+" · "+spec.title+" : "+threat.risk+" k€ de pertes et "+threat.rep+" point(s) de réputation.");}
  n.hostileResult={title:spec.title,name:threat.name,place:threat.place,at:n.t,defended:threat.defended,paid:threat.defended?threat.cost:threat.risk,rep:threat.defended?spec.gain:-threat.rep};
 }
 if(n.hostileNextDay==null)n.hostileNextDay=Math.floor(n.t/288)+4;
 if(n.clockNotice?.rival)delete n.clockNotice;
 n.hostile=null;
}
for(const b of n.mining.buildings){
 const spec=warehouseContractSpec(b);
 if(b.stage==="review"&&b.at<=n.t){
  const q=CITY_QUESTIONS[b.question??0];b.stage="question";b.at=0;b.chat??=[];b.chat.push({from:"Mairie",text:q.prompt});
  add(n,"La mairie attend ta réponse pour le hangar "+b.id+".");
 }
 if(b.stage==="decision"&&b.at<=n.t){
  const reply=CITY_QUESTIONS[b.question??0].answers[b.answer??0], permitRisk=clamp(spec.risk+(b.terms?0:(b.z===0?.06:0)+(n.difficulty==="realistic"?.12:n.difficulty==="easy"?-.05:0))+reply.adjust,.04,.65);
  const roll=b.decisionRoll;delete b.decisionRoll;
  if(roll<permitRisk){
   b.stage="refused";b.at=0;const refund=b.deal==="buy"?spec.buy:spec.rent;bankPost(n,refund,"Restitution de la réservation du hangar");
   b.chat.push({from:"Mairie",text:"Après examen, le conseil refuse d’autoriser le projet sur ce site. Le prix du local est libéré ; les frais engagés restent dus."});
   add(n,"Mairie : hangar "+b.id+" refusé. Le prix du local est restitué, pas les frais de dossier.");
   if(roll<permitRisk*.46){b.sideDeal={state:"offer",fee:110+b.z*18,crypto:0.002+0.0005*b.z};b.chat.push({from:"Contact inconnu",text:"J’ai une proposition hors procédure pour rouvrir le dossier. À vous de voir."});}

  }else{
   b.stage="approved";b.at=0;
   b.chat.push({from:"Mairie",text:"Le dossier a reçu un avis favorable. Vous pouvez lancer l’aménagement ; aucun chantier n’a démarré."});
   staffTrust(n,"mining","permis-"+b.id);
   add(n,"Mairie : hangar "+b.id+" validé à "+zoneAt(n,b.z).name+". Tu peux lancer l’aménagement.");
  }
 }
 if(b.stage==="integrity"&&b.at<=n.t){
  const deal=b.sideDeal, roll=deal.roll;delete deal.roll;b.at=0;
  if(roll<.38){
   deal.state="audit";b.stage="hearing";bankPost(n,b.deal==="buy"?spec.buy:spec.rent,"Restitution · hangar en instruction");
   deal.penalty=Math.round(550+spec.buy*.25);n.rep=Math.max(0,n.rep-9);
   b.chat.push({from:"Service d’intégrité",text:"Paiement irrégulier détecté. Le permis reste refusé et le dossier est transmis à la chambre de contrôle."});
   b.chat.push({from:"Greffe",text:"Une sanction est proposée. Vous pouvez accepter le jugement simplifié ou demander une audience."});
   staffBlunder(n,"mining","Le paiement a été détecté. Le permis reste refusé ; une sanction est à traiter.");
   add(n,"Dossier d’intégrité détecté au hangar "+b.id+" : une réponse est attendue.");
  }else if(roll<.7){
   deal.state="lost";b.stage="refused";bankPost(n,b.deal==="buy"?spec.buy:spec.rent,"Restitution · hangar refusé");n.rep=Math.max(0,n.rep-4);
   staffBlunder(n,"mining","Le refus est maintenu. Le versement est perdu.");b.chat.push({from:"Mairie",text:"Le refus est maintenu."});add(n,"Réexamen clos : le refus est maintenu et le versement n’est pas restitué.");
  }else{
   deal.state="reviewed";b.stage="approved";n.rep=Math.max(0,n.rep-2);staffSet(n,"mining",{state:"glam",detail:"Le dossier a reçu un avis favorable. Tu peux faire aménager le hangar."});
   b.chat.push({from:"Mairie",text:"Le dossier est exceptionnellement rouvert et reçoit un avis favorable."});add(n,"Avis favorable après réexamen du hangar "+b.id+".");
  }
 }
 if(b.stage==="court"&&b.at<=n.t){
  const deal=b.sideDeal, result=deal.courtRoll;delete deal.courtRoll;
  const fine=Math.round(deal.penalty*(result<.32?.58:result<.78?1:1.28));
  deal.state="closed";b.stage="refused";b.at=0;bankPost(n,-fine,"Sanction municipale · hangar");n.rep=Math.max(0,n.rep-(result<.32?2:8));
  b.chat.push({from:"Tribunal",text:"Jugement rendu : "+fine+" k€ d’amende prélevés. Le refus du permis est maintenu."});
  add(n,"Jugement du hangar "+b.id+" : "+fine+" k€ d’amende.");
 }
 if(b.stage==="work"&&b.at<=n.t){b.stage="ready";b.at=0;b.end=b.deal==="rent"?n.t+288*buildingLeaseDays:null;add(n,"Hangar "+b.id+" aménagé. Tu peux commander les machines.");}
 if(b.end===n.t){for(const l of n.mining.fleet)if(l.building===b.id)l.paused=true;add(n,"Bail du hangar "+b.id+" expiré. Lots arrêtés, renouvellement manuel requis.");}
}
for(const lot of n.mining.fleet){if(lot.resizeUntil===n.t){lot.paused=true;add(n,"Minage : modification du lot "+lot.id+" terminée. Redémarrage manuel requis.");mineFleetJournal(n,lot,"Modification du matériel terminée");}if(lot.at===n.t){add(n,"Minage : lot "+lot.id+" ("+lot.asset+") prêt.");mineFleetJournal(n,lot,"Matériel livré");}if(lot.end===n.t){add(n,"Minage : location du lot "+lot.id+" terminée.");mineFleetJournal(n,lot,"Bail arrivé à terme");}if(lot.wireAt===n.t){add(n,"Minage : raccordement du lot "+lot.id+" terminé. Démarrage manuel requis.");mineFleetJournal(n,lot,"Raccordement terminé");}}
if(typeof mineResearchTick==="function"){const rdNotice=mineResearchTick(n);if(rdNotice)add(n,rdNotice);}
termTick(n);reviewCredit(n);resolveFunding(n);resolveDeal(n);dealExpiryTick(n);updateTender(n,p);tenderRivalTick(n);projectsTick(n);bankAndPropertyTick(n);inspectionsTick(n);nuclearStateTick(n);rescueTick(n,p);
 if(n.t%(30*288)===0){
  n.closing??=[];const previous=n.closing[0];n.closing.unshift({month:n.t/(30*288),cash:n.cash,debt:n.debt,base:previous?.cash??null,served:n.sold,carbon:n.carbon.direct});
  n.closing.length=Math.min(n.closing.length,36);
 }
if(n.t%(30*288)===0&&n.carbon.bank<-.01){const penalty=-n.carbon.bank*110/1000;bankPost(n,-penalty,"Pénalité carbone à la clôture");n.carbon.lastPenalty=penalty;add(n,"Clôture carbone : pénalité de "+round(penalty)+" k€ pour quotas manquants. Le déficit reste dû.");}
if(n.incident&&n.incident.at<=n.t){n.incident=null;add(n,"Interconnexion rétablie : capacité nominale disponible.");}
if(n.hedge&&n.hedge.at<=n.t){logContract(n,{kind:"hedge",name:"Plafond des imports",at:n.t});n.hedge=null;add(n,"Échéance : l’accord d’achat à prix fixe est terminé.");}
if(n.t%12===0&&!n.incident&&n.t-n.lastIncident>=288){
 const gust=Math.max(0,...(p.w.loc??[]).map(x=>x.gust??0));
 const chance=clamp((gust-19)*.023,0,.4);
 if(hash(n.t*.79+17)<chance){n.incident={at:n.t+144,expedite:false,exercise:false};n.lastIncident=n.t;add(n,"Incident simulé après fortes rafales : capacité de l’interconnexion réduite.");
 if(gust>=34)criticalPause(n,"Alerte réseau : rafales sévères","Le réseau est fragilisé. Consulte Incidents avant de reprendre.");}
}
for(const x of n.fuels.h2Plants){
 if(typeof x==="number"&&x===n.t)add(n,"Électrolyseur existant disponible.");
 if(typeof x==="object"&&x.at===n.t)add(n,"Électrolyseur livré. Raccordement requis.");
 if(typeof x==="object"&&x.wireAt===n.t)add(n,"Électrolyseur raccordé. Démarrage manuel requis.");
}
for(const r of n.mining.racks)if(r.at===n.t)add(n,"Minage : un conteneur de "+miningUnit.asic+" ASIC est prêt.");
for(const r of n.rivals)if(!r.acquired&&r.projectAt>0&&r.projectAt<=n.t){
 const date=r.projectAt,mw=rivalIncrement(r);r.projectAt=0;delete r.projectMW;r.cap+=mw;r.lastProjectAt=date;r.lastProjectMW=mw;r.deliveredAt=n.t;
 rivalPublicNote(r,n.t,"production",mw+" MW supplémentaires mis en service.");
 if(n.rule==="rivals")add(n,r.name+" met "+mw+" MW en service"+(rivalDefs[r.i].scope==="local"?" sur le marché régional.":" dans sa zone d’exploitation."));
}
concessionTick(n);
if(n.madridExclave)madridTick(n,{hash,add,rivalPublicNote,clamp,bankPost});
if(n.territorialSites)territoryTick(n);
for(const k of Object.keys(n.holds))if(n.holds[k].at<=n.t){delete n.holds[k];add(n,zoneAt(n,k).name+" : marché de concession rouvert.");}
for(const a of n.plants){if(a.readyAt===n.t)add(n,assetSpec(a).name+" : chantier livré à "+zoneAt(n,a.z).name+".");if(a.wireAt===n.t){staffTrust(n,"plant","raccordement-"+a.id);add(n,assetSpec(a).name+" : raccordement terminé. Démarrage manuel requis.");}if(a.repairUntil===n.t){staffTrust(n,"plant","entretien-"+a.id);a.wear=a.repairWear??0;a.repairUntil=0;delete a.repairWear;add(n,assetSpec(a).name+" : entretien terminé.");}}
for(const l of [...n.links])if(l.at<=n.t){
 if(l.upgrade&&l.route)(n.gridRoutes??={})[l.z]=l.route;
 if(!n.linked.includes(l.z))n.linked.push(l.z);
 n.links=n.links.filter(x=>x!==l);
 add(n,zoneAt(n,l.z).name+(l.upgrade?" : renforcement haute tension en service.":" : raccordement mis en service."));
}
if(n.prospectDeals&&n.t%288===0)heatNetworkDay(n,bankPost);
if(n.exchangeReady===n.t){n.exchange+=20;n.exchangeReady=0;add(n,"Interconnexion renforcée de 20 MW.");}
if(n.t%12===0){
 const metrics=preview(n), compact=v=>v===null?null:round(v);
 const assets=Object.fromEntries(Object.entries(metrics.assets).map(([id,a])=>[id,[compact(a.mw),compact(a.marginal),compact(a.costHour),compact(a.importMW)]]));
 const storage=Object.fromEntries(metrics.batteries.filter(b=>b.capacity>0).map(b=>[b.id,round(b.stored)]));
 n.assetHistory=[...(n.assetHistory??[]),{t:n.t,assets,storage,grid:[round(metrics.imported-metrics.fixedMW),round(metrics.importPrice),round(metrics.marginal),round(metrics.fixedMW)]}].slice(-24);
}
if(n.t%12===0){n.history.push({t:n.t,c:p.coverage,m:p.net,dem:p.demand,prod:p.output,price:p.powerPrice});n.history=n.history.slice(-48);}
if(weather(n.t).day!==p.w.day){const cov=n.dailyDemand?100*n.dailyServed/n.dailyDemand:100;add(n,"Bilan journalier : "+round(cov)+" % servis · trésorerie "+Math.round(n.cash)+" k€.");n.dailyServed=0;n.dailyDemand=0;n.flexTicks=0;if(n.rule==="rivals"){
 rivalDay(n,p.w);europeanSubsidiaryDay(n);
 const day=Math.floor(n.t/288), active=n.rivals.filter(r=>!r.acquired&&r.cash>=3500&&rivalDefs[r.i].scope==="local");
 scheduleRivalThreat(n,day,p,active);
 rivalReserveConcession(n,day,active);
}}
if(n.bid&&n.bid.at<=n.t){const {z,amount}=n.bid;n.bid=null;
 const offers=n.rule==="solo"?[]:rivalOffers(n,z); for(const o of offers){const r=n.rivals[o.i];r.lastBid=o.bid;if(o.bid)rivalPublicNote(r,n.t,"concession","Offre transmise sur "+zoneAt(n,z).name+".",z);}
 const top=offers[0]??{bid:0};
 if(amount>=top.bid){n.owned.push(z);for(const o of offers)if(o.bid)n.rivals[o.i].lost++;add(n,"Concession remportée : "+zoneAt(n,z).name+" · meilleure offre IA "+top.bid+" k€.");}
 else{const rival=n.rivals[top.i];bankPost(n,amount,"Restitution de mise · enchère perdue");rival.cash-=top.bid;rival.won++;rivalPublicNote(rival,n.t,"concession","A remporté "+zoneAt(n,z).name+".",z);n.holds[z]={i:top.i,at:n.t+576};add(n,"Enchère perdue face à "+rival.name+" ("+top.bid+" k€). Mise restituée ; nouveau créneau dans 48 h simulées.");}}
if(n.contract){const c=n.contract;c.need+=p.demand*STEP;c.served+=p.sold;if(n.t>=c.at){const ratio=c.need?c.served/c.need:0;const paid=ratio>=c.target?c.reward:0;const posted=bankPost(n,paid,"Contrat de fourniture · "+c.name);if(posted&&supplyLedgerRef(c.ref))posted.ref=c.ref;logContract(n,{kind:"supply",name:c.name,at:n.t,cover:ratio*100,paid,...(c.ref?{ref:c.ref}:{})});add(n,paid?"Contrat livré : +"+paid+" k€.":"Contrat manqué : "+round(ratio*100)+" % servis.");n.contract=null;}}
for(const [title,ok,_,reward] of goals){if(!n.done.includes(title)&&ok(n)){n.done.push(title);bankPost(n,reward,"Prime · "+title);add(n,title+" · prime de "+reward+" k€.");}}
competitionTick(n,p.w);
stockPrints(n,p);
if(n.t%288===0){
 const record={at:n.t,...groupValueDetail(n)};
 n.companyValueTape=[...(n.companyValueTape??[]).filter(x=>x.at!==record.at),record].slice(-32);
}
if(!n.financeWarn&&n.cash<0){n.financeWarn=true;add(n,"Trésorerie négative : attention aux dépenses. La simulation continue.");}if(n.cash>=0)n.financeWarn=false;
if(n.lot7Infra)LOT7_INFRA.tick(n,{post:(c,l)=>bankPost(n,c/100000,l),note:t=>add(n,t)});
const newRows=Math.max(0,(n.bankLedger?.next??0)-diagnosticStart.ledgerNext);
n.diagnosticHistory=DIAGNOSTIC.append(n.diagnosticHistory,DIAGNOSTIC.tick(p,{at:prev,stepHours:STEP,plants:n.plants,
 fleet:n.mining.fleet,legacyWorkingEURPerMWh:miningUnit.working,storageWearReferenceEURPerMWh:STORAGE_LIMITS.wasteCost,cashBeforeK:diagnosticStart.cash,cashAfterK:n.cash,
 debtBeforeK:diagnosticStart.debt,debtAfterK:n.debt,ledgerBeforeId:diagnosticStart.ledgerNext,ledgerAfterId:n.bankLedger?.next??0,
 ledgerRows:[...(newRows?(n.bankLedger?.rows??[]).slice(-newRows).filter(r=>r.id>diagnosticStart.ledgerNext&&!r.flows):[]),
  ...Object.entries({...forwardVariation,...mutationCashFlows}).map(([key,amount])=>({label:BANK_FLOW_LABELS[key],amount:amount/100000}))]}));
return n;}
const linkCost=(z,s={})=>Math.round(zoneAt(s,z).line*27);
const ROOM_SLOTS=24;
const validRackSlot=k=>Number.isInteger(k)&&k>=1&&k<=ROOM_SLOTS;
function rackRoom(s,building){
 const lots=s.mining.fleet.filter(x=>x.host==="local"&&x.building===building), map=new Map(), used=new Set();
 for(const lot of lots)if(validRackSlot(lot.slot)&&!used.has(lot.slot)){map.set(lot.id,lot.slot);used.add(lot.slot);}
 for(const lot of lots)if(!map.has(lot.id)){
  for(let k=1;k<=ROOM_SLOTS;k++)if(!used.has(k)){map.set(lot.id,k);used.add(k);break;}
 }
 return map;
}
const rackSpec=(lot)=>({asset:lot.asset,machine:lot.machine,rigs:lot.rigs??MINE_BOOK.machines[lot.machine].n,term:lot.term??"medium",plan:lot.plan,deal:lot.deal,settle:lot.settle,source:lot.source??"grid",cooling:lot.cooling??"air",profile:lot.profile??"normal"});
function agendaView(s,finance=[]){return campaignAgenda(s,finance,{assetSpec,zoneAt,publicThreat});}
function act(s,action){const n=enrich(clone(s)),a=action,k=assetSpec(a),z=zoneAt(n,a.z),p=n.plants.find(x=>x.id===a.id);const account=bankLedger(n), prior=n.cash, beforeRow=account.rows.at(-1), payments=[];
const pay=(c,ref=null)=>{if(n.cash<c)return false;const row=bankPost(n,-c,"");if(row){if(ref)row.ref=ref;payments.push(row);}return true};let msg="";
const illicit=staffIllicit(a);
 if(illicit){const mood=staffGet(n,illicit).state;
  if(mood==="quit")return[s,"Personne ne peut assurer cette opération. Recrute une remplaçante."];
  if(mood==="sulk")return[s,"Ton assistante refuse un nouveau coup clandestin pour le moment. La procédure régulière reste ouverte."];
  if(mood==="rebel")return[s,"Ton assistante gère déjà une opération clandestine à ce poste."];
 }
if(p?.statePilot===true&&n.nuclearProgram?.stage!=="online"&&["wirePlant","turnkey","toggle","inspectionRestart","plantSell","plantRetire"].includes(a.type))
 return[s,"Termine le dossier de l’État dans Appels d’offres : raccordement, contrôle et autorisation sont obligatoires."];
const rescueBlock=rescueProjectBlock(n,a,p);if(rescueBlock)return[s,rescueBlock];
switch(a.type){

case"debtConfirm":{
 if(!debtRef(a.requestRef))return[s,"Référence de remboursement invalide."];
 const prior=debtReceipt(n,a.requestRef);
 if(prior)return[s,prior.intent===debtIntent(a)?prior.message:"Cette référence appartient à une autre opération."];
 const q=debtQuote(n,a);
 if(!q.ok||q.token!==a.quote||!q.canConfirm)return[s,q.reason||"Le devis est périmé. Aucune opération n’a été exécutée."];
 const l=n.termLoans.find(x=>x.id===q.id),old=l.balance,left=q.balanceCents/100000;
 const change=(c,label)=>{const row=bankPost(n,c/100000,label);if(row)row.ref=a.requestRef;};
 let newLoanId=null;
 if(q.kind==="prepay"){
  change(-q.principalCents,"Prêt #"+l.id+" · remboursement anticipé de capital");
  n.debt=Math.max(0,n.debt-(old-left));l.balance=left;l.payment=q.payment;
  if(!left){l.closedAt=n.t;l.lateSince=null;if(l.collateral){cryptoBankRestore(n,l.collateral);delete l.collateral;}}
  msg=left?"Remboursement anticipé enregistré. L’échéance reste à la même date.":"Prêt #"+l.id+" soldé.";
 }else{
  newLoanId=Math.max(n.termSeq??1,1+Math.max(0,...n.termLoans.map(x=>x.id),n.termOffer?.id??0));
  n.termSeq=newLoanId+1;
  change(q.principalCents,"Prêt #"+newLoanId+" · financement du rachat");
  change(-q.principalCents,"Prêt #"+l.id+" · capital repris par le nouveau prêteur");
  l.balance=0;l.payment=0;l.closedAt=n.t;l.refinancedTo=newLoanId;
  n.debt+=left-old;
  n.termLoans.push({id:newLoanId,amount:left,balance:left,term:q.term,rate:q.rate,payment:q.payment,due:q.due,paid:0,
   lateSince:null,interestPaid:0,lender:q.bank,lenderName:q.bankName,refinanced:true,
   refinanceFrom:{loanId:l.id,bank:l.lenderName??BANKS[loanLender(n,l)]?.name??loanLender(n,l),annual:l.rate,fee:q.feeCents/100000}});
  msg="Prêt #"+l.id+" racheté par "+q.bankName+" · nouvel échéancier #"+newLoanId+".";
 }
 change(-q.iraCents,"Prêt #"+l.id+" · indemnité de remboursement anticipé");
 change(-q.feeCents,"Prêt #"+newLoanId+" · frais de rachat");
 const {principalCents,iraCents,feeCents,totalCents,balanceCents,paymentCents,interestSavedCents,netGainCents,bank,kind,due}=q;
 (n.debtReceipts??=[]).push({id:a.requestRef,loanId:l.id,newLoanId,kind,at:n.t,principalCents,iraCents,feeCents,totalCents,
  balanceCents,paymentCents,interestSavedCents,netGainCents,bank,due,intent:debtIntent(a),message:msg});
 break;
}

case"ppaSign":case"ppaEnd":{
 if(!ppaRef(a.requestRef))return[s,"Référence contractuelle invalide."];
 const prior=ppaReceipt(n,a.requestRef);
 if(prior)return[s,prior.intent===ppaIntent(a)?prior.message:"Référence déjà engagée pour un autre ordre PPA."];
 const ending=a.type==="ppaEnd",q=ending?ppaEndQuote(n,a.id):ppaQuote(n,a);
 if(!q.ok||a.quote!==q.token)return[s,q.reason??"Devis périmé : calcule une nouvelle proposition."];
 if(ending&&!pay(q.feeCents/100000,a.requestRef))return[s,"Trésorerie insuffisante pour la résiliation."];
 const id=ending?q.id:(ppaRows(n).at(-1)?.id??0)+1;
 msg=ending?"PPA nº "+id+" résilié · indemnité contractuelle enregistrée.":"PPA nº "+id+" signé à "+q.rate+" €/MWh · aucun débit à la signature.";
 const receipt={id:a.requestRef,contractId:id,type:a.type,at:n.t,status:"completed",amountCents:ending?-q.feeCents:0,
  buyer:q.buyer,intent:ppaIntent(a),message:msg};
 if(ending)ppaRows(n).find(x=>x.id===id).ended=receipt;
 else {
  const {ok,token,validUntil,...terms}=q;
  (n.ppaContracts??=[]).push({...terms,id,signed:receipt,ended:null,stats:{deliveredMWh:0,withheldMWh:0,revenueCents:0,penaltyCents:0,lastAt:null,lastReason:null}});
 }
 break;
}
case"rescueRequest":{
 const f=rescueFacts(n),q=rescueRequestView(n,f);
 if(!q.allowed)return[s,q.reason];
 const old=n.insolvency;
 n.insolvency={phase:"hearing",voluntary:true,since:old?.since??n.t,openedAt:n.t,
  uncovered:f.uncovered,continuityEUR:f.operatingBuffer,reason:"demande volontaire",
  prior:old??null,priorSafety:n.safeFlag??null};
 n.safeFlag={heading:"Audience demandée",detail:"Compare les solutions dans Banque. Rien n’est signé.",tab:"market"};
 n.autoContinue=false;
 msg="Demande enregistrée : compare les options. Aucun versement, effacement de dette ou transfert de parts.";
 break;
}
case"rescueWithdraw":{
 const d=n.insolvency;
 if(d?.phase!=="hearing"||d.voluntary!==true)return[s,"Aucune demande volontaire à retirer."];
 if(d.prior)n.insolvency=d.prior;
 else delete n.insolvency;
 n.safeFlag=d.priorSafety??null;
 n.autoContinue=false;
 msg="Demande retirée sans frais. La simulation reste en pause.";
 break;
}
case"rescueAccept":{
 if(typeof VD_RESCUE==="undefined")return[s,"Restructuration indisponible."];
 const q=VD_RESCUE.offers(rescueFacts(n)).find(x=>x.id===a.quote);
 if(!q)return[s,"Proposition expirée ou conditions modifiées. Consulte le nouveau dossier."];
 n.rescue={...q,at:n.t,cashBeforeK:n.cash,cashAfterK:n.cash+q.amount/1000,...(q.kind==="secured"?{due:n.t+q.termDays*288,paid:false,arrears:false}:q.kind==="equity"?{nextPreference:n.t+30*288}:{})};
 if(q.kind==="secured")n.debt+=q.amount/1000;
 msg=q.kind==="public"?"Apport public souscrit · droits de veto sur les projets stratégiques.":q.kind==="equity"?"Apport privé souscrit · dilution et priorité sur les dividendes.":"Prêt garanti de sauvetage versé · l’ouvrage désigné est immobilisé.";
 bankPost(n,q.amount/1000,msg);
 break;
}
case"rescueSupervise":{
 const d=n.insolvency,q=stateTakeoverOffers(n).find(x=>x.key===a.quote);
 if(!d||a.id!==d.openedAt||!q)return[s,"Conditions modifiées ou audience déjà traitée. Rouvre le décompte avant de signer."];
 for(const x of q.writeoff){
  if(x.id===0)continue; // Legacy debt is the residual part of n.debt, not another loan object.
  const loan=n.termLoans.find(l=>l.id===x.id);
  loan.balance=Math.max(0,loan.balance-x.amount/1000);
  loan.payment=loan.balance>0?termAmount(loan.balance,loan.rate,Math.max(1,loan.term-(loan.paid??0))):0;
  if(!loan.balance)loan.lateSince=null;
 }
 n.debt=Math.max(0,n.debt-q.waivedEUR/1000);
 n.insolvency={phase:"supervision",stateControl:true,mode:q.mode,governance:q.governance,label:q.label,openedAt:d.openedAt,since:d.since,signedAt:n.t,
  continuityEUR:d.continuityEUR,waivedEUR:q.waivedEUR,stateCapitalEUR:q.cashEUR,stateShareBps:q.shareBps,privateBps:q.privateBps,founderBps:q.founderBps,
  debtBeforeEUR:q.debtEUR,debtAfterEUR:q.remainingEUR};
 n.capitalRecovery={book:{state:q.shareBps,private:q.privateBps,founder:q.founderBps},streak:0};
 if(n.rescue?.kind==="public")n.rescue.shareBps=q.shareBps;
 if(n.rescue?.kind==="equity")n.rescue.shareBps=q.privateBps;
 if(q.cashEUR)bankPost(n,q.cashEUR/1000,"Apport public en fonds propres · "+q.label);
 if(n.safeFlag?.tab==="market")n.safeFlag=null;
 n.autoContinue=false;msg=q.label+" : "+round(q.waivedEUR/1000)+" k€ de dette éligible effacée ; État à "+q.shareBps/100+" %.";
 break;
}
case"capitalRestore":case"capitalQuote":case"capitalSign":case"capitalMandate":{
 const q=capitalRecoveryView(n),book=capitalInitial(n);
 if(!q||!book)return[s,"Aucune participation publique ou privée à reprendre."];
 const r=n.capitalRecovery??={};r.book??=book;
 if(a.type==="capitalMandate"){
  if(!q.canMandate)return[s,q.mandateReason];
  const seller=book.state>=book.private?"state":"private",units=Math.max(1,Math.floor(q.holding.total*.05));
  if(units>book[seller])return[s,"Le partenaire ne détient pas une tranche suffisante."];
  r.book={...book,[seller]:book[seller]-units,founder:units};r.mandateAt=n.t;r.draft=null;
  const h=capitalHolding(r.book),o=n.insolvency;
  if(o&&Number.isSafeInteger(o.stateShareBps))Object.assign(o,{stateShareBps:h.stateBps,privateBps:h.privateBps,founderBps:h.founderBps});
  if(n.rescue?.kind==="public")n.rescue.shareBps=h.stateBps;
  if(n.rescue?.kind==="equity"){
   if(seller==="private"&&book.private>0)n.rescue.preferenceScale=(n.rescue.preferenceScale??1)*r.book.private/book.private;
   n.rescue.shareBps=h.privateBps;
  }
  msg="Pacte de relance accepté : une tranche fondatrice de 5 % te permet de reprendre des parts progressivement. Aucun débit.";
 }else if(a.type==="capitalRestore"){
  if(!q.canRestore)return[s,q.governanceReason];
  n.insolvency.governance="veto";n.insolvency.managementRestoredAt=n.t;
  if(n.rescue?.kind==="public")n.rescue.veto=true;
  msg="Gestion courante rendue. Les parts ne bougent pas ; l’État conserve son veto stratégique.";
 }else if(a.type==="capitalQuote"){
  const offer=q.choices.find(x=>x.id===a.k);if(!offer||offer.reason)return[s,offer?.reason??"Tranche inconnue."];
  r.seq=(r.seq??0)+1;
  const {reason,...terms}=offer;
  r.draft={...terms,token:"capital-"+r.seq+"-"+n.t,expires:n.t+288,base:[book.state,book.private,book.founder].join(":")};
  msg="Devis bloqué pendant 24 heures de jeu. Aucun débit.";
 }else{
  const d=q.draft;if(!d||d.token!==a.quote||d.base!==[book.state,book.private,book.founder].join(":"))return[s,"Devis expiré ou déjà exécuté. Demande un nouveau devis."];
  if(d.reason)return[s,d.reason];
  if(!pay(d.totalEUR/1000))return[s,"Trésorerie insuffisante. Aucun débit."];
  r.book={...book,[d.seller]:book[d.seller]-d.units};
  const h=capitalHolding(r.book),o=n.insolvency;
  if(o&&Number.isSafeInteger(o.stateShareBps)){
   Object.assign(o,{stateShareBps:h.stateBps,privateBps:h.privateBps,founderBps:h.founderBps});
   if(h.majority||book.state>0&&r.book.state===0){o.stateControl=false;o.phase="released";o.governance="owner";o.releasedAt??=n.t;}
  }
  if(n.rescue?.kind==="public"){n.rescue.shareBps=h.stateBps;if(h.majority||!h.stateBps)n.rescue.veto=false;}
  if(n.rescue?.kind==="equity"){
   if(d.seller==="private"&&book.private>0)n.rescue.preferenceScale=(n.rescue.preferenceScale??1)*r.book.private/book.private;
   n.rescue.shareBps=h.privateBps;
  }
  (r.history??=[]).push({at:n.t,seller:d.seller,totalEUR:d.totalEUR,quantityBps:d.quantityBps,founderBps:h.founderBps});
  r.history=r.history.slice(-20);r.draft=null;
  msg=(h.full?"Capital intégralement repris":h.majority?"Majorité retrouvée":"Rachat-annulation exécuté")+" · "+round(d.totalEUR/1000)+" k€ débité(s). La dette est inchangée.";
 }
 break;
}
case"rescueRestart":{
 const d=n.insolvency;
 if(d?.phase!=="hearing"||a.id!==d.openedAt)return[s,"Audience déjà traitée ou dossier différent."];
 if((n.rescueArchives??[]).length>=3)return[s,"Trois campagnes sont déjà archivées. Télécharge-les depuis Banque avant de gérer l’espace d’archives."];
 const archive=clone(n);delete archive.rescueArchives;
 const next=campaign(n.mode,"rivals");
 next.rescueArchives=[...(n.rescueArchives??[]),{id:(n.rescueArchives?.at(-1)?.id??0)+1,game:archive}];
 add(next,"Nouvelle campagne choisie après l’audience. L’ancienne exploitation reste téléchargeable.");
 return [next,"Nouvelle campagne préparée. L’ancienne est archivée sans écrasement."];
}
case"hrTaxAudit":{
 const site=hrTaxSites(n).find(x=>x.id===a.site);
 if(!site)return[s,"Aucun établissement du groupe ne peut recevoir cette facture."];
 const c=consultingStore(n), q=hrTaxAuditQuote(n,site), fee=q.total/100000;
 if(q.ref!==a.quote)return[s,"Le devis TTC a changé. Vérifie le nouvel audit."];
 if(!pay(fee))return[s,"La trésorerie ne couvre pas le montant TTC."];
 const ledger=n.hrTax??=HR_TAX.create();
 HR_TAX.establish(ledger,site.id,site.country,n.t);
 const invoice=HR_TAX.recordInvoice(ledger,{ref:"audit:"+q.seq,site:site.id,direction:"purchase",kind:"services",net:q.net},n.t);
 c.total+=fee;c.dates=c.dates.filter(t=>n.t-t<HR_TAX.month);c.dates.push(n.t);c.dates=c.dates.slice(-40);
 c.reports.unshift({id:c.next++,kind:"bank",site:0,title:AUDIT_BOOK.bank.label,fee,at:n.t,invoice:invoice.ref,...consultingMemo(n,"bank",0)});
 c.reports.length=Math.min(c.reports.length,8);
 msg="Audit de financement remis · facture "+site.country+" TTC acquittée. TVA déductible à la prochaine déclaration.";break;
}
case"hrVatFile":{
 const ledger=n.hrTax, period=a.id;
 if(!ledger||!ledger.invoices.some(x=>x.site===a.site&&x.period===period))return[s,"Aucune facture admissible à déclarer."];
 if(ledger.liabilities.some(x=>x.ref==="vat:"+a.site+":"+period))return[s,"Cette déclaration est déjà enregistrée."];
 try{HR_TAX.fileVat(ledger,a.site,period,n.t);}catch(err){return[s,err.message];}
 msg="Déclaration de TVA déposée, sans paiement ni remboursement immédiat.";break;
}
case"hrDeparture":{
 if(!n.hrTax)return[s,"Aucun contrat de travail."];
 try{
  const q=HR_TAX.quoteDeparture(n.hrTax,a.id,n.t);
  if(q.ref!==a.quote)return[s,"Ce devis RH n’est plus valable. Relis le délai de préavis."];
  const e=HR_TAX.depart(n.hrTax,q,n.t);
  msg="Préavis enregistré · "+e.name+". La paie continue jusqu’à la fin du préavis.";
 }catch(err){return[s,err.message];}
 break;
}
case"hrHire":{
 const site=hrTaxSites(n).find(x=>x.id===a.site);
 if(!site||!Object.hasOwn(HR_TAX.roles,a.k))return[s,"Établissement exploité ou poste introuvable."];
 const ledger=n.hrTax??=HR_TAX.create();
 if(HR_TAX.overview(ledger,n.t).headcount>=24)return[s,"La direction a atteint sa limite de 24 contrats actifs."];
 HR_TAX.establish(ledger,site.id,site.country,n.t);
 const quote=HR_TAX.quoteHire(ledger,site.id,a.k,n.t);
 if(quote.ref!==a.quote)return[s,"Ce devis RH n’est plus valable. Relis le nouveau contrat."];
 if(n.cash<quote.total/100000)return[s,"La trésorerie doit couvrir au moins un mois complet de ce contrat."];
 const hire=HR_TAX.hire(ledger,quote,n.t);
 msg="Contrat de travail signé · "+hire.name+" · "+HR_TAX.roles[hire.role]+" · "+site.label+". Aucun prélèvement aujourd’hui.";break;
}
case"nuclearCampaign":{
 const k=a.k, blocked=nuclearDecision(n,k);
 if(blocked)return[s,blocked];
 const d=n.nuclearProgram;
 if(k==="file"){
  pay(250);
  n.nuclearProgram={stage:"studies",openedAt:n.t,at:n.t+14*NUCLEAR_DAY,paid:0,spent:250};
  msg="VD-N24 · dossier déposé : étude réseau et consultation lancées.";
 }else if(k==="priority"){
  d.studyPrioritized=true;
  d.opinionAt=Math.min(d.opinionAt??d.openedAt+7*NUCLEAR_DAY,n.t+NUCLEAR_DAY);
  d.at=Math.min(d.at,n.t+2*NUCLEAR_DAY);
  msg="VD-N24 · étude et consultation prioritaires, décision sous 48 h simulées sans frais.";
 }else if(k==="permit"){
  d.stage="licensing";d.at=n.t+8*NUCLEAR_DAY;
  msg="VD-N24 · demande de licence de construction déposée.";
 }else if(k==="standard"||k==="accelerated"){
  const duration=(k==="standard"?45:32)*NUCLEAR_DAY;
  const plan=nuclearConstructionPlan(k,n.t);
  Object.assign(d,{stage:"construction",at:n.t+duration,asset:n.uid++,plan,incidentAt:n.t+Math.ceil(duration/(2*NUCLEAR_DAY))*NUCLEAR_DAY});
  if(!nuclearSettle(n,d,plan[0]))return[s,"La commande de travaux n’a pas pu être réglée."];
  n.plants.push({...asset(d.asset,"nuclear",0),statePilot:true,on:false,readyAt:d.at,wireAt:null});
  msg="VD-N24 · chantier "+(k==="standard"?"standard":"accéléré")+" engagé au Pays d’Aix. Les aides suivantes suivent le planning.";
 }else if(k==="delay"||k==="expedite"){
  if(k==="expedite"){pay(90);if(d.plan)d.spent+=90;}
  const plannedEnd=n.t+d.remaining+(k==="delay"?7*NUCLEAR_DAY:0);
  d.stage="construction";d.at=plannedEnd;
  for(const line of d.plan??[])if(line.paidAt===null)line.at+=n.t-(d.holdSince??n.t)+(k==="delay"?7*NUCLEAR_DAY:0);
  delete d.holdSince;
  n.plants.find(p=>p.id===d.asset).readyAt=d.at;
  msg="VD-N24 · "+(k==="delay"?"nouveau délai accepté":"transporteur remplacé")+".";
 }else if(k==="resume"){
  const hold=d.holdSince;
  nuclearShift(d,n.t-hold);d.stage="construction";delete d.holdSince;
  if(!nuclearSettle(n,d,nuclearNext(d)))return[s,"Le jalon n’a pas pu être réglé. Relis le planning."];
  const p=n.plants.find(x=>x.id===d.asset);
  if(p)p.readyAt=d.at;
  if(!nuclearNext(d)&&n.t>=d.at){d.stage="delivered";d.at=null;}
  msg="VD-N24 · travaux repris et planning actualisé.";
 }else if(k==="cancel"){
  const q=nuclearCancelQuote(n,d);
  if(!q||a.quote!==q.key)return[s,"Le décompte d’abandon a changé. Rouvre la confirmation avant de décider."];
  d.cancellation={...q,at:n.t};
  if(q.aidToReturn)bankPost(n,-q.aidToReturn,"VD-N24 · restitution de l’avance publique inutilisée");
  if(q.fee)bankPost(n,-q.fee,"VD-N24 · frais d’abandon du chantier");
  if(q.asset!=null)n.plants=n.plants.filter(x=>x.id!==q.asset);
  d.stage="cancelled";d.at=null;d.asset=null;d.incidentAt=null;delete d.holdSince;
  msg="VD-N24 · abandon enregistré, pilotage arrêté. Décompte : "+q.total+" k€ débités. Les aides futures sont annulées.";
 }else if(k==="inspect"){
  pay(NUCLEAR_CONTROL);if(d.plan)d.spent+=NUCLEAR_CONTROL;d.stage="inspection";d.at=n.t+5*NUCLEAR_DAY;
  msg="VD-N24 · contrôle indépendant et essais réseau commandés.";
 }else if(k==="commission"){
  const p=n.plants.find(p=>p.id===d.asset);
  p.wireAt=n.t;plantMarkOnline(n,p);d.stage="online";d.paid+=3000;
  bankPost(n,3000,"VD-N24 · tranche 3 : mise en service");
  msg="VD-N24 · le pilote est en service sur ton réseau. Dernière tranche de 3 000 k€ versée.";
 }
 break;}
case"gpuRack":case"gpuCommission":case"gpuPower":case"gpuAccept":{
 const r=gpuAction(n,a,pay,()=>preview(n));if(!r.ok)return[s,r.msg];msg=r.msg;break;
}
case"staffCompliment":{
 if(!Object.hasOwn(STAFF_POSTS,a.k)||staffGet(n,a.k).state!=="sulk")return[s,"Ce compliment ne change pas la situation."];
 staffSet(n,a.k,{state:"glam",detail:"Ça va, je reprends le poste. Mais le dossier, lui, reste comme il est."});
 msg="Le dialogue est renoué. Les engagements et les sanctions restent inchangés.";break;}
case"staffRecruit":{
 if(!Object.hasOwn(STAFF_POSTS,a.k)||staffGet(n,a.k).state!=="quit"||!Number.isFinite(a.roll)||a.roll<0||a.roll>=1)return[s,"Le recrutement n’est pas disponible."];
 if(a.profile!==undefined&&(typeof a.profile!=="string"||!Object.hasOwn(STAFF_PROFILES,a.profile)))return[s,"Profil de recrutement inconnu."];
 const profile=staffProfile(a.profile),p=STAFF_PROFILES[profile],fee=staffFee(a.k,profile);
 if(!pay(fee))return[s,"Trésorerie insuffisante pour recruter le profil sélectionné."];
 const generation=staffGet(n,a.k).generation+1,rebel=a.roll<p.rebelChance;
 staffSet(n,a.k,{...staffNew(),good:[],profile,generation,temper:rebel?"rebel":"steady",detail:rebel?"Je prends le poste. Pour gagner ma confiance, commence par tenir les engagements réguliers.":"Je prends le poste. Montre-moi les dossiers prioritaires."});
 msg="Recrutement confirmé : profil "+p.label.toLowerCase()+" immédiatement au niveau "+p.ranks[0]+". "+(rebel?"La remplaçante est rebelle et tolère moins d’incidents.":"L’assistance reprend.");break;}

case"build":{
 if(a.requestRef){
  const issued=n.projects.find(q=>q.requestRef===a.requestRef);
  if(issued)return[s,"Ce dépôt a déjà été enregistré : dossier nº "+issued.seq+". Aucun nouvel acompte."];
 }
 const siting=projectSiting(n,a.k,a.z,a.model??"");
 if(siting.reason)return[s,siting.reason];
 const siteInfo=siting.quote;
 if(a.quote!==undefined&&a.quote!==siteInfo.materials.token)return[s,"Le devis acier/cuivre a changé. Rouvre le montage financier ; aucun acompte débité."];
 const opportunity=a.opportunity==null?null:projectOpportunities(n).find(o=>o.id===a.opportunity&&o.status==="open"&&o.z===a.z&&o.k===a.k&&o.model===(a.model??""));
 if(a.opportunity!=null&&!opportunity)return[s,"Cette proposition a expiré, a déjà été retenue ou ne correspond pas à ce chantier."];
 const deposit=Math.min(1500,Math.round(siteInfo.cost*.06)), aids=a.aid??[], offers=projectAidOffer(n,a.k,a.z,siteInfo.cost);
 if(opportunity&&Array.isArray(aids)&&aids.includes("municipal"))return[s,"La prime du programme ne se cumule pas avec l’aide municipale sur ce chantier."];
 if(!Array.isArray(aids)||aids.length>publicAidKeys().length||new Set(aids).size!==aids.length||aids.some(k=>!Object.hasOwn(offers,k)||!offers[k].eligible))return[s,"Ce guichet n’est pas disponible pour ce projet. Actualise le montage financier."];
 const selectedAid=publicAidKeys().filter(k=>aids.includes(k)),aidAmounts={};
 let aidRoom=Math.floor(siteInfo.cost*AID_CUMUL);
 for(const key of selectedAid){const amount=Math.min(aidRoom,offers[key].amount);if(amount<=0)return[s,"Plafond de cumul atteint. Retire au moins une demande avant de déposer."];aidAmounts[key]=amount;aidRoom-=amount;}
 const privateOffer=a.finance==="nordhavn"?nordhavnProjectOffer(n,a.k,siteInfo):null;
 if(a.finance==="nordhavn"&&(!privateOffer||!Number.isSafeInteger(a.nordhavnApport)||a.nordhavnApport<0||a.nordhavnApport>privateOffer.maxOwn))return[s,"Financement Nordhavn indisponible ou apport modifié. Rouvre le devis."];
 if(!privateOffer&&!pay(deposit))return[s,"Trésorerie insuffisante pour déposer le dossier."];
 const offer=municipal(n,a.z), reward=!opportunity&&!aids.includes("municipal")&&offer.priority===a.k&&!n.projects.some(q=>q.z===a.z&&(q.reward||q.aids?.municipal?.status==="approved")&&["finance","blocked","permit","approved","build"].includes(q.stage))?offer.reward:0;
 const q={seq:n.projectSeq++,z:a.z,k:a.k,...(a.model?{model:a.model}:{}),...(a.requestRef?{requestRef:a.requestRef}:{}),budget:siteInfo.cost,siteInfo,stage:"finance",at:n.t+(n.difficulty==="realistic"?120:96),caseRecord:{finance:n.t},deposit,funded:0,reward,financeChoice:a.finance==="credit"?"credit":"cash",detail:"Plan de financement en préparation."};
 if(opportunity){const {id,title,brief,expires,deadline,bonus}=opportunity;q.opportunity={id,title,brief,expires,deadline,bonus,paid:false};}
 for(const key of selectedAid)projectAidApply(n,q,key,{...offers[key],amount:aidAmounts[key]});
 if(privateOffer){
  q.financeChoice="nordhavn";
  q.nordhavnFinance={own:a.nordhavnApport,drawn:0,firstDue:n.t+90*CREDIT_DAY,loanId:null};
  n.nordhavnNuclearProject=q.seq;
  nordhavnProjectDraw(n,q,deposit);
 }
 n.projects.push(q);
 msg=k.name+" : dossier ouvert."+(aids.length?" Demandes d’aides envoyées : suis les décisions dans Projets.":" Suis le financement et le permis dans Projets.");break;}
case"projectAidRequest":{
 const q=n.projects.find(q=>q.seq===a.id);
 if(!q||!["finance","blocked"].includes(q.stage)||!Object.hasOwn(PROJECT_AID_NAMES,a.k)||a.k==="municipal"&&(q.reward||q.opportunity))return[s,"Ce projet ne peut plus recevoir cette demande."];
 const offer=projectCurrentAidOffers(n,q)[a.k];
 if(!projectAidApply(n,q,a.k,offer))return[s,offer?.reason??"Ce guichet ne peut pas être sollicité."];
 delete q.financeDecisionAt;msg=PROJECT_AID_NAMES[a.k]+" : demande envoyée. Le reste à financer sera calculé après décision.";break;}

case"projectAidPriority":{
 const q=n.projects.find(q=>q.seq===a.id), offer=Object.hasOwn(PROJECT_AID_NAMES,a.k)?projectAidPriorityQuote(n,q,a.k):null;
 if(!offer||a.amount!==offer.fee)return[s,"Ce créneau n’est plus disponible. Rouvre le détail de la demande."];
 if(!pay(offer.fee))return[s,"Trésorerie insuffisante pour le créneau prioritaire."];
 const x=q.aids[a.k];x.priority={from:offer.from,fee:offer.fee};x.at=offer.at;
 const floor=q.aidFinanceFloor??(q.caseRecord?.finance??0)+(n.difficulty==="realistic"?120:96);
 q.at=Math.max(floor,...Object.values(q.aids).filter(y=>y.status==="pending").map(y=>y.at));
 msg=PROJECT_AID_NAMES[a.k]+" : créneau prioritaire réservé. Le prix ne change pas les chances d’accord.";break;}

case"consult":{
 if(typeof a.k!=="string"||!Object.hasOwn(AUDIT_BOOK,a.k))return[s,"Mandat de conseil non reconnu."];
 const site=Number.isInteger(a.z)&&a.z>=0&&a.z<=3?a.z:0, fee=consultingPrice(n,a.k);
 if(!pay(fee))return[s,"La trésorerie ne couvre pas les honoraires."];
 const c=consultingStore(n);c.total+=fee;
 c.dates=c.dates.filter(t=>n.t-t<30*288);c.dates.push(n.t);c.dates=c.dates.slice(-40);
 c.reports.unshift({id:c.next++,kind:a.k,site,title:AUDIT_BOOK[a.k].label,fee,at:n.t,...consultingMemo(n,a.k,site)});
 c.reports.length=Math.min(c.reports.length,8);
 msg="Rapport remis. "+fee+" k€ d’honoraires débités.";break;}
case"auditFix":{
 const c=consultingStore(n),q=c.reports.find(r=>r.id===a.id),option=q&&consultingOptions(n,q).find(x=>x.key===a.k);
 if(!option?.action||!option.enabled||option.token!==a.token)return[s,option?.reason||"Le devis n’est plus à jour. Ouvre de nouveau le correctif."];
 const [after,note]=act(n,option.action);
 if(after===n)return[s,note];
 const recorded=consultingStore(after).reports.find(r=>r.id===a.id);
 (recorded.done??=[]).push({key:option.key,at:after.t,price:option.price});
 add(after,"Audit : mesure appliquée — "+option.label+" ("+round(option.price)+" k€).");
 return [after,note];}
case"projectCancel":{
 const q=n.projects.find(x=>x.seq===a.id), quote=projectCancelQuote(n,q);
 if(!quote||quote.key!==a.quote)return[s,"Décompte modifié ou dossier fermé. Vérifie le nouveau montant avant de confirmer."];
 const {repay,cashBack}=quote;
 if(q.nordhavnFinance){
  const l=(n.termLoans??[]).find(x=>x.id===q.nordhavnFinance.loanId&&x.nordhavnProject===q.seq);
  if(l&&repay>0){const p=Math.min(l.balance,repay);l.balance-=p;l.payment=termAmount(l.balance,l.rate,Math.max(1,l.term-l.paid));n.debt-=p;}
 }else n.debt-=Math.min(legacyDebt(n),repay);
 n.cash+=cashBack;
 if(q.stage==="build"){n.plants=n.plants.filter(x=>x.id!==q.asset);delete q.asset;}
 for(const x of Object.values(q.aids??{}))if(["pending","approved"].includes(x.status)){x.status="withdrawn";x.reason="Demande close après abandon du chantier.";}
 q.stage="cancelled";q.at=0;q.reward=0;q.released=quote.reserveRefund;q.creditReturned=repay;
 q.cancellation={...quote,at:n.t};(q.caseRecord??={}).cancelled=n.t;
 q.detail="Chantier abandonné. Décompte de clôture enregistré.";
 msg="Projet annulé : "+cashBack+" k€ rendus à la trésorerie"+(repay?" et "+repay+" k€ de dette remboursés":"")+".";break;}
case"projectStart":{
 const q=n.projects.find(q=>q.seq===a.id);
 if(!q||q.stage!=="approved")return[s,"Financement et permis sont nécessaires pour lancer le chantier."];
 if(q.nordhavnFinance){
  const f=q.nordhavnFinance, remainder=projectMoney(n,q).needed, own=Math.min(remainder,f.own);
  if(own>0&&!pay(own))return[s,"Apport du chantier indisponible : aucun solde Nordhavn débloqué."];
  nordhavnProjectDraw(n,q,Math.max(0,remainder-own));
  q.funded=(q.funded??0)+remainder;f.startedAt=n.t;f.ownPaid=own;
 }
 q.stage="build";(q.caseRecord??={}).build=n.t;q.at=n.t+Math.round(assetSpec(q).days*288)+(q.siteInfo?.extraHours??0)*12;
 q.detail=q.k==="hvdc"?"Travaux HVDC et essais des convertisseurs. Le transit existant est inchangé jusqu’à la réception.":"Chantier ouvert. La livraison ne raccorde pas l’installation.";
 if(q.k==="hvdc"){msg="Chantier HVDC autorisé : "+zoneAt(n,q.z).name+".";break;}
 q.asset=n.uid++;n.plants.push({...asset(q.asset,q.k,q.z),...(q.model?{model:q.model}:{}),...((gasThermal(q.k)||q.k==="oil")?{fuelChain:true}:{}),readyAt:q.at,on:false,wireAt:null});
 msg="Chantier ouvert : "+assetSpec(q).name+", secteur "+zoneAt(n,q.z).name+".";break;}
case"projectExpress":{
 const legacy=Number.isSafeInteger(a.id)&&a.id<0?n.plants.find(p=>p.id===-a.id):null;
 const q=a.id<0?legacyProject(n,legacy):n.projects.find(q=>q.seq===a.id), offer=priorityQuote(n,q);
 if(!offer||!["cash","crypto","broker"].includes(a.k)||a.k==="broker"&&!(Number.isFinite(a.roll)&&a.roll>=0&&a.roll<1))return[s,"Ce dossier ne peut pas être accéléré à cette étape."];
 if(a.k==="crypto"){
  const holdings=n.mining.sideWallet.BTC??0,free=Math.max(0,holdings-cryptoPledged(n,"BTC"));
  if(!(offer.crypto>0)||free+n.mining.wallet<offer.crypto)return[s,"Le solde Bitcon ne couvre pas l’opération."];
  const debit=Math.min(offer.crypto,free);cryptoBankReduce(n,"BTC",debit,holdings);n.mining.sideWallet.BTC=holdings-debit;n.mining.wallet=Math.max(0,n.mining.wallet-(offer.crypto-debit));
 }else if(!pay(a.k==="broker"?offer.broker:offer.fee))return[s,"Trésorerie insuffisante."];
 (q.express??={})[q.stage]=true;
 const from=q.at, receipt=(status,to)=>{
  const item={status,from,to,method:a.k,paid:a.k==="crypto"?offer.crypto:a.k==="cash"?offer.fee:offer.broker,ticker:a.k==="crypto"?mineTicker("BTC"):null,cryptoValue:a.k==="crypto"?offer.cryptoValue:null};
  if(legacy)legacy.legacyExpressReceipt=item;else (q.expressHistory??={})[q.stage]=item;
 };
 if(a.k==="broker"&&a.roll<offer.brokerRisk){msg="L’intermédiaire n’a obtenu aucun créneau. Les frais restent dus.";q.detail=msg;receipt("failed",from);if(legacy)legacy.legacyExpress=msg;break;}
 const saving=a.k==="broker"?offer.brokerSaving:offer.saving;
 if(q.stage==="finance")q.financeDecisionAt??=q.at;
 if(q.stage==="permit")q.permitDecisionAt??=q.at;
 q.at-=saving;receipt("confirmed",q.at);if(q.stage==="build"){const plant=n.plants.find(p=>p.id===q.asset);if(plant)plant.readyAt=q.at;}
 q.detail="Créneau prioritaire confirmé. Les autorisations restent obligatoires.";
 if(legacy)legacy.legacyExpress=q.detail;
 msg="Délai réduit de "+Math.floor(saving/12)+" h "+String((saving%12)*5).padStart(2,"0")+" min simulées.";break;}
case"projectPermitDocument":{
 const q=n.projects.find(q=>q.seq===a.id), offer=q?permitExtras(n,q).find(o=>o.key===a.k):null;
 if(!offer)return[s,"Cette pièce ne peut plus être déposée."];
 if(!pay(offer.fee))return[s,"Trésorerie insuffisante pour cette pièce."];
 q.permitDocument={title:offer.title,fee:offer.fee,effect:offer.effect,at:n.t};
 msg=offer.title+" : pièce versée au dossier. La décision reste à rendre.";break;}
case"projectCreditDraw":{
 const q=n.projects.find(q=>q.seq===a.id);
 if(!q||!["blocked","finance"].includes(q.stage)||q.credit||q.nordhavnFinance)return[s,"Ce dossier ne peut pas recevoir de nouveau tirage affecté."];
 const funding=projectMoney(n,q), amount=a.amount;
 if(funding.creditPending)return[s,"Attends les décisions d’aide avant d’affecter le crédit."];
 if(funding.bankHold)return[s,"Le crédit est suspendu. Consulte la rubrique Financements de la banque."];
 if(!Number.isInteger(amount)||amount<100||amount>funding.creditAvailable)return[s,"Montant hors du besoin du projet ou de la tranche bancaire disponible."];
 n.debt+=amount;q.credit=amount;q.funded=(q.funded??0)+amount;q.financeChoice="cash";q.stage="finance";q.at=n.t+12;
 q.detail="Tirage affecté au chantier. Le solde éventuel doit être couvert par la trésorerie.";delete q.financeDecisionAt;
 msg=amount+" k€ de prêt affectés au projet. La dette augmente ; le compte courant n’est pas crédité.";break;}
case"projectResume":{const q=n.projects.find(q=>q.seq===a.id);if(!q||q.stage!=="blocked")return[s,"Aucun dossier suspendu."];
 const {needed,creditPending,gap}=projectMoney(n,q);
 if(creditPending)return[s,"Attends les décisions d’aide avant de réserver les fonds."];
 if(gap>0||needed>0&&!pay(needed))return[s,"Il manque "+Math.ceil(gap*1000)+" € pour relancer ce dossier."];
 q.funded=(q.funded??0)+needed;q.financeChoice="cash";q.stage="finance";q.at=n.t+12;delete q.financeDecisionAt;(q.caseRecord??={}).resumed=n.t;
 q.detail="Financement réservé ; réexamen du dossier.";msg="Financement réservé. Dossier relancé, contrôle dans une heure simulée.";break;}
case"carbonAuto":n.carbon.auto=!n.carbon.auto;msg=n.carbon.auto?"Achats automatiques de quotas activés.":"Achats automatiques désactivés. Le déficit reste à régulariser.";break;
case"carbonBuy":case"carbonSell":{const price=crisisCommodities(n,marketWeather(n)).co2;
 if(a.type==="carbonBuy"){if(!pay(price*500*1.025/1000))return[s,"Trésorerie insuffisante."];n.carbon.bank+=500;msg="500 quotas achetés.";}
 else {if(n.carbon.bank<500)return[s,"Moins de 500 quotas disponibles."];n.carbon.bank-=500;n.cash+=price*500*.975/1000;msg="500 quotas vendus.";}break;}
case"lineBuild":{
 const q=lineQuoteSector(n,a.z,a.points,a.voltage);
 if(!q?.valid)return[s,q?.reason??"Le tracé proposé est invalide."];
 if(!pay(q.cost,a.lineDebitRef))return[s,"La trésorerie ne couvre pas ce tracé."];
 const {voltage,legs,distanceKm,substations,cost,capacityMW,at,lossRate}=q, route={voltage,legs,distanceKm,substations,cost,capacityMW,at,lossRate};
 if(q.upgrade)n.links.push({z:a.z,at,upgrade:true,route});
 else{n.links.push({z:a.z,at});(n.gridRoutes??={})[a.z]=route;}
 msg=q.upgrade?"Renforcement haute tension commandé : "+z.name+". La liaison actuelle reste en service jusqu’à la livraison.":
  "Liaison commandée : "+z.name+" · "+q.legs.length+" tronçon(s), "+q.substations+" poste(s) intermédiaire(s).";break;}
case"link":if(!z||!n.owned.includes(a.z)||n.linked.includes(a.z)||n.links.some(x=>x.z===a.z))return[s,"Raccordement indisponible."];if(typeof quoteLineRoute==="function"&&!lineQuoteSector(n,a.z,[],"standard")?.valid)return[s,"Le tracé direct dépasse la portée standard. Prépare un tracé avec des postes dans Raccordements."];if(!pay(linkCost(a.z,n)))return[s,"Trésorerie insuffisante."];n.links.push({z:a.z,at:n.t+288});msg=z.name+" : raccordement prévu dans 24 h simulées.";break;
case"territoryStep":{const r=territoryAct(n,a,pay);if(r==="invalid")return[s,"Étape indisponible ou devis modifié."];if(r==="funds")return[s,"Trésorerie ou capacité de parc insuffisante."];msg=r;break;}
case"madridVentBuild":{const r=madridVentAct(n,a,pay);if(!r.ok)return[s,r.msg];msg=r.msg;break;}
case"madridCustomOrder":{const r=madridCustomAct(n,a,pay);if(!r.ok)return[s,r.msg];msg=r.msg;break;}
case"madridPowerUp":{const r=madridUpgradeAct(n,a,pay);if(!r.ok)return[s,r.msg];msg=r.msg;break;}
case"madridSolar":{const r=madridSolarAct(n,a,pay);if(!r.ok)return[s,r.msg];msg=r.msg;break;}
case"madridTitle":case"madridStep":case"madridOrder":{
 const r=madridAct(n,a,weather);if(!r.ok)return[s,r.msg];msg=r.msg;break;}
case"concessionCapital":case"concessionBuy":{
 if(n.rule==="solo"||!n.hq||!Number.isInteger(a.id)||a.id<0||a.id>=rivalDefs.length||typeof a.quote!=="string")return[s,"Offre de concession indisponible."];
 const result=concessionAct(n,a);if(!result.ok)return[s,result.msg];msg=result.msg;break;}
case"bid":if(!z||n.owned.includes(a.z)||n.bid||n.holds[a.z]||!Number.isInteger(a.amount)||a.amount<z.fee||a.amount>99999)return[s,"Enchère indisponible ou offre trop basse."];if(!pay(a.amount))return[s,"Trésorerie insuffisante."];n.bid={z:a.z,amount:a.amount,at:n.t+96};msg="Offre déposée. Résultat dans 8 h simulées.";break;
case"turnkey":{
 const q=turnkeyQuote(n,p);if(!q)return[s,"Devis clé en main indisponible. L’ouvrage doit être livré et encore non raccordé."];
 if(!pay(q.total,a.lineDebitRef))return[s,"Trésorerie insuffisante pour le forfait clé en main."];
 if(q.needsSector)n.links.push({z:p.z,at:n.t+288});
 p.wireAt=q.at;
 const dossier=n.projects.find(x=>x.asset===p.id);if(dossier)(dossier.caseRecord??={}).connection=n.t;
 msg="Forfait clé en main commandé : "+q.total+" k€. Le démarrage reste à ta main après les essais.";break;}
case"wirePlant":{
 if(p&&needsHighLine(n,p))return[s,"Renforce la liaison du secteur en haute tension avant de construire le câble de ce modèle."];
 const q=wirePlantQuote(n,a.id);if(!q)return[s,"Raccorde d’abord le secteur, puis l’installation une fois le chantier terminé."];
 if(!pay(q.cost,a.lineDebitRef))return[s,"Trésorerie insuffisante pour raccorder l’installation."];
 p.wireAt=n.t+q.ticks;const dossier=n.projects.find(q=>q.asset===p.id);if(dossier)(dossier.caseRecord??={}).connection=n.t;msg="Raccordement commandé. Essais de réseau pendant 6 h simulées.";break;}
case"storageSource":{
 const source=n.plants.find(x=>x.id===a.source);
 if(!p||p.k!=="battery"||!(a.source===0||source&&storageSupplier(source.k)&&(source.z===p.z||n.batterySources?.[p.id]?.source===a.source))||!["surplus","market"].includes(a.k))return[s,"La source prioritaire doit appartenir au secteur de la batterie."];
 (n.batterySources??={})[p.id]={source:a.source,policy:a.k};
 msg="Priorité de recharge enregistrée pour la batterie #"+p.id+".";break;
}
case"dispatchPolicy":{
 if(!dispatchProfiles.includes(a.k)||!validSpotCeiling(a.spotCeil))return[s,"Profil ou plafond d’import invalide."];
 const before=dispatchPolicy(n);
 if(before.profile===a.k&&before.spotCeil===a.spotCeil)return[s,"Cette consigne est déjà enregistrée."];
 if(a.k==="automatic"&&a.spotCeil===null)delete n.dispatchPolicy;
 else n.dispatchPolicy={profile:a.k,spotCeil:a.spotCeil};
 msg="Consigne de préséance enregistrée. La desserte publique reste prioritaire.";break;
}
case"batteryPower":{
 if(!p||p.k!=="battery"||!assetSpec(p)?.longDuration||!batteryPowerSteps.includes(a.k))return[s,"Plafond de puissance indisponible pour cet ouvrage."];
 if(batteryPowerPct(n,p)===a.k)return[s,"Ce plafond de puissance est déjà actif."];
 if(a.k==="100"){if(n.batteryPowerCaps)delete n.batteryPowerCaps[p.id];}
 else (n.batteryPowerCaps??={})[p.id]=a.k;
 msg=assetSpec(p).name+" · plafond de "+effectiveBatteryMW(n,p)+" MW en charge et décharge.";break;
}
case"batteryMode":{
 if(!p||p.k!=="battery"||!batteryModes.includes(a.k))return[s,"Batterie ou consigne inconnue."];
 if(a.k==="inherit"){if(n.batteryModes)delete n.batteryModes[p.id];}
 else (n.batteryModes??={})[p.id]=a.k;
 if(a.k==="auto"||a.k==="emergency")n.storageArbitrage=true;
 msg="Batterie #"+p.id+" · "+({inherit:"consigne commune",stop:"transfert arrêté",charge:"charge demandée",discharge:"décharge demandée",auto:"arbitrage automatique",emergency:"secours réseau armé"})[a.k]+".";break;
}
case"storageMode":if(!batteryModes.includes(a.k)||a.k==="inherit")return[s,"Consigne invalide."];
 if(a.k==="auto"||a.k==="emergency")n.storageArbitrage=true;
 n.storageMode=a.k;msg=a.k==="stop"?"Transfert de stockage arrêté.":a.k==="charge"?"Charge demandée : capacité réservée jusqu’au stockage.":a.k==="auto"?"Arbitrage automatique activé.":a.k==="emergency"?"Secours réseau armé : aucun export.":"Décharge demandée : réserve et seuil de vente protégés.";break;
case"inspectionAuto": {
 if(!["on","off"].includes(a.k))return[s,"Consigne inconnue."];
 const enabled=a.k==="on";
 if((n.inspectionAutoRestart===true)===enabled)return[s,"Cette consigne est déjà active."];
 n.inspectionAutoRestart=enabled;
 msg=enabled?"Reprise automatique activée pour les prochains contrôles ordinaires.":"Reprise automatique désactivée.";break;
}
case"inspectionRestartReady": {
 const ready=n.plants.filter(x=>inspectionRoutineReady(n,x));
 if(!ready.length)return[s,"Aucune reprise ordinaire prête."];
 for(const x of ready)plantMarkOnline(n,x);
 const waiting=n.plants.filter(x=>!x.on&&x.inspectionRestart&&!(x.inspection?.until>n.t)).length;
 msg=ready.length===1?"Une installation remise en service.":ready.length+" installations remises en service.";
 if(waiting)msg+=" Reprises restant à traiter : "+waiting+".";
 add(n,msg);break;
}
case"inspectionRestart":
 if(!p||p.on||!p.inspectionRestart)return[s,"Aucun redémarrage après contrôle n’est en attente."];
 // Make the queue command idempotent even if a second tab submits it.
case"plantOnline":case"plantOffline":
case"toggle":if(!p||needsHighLine(n,p)||p.readyAt>n.t||!wired(p,n.t)||!n.linked.includes(p.z)||p.repairUntil>n.t||p.inspection?.until>n.t||p.wear>=100)return[s,"Installation indisponible ou non raccordée."];
 if(a.type==="plantOnline"&&p.on)return[s,"Cet ouvrage est déjà en service."];
 if(a.type==="plantOffline"&&!p.on)return[s,"Cet ouvrage est déjà à l’arrêt."];
 if(!p.on&&(p.fuelChain||p.k==="ccgt")){
  const f=fuelFeedView(n,p);
  if(f?.issue)return[s,({"fuel-link":"Relie d’abord un dépôt opérationnel au site.","fuel-works":"Attends la fin du raccordement combustible.","fuel-depot":"Le dépôt de combustible est indisponible.","fuel-empty":"Approvisionne le dépôt avant le démarrage."})[f.issue]];
 }
 if(p.on){p.on=false;msg=assetSpec(p).name+" à l’arrêt.";}
 else{plantMarkOnline(n,p);msg=assetSpec(p).name+" en service.";}
 break;
case"plantIntegrity":{
 const q=p&&inspectionView(p,n.t);if(!q||q.attempted)return[s,"Aucune proposition disponible pour ce contrôle."];
 if(!pay(q.shortcut))return[s,"Trésorerie insuffisante."];
 p.inspection.attempted=true;if(a.auditRoll<q.risk)(n.inspectionReviews??=[]).push({id:p.id,at:n.t+864+Math.floor(a.auditRoll*576),fine:q.fine,rep:p.k==="nuclear"?12:6,ban:q.ban});
 if(a.roll<q.success){inspectionClosed(n,p,"lifted",p.inspection.restart??true);staffSet(n,"plant",{state:"glam",detail:"La suspension est levée. Le risque d’audit demeure."});msg="La suspension a été levée par une faveur clandestine. Redémarrage manuel ; le risque d’audit demeure.";}
 else{msg="Aucune faveur accordée. L’arrêt reste en cours et la dépense n’est pas récupérable.";staffBlunder(n,"plant","Les "+q.shortcut+" k€ sont perdus. L’arrêt reste en cours.");}
 break;}
case"plantSell":case"plantRetire":{
 const singleSale=p?.k==="battery"&&a.type==="plantSell"&&a.stopBattery===true;
 if(!p||p.on&&!singleSale||p.readyAt>n.t||p.repairUntil>n.t||p.wireAt>n.t||p.inspection?.until>n.t)return[s,"L’ouvrage doit être livré, à l’arrêt et sans intervention en cours."];
 if(a.stopBattery===true&&!singleSale)return[s,"Cession directe réservée aux batteries."];
 const q=plantDisposal(p);
 let retainedMWh=0, balances=null;
 if(p.k==="battery"){
  balances=storageBalances(n);
  retainedMWh=balances[p.id]??0;
  const mode=localBatteryMode(n,p.id);
  if(!singleSale&&(mode==="inherit"?(n.storageMode??"stop"):mode)!=="stop")
   return[s,"Choisis Arrêter le transfert pour cette batterie avant de céder ou de démanteler."];
  if(singleSale&&(!Number.isFinite(a.storedMWh)||Math.abs(a.storedMWh-retainedMWh)>1e-6||a.resaleK!==q.resale))
   return[s,"Le prix ou la réserve a changé. Rouvre le décompte de la batterie avant de confirmer."];
  if(retainedMWh>1e-6&&(a.type!=="plantSell"||!Number.isFinite(a.storedMWh)||Math.abs(a.storedMWh-retainedMWh)>1e-6))
   return[s,a.type==="plantSell"?"Confirme la cession avec la réserve affichée : elle part avec la batterie, sans supplément.":"Le stockage doit être vide avant le démantèlement. La cession peut inclure la réserve."];
 }
 if(a.type==="plantRetire"&&!pay(q.retireFee))return[s,"Trésorerie insuffisante pour le démantèlement."];
 if(a.type==="plantSell")n.cash+=q.resale;
 if(balances){
  delete balances[p.id];n.batteryBalances=balances;
  n.charge=Object.values(balances).reduce((total,stored)=>total+stored,0);
  if(n.batterySources)delete n.batterySources[p.id];
  if(n.batteryModes)delete n.batteryModes[p.id];
  if(n.batteryPowerCaps)delete n.batteryPowerCaps[p.id];
 }
 n.plants=n.plants.filter(a=>a.id!==p.id);
 const transfer=retainedMWh>1e-6?" La réserve de "+round(retainedMWh)+" MWh est cédée avec la batterie, sans supplément.":"";
 for(const rec of n.projects)if(rec.asset===p.id){
  rec.disposed=a.type==="plantSell"?"cédé":"démantelé";
  rec.detail="Ouvrage "+rec.disposed+" ; dossier conservé aux archives."+transfer;
  if(retainedMWh>1e-6)rec.disposedEnergyMWh=retainedMWh;
 }
 msg=assetSpec(p).name+(a.type==="plantSell"?" : cession conclue, "+q.resale+" k€ crédités.":" : démantèlement terminé, "+q.retireFee+" k€ débités.")+transfer;break;}
case"repair":{
 if(!p||p.readyAt>n.t||p.repairUntil>n.t||p.inspection?.until>n.t||p.wear<.25)return[s,"Entretien indisponible ou inutile."];
 const q=a.k?plantMaintenance(p).find(q=>q.k===a.k):{name:"Révision",fee:plantDisposal(p).repairFee,hours:plantDisposal(p).repairHours,residual:0,enabled:true};
 if(!q?.enabled)return[s,"Ce prestataire ne peut pas intervenir sur cette installation."];
 if(!pay(q.fee))return[s,"Trésorerie insuffisante."];
 p.repairUntil=n.t+q.hours*12;p.repairWear=q.residual;msg=q.name+" : intervention engagée pour "+q.hours+" h simulées. Production interrompue.";break;}

case"strategy":n.strategy=n.strategy==="auto"?"reserve":"auto";msg=n.strategy==="auto"?"Stockage en mode automatique.":"Stockage en réserve.";break;
case"market":n.marketOn=!n.marketOn;msg=n.marketOn?"Échanges spot autorisés.":"Échanges commerciaux suspendus.";break;
case"upgrade":if(n.exchangeReady||n.exchange>=150||!pay(5200))return[s,"Renforcement indisponible."];n.exchangeReady=n.t+576;msg="20 MW supplémentaires dans 48 h simulées.";break;
case"offshoreOpen":{
 const needs=europeanProgress(n).auxiliaryNeeds;if(!n.offshore&&needs.length)return[s,needs.join(" ")];
 if(n.offshore||!pay(95))return[s,"Compte indisponible ou fonds insuffisants."];
 n.offshore=true;msg="Compte auxiliaire ouvert à Vesper. Frais de tenue : 14 k€ par période de 30 jours.";break;}
case"integrityMandate":{
 const q=integrityMandateQuote(n),valid=x=>Number.isFinite(x)&&x>=0&&x<1;
 if(!q.ready||!valid(a.roll)||!valid(a.auditRoll)||!pay(q.stake))return[s,q.reason??"Mandat indisponible."];
 const h=integrityStore(n),at=n.t+q.hours*12;
 h.player=[{id:n.t+1,at,name:"Mandat opaque",status:"pending",roll:a.roll,auditRoll:a.auditRoll},...h.player].slice(0,10);
 h.next=n.t+7*288;staffSet(n,"market",{state:"rebel",detail:"Mandat opaque engagé. Verdict dans "+q.hours+" h simulées."});
 msg="Mandat engagé. Mise débitée : "+q.stake+" k€ ; aucune garantie de versement.";break;}
case"rivalReport":{
 const lead=integrityLeads(n).find(x=>x.id===a.id&&x.key===a.k);
 if(!lead||!lead.canReport||!Number.isFinite(a.roll)||a.roll<0||a.roll>=1||!pay(lead.fee))return[s,lead?.reason??"Signal public expiré. Actualise la veille."];
 const h=integrityStore(n);
 h.reports=[{id:lead.id,key:lead.key,rival:lead.rival,at:n.t+432,state:"pending",summary:"Signalement en instruction auprès de la Chambre d’intégrité.",strength:lead.strength,roll:a.roll},...h.reports].slice(0,20);
 msg="Signalement enregistré : "+lead.fee+" k€ de frais. Décision dans 36 h simulées.";break;}
case"shadowReply":{
 const d=n.shadow;if(d?.stage!=="offer"||d.at<=n.t)return[s,"Proposition expirée ou indisponible."];
 if(a.k==="decline"||a.k==="report"){
  if(a.k==="report")n.rep=Math.min(100,n.rep+1);
  n.shadow=null;msg=a.k==="report"?"Proposition transmise au service d’intégrité.":"Proposition refusée.";break;
 }
 const spec=SHADOW_DECK[d.i];
 if(a.k!=="accept"||!Number.isFinite(a.roll)||a.roll<0||a.roll>=1||!pay(spec.stake))return[s,"Offre indisponible ou trésorerie insuffisante."];
 d.stage="pending";d.at=n.t+144;d.roll=a.roll;staffSet(n,"market",{state:"rebel",detail:"Mandat engagé. Il reste 12 h simulées avant le verdict."});msg="Mise engagée. Résultat dans 12 h simulées.";break;}
case"bankEvidence":{
 const a2=n.bankAudit,i=a.id;
 if(!a2||a2.at<=n.t||!Number.isInteger(i)||i<0||i>=AUDIT_EVIDENCE[a2.i].docs.length||a2.chosen.includes(i))return[s,"Pièce indisponible."];
 a2.chosen.push(i);
 if(a2.chosen.length===2){auditFinish(n,true);msg="Deux pièces transmises. Consulte le résultat dans le journal.";}
 else msg="Première pièce ajoutée. Choisis la seconde.";break;}
case"externalCreditSign":{
 const q=multiCreditView(n,preview(n)).offers.find(x=>x.id===a.k&&x.amount===a.amount);
 if(!q||q.quote!==a.quote)return[s,"Ce devis a expiré ou tes engagements ont changé. Rouvre le comparatif."];
 if(!q.ok)return[s,q.reason];
 if(n.cash<q.fee)return[s,"Frais non couverts."];
 const loans=(n.termLoans??[]).filter(l=>l.balance>1e-8),id=Math.max(n.termSeq??1,1+Math.max(0,...loans.map(l=>l.id),n.termOffer?.id??0));
 n.termSeq=id+1;n.termLoans=[...loans,{id,amount:q.amount,balance:q.amount,term:q.term,rate:q.rate,payment:q.payment,
 due:n.t+TERM_MONTH,paid:0,lateSince:null,interestPaid:0,lender:q.id,lenderName:q.name,
  ...(a.requestRef?{signRef:a.requestRef,fee:q.fee}:{})}];
 const feePost=bankPost(n,-q.fee,"Prêt #"+id+" · frais de signature");
 const drawPost=bankPost(n,q.amount,"Prêt #"+id+" · capital versé");
 if(a.requestRef){if(feePost)feePost.ref=a.requestRef;if(drawPost)drawPost.ref=a.requestRef;}
 n.debt+=q.amount;msg="Prêt d’une autre banque · "+q.name+" · "+q.amount+" k€ versés (frais séparés).";break;
}
case"bankRefinance":{
 const offer=refinanceDesk(n,preview(n)).offers.find(q=>q.id===a.k&&q.term===a.term);
 if(!offer||offer.quote!==a.quote)return[s,"L’offre a changé ou a expiré. Compare à nouveau les conditions."];
 if(!offer.ok)return[s,offer.reason];
 if(!pay(offer.fee))return[s,"Frais de refinancement non couverts."];
 const existing=(n.termLoans??[]).filter(l=>l.balance>1e-8),id=Math.max(n.termSeq??1,1+Math.max(0,...existing.map(l=>l.id)));
 const previous=bankOf(n).name;
 for(const q of existing){q.lender??=loanLender(n,q);q.lenderName??=BANKS[q.lender]?.name??previous;}
 n.termSeq=id+1;n.termLoans=[...existing,{id,amount:offer.amount,balance:offer.amount,term:offer.term,rate:offer.rate,payment:offer.payment,
  due:n.t+TERM_MONTH,paid:0,lateSince:null,interestPaid:0,lender:offer.id,lenderName:offer.name,refinanced:true,refinanceFrom:{bank:previous,annual:levelOf(n).rate,fee:offer.fee}}];
 if(offer.transfer){n.bank=offer.id;n.bankEvent=null;n.bankBuffer=0;n.creditLine=0;n.nextBankEvent=n.t+576;}
 msg="Frais de refinancement · "+offer.name+". Encours repris sans versement au groupe.";break;
}
case"bankSelect":{
 if(typeof a.k!=="string"||!Object.hasOwn(BANKS,a.k)||bankOf(n)===BANKS[a.k])return[s,"Banque indisponible ou déjà sélectionnée."];
 if(legacyDebt(n)>1e-8||n.funding||n.termOffer?.expires>n.t||termArrears(n)||n.bankAudit)return[s,"Solde ou refinance la ligne rattachée au compte et clôture les dossiers en cours."];
 if(!pay(35))return[s,"Trésorerie insuffisante pour les frais de transfert."];
 for(const l of n.termLoans??[])if(l.balance>0){l.lender??=loanLender(n,l);l.lenderName??=BANKS[l.lender]?.name??bankOf(n).name;}
 n.bank=a.k;n.bankEvent=null;n.bankBuffer=0;n.creditLine=0;n.nextBankEvent=n.t+576;msg="Compte du groupe transféré à "+BANKS[a.k].name+".";break;}
case"bankReply":{
 const event=n.bankEvent;if(!event||event.at<=n.t)return[s,"Aucun message bancaire en attente."];
 if(a.k==="decline"){n.bankEvent=null;msg="Offre bancaire classée.";break;}
 if(a.k!=="accept")return[s,"Réponse inconnue."];
 if(event.type==="credit"){
  if(n.creditWatch?.freeze)return[s,"Les financements sont suspendus. Ce relèvement ne peut pas être accepté."];
  if(n.difficulty==="realistic")n.creditLine=(n.creditLine??0)+1000;
  else n.bankBuffer=Math.min(6000,(n.bankBuffer??0)+1200);
  msg="Plafond augmenté ; aucun emprunt n’a été signé.";
 }else if(event.type==="rebate"){n.cash+=65;msg="Remise de frais : +65 k€.";}
 else if(n.rep>=60){msg="Dossier bancaire renouvelé, aucune restriction.";}
 else{n.bankBuffer=Math.max(0,(n.bankBuffer??0)-600);n.cash-=35;msg="Mise à jour du risque : ristourne de plafond réduite et frais de contrôle.";}
 n.bankEvent=null;break;}
case"hqPayBill":{
 if(!n.hqBill)return[s,"Aucun solde immobilier à régler."];
 if(!hqPayBill(n))return[s,"Trésorerie insuffisante pour régler le solde du siège."];
 msg="Solde immobilier réglé ; aucun autre prélèvement n’est prévu.";break;}
case"hqContract":{
 const q=hqPropertyOptions(n).find(x=>x.id===a.k);
 if(!q)return[s,"Contrat de siège inconnu."];
 if(q.active||n.hqPending||n.hqPlace&&n.hqPlace.stage!=="active")return[s,q.active?"Ce contrat est déjà en service.":"Un dossier immobilier est déjà en cours."];
 const deferred=a.mode==="deferred";
 if(deferred&&!q.deferred.allowed)return[s,q.deferred.reason||"Ce contrat ne peut pas être différé."];
 const immediate=deferred?q.deferred.deposit:q.fee;
 if(!pay(immediate))return[s,"Trésorerie insuffisante pour engager ce contrat."];
 if(deferred){const {deposit,principal,fee,total,due}=q.deferred;n.hqBill={key:q.id,deposit,principal,fee,total,due};}
 n.hqPending={key:q.id,stage:q.id==="build"?"permit":q.delay?"contract":"ready",at:q.delay?n.t+q.delay:0};
 msg=q.label+" · "+immediate+" k€ versés"+(deferred?" ; solde de "+q.deferred.total+" k€ dans 30 jours simulés.":".")+" Le siège actuel ne change pas avant l’emménagement.";break;}
case"hqBuild":case"hqMove":{
 const h=n.hqPending??n.hqPlace;if(!h)return[s,"Aucun dossier immobilier à suivre."];
 const p=hqQuote(n.hq,h.key);
 if(a.type==="hqBuild"){
  if(h.stage!=="approved")return[s,"Le permis du siège n’a pas été accordé."];
  if(!pay(p.work))return[s,"Trésorerie insuffisante pour les travaux."];
  h.stage="work";h.at=n.t+576+12*localLand(n.hq,0).delay;msg="Chantier du siège lancé.";
 }else{
  if(h.stage!=="ready")return[s,"Le siège n’est pas encore disponible."];
  h.stage="active";h.at=0;
  if(n.hqPending){
   if(hqOwned(n.hqPlace))(n.hqHeld??=[]).push(n.hqPlace);
   n.hqPlace=h;delete n.hqPending;
   msg="Emménagement confirmé dans la même ville. Les installations restent en place.";
  }else msg="Emménagement confirmé. La domiciliation provisoire est arrêtée.";
 }break;}
case"cryptoSweep":{
 if(!["on","off"].includes(a.k)||cryptoSweepOn(n)===(a.k==="on"))return [s,"Cette consigne est déjà active ou invalide."];
 n.mining.bankSweep=a.k==="on";
 msg=a.k==="on"?"Les futurs gains minés conservés et acceptés seront déposés à la banque, sans emprunt automatique.":"Dépôt automatique arrêté pour les futurs gains. Les garanties de prêts existantes restent bloquées.";break;}
case"cryptoCollateralSign":{
 const q=cryptoCollateralQuote(n,a.k,a.amount);
 if(!q.ok)return[s,q.reason];
 if(q.token!==a.quote)return[s,"Le cours ou les conditions ont changé. Recote le crédit avant de signer."];
 const current=(n.termLoans??[]).filter(l=>l.balance>0),id=nextCryptoLoanId(n);
 const reserved=cryptoBankReserved(n,q.key),fromCustody=q.fromCustody;
 if(fromCustody)(n.mining.bankCustody??={})[q.key]=Math.max(0,reserved-fromCustody);
 n.termSeq=id+1;n.termLoans=[...current,{id,amount:q.amount,balance:q.amount,term:q.term,rate:q.rate,payment:q.payment,due:n.t+TERM_MONTH,paid:0,lateSince:null,interestPaid:0,lender:n.bank??"meridienne",lenderName:bankOf(n).name,collateral:{key:q.key,units:q.units,share:q.share,at:n.t,fromCustody}}];
 n.cash+=q.amount;n.debt+=q.amount;
 msg="Crédit garanti #"+id+" : "+q.amount+" k€ versés ; "+q.units+" "+q.ticker+" bloqués jusqu’au remboursement.";break;
}
case"cryptoCollateralRepay":{
 const l=activeCryptoPledges(n).find(l=>l.id===a.id);
 if(!l)return[s,"Aucun crédit garanti correspondant."];
 const payoff=cryptoCollateralPayoff(n,l);
 if(!Number.isFinite(a.max)||a.max+1e-9<payoff)return[s,"Le montant a changé : actualise le remboursement."];
 if(!pay(payoff))return[s,"Trésorerie insuffisante pour solder le crédit."];
 n.debt=Math.max(0,n.debt-l.balance);l.interestPaid+=payoff-l.balance;l.balance=0;l.lateSince=null;const released=l.collateral;delete l.collateral;cryptoBankRestore(n,released);
 msg="Crédit garanti soldé par anticipation : les cryptoactifs sont libérés.";break;
}
case"termAccept":{
 const offer=termBankDesk(n).offer;
 if(!offer||offer.id!==a.id)return[s,"Offre échue ou introuvable."];
 if(!offer.canAccept)return[s,"Signature suspendue : vérifie la réserve, le plafond et les échéances impayées."];
 const loans=(n.termLoans??[]).filter(x=>x.balance>0);
 if(loans.length>=8)return[s,"Trop de prêts à terme en cours."];
 const {id,amount,term,rate,payment}=offer;
 n.termLoans=[...loans,{id,amount,balance:amount,term,rate,payment,due:n.t+TERM_MONTH,paid:0,lateSince:null,interestPaid:0,lender:n.bank??"meridienne",lenderName:bankOf(n).name}];
 n.termOffer=null;n.cash+=amount;n.debt+=amount;
 msg="Prêt #"+id+" signé : "+amount+" k€ versés. Première échéance dans 30 jours simulés.";break;
}
case"loan":{
 if(termArrears(n))return[s,"Une échéance de prêt reste impayée. Approvisionne le compte pour régulariser."];
 if(n.creditWatch?.freeze)return[s,"Tirage refusé : financements suspendus. Consulte l’avis du service risques."];
 const available=drawAvailable(n),amount=a.amount??available;
 if(!Number.isInteger(amount)||amount<100||amount>available)return[s,available<100?(n.difficulty==="realistic"?"Aucune tranche mobilisable. Dépose un dossier de crédit.":"Plafond de crédit atteint."):"Le montant dépasse la tranche disponible ou est inférieur à 100 k€."];
 n.debt+=amount;n.cash+=amount;msg="Crédit débloqué : "+amount+" k€, taux annuel "+round(levelOf(n).rate*100)+" %.";break;}
case"grant":case"applyLoan":{
 if(n.difficulty!=="realistic")return[s,"Ce type de dossier est réservé au mode réaliste."];
 if(n.funding||n.t-n.fundingSeenAt<288)return[s,"Un dossier est en cours ou vient d’être tranché."];
 if(a.type==="applyLoan"&&(n.creditWatch?.freeze||termArrears(n)))return[s,"Nouveaux dossiers suspendus. Consulte l’avis du service risques."];
 if(a.type==="grant"&&n.grantsWon>=1)return[s,"Cette aide a déjà été versée."];
 const quote=a.type==="applyLoan"?creditQuote(n,a):null;
 if(a.type==="applyLoan"&&(!quote||quote.amount>quote.bankRoom))return[s,"Ajuste le montant, la durée et les deux justificatifs au plafond disponible."];
 if(quote?.use==="investment"&&termBankDesk(n).offer)return[s,"Une offre d’investissement attend déjà ta signature."];
 if(quote&&!quote.funded)return[s,"Trésorerie insuffisante pour couvrir l’apport, la réserve et les frais."];
 if(!pay(40))return[s,"Il faut 40 k€ de frais de dossier."];
 n.funding={kind:a.type==="grant"?"grant":"loan",at:n.t+576,...(quote?{quote}:{})};
 msg="Demande déposée. Décision dans 48 h simulées, non garantie.";break;}
case"tender":{
 const board=tenderBook(n), def=tenderUnsignedTerms(n,tenderAvailable(n,"player",board).find(x=>x.id===a.id));
 if(n.mission||!def||def.until<=n.t||!pay(def.bond))return[s,"Marché indisponible, contrat déjà en cours ou caution insuffisante."];
 tenderClaim(n,def,"player",board);
 n.mission={k:def.k,at:n.t+def.hours*12,target:def.target,hours:def.hours,award:def.award,bond:def.bond,buyer:def.buyer??null,place:def.place??null,z:def.z,value:0,need:0,critical:0,...(def.followOn?{followOn:true,priority:def.priority}: {})};
 msg="Marché signé : "+def.name+". Caution immobilisée : "+def.bond+" k€.";break;}
case"deliverTender":{
 const m=n.mission, def=tenderTerms(m);
 if(!def||!tenderFuel.has(def.k)||m.at<=n.t||m.deliveryAt||m.value>=def.target-1e-8)return[s,"Aucune livraison depuis le stock n’est attendue."];
 const z=tenderDestination(n,m),vol=Math.min(contractFuelStock(n,def.k,z),def.target-m.value);if(vol<1e-8)return[s,"Aucun stock au point de réception. Choisis un acheminement ou un fournisseur direct."];
 takeTenderFuel(n,def.k,vol,z);m.value+=vol;msg=m.value>=def.target-1e-8?"Lot complet livré. Règlement à l’échéance.":"Livraison partielle enregistrée. Le solde reste dû.";break;}
case"sourceTender":{
 const m=n.mission, q=sourceQuote(n,tenderTerms(m));
 if(!q||!q.fits||!pay(q.cost))return[s,"Fournisseur indisponible, délai trop court ou trésorerie insuffisante."];
 m.deliveryAt=n.t+q.hours*12;m.ordered=q.volume;m.sourcingCost=(m.sourcingCost??0)+q.cost;
 msg="Commande fournisseur payée : "+q.cost+" k€. Livraison directe dans "+q.hours+" h.";break;}
case"tenderRoute":{
 const m=n.mission, q=tenderRouteQuotes(n,tenderTerms(m)).find(x=>x.key===a.k);
 if(!q||!q.eligible||q.token!==a.quote||!pay(q.cost))return[s,q?.reason??"Devis modifié ou déjà utilisé. Ouvre le devis actualisé."];
 const startAt=n.t+q.hours*12;
 m.route={key:q.key,label:q.label,provider:q.provider,cost:q.cost,startAt,endAt:m.at,volume:q.volume,unit:q.unit,maxMW:q.maxMW,risk:q.risk,fine:q.fine,aux:q.aux,supplement:q.supplement};
 m.sourcingCost=(m.sourcingCost??0)+q.cost;
 if(m.k==="storage"){msg="Réserve commandée : "+q.maxMW+" MW, jusqu’à "+q.volume+" MWh, sous "+q.hours+" h. Frais : "+q.cost+" k€.";break;}
 if(q.volume>0){takeTenderFuel(n,m.k,q.volume);m.deliveryAt=startAt;m.ordered=q.volume;}
 msg=q.volume>0?"Acheminement réservé : "+q.volume+" "+q.unit+" chargés, réception dans "+q.hours+" h.":"Liaison de secours réservée : "+q.maxMW+" MW disponibles dans "+q.hours+" h, uniquement pour ce contrat.";
 break;}
case"cancelTender":{
 const m=n.mission;if(!m||!tenderTerms(m))return[s,"Aucun marché en cours."];
 n.mission=null;recordTender(n,m,false,"Abandonné",n.t);msg="Marché abandonné. La caution et les achats engagés restent dus.";break;}
case"gasPlantFeed":case"gasH2Feed":{
 const electrolyser=a.type==="gasH2Feed", index=a.id-1;
 const old=electrolyser?n.fuels.h2Plants[index]:p, node=typeof old==="number"?{at:old,on:true,wireAt:0}:old;
 if(!node||(electrolyser?node.at:node.readyAt)>n.t||!electrolyser&&!gasThermal(node.k)&&node.k!=="oil")return[s,"Installation indisponible ou non livrée."];
 if(node.on&&!electrolyser)return[s,"Mets la centrale à l’arrêt avant de modifier son arrivée de combustible."];
 const f=fuelFeedView(n,node,electrolyser?"h2":node.k,electrolyser?(node.z??0):node.z);
 if(!f?.canConnect)return[s,f?.at>n.t?"La liaison est déjà en travaux.":!f?.candidate?"Construis un dépôt de la bonne filière dans ce secteur.":!fuelChainReady(f.candidate,n.t)?"Mets le dépôt en service avant de le relier.":"Le dépôt est déjà relié."];
 if(!pay(f.fee))return[s,"La trésorerie est insuffisante pour cette liaison."];
 node.fuelChain=true;node.fuelDepotId=f.candidate.id;node.fuelFeedAt=n.t+f.hours*12;
 if(electrolyser){node.on=false;n.fuels.h2Plants[index]=node;}
 msg=electrolyser?"Stockage d’hydrogène : liaison de sortie commandée. Redémarre l’électrolyseur après les essais.":"Arrivée de combustible commandée. Démarre la centrale après les essais et l’approvisionnement.";break;
}
case"h2Build":{
 const site=a.z??0;
 if(!n.owned.includes(site))return[s,"Choisis un secteur exploité par ton entreprise."];
 if(n.fuels.h2Plants.length>=12||!pay(depot.h2Plant))return[s,"Projet indisponible ou trésorerie insuffisante."];
 n.fuels.h2Plants.push({at:n.t+288,wireAt:null,on:false,z:site});
 msg="Électrolyseur de 5 MW · "+zoneAt(n,site).name+" · livraison dans 24 h.";break;
}
case"h2Wire":case"h2Toggle":{
 const a2=n.fuels.h2Plants[a.id-1];
 if(typeof a2!=="object"||a2.at>n.t)return[s,"Électrolyseur indisponible."];
 if(a.type==="h2Wire"){
  if(!n.linked.includes(a2.z??0))return[s,"Raccorde d’abord le secteur de l’électrolyseur."];
  if(a2.wireAt!==null||!pay(60))return[s,"Raccordement déjà demandé ou trésorerie insuffisante."];
  a2.wireAt=n.t+48;msg="Raccordement engagé, essais pendant 4 h.";
 }else{if(!n.linked.includes(a2.z??0)||!wired(a2,n.t))return[s,"Raccorde d’abord l’électrolyseur."];
  if(!a2.on&&!fuelFeedView(n,a2,"h2",a2.z??0).ready)return[s,"Relie un dépôt d’hydrogène opérationnel et attends la fin des essais."];
  a2.on=!a2.on;msg=a2.on?"Électrolyseur démarré. Choisis une consigne de production.":"Électrolyseur à l’arrêt.";}
 break;}
case"h2Mode":if(!["off","surplus","market"].includes(a.k))return[s,"Mode inconnu."];n.fuels.h2Mode=a.k;msg="Consigne de production d’hydrogène modifiée.";break;
case"fuelBuy":case"fuelSell":return[s,"Va dans Énergie → Dépôts et chaînes de combustible pour choisir un dépôt, un volume et un transport."];
case"gasBuild":case"gasRent":{
 const type=FUEL_CHAIN[a.k];
 if(!fuelChainKinds.includes(a.k)||!z||!n.owned.includes(a.z)||n.fuelInfrastructure?.some(x=>x.key===a.k&&x.z===a.z))return[s,"Infrastructure déjà présente ou secteur non concédé."];
 const lease=a.type==="gasRent";if(lease&&!type.rent)return[s,"Seuls les dépôts peuvent être loués."];
 if(!pay(lease?type.rent:type.cost))return[s,"Trésorerie insuffisante."];
 const id=n.fuelInfrastructureSeq??1;n.fuelInfrastructureSeq=id+1;
 (n.fuelInfrastructure??=[]).push({id,z:a.z,key:a.k,kind:lease?"leased":"owned",at:lease?n.t:n.t+type.hours*12,on:lease,
  leaseEnd:lease?n.t+30*288:null,...(type.capacity?{capacity:type.capacity,stock:0,incoming:[]}:{power:type.power,feedAt:null})});
 msg=type.name+" · "+(lease?"Location confirmée : capacité réservée pour 30 jours simulés.":"Chantier commandé. Aucun démarrage automatique.");break;
}
case"gasSurplusWire":{
 const group=n.fuelInfrastructure?.find(x=>x.id===a.id&&x.key==="group");
 if(!gasSurplusCanWire(n,group))return[s,"Le groupe doit être livré et son secteur raccordé. Vérifie qu’aucune liaison dédiée n’existe déjà."];
 if(!pay(GAS_SURPLUS.wireCost))return[s,"Trésorerie insuffisante pour la liaison électrique."];
 group.surplusWireAt=n.t+GAS_SURPLUS.wireHours*12;
 msg="Liaison électrique du groupe commandée. Choisis toi-même la consigne après les essais.";break;
}
case"gasSurplusPolicy":{
 const group=n.fuelInfrastructure?.find(x=>x.id===a.id&&x.key==="group");
 if(!group||group.surplusWireAt==null||group.surplusWireAt>n.t||!n.linked.includes(group.z))return[s,"La liaison électrique dédiée n’est pas opérationnelle."];
 const threshold=a.threshold??0, battery=(a.k==="store"||a.k==="auto")?(a.battery??null):null;
 if(!gasSurplusModes.includes(a.k)||!Number.isSafeInteger(threshold)||threshold<0||threshold>GAS_SURPLUS.maxThreshold)return[s,"Consigne ou prix minimal invalide."];
 const b=battery==null?null:gasSurplusBattery(n,group,battery);
 if(a.k==="store"&&battery==null||battery!=null&&(!b||!b.on||b.readyAt>n.t||!wired(b,n.t)||needsHighLine(n,b)||b.wear>=100||b.repairUntil>n.t||b.inspection?.until>n.t))
  return[s,"Sélectionne une batterie active et raccordée du même secteur."];
 group.surplusPolicy={mode:a.k,battery,threshold};
 msg="Consigne de surplus du groupe mise à jour. Le minage reste prioritaire.";break;
}
case"gasExtend":{
 const x=n.fuelInfrastructure?.find(a0=>a0.id===a.id), q=gasExtensionQuote(n,x);
 if(!q||a.tier!==q.tier)return[s,"Extension ou devis indisponible. Vérifie le chantier et l’échéance du bail."];
 if(!pay(q.cost,a.leaseDebitRef))return[s,"Trésorerie insuffisante pour commander cette extension."];
 x.extension={tier:q.tier,until:n.t+q.hours*12,target:q.target};
 msg=FUEL_CHAIN[x.key].name+" · extension commandée : "+q.hours+" h simulées. Capacité inchangée jusqu’à la livraison.";break;
}
case"gasRenew":{
 const d=n.fuelInfrastructure?.find(x=>x.id===a.id&&x.kind==="leased");if(!d)return[s,"Contrat introuvable."];
 const q=gasRenewQuote(n,d);if(!q)return[s,"Le renouvellement ouvre sept jours avant la fin du contrat."];
 if(!pay(q.cost,a.leaseDebitRef))return[s,"Trésorerie insuffisante pour renouveler."];
 d.leaseEnd=q.nextEnd;msg="Contrat prolongé de 30 jours simulés. Stock conservé.";break;
}
case"gasToggle":{
 const x=n.fuelInfrastructure?.find(x=>x.id===a.id&&x.key===a.k);if(!x||x.at>n.t||x.leaseEnd!=null&&x.leaseEnd<=n.t)return[s,"Infrastructure en travaux, indisponible ou bail expiré."];
 if(!x.on&&x.power){
  const d=fuelChainDepot(n,x.z,FUEL_CHAIN[x.key].commodity);
  if(!fuelChainReady(d,n.t)||x.feedAt==null||x.feedAt>n.t)return[s,"Le dépôt et la conduite doivent être opérationnels avant le démarrage."];
 }
 x.on=!x.on;msg=FUEL_CHAIN[x.key].name+(x.on?" en service.":" mis à l’arrêt. Le stock reste en place.");break;
}
case"gasFeed":{
 const group=n.fuelInfrastructure?.find(x=>x.id===a.id&&x.power), d=group?fuelChainDepot(n,group.z,FUEL_CHAIN[group.key].commodity):null;
 if(!group||group.at>n.t||group.feedAt!=null||!fuelChainReady(d,n.t))return[s,"Livre le groupe et mets le dépôt du même secteur en service avant de commander la conduite."];
 if(!pay(FUEL_CHAIN.feedCost))return[s,"Trésorerie insuffisante pour la conduite."];
 group.feedAt=n.t+FUEL_CHAIN.feedHours*12;msg="Conduite commandée. Démarre ensuite le groupe toi-même.";break;
}
case"gasFill":case"gasSell":{
 const d=n.fuelInfrastructure?.find(x=>x.id===a.id&&x.capacity), sell=a.type==="gasSell", kind=sell?"sell":a.k;
 if(!fuelChainReady(d,n.t))return[s,"Le dépôt doit être opérationnel et son contrat, s’il est loué, en cours."];
 const q=fuelOrderQuote(n,d,kind,a.amount,crisisCommodities(n,marketWeather(n)));
 if(!q)return[s,"Volume ou type de livraison indisponible."];
 if(sell){
  if(d.stock<a.amount)return[s,"Ce dépôt n’a pas le stock disponible."];
  if(q.total<=0)return[s,"Le produit de la vente ne couvre pas le transport."];
  if(a.maxCost!=null&&q.freight>a.maxCost+1e-6)return[s,"Le coût du transport a changé. Vérifie le devis."];
  const exact=a.settleSaleCents===true;
  const freight=exact?toMoneyCents(q.freight)/100000:q.freight,proceeds=exact?toMoneyCents(q.commodity)/100000:q.commodity;
  if(!pay(freight,exact?a.freightRef:null))return[s,"Trésorerie insuffisante pour le transport."];
  d.stock-=a.amount;(n.fuelDispatches??=[]).push({key:q.key,amount:a.amount,at:n.t+q.hours*12,proceeds});
  msg="Expédition chargée. Vente encaissée après "+q.hours+" h simulées.";break;
 }
 const inTransit=(d.incoming??[]).reduce((sum,j)=>sum+j.amount,0);
 if(d.stock+inTransit+a.amount>d.capacity+1e-8)return[s,"Capacité du dépôt insuffisante après prise en compte des livraisons en route."];
 if(kind==="stock"&&n.fuels[q.key]<a.amount)return[s,"Stock en garde insuffisant."];
 if(a.maxCost!=null&&q.total>a.maxCost+1e-6)return[s,"Le prix a dépassé le devis. Aucun débit ; revois la livraison."];
 const charged=a.settleMarketCents===true?toMoneyCents(q.total)/100000:q.total;
 if(!pay(charged,a.settleMarketCents===true?a.deliveryDebitRef:null))return[s,"Trésorerie insuffisante pour la marchandise et le transport."];
 if(kind==="stock")n.fuels[q.key]-=a.amount;
 (d.incoming??=[]).push({amount:a.amount,at:n.t+q.hours*12,freight:q.freight,commodity:q.commodity});
 msg="Livraison commandée : "+q.hours+" h simulées, dont "+round(q.freight)+" k€ de transport. Le stock n’est utilisable qu’à réception.";break;
}
case"supplyHome":if(n.supplyHome)return[s,"Le contrat du siège est déjà en service."];n.supplyHome=true;msg="Fourniture locale activée : les clients du siège deviennent prioritaires sur le minage.";break;
case"block":case"blockSell":{
 const r=n.rivals[a.id];if(n.rule!=="rivals"||!r||r.acquired&&!groupPublicFloat(n,r.i)||n.deal)return[s,"Bloc indisponible."];
 const q=quote(n,r),buy=a.type==="block",book=(n.stakeBook??={})[r.i]??={cost:0,known:0,realized:0};
 if(buy){
  if(q.owned+5>Math.min(45,r.acquired?groupPublicFloat(n,r.i):45)||!pay(q.block))return[s,"Plafond de détention, flottant ou trésorerie insuffisants."];
  n.stakes[r.i]=q.owned+5;book.known+=50000;book.cost+=q.block;
  msg="Achat exécuté : 50 000 actions "+q.ticker+" · "+q.block+" k€, courtage inclus.";
 }else{
  if(q.owned<5)return[s,"Participation insuffisante pour céder un bloc."];
  const knownSold=book.known*50000/q.units,costSold=book.known?book.cost*knownSold/book.known:0;
  book.realized+=q.blockSale*(knownSold/50000)-costSold;book.known=Math.max(0,book.known-knownSold);book.cost=Math.max(0,book.cost-costSold);
  n.stakes[r.i]=q.owned-5;n.cash+=q.blockSale;
  msg="Cession exécutée : 50 000 actions "+q.ticker+" · +"+q.blockSale+" k€, courtage déduit.";
 }
 break;}
case"agendaSeen":{
 const events=agendaView(n,cashRunway(n,preview(n),true).events);
 const match=events.find(x=>x.key===a.key&&x.markable&&!x.seen);
 if(!match)return[s,"Ce rappel n’est plus à traiter."];
 const flags=n.agendaSeen??={};flags[match.key]=n.t;
 for(const key of Object.keys(flags).slice(0,Math.max(0,Object.keys(flags).length-256)))delete flags[key];
 msg="Rappel marqué comme lu. Aucun dossier ni paiement modifié.";
 break;
}
case"heatWork":{
 const q=prospectView(n,a),next=q?.infrastructure?.next;
 if(!next||a.turn!==q.turn||next.id!==a.step||next.cost!==a.cost)return[s,"Devis expiré, lot déjà commandé ou étape encore en cours."];
 if(next.cost>0&&!pay(next.cost))return[s,"Trésorerie insuffisante pour ce lot. Aucun débit."];
 const proj=n.prospectDeals[q.key],work=proj.heatWork??={journal:[],onlineAt:null};
 work.journal.push({id:next.id,cost:next.cost,ordered:n.t,due:n.t+next.days*288});
 proj.turn++;
 if(next.id==="commission"){work.onlineAt=n.t;msg="Liaison chaleur en service en Suède. Le comptage démarre ; règlement par périodes de 30 jours.";}
 else msg=next.title+" · "+(next.cost?next.cost+" k€ débités. ":"Aucun débit. ")+"Délai : "+next.days+" jours de jeu.";
 break;
}
case"prospectTalk":case"prospectIntent":case"prospectStudy":{
 const q=n.hq?prospectView(n,a):null;
 if(!q||a.turn!==q.turn)return[s,"Dossier inconnu ou actualisé : rouvre-le avant de décider."];
 const book=n.prospectDeals??={}, old=book[q.key];
 if(!old&&Object.keys(book).length>=24)return[s,"Le carnet de négociation contient déjà 24 dossiers."];
 if(a.type==="prospectTalk"){
  if(["intent","studying","report"].includes(q.stage))return[s,"Une suite a déjà été donnée à ce dossier."];
  const offer=q.options.find(x=>x.id===a.choice);if(!offer)return[s,"Proposition inconnue."];
  const res=prospectTerm(q,offer), {stage,...terms}=res;
  if(q.stage!=="expired"&&q.history.some(v=>v.offer===a.choice))return[s,"Cette proposition a déjà reçu une réponse. Choisis une autre option ou accepte la contre-offre."];
  book[q.key]={site:{k:q.k,country:q.country,lon:q.lon,lat:q.lat},stage,turn:q.turn+1,terms,
   expires:n.t+7*288,history:[...(q.stage==="expired"?[]:q.history),{offer:a.choice,label:offer.label,stage}].slice(-4)};
  msg=stage==="refused"?"L’exploitant refuse cette proposition.":stage==="counter"?"L’exploitant a transmis une contre-offre.":"L’exploitant est prêt à instruire le dossier.";
 }else if(a.type==="prospectIntent"){
  if(!["counter","accepted"].includes(q.stage))return[s,"Aucune offre valide à retenir."];
  old.stage="intent";old.turn++;old.expires=n.t+60*288;
  msg="Lettre d’intention enregistrée. Aucun achat ni chantier engagé.";
 }else{
  if(q.stage!=="intent"||a.cost!==q.fee)return[s,"Le devis d’étude n’est plus disponible. Rouvre le dossier."];
  if(!pay(q.fee))return[s,"Fonds propres insuffisants pour l’étude."];
  old.stage="studying";old.turn++;old.due=n.t+q.days*288;old.costPaid=q.fee;
  msg="Bureau d’études mandaté · "+q.fee+" k€ débités. Rapport dans "+q.days+" jours de jeu.";
 }
 break;
}
case"euroTalk":{
 const r=n.rivals[a.id],d=r&&rivalDefs[r.i];
 if(d?.scope!=="europe"||r.acquired||n.rule!=="rivals"||n.deal)return[s,"Ce dossier de négociation n’est pas ouvert."];
 const progress=europeanProgress(n);if(!progress.ready)return[s,progress.needs.join(" ")];
 if(!["majority","full"].includes(a.k)||!Number.isSafeInteger(a.amount)||a.amount<1||a.amount>500000)return[s,"Offre invalide."];
 const q=quote(n,r),share=a.k==="full"?100:51;
 const ask=Math.ceil(q.worth*(share-q.owned)/100*(share===100?1.15:1.08));
 const stage=a.amount>=ask?"accepted":a.amount>=ask*.75?"counter":"refused";
 const price=stage==="accepted"?a.amount:ask,fee=share===100?650:450;
 const seq=(n.euroDealSeq??0)+1;n.euroDealSeq=seq;
 (n.euroOffers??={})[a.id]={stage,share,owned:q.owned,bid:a.amount,price,fee,total:price+fee,expires:n.t+864,token:"eu-"+seq+"-"+a.id+"-"+n.t};
 msg=stage==="accepted"?"Le vendeur accepte le prix proposé. Aucun débit avant la signature.":stage==="counter"?"Le vendeur envoie une contre-offre. Rien n’est débité.":"Le vendeur juge l’offre trop basse. Tu peux revoir le montant, sans frais.";
 break;}
case"euroCompany":{
 const r=n.rivals[a.id],q=europeanDealView(n,r),terms=euroCompanyTerms(a.country,a.regime,a.form);
 const name=typeof a.name==="string"?a.name.trim().replace(/\s+/g," "):"";
 if(q&&!q.progress.ready)return[s,q.progress.needs.join(" ")];
 if(!q||!terms||name.length<3||name.length>54||!/[\p{L}]/u.test(name)||a.cost!==terms.fee)return[s,"Devis ou nom de structure invalide."];
 if(n.euroCompanies?.[a.id])return[s,"Une structure existe déjà pour ce dossier."];
 if(Object.values(n.euroCompanies??{}).some(c=>c.name.toLowerCase()===name.toLowerCase()))return[s,"Ce nom de structure est déjà utilisé par le groupe."];
 if((n.tenderAuxBalance??0)>0&&a.disclose!==true)return[s,"Déclare le compte auxiliaire pour l’examen du cabinet. Ses fonds ne seront pas mobilisés."];
 if(!pay(terms.fee))return[s,"Fonds propres insuffisants pour les frais d’avocat."];
 (n.euroCompanies??={})[a.id]={name,country:a.country,regime:a.regime,form:a.form,...terms,auxiliaryDeclared:a.disclose===true,at:n.t,...(terms.days?{readyAt:n.t+terms.days*288}:{})};
 msg="Création de "+name+" · frais d’avocat : "+terms.fee+" k€. Aucun emprunt ni acquisition signé.";break;}
case"euroBoostRenew":{
 const q=accordNDHView(n),x=n.nordhavnAccord;
 if(!q?.eligible||String(x.end)!==a.quote)return[s,"Renouvellement indisponible ou déjà enregistré."];
 accordNDHStart(n,x.id,true);
 msg="Accord Nordhavn renouvelé pour 90 jours. Le prêt ne change pas.";break;}
case"euroSign":{
 const r=n.rivals[a.id],q=europeanDealView(n,r);
 if(!q||q.token!==a.quote||!["accepted","counter"].includes(q.stage))return[s,"Offre indisponible, expirée ou déjà signée."];
 const f=q.financing;
 if(a.funding!=null&&(!f||a.funding!==f.key))return[s,"Le devis de financement a changé. Consulte et confirme les nouveaux montants."];
 if(q.reason&&!(f&&a.funding===f.key))return[s,q.reason];
 let loanId=null;
 if(f&&a.funding===f.key){
  const loans=n.termLoans??[];
  loanId=Math.max(n.termSeq??1,1+Math.max(0,...loans.map(l=>l.id),n.termOffer?.id??0));
  n.termSeq=loanId+1;
  n.termLoans=[...loans,{id:loanId,amount:f.amount,balance:f.amount,term:f.term,rate:f.rate,payment:f.payment,due:f.firstDue,paid:0,lateSince:null,interestPaid:0,lender:"euro-private",lenderName:f.nordhavn?"Fonds privé · Accord Nordhavn":"Fonds privé · Premier rachat européen",acquisitionRef:q.token,...(f.nordhavn?{graceInterest:f.graceInterest}:{})}];
  n.debt+=f.amount;
  const draw=bankPost(n,f.amount,"Fonds privé · capital affecté · "+r.name);
  if(draw)draw.ref=q.token;
 }
 if(n.cash+1e-8<q.total)return[s,"Trésorerie insuffisante."];
 const settlement=bankPost(n,-q.total,"Rachat européen · "+r.name);
 if(settlement)settlement.ref=q.token;
 n.euroLastClose=n.t;
 if(loanId!==null&&f.nordhavn)accordNDHStart(n,r.i,false);
 const d=rivalDefs[r.i], worth=quote(n,r).worth;
 r.acquired=true;delete n.stakes[r.i];delete n.stakeBook?.[r.i];delete n.euroOffers[r.i];
 n.subsidiaries.push({i:r.i,kind:"euroControl",at:n.t,name:r.name,country:d.country,city:d.city,share:q.share,capacity:r.cap,worthAtClose:worth,structure:q.company,closeReceipt:{reference:q.token,total:q.total,loanId,privatePrincipal:f&&loanId!==null?f.amount:0}});
 rivalPublicNote(r,n.t,"capital","Repris par le groupe · exploitation conservée dans "+d.country+".");
 msg="Reprise de "+r.name+" · "+q.share+" % du capital. "+(loanId===null?q.total+" k€ sur la trésorerie.":"Financement privé : prêt #"+loanId+" inscrit à Banque et dans l’Agenda.")+" Référence : "+q.token+". Les installations restent dans leur pays.";
 break;}
case"opa":case"fusion":{const r=n.rivals[a.id];if(n.rule!=="rivals"||!r||r.acquired||n.deal)return[s,"Aucun dossier possible pour cette société."];if(rivalDefs[r.i].scope!=="local")return[s,"La prise de contrôle hors du périmètre régional n’est pas disponible. Les actions restent négociables."];if(n.plants.filter(x=>x.z===0).length>22)return[s,"Libère de la place au siège avant l’intégration."];if(a.type==="fusion"&&(n.linked.length<2||n.rep<72))return[s,"Fusion : deux secteurs raccordés et 72 % de réputation minimum."];
 const amount=a.type==="opa"?a.amount:0, fee=a.type==="opa"?350:2200;if(!Number.isInteger(amount)||amount<0||amount>500000||(a.type==="opa"&&amount<1000)||!pay(amount+fee))return[s,"Offre invalide ou trésorerie insuffisante."];
 n.deal={kind:a.type,i:r.i,amount,at:n.t+288};msg="Dossier transmis. Décision dans 24 h simulées.";break;}
case"repay":{const balance=legacyDebt(n),value=a.amount??Math.min(balance,10000);if(a.amount!=null&&!Number.isSafeInteger(value)||value<=0||value>balance||!pay(value))return[s,"Montant invalide : vérifie la caisse et le capital hors échéancier."];n.debt-=value;msg="Capital hors échéancier remboursé : "+round(value)+" k€.";staffTrust(n,"market","dette-"+Math.floor(n.debt/1000));break;}
case"flex":n.flex=!n.flex;msg=n.flex?"Effacement industriel autorisé, limité à deux heures par jour.":"Effacement industriel désactivé.";break;
case"exercise":if(n.incident)return[s,"Une intervention est déjà en cours."];if(n.t-n.lastIncident<288)return[s,"Le prochain exercice est disponible après 24 h simulées."];n.lastIncident=n.t;n.incident={at:n.t+144,expedite:false,exercise:true};msg="Exercice : interconnexion dégradée. Exercice interne du poste de conduite.";break;
case"defend":{
 const threat=publicThreat(n);
 if(!threat||threat.defended||threat.at<=n.t)return[s,"Aucune opération à contrer."];
 if(!pay(threat.cost))return[s,"Trésorerie insuffisante pour cette réponse."];
 n.hostile.defended=true;msg=threat.closed+" · "+threat.cost+" k€ débités. Résultat à l’échéance.";break;}
case"intervene":if(!n.incident||n.incident.expedite||n.incident.at-n.t<=36)return[s,"L’intervention ne peut pas être accélérée."];if(!pay(INTERVENTION))return[s,"Trésorerie insuffisante."];n.incident.at=n.t+36;n.incident.expedite=true;msg="Équipe d’astreinte mobilisée : rétablissement dans 3 h simulées.";break;
case"hedge":{const o=fixedOffer();if(n.hedge)return[s,"Un accord à prix fixe est déjà actif."];if(!pay(o.fee,a.hedgeDebitRef))return[s,"Trésorerie insuffisante."];n.hedge={mw:o.mw,rate:o.rate,at:n.t+o.ticks};msg="Option signée : jusqu’à 18 MW importés à 84 €/MWh pendant 72 h simulées.";break;}
case"archive":{const hr=forScenario(a.k,n.hq);if(hr==null)return[s,"Archive indisponible."];n.archiveOffset=hr-Math.floor(n.t*STEP+8);for(const t of n.plants)t.storm=false;msg="Épisode historique chargé : "+formatArchive(weather(n.t,n.archiveOffset,n.hq))+". L’exploitation est conservée.";break;}
case"warehouseFile":{
 if(!Object.hasOwn(MINE_BOOK.buildings,a.k)||!z||!n.owned.includes(a.z)||!["buy","rent"].includes(a.deal))return[s,"Repère d’abord un local sur une concession que tu détiens."];
 if(n.mining.buildings.some(b=>b.z===a.z&&["review","question","decision"].includes(b.stage)))return[s,"Un dossier pour ce secteur est déjà à la mairie."];
 if(n.mining.buildings.length>=16)return[s,"Limite atteinte. Clôture un hangar vide ou un dossier refusé."];
 const offers=warehouseRegionalTerms(n,n.hq??"aix",a.z,a.k);
 if(!offers||a.quote!==undefined&&offers.token!==a.quote)return[s,"Le devis a changé. Rouvre le marché immobilier avant de déposer."];
 const spec=a.quote===undefined?MINE_BOOK.buildings[a.k]:offers,price=a.deal==="buy"?spec.buy:spec.rent;
 if(!pay(price+spec.fee))return[s,"Trésorerie insuffisante pour le local et le dossier."];
 const id=n.mining.buildingID++,delay=12*(spec.review+(a.quote===undefined&&n.difficulty==="realistic"?12:0));
 n.mining.buildings.push({id,kind:a.k,z:a.z,deal:a.deal,...(a.quote!==undefined?{terms:offers}:{}),stage:"review",at:n.t+delay,end:null,question:a.question??Math.floor(hash(id*11.2+n.t+13)*CITY_QUESTIONS.length),chat:[{from:"Exploitant",text:"Dossier d’implantation transmis."},{from:"Mairie",text:"Dossier reçu. Le service d’urbanisme l’examine."}]});
 msg="Hangar "+id+" localisé. Dossier déposé à la mairie de "+z.name+".";break;}
case"warehouseReply":{
 const b=n.mining.buildings.find(b=>b.id===a.id);
 if(!b||b.stage!=="question")return[s,"La mairie n’attend pas de réponse pour ce dossier."];
 const reply=CITY_QUESTIONS[b.question].answers[a.choice];
 if(!reply||!Number.isFinite(a.roll)||a.roll<0||a.roll>=1)return[s,"Réponse invalide."];
 if(!pay(reply.fee))return[s,"Trésorerie insuffisante pour cet engagement."];
 b.answer=a.choice;b.decisionRoll=a.roll;b.stage="decision";b.at=n.t+72;
 b.chat.push({from:"Exploitant",text:reply.label+"."},{from:"Mairie",text:"Réponse reçue. Le conseil tranchera après délibération."});
 msg="Réponse transmise à la mairie. Décision attendue dans 6 h simulées.";break;}
case"warehouseIntegrity":{
 const b=n.mining.buildings.find(b=>b.id===a.id), deal=b?.sideDeal;
 if(!b||b.stage!=="refused"||deal?.state!=="offer")return[s,"Cette proposition n’est plus disponible."];
 if(a.k==="decline"||a.k==="report"){
  deal.state=a.k==="report"?"reported":"declined";
  if(a.k==="report")n.rep=Math.min(100,n.rep+2);
  b.chat.push({from:"Exploitant",text:a.k==="report"?"Je signale la proposition au service d’intégrité.":"Je refuse cet arrangement."});
  msg=a.k==="report"?"Proposition signalée. Le refus municipal reste valable.":"Arrangement refusé.";break;
 }
 if(!Number.isFinite(a.roll)||a.roll<0||a.roll>=1||!["cash","crypto"].includes(a.k))return[s,"Choix invalide."];
 const spec=warehouseContractSpec(b), price=b.deal==="buy"?spec.buy:spec.rent;
 const freeBTC=Math.max(0,(n.mining.sideWallet.BTC??0)-cryptoPledged(n,"BTC"));
 if(a.k==="crypto"&&freeBTC+(n.mining.wallet??0)<deal.crypto)return[s,"Le solde Bitcon ne couvre pas l’opération."];
 if(!pay(price+(a.k==="cash"?deal.fee:0)))return[s,"Trésorerie insuffisante pour réserver de nouveau le hangar."];
 if(a.k==="crypto"){
  const current=Math.min(deal.crypto,freeBTC);cryptoBankReduce(n,"BTC",current);n.mining.sideWallet.BTC=(n.mining.sideWallet.BTC??0)-current;n.mining.wallet=Math.max(0,n.mining.wallet-(deal.crypto-current));
 }
 deal.state="pending";deal.roll=a.roll;b.stage="integrity";b.at=n.t+144;staffSet(n,"mining",{state:"rebel",detail:"La démarche est engagée. Décision dans 12 h simulées."});
 b.chat.push({from:"Exploitant",text:"Proposition acceptée. Aucun résultat garanti."});
 msg="Incident d’intégrité en cours. Résultat dans 12 h simulées.";break;}
case"warehouseCourt":{
 const b=n.mining.buildings.find(x=>x.id===a.id), deal=b?.sideDeal;
 if(!b||b.stage!=="hearing")return[s,"Aucun dossier d’intégrité à traiter."];
 if(a.k==="accept"){
  const fine=Math.round(deal.penalty*.78);n.cash-=fine;n.rep=Math.max(0,n.rep-4);deal.state="closed";b.stage="refused";
  b.chat.push({from:"Tribunal",text:"Jugement simplifié : "+fine+" k€ d’amende prélevés. Le refus du permis est maintenu."});
  msg="Jugement simplifié : "+fine+" k€ d’amende payés.";
 }else if(a.k==="contest"&&Number.isFinite(a.roll)&&a.roll>=0&&a.roll<1){
  if(!pay(95))return[s,"Trésorerie insuffisante pour les frais de défense."];
  deal.courtRoll=a.roll;b.stage="court";b.at=n.t+144;msg="Audience demandée. Jugement sous 12 h simulées.";
  b.chat.push({from:"Greffe",text:"Audience inscrite. Le tribunal peut réduire, confirmer ou augmenter l’amende."});
 }else return[s,"Choix invalide."];
 break;}
case"warehouseWork":case"warehouseRenew":case"warehouseExit":{
 const b=n.mining.buildings.find(b=>b.id===a.id);
 if(!b)return[s,"Hangar introuvable."];
 const spec=warehouseContractSpec(b);
 if(a.type==="warehouseWork"){
  if(b.stage!=="approved")return[s,"La mairie doit d’abord valider le hangar."];
  if(!pay(spec.work))return[s,"Trésorerie insuffisante pour l’aménagement."];
  b.stage="work";b.at=n.t+288*spec.days;msg="Aménagement et installation du hangar lancés.";
 }else if(a.type==="warehouseRenew"){
  if(b.stage!=="ready"||b.deal!=="rent"||b.end-n.t>288*30)return[s,"Bail renouvelable dans les 30 derniers jours."];
  if(!pay(spec.rent))return[s,"Trésorerie insuffisante pour renouveler."];
  b.end=Math.max(n.t,b.end)+288*buildingLeaseDays;msg="Bail prolongé de 60 jours. Redémarre manuellement les lots arrêtés.";
 }else{
  if(n.mining.fleet.some(l=>l.building===b.id)||["review","question","decision","integrity","hearing","court","work"].includes(b.stage)||b.deal==="rent"&&b.stage!=="refused"&&(b.end===null||b.end>n.t))return[s,"Clôture impossible : hangar occupé, bail ou chantier en cours."];
  n.cash+=b.deal==="buy"&&b.stage!=="refused"?Math.round(spec.buy*.68):0;
  n.mining.buildings=n.mining.buildings.filter(x=>x!==b);msg="Hangar clôturé."; 
 }break;}
case"fleetSavePlan":{
 const l=n.mining.fleet.find(x=>x.id===a.id&&x.host==="local");
 if(!l)return[s,"Cette baie n’est pas dans un hangar exploité par ton groupe."];
 const plans=n.mining.rackPlans??=[], template=rackSpec(l), same=x=>Object.keys(template).every(k=>template[k]===x[k]);
 if(plans.some(same))return[s,"Ce plan est déjà dans ta bibliothèque."];
 if(plans.length>=12)return[s,"La bibliothèque contient 12 plans. Retire-en un avant d’enregistrer."];
 plans.push({id:n.mining.rackPlanID??1,...template});n.mining.rackPlanID=(n.mining.rackPlanID??1)+1;
 msg="Plan de baie enregistré. Aucun achat effectué.";break;}
case"fleetDropPlan":{
 const plans=n.mining.rackPlans??[];
 if(!plans.some(x=>x.id===a.id))return[s,"Plan de baie introuvable."];
 n.mining.rackPlans=plans.filter(x=>x.id!==a.id);msg="Plan retiré. Les baies en service ne sont pas modifiées.";break;}
case"fleetBatch":{
 const b=n.mining.buildings.find(x=>x.id===a.building), ids=a.ids;
 if(!b||!Array.isArray(ids)||!ids.length||ids.length>ROOM_SLOTS||new Set(ids).size!==ids.length||!["start","stop"].includes(a.k))return[s,"Sélection de baies invalide."];
 const selected=ids.map(id=>n.mining.fleet.find(x=>x.id===id&&x.host==="local"&&x.building===b.id));
 if(selected.some(x=>!x))return[s,"Une baie ne se trouve plus dans ce hangar. Aucune commande exécutée."];
 const start=a.k==="start", change=selected.filter(x=>x.paused===start);
 if(start&&change.some(l=>b.stage!=="ready"||b.end!==null&&b.end<=n.t||l.at>n.t||l.resizeUntil>n.t||l.serviceUntil>n.t||l.end!==null&&l.end<=n.t||!wired(l,n.t)||l.source==="grid"&&!n.linked.includes(l.site)||l.supplyChain&&!fuelChainForLot(n,l).ready))return[s,"Une baie sélectionnée ne peut pas démarrer. Vérifie livraison, bail et raccordement. Rien n’a changé."];
 if(!change.length)return[s,start?"Les baies choisies sont déjà autorisées à miner.":"Les baies choisies sont déjà à l’arrêt."];
 msg=change.length+" baie(s) "+(start?"démarrée(s). La fourniture des clients reste prioritaire.":"mise(s) en pause. Les locations continuent.");
 for(const l of change){l.paused=!start;if(start)l.started=true;mineFleetJournal(n,l,start?"Démarrage groupé":"Arrêt groupé");}
 break;}
case"fleetMarketRd":{const r=mineMarketResearchAction(n,a,pay);if(!r.ok)return[s,r.message];msg=r.message;break;}
case"fleetRdStart":case"fleetRdTest":case"fleetRdRetry":case"fleetRdOptimize":case"fleetRdClose":case"fleetRdInstall":{
 const outcome=mineResearchAction(n,a);
 if(!outcome.ok)return[s,outcome.message];
 if(a.type==="fleetRdInstall"){const converted=n.mining.fleet.find(x=>x.id===a.id);if(converted)converted.pqEnrolled=true;}
 msg=outcome.message;break;}
case"minePowerSign":{
 const q=minePowerQuote(n,a);
 if(!q||q.token!==a.quote)return[s,"Devis de puissance périmé ou capacité indisponible. Aucun prélèvement."];
 if(n.mining.powerContracts?.[q.z])return[s,"Un contrat existe déjà pour ce site. Résilie-le avant d’en souscrire un autre."];
 if(n.cash<q.monthly)return[s,"Trésorerie insuffisante pour le premier mois."];
 if(preview(n).shortage>1e-8)return[s,"Les clients prioritaires manquent de courant. Aucun contrat signé ni prélèvement effectué."];
 const posted=bankPost(n,-q.monthly,minePowerLabel(n,q));if(posted)posted.ref=q.token;
 (n.mining.powerContracts??={})[q.z]={...q,active:true};
 n.mining.powerSeries=(n.mining.powerSeries??0)+1;
 msg="Contrat de puissance actif, premier mois prélevé.";break;}
case"minePowerCancel":{
 const q=n.mining.powerContracts?.[a.z];
 if(!q||q.token!==a.quote)return[s,"Ce contrat n’est plus actif sur ce site."];
 delete n.mining.powerContracts[a.z];msg="Contrat résilié, sans remboursement du mois commencé.";break;}
case"chiaOrder":{
 const q=chiaOffer(n,a.k,a.site??0,a.hardware),energyIntegration=q?miningIntegration(n,a,q):null;
 if(q&&!energyIntegration)return[s,"Intégration énergétique obligatoire : raccorde le site avant le déploiement Chia."];
 if(!q||!pay(q.ttc/1000,a.hardwareDebitRef))return[s,"Devis indisponible ou trésorerie insuffisante."];
 const id=chiaFarms(n).length+1,f={id,site:q.site,energyIntegration,pqEnrolled:true,key:q.key,plots:0,progress:0,energyKWh:0,pendingKWh:0,pendingXCH:0,xch:0,mined:0,receiptsEUR:0,electricityEUR:0,costEUR:q.ttc,paused:false,autoSell:a.settle!=="store"};
 if(q.hardware){f.hardware=q.hardware;if(q.readyHours)f.readyAt=n.t+q.readyHours*12;}
 if(n.mining.chia)(n.mining.chiaAdditional??=[]).push(f);else n.mining.chia=f;
 msg="Matériel de farming Chia nº "+id+" · "+q.tb+" To · "+q.ttc+" € TTC. Création des plots au rythme de la campagne.";break;}
case"chiaPlotService":{
 const q=chiaPlotServiceQuote(n,a.id), f=chiaFarms(n).find((f,i)=>chiaFarmId(f,i)===a.id);
 if(!q||q.token!==a.quote||!f)return[s,"Offre de plotting indisponible ou déjà acceptée."];
 f.lastPlotJobCycle=q.cycle;
 f.plotJob={pqEnrolled:true,plots:q.plots,payEUR:q.payEUR,progress:0,done:0,due:n.t+q.windowHours*12,status:"active",paid:false};
 msg="Commande client de plotting acceptée. Paiement à la livraison ; les plots du client ne restent pas dans ta ferme.";break;}
case"crisisStart":case"crisisApply":{
 if(typeof ENERGY_CRISIS==="undefined")return[s,"Module de crise indisponible."];
 const p0=preview(n);
 if(a.type==="crisisStart"){
  if(p0.crisis.active||!Object.hasOwn(ENERGY_CRISIS.profiles,a.k)||a.quote!=="ec1:start:"+n.t)return[s,"Briefing de crise périmé ou déjà actif."];
  n.energyCrisis={profile:a.k,startTick:n.t,history:[]};add(n,"Scénario 2022 engagé · gaz, thermique et interconnexion.");msg="Scénario 2022 engagé, sans achat ni débit immédiat.";break;
 }
 const q=crisisView(n,p0,true).scenarios.find(x=>x.k===a.k&&x.token===a.quote);
 if(!q?.eligible)return[s,q?.reason??"Relevé d’arbitrage périmé. Actualise puis confirme de nouveau."];
 n.crisisPolicy={k:q.k,target:q.target,at:n.t,until:n.t+ENERGY_CRISIS.policyTicks};
 msg="Consigne confirmée pour 1 h simulée : "+({sleep:"veille du minage local et de Chia",storage:({battery:"mobilisation des batteries sans déroger à leur réserve",fuel:"mobilisation des dépôts raccordés",private:"mise à disposition des groupes reliés par câble privé"})[q.target],market:"maintien des achats et de la couverture existante"})[q.k]+".";
 break;}
case"competitionAccept":{
 if(n.rule!=="rivals"||typeof COMPETITION==="undefined")return[s,"La concurrence active est désactivée."];
 const q=COMPETITION.accept(n.competition,competitionContext(n,marketWeather(n)),a.id,a.quote);
 if(!q.ok)return[s,q.reason];
 if(!pay(-q.playerDeltaCents/100000,a.requestRef))return[s,"Trésorerie insuffisante. Aucun débit."];
 n.rivals[q.i].cash+=q.rivalDeltaCents/100000;n.competition=q.state;msg=q.message;break;}
case"privateLinkBuild":{
 const q=privateLinkQuote(n,a);
 if(!q.ok||q.token!==a.quote)return[s,q.reason??"Devis modifié. Aucun débit."];
 if(!pay(q.amountCents/100000,a.requestRef))return[s,"Trésorerie insuffisante pour cette liaison."];
 const rows=n.privateLinks??=[],{ok,token,...terms}=q;
 rows.push({id:(rows.at(-1)?.id??0)+1,...terms});
 msg="Liaison privée commandée : "+q.sourceName+" → "+q.targetName+".";break;}
case"offshoreApply":case"offshoreAdvance":{
 if(typeof offshoreCampaignAct!=="function")return[s,"Concessions maritimes indisponibles."];
 const post=(target,amountCents,meta)=>{
  if(!Number.isSafeInteger(amountCents)||amountCents<0||target.cash+1e-10<amountCents/100000)return false;
  if(amountCents>0){const row=bankPost(target,-amountCents/100000,meta?.label??"Concession offshore · investissement");if(row)row.ref=a.requestRef;}
  return true;
 };
 const [next,note]=offshoreCampaignAct(n,a,{post});
 if(next===n&&!note)return[s,"Aucun changement de concession."];
 if(next===s||next===n)return[s,note??"Concession refusée."];
 return [next,note];}
case"upstreamBuild":case"upstreamActivate":{
 if(typeof UPSTREAM_CAMPAIGN==="undefined")return[s,"Chaîne amont indisponible."];
 const deps=lot4UpstreamDeps();
 const result=UPSTREAM_CAMPAIGN.act(n,a,{...deps,pay:amount=>{if(!(n.cash+1e-10>=amount))return false;
  const row=bankPost(n,-amount,"Amont de combustible · investissement");if(row)row.ref=a.requestRef;return true;}});
 if(!result.ok)return[s,result.msg??result.message??"Opération amont refusée."];
 msg=result.msg??result.message??"Opération amont enregistrée.";break;}
case"xchSell":{
 const f=xchCampaignFarm(n,a.id),q=xchCampaignQuote(n,a.id,a.xchAtoms,a.limitPriceCents);
 if(!q.ok)return[s,q.reason??"Ordre XCH indisponible."];
 if(q.token!==a.quote)return[s,"Le carnet XCH a changé. Demande un nouveau devis ; aucun solde débité."];
 if(!xchCampaignSale(n,f,q,"direct",a.requestRef,bankPost))return[s,"Aucune vente XCH exécutée."];
 msg="Vente XCH confirmée · ferme nº "+a.id+".";break;}
case"xchSchedule":{
 const refusal=xchCampaignPlan(n,a.id,a);
 if(refusal)return[s,refusal];
 msg=a.mode==="off"?"Vente programmée XCH désactivée.":"Consigne XCH enregistrée pour les prochaines clôtures du pool.";break;}
case"chiaControl":{
 const f=chiaFarms(n).find((f,i)=>chiaFarmId(f,i)===(a.id??1));if(!f)return[s,"Aucune ferme Chia."];
 if(a.k==="pause"&&!f.paused){f.paused=true;msg="Farming et création des plots en pause.";break;}
 if(a.k==="resume"&&f.paused){f.paused=false;msg="Farming et création des plots repris.";break;}
 return[s,"Les ventes et consignes sont dans le marché XCH. Aucun changement effectué."];}
case"fleetSoloCadence":{
 const l=n.mining.fleet.find(x=>x.id===a.id);
 if(!l||l.at>n.t||l.end!=null&&l.end<=n.t||n.difficulty==="realistic"||mineRewardAllocation(l).solo<1||!["classic","adapted"].includes(a.k))return[s,"Aucun groupe solo éligible. Cadence fixe en difficulté réaliste."];
 if((l.soloCadence??"classic")===a.k)return[s,"Cadence déjà active."];
 l.soloCadence=a.k;msg=a.k==="adapted"?"Cadence aménagée : plus de gains, chacun plus faible. Rendement moyen inchangé.":"Cadence classique restaurée.";
 mineFleetJournal(n,l,msg);break;}
case"fleetPool":{
 const l=n.mining.fleet.find(x=>x.id===a.id);
 if(!l||l.at>n.t||l.end!=null&&l.end<=n.t||mineGroupAssets(l).pool!=="BTC"||mineRewardAllocation(l).pool<1||!Object.hasOwn(MINE_POOL_TERMS,a.k))return[s,"Aucun groupe SHA-256 Bitcoin éligible sur ce lot."];
 if((l.poolContract??"legacy")===a.k)return[s,"Ce contrat est déjà actif."];
 l.poolContract=a.k;
 msg="Lot "+l.id+" · "+MINE_POOL_TERMS[a.k].label+". Aucun débit lors du changement de contrat.";
 mineFleetJournal(n,l,msg);break;}
case"fleetProfile":{
 const l=n.mining.fleet.find(x=>x.id===a.id),entry=mineProfileOptions(n,l).find(x=>x.key===a.k);
 if(!entry?.allowed)return[s,entry?.reason||"Ce profil est déjà actif ou indisponible."];
 l.rigs??=MINE_BOOK.machines[l.machine].n;l.profile=entry.key;delete l.groupProfiles;
 msg="Profil du lot "+l.id+" : "+entry.label+". Redémarrage manuel requis.";mineFleetJournal(n,l,msg);break;
}
case"fleetMoveGroup":{const result=mineFloorMove(n,a);if(!result.ok)return[s,result.message];msg=result.message;break;}
case"fleetResize":{
 const q=fleetResizeQuote(n,a.id,a.rigs);
 if(!q.eligible)return[s,q.reason];
 if(typeof a.quote!=="string"||q.token!==a.quote)return[s,"Le devis a changé. Recalcule et confirme le nouveau montant."];
 const lot=n.mining.fleet.find(x=>x.id===q.id);
 if(q.cost>0&&!pay(q.cost))return[s,"Trésorerie insuffisante."];
 n.cash+=q.refund;
 if(lot.resaleBasis!=null)lot.resaleBasis*=q.rigs/q.oldRigs;
 if(q.rigs>q.oldRigs)lot.rdWear=mineWearValue(lot)*q.oldRigs/q.rigs;
 lot.rigs=q.rigs;lot.paused=true;lot.resizeUntil=n.t+12*q.hours;lot.resizeSeq=(lot.resizeSeq??0)+1;
 msg="Lot "+lot.id+" : "+q.oldRigs+" → "+q.rigs+" machines. Arrêt pendant "+q.hours+" h simulées ; redémarrage manuel après travaux.";
 mineFleetJournal(n,lot,msg);break;
}
case"fleetOrder":{
 if(["madridsite","territorialsite"].includes(a.host))return[s,"Commande réservée au dossier du site titulaire."];
 let slot=null;
 const q=mineOrderQuote(n,a);
 if(!q||!mineReprice(q.asset,weather(n.t,n.archiveOffset,n.hq))[0])return[s,a.offer?"Offre expirée, épuisée ou incompatible avec cette commande. Reviens au marché du matériel.":"Configuration incompatible ou archives manquantes."];
 const energyIntegration=miningIntegration(n,a,q);
 if(!energyIntegration)return[s,"Intégration énergétique obligatoire : nouveau lot déconnecté refusé."];
 if(q.host==="local"){
  const b=n.mining.buildings.find(b=>b.id===q.building);
  if(!b||b.z!==q.site||b.stage!=="ready"||b.end!==null&&b.end<=n.t)return[s,"Il faut un hangar validé et aménagé dans ce secteur."];
  const spec=MINE_BOOK.buildings[b.kind];
  if(warehouseUse(n,b.id)+minePowerReserve(q,spec)>spec.cap+1e-8)return[s,"Puissance électrique admissible du hangar dépassée."];
  const layout=rackRoom(n,b.id), used=new Set(layout.values()), wanted=a.slot??null;
  if(wanted!==null&&(!validRackSlot(wanted)||used.has(wanted)))return[s,"Cet emplacement de baie n’est plus disponible."];
  slot=wanted??Array.from({length:ROOM_SLOTS},(_,i)=>i+1).find(i=>!used.has(i));
  if(slot==null)return[s,"Plus aucun emplacement disponible dans le hangar."];
  for(const old of n.mining.fleet)if(layout.has(old.id))old.slot=layout.get(old.id);
 }
 if(n.mining.fleet.length>=24)return[s,"Maximum de 24 lots. Archive une location terminée ou revends un lot."];
 if(!pay(q.cost,a.hardwareDebitRef))return[s,"Trésorerie insuffisante pour ce contrat."];
 const at=n.t+q.delay,id=n.mining.fleetID++;
 if(q.offer){
  const cycle=Math.floor(n.t/MINE_ROTATION_TICKS);
  if(n.mining.stockOrders?.cycle!==cycle)n.mining.stockOrders={cycle,sold:{}};
  n.mining.stockOrders.sold[q.offer]=(n.mining.stockOrders.sold[q.offer]??0)+q.rigs;
 }
 n.mining.fleet.push({...q,id,slot,at,energyIntegration,pqEnrolled:true,review:at+288*q.days,end:q.deal==="lease"?at+288*q.days:null,paused:true,started:false,wireAt:q.host==="local"?null:0});
 mineFleetJournal(n,n.mining.fleet.at(-1),q.offer?"Bon de commande du comptoir tournant validé":"Bon de commande validé");
 msg="Lot "+id+" · "+q.asset+" commandé ("+q.cost+" k€).";break;}
case"fleetAuto":{
 const l=n.mining.fleet.find(l=>l.id===a.id);
 if(!l||!["on","off"].includes(a.k))return[s,"Lot ou consigne inconnue."];
 if(a.k==="off"){
  if(!l.autoDispatch)return[s,"Auto est déjà arrêté."];
  delete l.autoDispatch;msg="Auto réseau désactivé : réglages manuels restaurés.";break;
 }
 if(!mineAutoSupported(l)||l.plan!=="margin"||l.end!=null&&l.end<=n.t)return[s,"Auto réseau est réservé aux lots en propre sur le réseau, en « Marge d’abord »."];
 if(l.autoDispatch)return[s,"Auto réseau est déjà actif."];
 if(mineBridgeState(n,l)?.active)return[s,"Arrête la tolérance de pertes avant d’activer Auto."];
 l.autoDispatch={lastMode:null,since:n.t};msg="Auto réseau activé : Éco, Nominal ou Veille. Ventes, pause et allocation inchangées.";break;
}
case"fleetHostedAuto":{
 const lot=n.mining.fleet.find(l=>l.id===a.id), rate=lot?mineHostedAutoRate(lot):null;
 if(rate==null||!["on","off"].includes(a.k))return[s,"Aucun service de pilotage pour ce lot."];
 if(a.k==="off"){
  if(!lot.hostedAutoDispatch)return[s,"Le pilotage hébergeur est déjà arrêté."];
  delete lot.hostedAutoDispatch;msg="Pilotage hébergeur arrêté : consigne manuelle restaurée.";break;
 }
 if(lot.end!=null&&lot.end<=n.t)return[s,"Le contrat d’hébergement est terminé."];
 if(lot.hostedAutoDispatch)return[s,"Le pilotage hébergeur est déjà actif."];
 if(mineBridgeState(n,lot)?.active)return[s,"Arrête la tolérance de pertes avant d’activer le pilotage."];
 lot.hostedAutoDispatch={lastMode:null,since:n.t};
 msg="Pilotage hébergeur activé · "+rate+" €/MWh consommé en production. Aucun frais d’activation.";break;
}
case"fleetBridge":{
 const lot=n.mining.fleet.find(x=>x.id===a.id);
 if(!lot||lot.end!==null&&lot.end<=n.t)return[s,"Ce lot ne peut plus recevoir de consigne."];
 if(a.k==="off"){
  if(!lot.bridge)return[s,"Aucune tolérance de perte à retirer."];
  delete lot.bridge;msg="Tolérance de perte désactivée. Le lot privilégie la marge.";break;
 }
 if(lot.autoDispatch||lot.hostedAutoDispatch)return[s,"Désactive le pilotage automatique avant d’autoriser des pertes."];
 if(!Object.hasOwn(BRIDGE_PRESETS,a.k))return[s,"Plafond de perte inconnu."];
 if(mineBridgeState(n,lot)?.active)return[s,"Arrête la tolérance en cours avant d’en choisir une autre."];
 const row=BRIDGE_PRESETS[a.k];
 lot.plan="margin";lot.bridge={key:a.k,end:n.t+row.hours*12,used:0};
 msg="Tolérance de perte activée sur le lot "+lot.id+" : "+row.hours+" h simulées au maximum. Aucun débit à l’activation.";
 mineFleetJournal(n,lot,msg);break;
}
case"gasAdopt":{
 const l=n.mining.fleet.find(x=>x.id===a.id&&x.host==="local"&&["gas","diesel"].includes(x.source));
 if(!l||l.supplyChain||l.end!=null&&l.end<=n.t)return[s,"Aucun lot autonome à convertir."];
 l.supplyChain=true;
 l.paused=true;
 msg="Lot "+l.id+" basculé sans frais vers la chaîne physique et mis en pause. Le stock historique ne suit pas automatiquement le lot.";
 mineFleetJournal(n,l,msg);break;
}
case"fleetAllocate":case"fleetRewardMode":{
 const l=n.mining.fleet.find(x=>x.id===a.id);
 const custom=a.type==="fleetAllocate";
 if(!l||l.end!=null&&l.end<=n.t||custom&&l.at>n.t||!custom&&!["solo","pool"].includes(a.k))return [s,"Affectation des machines indisponible."];
 const before=mineRewardAllocation(l),{total}=before,pool=custom?a.pool:a.k==="pool"?total:0,solo=custom?a.solo:a.k==="solo"?total:0;
 if(![pool,solo].every(x=>Number.isSafeInteger(x)&&x>=0)||pool+solo>total)return[s,"Le nombre de machines affectées dépasse le parc installé ou est invalide."];
 const prevProfiles=mineGroupProfiles(l), supplied=custom&&(a.poolProfile!=null||a.soloProfile!=null);
 const profiles=supplied?{pool:a.poolProfile,solo:a.soloProfile}:prevProfiles;
 if(supplied&&Object.values(profiles).some(k=>typeof k!=="string"||!Object.hasOwn(MINE_BOOK.profiles,k)))return[s,"Profil de puissance inconnu."];
 const changedProfile=profiles.pool!==prevProfiles.pool||profiles.solo!==prevProfiles.solo;
 const previousAssets=mineGroupAssets(l), hasAssets=custom&&(a.poolAsset!=null||a.soloAsset!=null);
 const groupAssets=hasAssets?{pool:a.poolAsset,solo:a.soloAsset}:previousAssets;
 if(hasAssets&&Object.values(groupAssets).some(x=>!mineAssetMatches(l.machine,x)))return[s,"Ce matériel ne peut pas exploiter ce réseau : algorithme incompatible."];
 const changedAssets=groupAssets.pool!==previousAssets.pool||groupAssets.solo!==previousAssets.solo;
 if(pool===before.pool&&solo===before.solo&&!changedProfile&&!changedAssets)return[s,"Cette répartition est déjà active."];
 if(changedAssets){
  const reason=mineGroupEditReason(n,l);
  if(reason)return[s,reason.replace("les profils","le réseau ou les profils")];
  const w=weather(n.t,n.archiveOffset,n.hq);
  for(const k of ["pool","solo"])if(groupAssets[k]!==previousAssets[k]&&!(mineReprice(groupAssets[k],w)[0]>0))return[s,"Les archives de ce réseau sont indisponibles à cette date."];
  l.groupAssets=groupAssets;l.pqEnrolled=true;
 }
 if(changedProfile){
  const reason=mineGroupEditReason(n,l)||Object.values(profiles).some(k=>k==="overclock")&&mineOverclockBlock(l.machine,l.cooling??"air");
  if(reason)return[s,reason];
 }
 if(changedProfile||l.groupProfiles){
  const next={...l,groupProfiles:profiles,rewardAllocation:{pool,solo}};
  const b=n.mining.buildings.find(x=>x.id===l.building), spec=MINE_BOOK.buildings[b?.kind];
  if(l.host==="local"&&spec&&warehouseUse(n,b.id)-minePowerReserve(l,spec)+minePowerReserve(next,spec)>spec.cap+1e-8)
   return[s,"Puissance admissible du hangar dépassée. Réduis la cadence ou le nombre de machines actives."];
  if(l.host==="madridsite"&&madridReserved(n,l.id,madridSiteKey(l))+madridRigDraw(next,n)>madridSiteCapacity(n,madridSiteKey(l))+1e-8)
   return[s,"Puissance autorisée sur le site de Madrid dépassée. Réduis la cadence ou le nombre de machines actives."];
  if(l.host==="madridsite"&&!madridThermalFits(n,next,l.id))return[s,"La capacité de refroidissement installée ne permet pas cette cadence."];
 }
 if(changedProfile){l.groupProfiles=profiles;l.rigs??=total;}
 if(solo>0){
  if(l.host==="madridsite"&&!l.soloMadridTerms){
   if(a.terms!=="es-05")return [s,"Accepte l’avenant de Madrid : 5 % uniquement sur les blocs trouvés."];
   l.soloMadridTerms=true;
  }
  n.mining.soloSeed??=Array.isArray(a.seed)&&a.seed.length===4?a.seed:[314159,271828,98765,4321];
 }
 if(custom){l.rewardAllocation={pool,solo};msg="Lot "+l.id+" : "+pool+" en pool, "+solo+" en solo, "+(total-pool-solo)+" en réserve."+(changedProfile||changedAssets?" Réglages modifiés sans frais. Redémarrage manuel requis.":"");}
 else{delete l.rewardAllocation;l.rewardMode=a.k;msg=a.k==="solo"?"Minage solo : aucun revenu sans bloc trouvé.":"Paiement régulier par le pool réactivé.";}
 mineFleetJournal(n,l,msg);break;}
case"fleetMaintenance":{
 const l=n.mining.fleet.find(x=>x.id===a.id),q=mineServiceQuotes(n,l).find(x=>x.key===a.k);
 if(!q||q.token!==a.quote)return[s,"Devis d’entretien indisponible ou expiré."];
 if(!pay(q.cost))return[s,"Trésorerie insuffisante."];
 l.paused=true;l.serviceUntil=n.t+q.hours*12;l.serviceSeq=(l.serviceSeq??0)+1;
 l.serviceJob={target:q.target,swap:q.swap,gross:q.gross,model:q.model,transfer:q.transfer,...(q.swap?{pqEnrolled:true}:{})};
 msg=q.label+" · lot "+l.id+" arrêté pour "+q.hours+" h simulées. Redémarrage manuel requis.";
 mineFleetJournal(n,l,msg);break;}
case"fleetWire":case"fleetPause":case"fleetExit":case"fleetSettle":case"fleetPlan":{
 const l=n.mining.fleet.find(x=>x.id===a.id);
 if(!l)return[s,"Lot inconnu."];
 if((l.resizeUntil>n.t||l.serviceUntil>n.t)&&["fleetWire","fleetPause","fleetExit"].includes(a.type))return[s,"Attends la fin de la modification du matériel."];
 if(a.type==="fleetExit"){
  if(l.rdProject&&(!l.rdTune||l.rdProject.replaces&&!l.rdProject.installed))return[s,"Clôture le dossier constructeur avant de revendre ce lot."];
  if(l.deal==="lease"&&l.end>n.t)return[s,"Le contrat de location ne peut pas être résilié avant l’échéance."];
  const value=l.deal==="buy"?mineResale(l,n.t):0;
  n.cash+=value;n.mining.fleet=n.mining.fleet.filter(x=>x!==l);
  msg=value?"Lot revendu : +"+value+" k€.":"Location terminée archivée.";
 }else if(l.end!==null&&l.end<=n.t)return[s,"Location terminée."];
 else if(a.type==="fleetPlan"){
  if(!Object.hasOwn(MINE_BOOK.plans,a.k)||(["own","surplus"].includes(a.k)&&(l.host!=="local"||l.source!=="grid")))return[s,"Cette stratégie ne correspond pas à l’alimentation du lot."];
  if(l.plan===a.k)return[s,"Cette stratégie est déjà active."];
  l.plan=a.k;delete l.bridge;delete l.autoDispatch;delete l.hostedAutoDispatch;msg="Stratégie du lot "+l.id+" : "+MINE_BOOK.plans[a.k].label+".";
 }
 else if(a.type==="fleetWire"){
  if(l.host!=="local"||l.wireAt!==null||l.at>n.t)return[s,"Attends la livraison du lot."];
  if(l.source==="grid"&&!n.linked.includes(l.site))return[s,"Raccorde d’abord le secteur dans l’atlas."];
  if(l.supplyChain){const chain=fuelChainForLot(n,l);if(!chain.ready)return[s,chain.reason||"Mets la chaîne de combustible en service avant de raccorder."];}
  const fee=l.source==="grid"?42:28;
  if(!pay(fee))return[s,"Trésorerie insuffisante pour le raccordement."];
  l.wireAt=n.t+36;msg="Raccordement commandé. Essais pendant 3 h simulées.";
 }
 else if(a.type==="fleetPause"){if(l.paused&&l.host==="territorialsite"&&territoryLot(n,l)?.stage!=="ready")return[s,"Le site territorial doit être autorisé et raccordé."];if(l.paused&&l.host==="madridsite"&&!madridOperational(n))return[s,"Le site espagnol doit être autorisé et raccordé."];const b=n.mining.buildings.find(b=>b.id===l.building);if(l.paused&&b&&b.end!==null&&b.end<=n.t)return[s,"Renouvelle le bail du hangar avant le démarrage."];if(l.at>n.t||!wired(l,n.t))return[s,"Connecte le lot et attends la fin des essais."];
  if(l.paused&&l.supplyChain){const chain=fuelChainForLot(n,l);if(!chain.ready)return[s,chain.reason||"Mets la chaîne de combustible en service avant le démarrage."];}
  l.paused=!l.paused;if(!l.paused)l.started=true;msg=l.paused?"Lot en pause. Le contrat de location continue.":"Lot démarré manuellement.";}
 else{l.settle=l.settle==="store"?"sell":"store";msg=l.settle==="store"?"Récompenses futures conservées.":"Récompenses futures vendues automatiquement.";}mineFleetJournal(n,l,msg);break;}
case"cryptoVenue":{
 if(typeof a.k!=="string"||!Object.hasOwn(CRYPTO_VENUES,a.k))return[s,"Place de négociation inconnue."];
 n.cryptoVenue=a.k;msg="Place sélectionnée : "+CRYPTO_VENUES[a.k].name+".";break;}
case"cryptoBuy":case"cryptoSell":{
 const buy=a.type==="cryptoBuy",side=buy?"buy":"sell",selection=buy?a.amount:(a.percent??100);
 const q=cryptoTradeQuote(n,a.k,weather(n.t,n.archiveOffset,n.hq),side,selection);
 if(!q)return[s,"Cotation ou ordre indisponible."];
 if(a.quote!=null&&a.quote!==q.token)return[s,"Le devis a changé ou a déjà été utilisé. Réexamine l’ordre ; aucune somme débitée."];
 if(q.blocker)return[s,q.blocker];
 if(buy){
  if(!pay(-q.cash))return[s,"Trésorerie insuffisante."];
  n.mining.sideWallet[a.k]=(n.mining.sideWallet[a.k]??0)+q.units;
  mineLedgerTrade(n,a.k,"buy",q.units,-q.cash,q.place);
  msg="Achat de "+mineTicker(a.k)+" exécuté · "+a.amount+" k€, frais inclus.";
 }else{
  const held=n.mining.sideWallet[a.k]??0;
  cryptoBankReduce(n,a.k,q.units,held);n.mining.sideWallet[a.k]=Math.max(0,held-q.units);
  n.cash+=q.cash;n.mining.fleetFiat+=q.cash;mineLedgerTrade(n,a.k,"sell",q.units,q.cash,q.place);
  msg="Vente de "+mineTicker(a.k)+" exécutée · "+q.cash.toFixed(2)+" k€ nets.";
 }
 n.cryptoTradeSeq=(n.cryptoTradeSeq??0)+1;
 break;}
case"fleetSell":{
 const held=n.mining.sideWallet[a.k]??0, pledged=cryptoPledged(n,a.k), count=Math.max(0,held-pledged),[price]=mineReprice(a.k,weather(n.t,n.archiveOffset,n.hq));
 if(!(count>1e-12&&price>0))return[s,"Aucun solde libre à vendre. Les unités déposées en garantie restent bloquées."];
 const value=count*price*.99/1000;cryptoBankReduce(n,a.k,count,held);n.cash+=value;n.mining.fleetFiat+=value;n.mining.sideWallet[a.k]=pledged;mineLedgerTrade(n,a.k,"sell",count,value,"Atelier");msg="Solde "+a.k+" fictif vendu (commission simulée de 1 %).";break;}
case"fleetSeed":if(!/^SIM-(NOVA|MISTRAL|ONYX)-[0-9A-F]{12}$/.test(a.ref))return[s,"Référence fictive invalide."];n.mining.vaultRef=a.ref;msg="Nouvelle seed de jeu créée. Les soldes n’ont pas changé.";break;
case"mineBuild":return[s,"Pour agrandir ta ferme, commande un nouveau lot depuis l’atelier."];
case"mineMode":if(!["off","surplus","market"].includes(a.k))return[s,"Mode de minage inconnu."];n.mining.mode=a.k;msg=a.k==="off"?"Minage suspendu.":a.k==="surplus"?"Minage sur surplus local, selon sa valeur.":"Minage détachable : surplus ou achats rentables.";break;
case"mineAuto":n.mining.autosell=!n.mining.autosell;msg=n.mining.autosell?"Les nouveaux BTC simulés seront convertis automatiquement.":"Les nouveaux BTC simulés seront conservés.";break;
case"mineSell":{const w=weather(n.t,n.archiveOffset,n.hq),btc=n.mining.wallet;if(!w.btcEUR||btc<=0)return[s,"Aucun BTC simulé à convertir."];const k=btc*w.btcEUR/1000;n.cash+=k;n.mining.totalFiat+=k;n.mining.wallet=0;mineLedgerTrade(n,"BTC","sell",btc,k,"Parc historique");msg="Solde disponible converti dans la trésorerie de jeu.";break;}
case"contract":{
 if(n.contract)return[s,"Un contrat est déjà en cours."];
 const q=supplyOffers().find(q=>q.key===a.k);if(!q)return[s,"Contrat inconnu."];
 n.contract={name:q.name,at:n.t+q.ticks,need:0,served:0,target:q.target,reward:q.reward};msg="Contrat signé : "+q.name+".";break;}
default:return[s,"Action inconnue."];
}if(["fuelBuy","fuelSell","carbonBuy"].includes(a.type))(n.learned??={}).fuels=true;
if(["block","opa","fusion"].includes(a.type))(n.learned??={}).stocks=true;
if(["link","bid"].includes(a.type))(n.learned??={}).grid=true;
const label=String(msg||"Mouvement de trésorerie").slice(0,210);
for(const row of payments)row.label=label;
const lastPosted=account.rows.at(-1), recorded=lastPosted===beforeRow?prior:lastPosted.balance;
bankNote(n,n.cash-recorded,label);
add(n,msg);return[n,msg];}return {compute7Context,mutationContext,mutationView,lot7InfraView,lot7InfraContext,forwardMarketContext,forwardPublic,forwardAction,diagnosticView,patrimonyView,debtInput,debtQuote,debtDesk,debtReceipt,debtIntent,ppaProjection,ppaQuote,ppaEndQuote,ppaReceipt,ppaInput,ppaIntent,crisisView,competitionView,privateLinkQuote,privateLinkView,lot4UpstreamView:s=>UPSTREAM_CAMPAIGN.view(s,lot4UpstreamDeps()),zones,types,catalogue,territoryView,atlasDealAccess,atlasCreditAccess,europeanDealView,accordNDHView,europeanCompanyOptions,prospectView,campaignAgenda:agendaView,heatNetworkDay:s=>heatNetworkDay(s,bankPost),hrTaxView,energyCashTrace,constructionMaterialMarket,publicAidKeys,projectAidDesk,concessionDesk,publicNuclearCampaign,minePowerQuote,minePowerDesk,chiaPlotServiceQuote,madridCustomQuote:(s,q)=>madridCustomQuote(s,q),madridView:(s,p)=>madridView(s,p,madridSolarOutput(s,weather,solarFactor)),fuelChainDepot,fuelChainGroup,fuelChainReady,fuelChainForLot,gasExtensionQuote,gasRenewQuote,fuelOrderQuantity,fuelOrderQuote,gasMarketPrice,gasSalePrice,gasInfraView,gasOrderFulfillment,bridgeChoices,mineBridgeState,mineMayBridge,assetSpec,validModel,needsHighLine,publicStaff,storageSupplier,publicFuelFeed,plantDisposal,plantMaintenance,inspectionView,publicInspections,weather,marketWeather,preview,cashRunway,turnkeyQuote,lineQuoteSector,publicLineRoutes,wirePlantQuote,rackRoom,ROOM_SLOTS,tick,act,fresh,migrate,goals,bids,linkCost,localLimit,windCurve,round,STEP,enrich,creditDecision,creditQuote,refinanceDesk,multiCreditView,publicRestructuring,capitalRecoveryView,formatArchive,scenarioDefs,forScenario,miningUnit,rivalDefs,rivalAnnouncement,publicRivalReport,INTERVENTION,FLEX_MAX_TICKS,FLEX_RATE,fixedOffer,supplyOffers,zoneList,zoneAt,levelOf,loanUnit,nordhavnProjectOffer,publicHubs,publicLevels,publicWarehouseMarkets,warehouseContractSpec,campaign,configure,tutorialState,equity,quote,playerListing,groupValue,groupMarketView,depot,publicTenders,publicProjects,publicThreat,wired,wireCost,lineCapacity,defenseCost,attackRiskCost,cryptoDesk,cryptoVenueBook,cryptoExecution,cryptoTradeQuote,cryptoFiscalProfile,cryptoCollateralQuote,cryptoCollateralView,cryptoIssuerHealth,cryptoPledged,cryptoBankReserved,cryptoSweepOn,buildQuote,bankingView,guideCatalog:()=>lessons.map((l,i)=>({id:i+1,key:l.key,title:l.title,text:l.text})),startBanks:bankList,startCapital:START_CAPITAL,startWeather:START_WEATHER,consultingPrice,integrityView,consultingView,fleetComparison,miningReadiness,fleetOrderMaximum,fleetResizeQuote,mineServiceQuotes,projectAidOffer};})();
