// Toutes les valeurs économiques sont fictives, sauf les relevés et les fiches indiqués dans DATA.md.
const MINE_BOOK={
 assets:{
  BTC:{label:"Bitcon",chain:"Réseau Bitcon",ticker:"ORV",algo:"SHA-256"},
  BCH:{label:"Bitcon Cash",chain:"Réseau Bitcon Cash",ticker:"SLX",algo:"SHA-256"},
  LTC:{label:"Litcoin",chain:"Réseau Litcoin",ticker:"LMN",algo:"Scrypt"},
  DOGE:{label:"Dogué",chain:"Réseau Dogué",ticker:"CBT",algo:"Scrypt"},
  XMR:{label:"Monéra",chain:"Réseau Monéra",ticker:"OBL",algo:"RandomX"}
 },
 machines:{
  pro:{vendor:"Foudre Micro",category:"ASIC air polyvalent",label:"Foudre F234 Pro",algo:"SHA-256",hash:234,n:250,kw:3.510,cost:1150,spec:"234 TH/s · 3 510 W",plus:"ASIC polyvalent : bon débit pour un budget intermédiaire.",minus:"Le débit baisse à la chaleur sans refroidissement adapté.",cool:1},
  h580:{lead:144,vendor:"Foudre Micro",category:"ASIC hydraulique haute efficacité",label:"Foudre H580",algo:"SHA-256",hash:580,n:140,kw:5.510,cost:1980,spec:"580 TH/s · 5 510 W",plus:"Inspiré du rendement nominal de 9,5 J/TH annoncé pour le S23 Hyd.",minus:"Boucle liquide obligatoire ; réseau, pompes et bâtiment non compris.",cool:.86,cooling:["water"],overclock:true},
  u1160:{lead:216,vendor:"Foudre Micro",category:"ASIC SHA-256 industriel 3U",label:"Foudre U1160 Hydro",algo:"SHA-256",hash:1160,n:100,kw:11.020,cost:3000,spec:"1 160 TH/s · 11 020 W",plus:"Référence nominale 9,5 J/TH inspirée du BITMAIN U3S23H.",minus:"Boucle liquide industrielle et marge de raccordement indispensables. Les auxiliaires s’ajoutent aux 11,02 kW de l’ASIC.",cool:.84,cooling:["water"]},
  xp:{vendor:"Foudre Micro",category:"ASIC haute efficacité",label:"Foudre F270‑X",algo:"SHA-256",hash:270,n:250,kw:3.645,cost:1490,spec:"270 TH/s · 3 645 W",plus:"Excellent rendement SHA‑256 à puissance nominale, sans boucle liquide obligatoire.",minus:"Investissement initial plus élevé.",cool:1},
  l9:{vendor:"Silex Circuits",category:"ASIC Scrypt performant",label:"Silex SX16",algo:"Scrypt",hash:.016,n:250,kw:3.360,cost:1390,spec:"16 GH/s · 3 360 W",plus:"Bien plus de débit par kWh que le Silex SX95.",minus:"Investissement plus lourd ; réservé aux réseaux Scrypt.",cool:1},
  cpu:{vendor:"Orbe Compute",category:"Nœud CPU compact",label:"Orbe RX24",algo:"RandomX",hash:24000,n:320,kw:.230,cost:385,spec:"24 kH/s · 230 W",plus:"Faible puissance par nœud ; adapté à un petit atelier.",minus:"Débit RandomX inférieur à celui de l’Orbe RX47.",cool:.8},
  s19:{vendor:"Éclat Systems",category:"ASIC reconditionné",label:"Éclat E104",algo:"SHA-256",hash:104,n:250,kw:3.068,cost:560,spec:"104 TH/s · 3 068 W",plus:"ASIC SHA-256 le moins coûteux à l’achat.",minus:"Consomme plus par unité de calcul que les Foudre.",cool:1.2},
  s19xp:{vendor:"Éclat Systems",category:"ASIC air génération précédente",label:"Éclat E141 Pro",algo:"SHA-256",hash:141,n:250,kw:3.0315,cost:790,spec:"141 TH/s · 3 031,5 W",plus:"Plus de calcul qu’un Éclat E104 pour une puissance proche.",minus:"Moins efficace que les Foudre ; coût initial plus contenu.",cool:1.1},
  l7:{vendor:"Silex Circuits",category:"ASIC Scrypt génération précédente",label:"Silex SX95",algo:"Scrypt",hash:.0095,n:250,kw:3.42,cost:700,spec:"9,5 GH/s · 3 420 W",plus:"Investissement initial réduit pour exploiter les réseaux Scrypt.",minus:"Moins de débit que le Silex SX16, pour plus de courant.",cool:1.2},
  dense:{vendor:"Orbe Compute",category:"Nœud CPU dense",label:"Orbe RX47 Dense",algo:"RandomX",hash:47000,n:260,kw:.395,cost:680,spec:"47 kH/s · 395 W",plus:"Près du double du débit RandomX de l’Orbe RX24 par nœud.",minus:"La carte limite ce modèle à Haute cadence, même en immersion.",cool:1},
  rx36e:{lead:48,vendor:"Asterion Calcul",category:"Nœud CPU RandomX sobre",label:"Asterion RX36 Éco",algo:"RandomX",hash:36000,n:220,kw:.255,cost:465,spec:"36 kH/s · 255 W",plus:"Plus de débit par watt que l’Orbe RX24 ; fonctionne à l’air ou en boucle liquide.",minus:"Débit de pointe limité. Pas de surcadence, même en boucle liquide.",cool:.86,cooling:["air","water"]},
  rx68l:{lead:144,vendor:"Orbe Compute",category:"Nœud CPU RandomX renforcé",label:"Orbe RX68 Liquid",algo:"RandomX",hash:68000,n:200,kw:.545,cost:875,spec:"68 kH/s · 545 W",plus:"CPU RandomX avec carte et alimentation prévues pour la surcadence sous liquide.",minus:"Plus cher et plus gourmand par nœud que le RX47. Boucle liquide ou immersion obligatoire.",cool:.81,cooling:["water","immersion"],overclock:true},
  aur292:{lead:60,vendor:"Aurore Calcul",category:"ASIC SHA-256 à ventilation",label:"Aurore A292 Air",algo:"SHA-256",hash:292,n:200,kw:3.890,cost:1440,spec:"292 TH/s · 3 890 W",plus:"Bon débit et rendement au nominal, sans chantier hydraulique.",minus:"Plus cher par machine que le Foudre F270‑X. Plafonné à Haute cadence.",cool:1.10,cooling:["air"]},
  sc22liq:{lead:126,vendor:"Silex Circuits",category:"ASIC Scrypt à boucle liquide",label:"Silex SX22 Loop",algo:"Scrypt",hash:.022,n:160,kw:4.750,cost:1260,spec:"22 GH/s · 4 750 W",plus:"Débit supérieur au SX16 ; la carte accepte la surcadence en boucle liquide.",minus:"Coût et puissance par appareil élevés ; circuit liquide obligatoire.",cool:.87,cooling:["water"],overclock:true},
  t190:{lead:24,vendor:"Fulgur Devices",category:"ASIC air standard",label:"Fulgur T190",algo:"SHA-256",hash:190,n:250,kw:3.610,cost:940,spec:"190 TH/s · 3 610 W",plus:"Débit de 190 TH/s à un prix de lot inférieur au Foudre F234.",minus:"À l’achat, l’économie initiale se paie au compteur : 19 J/TH au nominal.",cool:1.12,cooling:["air"]},
  m186:{lead:36,vendor:"Micronyx",category:"ASIC air à rendement stable",label:"Micronyx M186S",algo:"SHA-256",hash:186,n:250,kw:3.441,cost:975,spec:"186 TH/s · 3 441 W",plus:"Puissance électrique moindre que le T190 et prix intermédiaire.",minus:"Ventilation forcée seulement ; le débit peut baisser en site chaud.",cool:1.02,cooling:["air"]},
  m390h:{lead:144,vendor:"Micronyx",category:"ASIC hydraulique de densité élevée",label:"Micronyx M390 Hydro",algo:"SHA-256",hash:390,n:160,kw:7.215,cost:1120,spec:"390 TH/s · 7 215 W",plus:"Débit élevé par appareil ; la boucle liquide maintient le débit à chaud.",minus:"Circuit liquide obligatoire ; forte puissance par appareil et coût initial plus élevé.",cool:.85,cooling:["water"],overclock:true},
  m286i:{lead:108,vendor:"Micronyx",category:"ASIC bain diélectrique",label:"Micronyx M286 Immersion",algo:"SHA-256",hash:286,n:180,kw:5.291,cost:1000,spec:"286 TH/s · 5 291 W",plus:"Immersion conçue pour les sites chauds ; débit stable et moins de ventilateurs sur site.",minus:"Bain et échangeur obligatoires. Le chantier, le fluide et l’entretien augmentent le coût.",cool:.84,cooling:["immersion"],overclock:true},
  nano6:{lead:0,vendor:"Avelon Foundry",category:"ASIC compact d’initiation",label:"Avelon N6 Mini",algo:"SHA-256",hash:6,n:120,kw:.140,cost:35,spec:"6 TH/s · 140 W",plus:"Faible puissance et capex par appareil, pratique pour un petit atelier.",minus:"Le débit par appareil est très inférieur à celui des machines de salle. Pas de surcadence.",cool:1.05,cooling:["air"]},
  sd11:{lead:40,vendor:"Elypha Circuits",category:"ASIC Scrypt air",label:"Elypha SD11",algo:"Scrypt",hash:.011,n:250,kw:3.410,cost:870,spec:"11 GH/s · 3 410 W",plus:"Un compromis de débit et de coût entre Silex SX95 et SX16.",minus:"Ventilation obligatoire, moins de calcul par kWh que le SX16.",cool:1.12,cooling:["air"]},
  sd21:{lead:72,vendor:"Elypha Circuits",category:"ASIC Scrypt compact hydraulique",label:"Elypha SD2.1 Compact",algo:"Scrypt",hash:.0021,n:150,kw:.630,cost:162,spec:"2,1 GH/s · 630 W",plus:"Puissance par appareil plus faible ; format adapté à une salle de taille limitée.",minus:"Boucle liquide obligatoire et débit bien inférieur aux ASIC Scrypt industriels.",cool:.92,cooling:["water"]}
 },
 cooling:{
  air:{label:"Ventilation forcée",factor:0,fit:0,lead:0,maint:0,heat:1,desc:"Pas de surcoût d’installation ; l’air chaud pénalise davantage le débit."},
  water:{label:"Circuit liquide (watercooling)",factor:.07,fit:12,lead:48,maint:1.8,heat:.22,desc:"Boucle fermée : limite la chute de débit à chaud. Les pompes et l’échangeur ajoutent du coût ; l’air peut être plus sobre par temps frais."},
  immersion:{label:"Immersion diélectrique",factor:.14,fit:28,lead:96,maint:3.6,heat:.08,desc:"Bain à fluide isolant et échangeur dédié : tenue thermique optimale. Plus de capital, de délai et d’entretien."}
 },
 profiles:{
  eco:{label:"Éco",watts:.79,hash:.89,desc:"À température égale : −21 % de puissance, −11 % de débit. Moins de débit, mais meilleure efficacité énergétique."},
  normal:{label:"Nominal",watts:1,hash:1,desc:"Réglages d’usine : référence pour comparer consommation et débit."},
  boost:{label:"Haute cadence",watts:1.16,hash:1.07,desc:"À température égale : +7 % de débit, +16 % de puissance. Débit plus élevé, mais marge plus fragile si le courant ou la température monte."},
  overclock:{label:"Surcadence contrôlée",watts:1.29,hash:1.13,desc:"+13 % de débit pour +29 % de puissance. Réservée aux modèles compatibles, ASIC ou CPU, avec circuit liquide ou immersion autorisés ; +3,5 points de risque d’arrêt en hébergement."}
 },
 hosts:{
  territorialsite:{label:"Site détenu · réseau territorial",rate:0,install:32,pue:1.13,down:.022,lead:84,cooling:["air"],internal:true},
  madridsite:{label:"Site détenu · Madrid",place:"Espagne",rate:61,install:36,pue:1.13,down:.028,lead:72,cooling:["air"],risk:"Fourniture régionale facturée à ton site sous titre espagnol.",internal:true},
  local:{label:"Site exploité en propre",place:"Ton secteur",rate:0,install:0,pue:1,down:0,lead:0,risk:"Choisis une concession ; son raccordement et sa météo comptent."},
  starter:{label:"Micro-hébergement · lot d’essai",place:"France",rate:38,install:.035,pue:1.10,down:.18,lead:12,min:1,max:12,cooling:["air"],risk:"Entre 1 et 12 machines. Énergie interruptible : tarif bas mais moins d’heures garanties. Pas de hangar à acheter. Contrat fictif."},
  budget:{label:"Colocation Éco",place:"France",rate:34,install:24,pue:1.12,down:.09,lead:72,risk:"Tarif bas ; coupures simulées plus fréquentes, contrat non garanti."},
  sla:{label:"DataHall Premium",place:"Allemagne",rate:63,install:55,pue:1.08,down:.015,lead:24,risk:"Disponibilité supérieure, électricité et installation plus chères."},
  boreal:{label:"NorrGrid · Finlande",place:"Finlande",rate:39,install:68,pue:1.045,down:.038,lead:108,min:30,minDays:14,cooling:["air","water"],risk:"Le climat froid permet de refroidir principalement à l’air extérieur. Tarif fixe de 39 €/MWh ; frais d’installation et acheminement supérieurs, refroidissement par immersion indisponible. Dès 30 machines et 14 jours minimum."},
  alpinhydro:{label:"AlpinLoop · Suisse",place:"Suisse",rate:59,install:91,pue:1.06,down:.018,lead:96,min:40,minDays:14,cooling:["water"],risk:"Boucle industrielle et double desserte électrique : moins de coupures. Raccordement initial coûteux ; circuit liquide uniquement. Dès 40 machines et 14 jours minimum."},
  caatinga:{label:"Caatinga Compute · Brésil",place:"Brésil",rate:29,install:87,pue:1.19,down:.116,lead:192,min:35,minDays:14,cooling:["air"],risk:"Le contrat valorise une énergie moins chère et interruptible. Climat chaud et coupures fréquentes ; acheminement plus long. Dès 35 machines et 14 jours minimum."},
  basalt:{label:"Basalte Colocation · Islande",place:"Islande",rate:46,install:113,pue:1.075,down:.028,lead:216,min:24,minDays:14,cooling:["immersion"],risk:"Bain diélectrique en hall refroidi par air extérieur, avec faible indisponibilité. Logistique insulaire lente et frais élevés. Dès 24 machines et 14 jours minimum."}
 },
 buildings:{
  atelier:{label:"Atelier réhabilité",cap:.32,buy:280,rent:38,work:65,days:1,pue:1.09,fee:14,review:18,service:.011,risk:.13,desc:"Petit budget, ventilation limitée. Convient surtout à une grappe de CPU."},
  hall:{label:"Hangar industriel",cap:1.42,buy:770,rent:96,work:165,days:2,pue:1,fee:30,review:26,service:.028,risk:.09,desc:"Un lot ASIC typique, avec zone de maintenance et refroidissement standard."},
  campus:{label:"Plateforme logistique",cap:3.6,buy:1720,rent:195,work:420,days:4,pue:.94,fee:56,review:34,service:.061,risk:.16,desc:"Plusieurs lots sous le même toit. Délais, coûts et risque municipal supérieurs."}
 },
 power:{
  grid:{label:"Réseau (production / spot)",fee:0,risk:"Raccordement obligatoire. Mix de ton réseau et import si autorisé ; clients prioritaires."},
  gas:{label:"Groupe au gaz naturel",fee:360,energy:.41,emission:.497,service:4,cap:1.25,risk:"Autonome. Brûle le stock de gaz, émet du CO₂ et consomme des quotas."},
  diesel:{label:"Groupe diesel",fee:230,energy:.38*1.7,emission:.76,service:8,cap:1.1,risk:"Autonome sur stock de produits pétroliers, mais plus émetteur par MWh."}
 },
 terms:{short:{label:"Court terme",days:3,price:.029},medium:{label:"Moyen terme",days:14,price:.095},long:{label:"Long terme",days:45,price:.212}},
 plans:{surplus:{label:"Surplus non vendu"},own:{label:"Production propre uniquement"},margin:{label:"Marge d’abord"},growth:{label:"Production prioritaire"}}
};
function mineHostCooling(id){
 return MINE_BOOK.hosts[id]?.cooling??(id==="budget"?["air"]:Object.keys(MINE_BOOK.cooling));
}
function mineMachineCooling(id){
 if(!Object.hasOwn(MINE_BOOK.machines,id))return [];
 return MINE_BOOK.machines[id].cooling??Object.keys(MINE_BOOK.cooling);
}
function mineOverclockCooling(machine){
 const m=Object.hasOwn(MINE_BOOK.machines,machine)?MINE_BOOK.machines[machine]:null;
 if(!m||!(["pro","xp","l9"].includes(machine)||m.overclock===true))return [];
 return mineMachineCooling(machine).filter(c=>c==="water"||c==="immersion");
}
function mineOverclock(machine,cooling){return mineOverclockCooling(machine).includes(cooling);}
function mineOverclockBlock(machine,cooling){
 const compatible=mineOverclockCooling(machine);
 if(!compatible.length)return "Ce matériel est plafonné à Haute cadence. Un refroidissement plus efficace ne déverrouille pas sa surcadence.";
 if(!compatible.includes(cooling)){
  const modes=compatible.map(c=>c==="water"?"circuit liquide":"immersion").join(" ou ");
  return "Surcadence matérielle compatible, mais uniquement avec "+modes+".";
 }
 return "";
}

function mineDowntime(lot){
 const h=MINE_BOOK.hosts[lot.host];return (h?.down??0)+(lot.profile==="overclock"?.035:0);
}
function mineFleetJournal(s,lot,note){
 const log=s.mining.fleetJournal??(s.mining.fleetJournal=[]);
 log.unshift({at:s.t,id:lot.id,machine:lot.machine,host:lot.host,note});
 if(log.length>60)log.length=60;
}
function mineQuote({asset,machine,host,term,plan,deal,settle,site=0,source="grid",building=0,rigs,cooling="air",profile="normal",supplyChain=false,madridSite=false,madridCooling=false,territorySite=false}){
 const b=MINE_BOOK;
 if(host==="madridsite"&&!madridSite||host==="territorialsite"&&!territorySite)return null;
 if(![asset,machine,host,term,plan].every(x=>typeof x==="string")||!Object.hasOwn(b.assets,asset)||!Object.hasOwn(b.machines,machine)||!Object.hasOwn(b.hosts,host)||!Object.hasOwn(b.terms,term)||!Object.hasOwn(b.plans,plan)||!["buy","lease"].includes(deal)||!["store","sell"].includes(settle))return null;
 const a=b.assets[asset],m=b.machines[machine],h=b.hosts[host],t=b.terms[term],qty=rigs===undefined?m.n:rigs;
 if(m.algo!==a.algo||!Number.isInteger(site)||site<0||site>3||!Number.isInteger(building)||building<0||typeof source!=="string"||!Object.hasOwn(b.power,source)||!Number.isInteger(qty)||qty<1||qty>m.n||typeof cooling!=="string"||!Object.hasOwn(b.cooling,cooling)||typeof profile!=="string"||!Object.hasOwn(b.profiles,profile))return null;
 if(host!=="local"&&(source!=="grid"||plan==="surplus"||plan==="own")||source!=="grid"&&(plan==="surplus"||plan==="own")||(!(host==="madridsite"&&madridSite===true&&madridCooling===true)&&!mineHostCooling(host).includes(cooling)||!mineMachineCooling(machine).includes(cooling))||profile==="overclock"&&!mineOverclock(machine,cooling)||qty<(h.min??0)||qty>(h.max??Infinity)||t.days<(h.minDays??0))return null;
 const machineCost=m.cost*qty/m.n,cool=b.cooling[cooling];
 const hardwareExact=deal==="buy"?machineCost:machineCost*t.price;
 const hardware=host==="starter"?Math.ceil(hardwareExact*1000-1e-10)/1000:Math.ceil(hardwareExact),coolingFee=cool.fit+Math.ceil(machineCost*cool.factor);
 const chain=supplyChain===true&&host==="local"&&source!=="grid",installation=h.install+(chain?0:b.power[source].fee);
 return {asset,machine,host,term,plan,deal,settle,supplyChain:chain,building:host==="local"?building:0,site:host==="local"?site:0,source,rigs:qty,cooling,profile,hardware,coolingFee,installation,cost:hardware+coolingFee+installation,days:t.days,delay:(deal==="buy"?288+(m.lead??0):12)+h.lead+cool.lead};
}
// Offers are a rotating secondary channel, not a replacement for manufacturer orders.
const MINE_ROTATION_TICKS=7*288;
const MINE_STOCK_BOOK=[
 ["SHA-256","BTC",["s19","s19xp","t190","m186"],["pro","aur292","m186"],["h580","xp"]],
 ["Scrypt","LTC",["l7","sd11"],["sd11","l9"],["sc22liq","l9"]],
 ["RandomX","XMR",["cpu","dense"],["rx36e","cpu"],["rx68l","dense"]]
];
const MINE_STOCK_GRADES=[
 {tier:"used",label:"Occasion",description:"Prix bas, usure déjà présente.",factor:.56,wear:20,stock:96},
 {tier:"standard",label:"Standard",description:"Matériel éprouvé, sans usure initiale.",factor:.94,wear:0,stock:88},
 {tier:"premium",label:"Premium",description:"Haut de gamme : rendement ou débit supérieur selon le modèle.",factor:1.10,wear:0,stock:56}
];
function mineStockMarket(s){
 const cycle=Math.max(0,Math.floor(s.t/MINE_ROTATION_TICKS)), until=(cycle+1)*MINE_ROTATION_TICKS;
 const sold=s.mining.stockOrders?.cycle===cycle?s.mining.stockOrders.sold:{};
 const offers=MINE_STOCK_BOOK.flatMap(([algo,asset,...variants],family)=>MINE_STOCK_GRADES.map((g,i)=>{
  const pool=variants[i],machine=pool[(cycle+family*(i+1))%pool.length],m=MINE_BOOK.machines[machine];
  const pos=family*3+i,id=["stock",cycle,pos,machine].join("-");
  const remaining=Math.max(0,Math.min(m.n,g.stock+(cycle+pos)%3*8)-(sold?.[id]??0));
  const price=Math.round(m.cost*1000/m.n*g.factor*(.97+((cycle+pos*2)%5)*.015));
  return {id,machine,asset:mineTicker(asset),algo,tier:g.tier,label:g.label,description:g.description,wear:g.wear?g.wear+((cycle+pos)%3)*5:0,price,remaining,until};
 }));
 return {cycle,until,days:7,offers};
}
function mineOrderQuote(s,request){
 const q=mineQuote({...request,supplyChain:true});
 if(!q||request.offer==null)return q;
 const offer=mineStockMarket(s).offers.find(o=>o.id===request.offer);
 if(!offer||offer.machine!==q.machine||q.deal!=="buy"||offer.remaining<q.rigs)return null;
 const hardware=Math.ceil(offer.price*q.rigs/1000);
 return {...q,offer:offer.id,stockGrade:offer.tier,rdWear:offer.wear,hardware,resaleBasis:hardware,cost:hardware+q.coolingFee+q.installation};
}
function minePrototypeTune(lot,at){
 const tune=lot.rdTune;
 if(Number.isFinite(tune?.usageUntil)&&Number.isFinite(at)&&at>=tune.usageUntil)return null;
 if(!tune||!Number.isFinite(at)||!Number.isFinite(tune.exclusiveUntil)||at>=tune.exclusiveUntil)return tune;
 return {...tune,powerFactor:tune.powerFactor*.96,hashFactor:tune.hashFactor*1.13,heatFactor:tune.heatFactor*.92};
}
const MINE_SERVICE_OPTIONS=Object.freeze({
 local:{label:"Entretien indépendant",hours:6,reset:.50,fee:.035},
 vendor:{label:"Révision constructeur",hours:12,reset:.80,fee:.075},
 new:{label:"Reprise + machines neuves",hours:30,wear:0,fee:1},
 refurbished:{label:"Reprise + machines reconditionnées",hours:18,wear:15,fee:.63},
 transfer:{label:"Reprise + transfert de l’adaptation",hours:36,wear:0,fee:1.16,transfer:true},
 switch:{label:"Reprise + changement de constructeur",hours:32,wear:0,fee:1,other:true}
});
const mineWearValue=l=>Number.isFinite(l.rdWear)?Math.max(0,Math.min(100,l.rdWear)):0;
function mineWearPerHour(l,temp,at){
 const tune=minePrototypeTune(l,at),cool=MINE_BOOK.cooling[l.cooling]??MINE_BOOK.cooling.air;
 const pace={eco:.72,normal:1,boost:1.53,overclock:2.45}[l.profile]??1;
 const hot=Math.max(0,temp-24)*cool.heat*(tune?.heatFactor??1);
 const load=Math.max(.65,Math.min(1.15,tune?.powerFactor??1));
 return .010*pace*(1+.055*hot)*(.55+.45*load)*(cool.heat<1?.92:1);
}
function mineServiceFits(s,l,model,tune){
 const item={...l,machine:model,rdTune:tune};
 if(l.host==="madridsite")return madridThermalFits(s,item,l.id)&&madridRigDraw(item,s)+madridReserved(s,l.id,madridSiteKey(l))<=madridSiteCapacity(s,madridSiteKey(l))+1e-8;
 if(l.host!=="local")return true;
 const b=s.mining.buildings?.find(b=>b.id===l.building),spec=MINE_BOOK.buildings[b?.kind];
 if(!spec)return true;
 const reserved=s.mining.fleet.filter(x=>x!==l&&x.building===b.id&&(x.end==null||x.end>s.t)).reduce((n,x)=>n+minePowerReserve(x,spec),0);
 return minePowerReserve(item,spec)+reserved<=spec.cap+1e-8;
}
function mineOtherVendor(s,l){
 const m=MINE_BOOK.machines[l.machine],qty=l.rigs??m.n,cooling=l.cooling??"air";
 // Keep the existing power envelope even for non-local lots.
 const capacity=mineRig({...l,rdTune:null},55).watts;
 return Object.entries(MINE_BOOK.machines).filter(([key,next])=>
  next.vendor!==m.vendor&&next.algo===m.algo&&next.n>=qty&&mineMachineCooling(key).includes(cooling)&&
  (l.profile!=="overclock"||mineOverclock(key,cooling))&&
  mineRig({...l,machine:key,rdTune:null},55).watts<=capacity+1e-8&&mineServiceFits(s,l,key,null)
 ).sort(([,a],[,b])=>b.hash/b.kw-a.hash/a.kw)[0]?.[0]??null;
}
function mineServiceQuotes(s,l){
 if(!l||l.deal!=="buy"||l.at>s.t||l.resizeUntil>s.t||l.serviceUntil>s.t||l.end!=null&&l.end<=s.t)return [];
 const m=MINE_BOOK.machines[l.machine];if(!m)return [];
 const wear=mineWearValue(l),qty=l.rigs??m.n, parts=m.cost*qty/m.n;
 const busy=!!(l.rdProject&&(!l.rdTune||l.rdProject.replaces&&!l.rdProject.installed));
 const other=wear>=15&&!busy?mineOtherVendor(s,l):null;
 return Object.entries(MINE_SERVICE_OPTIONS).filter(([,x])=>(x.wear!=null?wear>=15&&!busy:wear>=1)&&(!x.transfer||l.rdTune&&(!Number.isFinite(l.rdTune.usageUntil)||l.rdTune.usageUntil>s.t))&&(!x.other||other)&&(x.wear==null||mineServiceFits(s,l,x.other?other:l.machine,x.transfer?l.rdTune:null))).map(([key,x])=>{
  const swap=x.wear!=null, model=x.other?other:l.machine, equip=MINE_BOOK.machines[model];
  const gross=Math.max(swap?1:2,Math.ceil((x.other?equip.cost*qty/equip.n:parts)*x.fee)),credit=swap?Math.min(Math.floor(gross*.55),Math.floor(mineResale(l,s.t)*.65)):0;
  const cost=gross-credit, target=swap?x.wear:wear*(1-x.reset);
  const token=["svc",l.id,key,l.serviceSeq??0,qty,cost].join("-");
  return {key,label:x.label,hours:x.hours,days:x.hours/24,gross,credit,cost,target,swap,model,modelLabel:equip.label,vendor:equip.vendor,transfer:!!x.transfer,losesTune:swap&&!!l.rdTune&&!x.transfer,token,available:s.cash>=cost};
 });
}
function mineWearTick(s,rows,step){
 const results=new Map(rows.map(r=>[r.id,r]));
 for(const l of s.mining.fleet){
  const r=results.get(l.id);
  if(r?.mw>0&&r.nominalMW>0)l.rdWear=Math.min(100,mineWearValue(l)+(r.wearRate??0)*step*Math.min(1,r.mw/(r.availableMW??r.nominalMW))*(r.rewardAllocation?(r.activeRigs??r.rewardAllocation.active)/r.rewardAllocation.total:1));
  if(l.serviceUntil&&l.serviceUntil<=s.t+1){
   const q=l.serviceJob;l.rdWear=Math.max(0,Math.min(100,q?.target??mineWearValue(l)));
   if(q?.swap){
    if(q.pqEnrolled===true)l.pqEnrolled=true;
    l.cost=q.gross;l.serviceMaterialAt=s.t+1;l.resaleBasis=q.gross;l.machine=q.model??l.machine;
    if(l.groupProfiles&&!mineOverclock(l.machine,l.cooling)){
     for(const group of ["pool","solo"])if(l.groupProfiles[group]==="overclock")l.groupProfiles[group]="normal";
    }
    if(!q.transfer){delete l.rdTune;delete l.rdProject;delete l.rdPreviousInstalled;delete l.rdReplacementUsed;delete l.rdSpent;delete l.rdLast;}
   }
   delete l.serviceUntil;delete l.serviceJob;
   mineFleetJournal(s,l,(q?.swap?"Remplacement":"Entretien")+" terminé. Redémarrage manuel requis.");
  }
 }
}
function mineRig(lot,temp,building,at){
 const m=MINE_BOOK.machines[lot.machine],h=MINE_BOOK.hosts[lot.host],mode=MINE_BOOK.profiles[lot.profile]??MINE_BOOK.profiles.normal,cool=MINE_BOOK.cooling[lot.cooling]??MINE_BOOK.cooling.air;
 const tune=minePrototypeTune(lot,at);
 const rigs=lot.rigs??m.n,local=["local","territorialsite"].includes(lot.host),heatFactor=tune?.heatFactor??1,hot=Math.max(0,temp-18)*heatFactor,exert=lot.profile==="overclock"?2.4:lot.profile==="boost"?1.25:1;
 const air=1.10+Math.min(hot*.006,.20)*(m.cool??1);
 const pue=local?(lot.cooling==="immersion"?1.12+Math.min(hot*.0009,.037)*(m.cool??1):lot.cooling==="water"?1.13+Math.min(hot*.0018,.055)*(m.cool??1):air)*(building?.pue??1):(lot.host==="madridsite"?building?.madridPue:null)??Math.max(1.025,h.pue-(lot.cooling==="immersion"?.035:lot.cooling==="water"?.025:0));
 const efficiency=local?Math.max(.65,1-Math.max(0,temp-32)*.017*(m.cool??1)*cool.heat*heatFactor*exert):1;
 return {pue,efficiency,watts:rigs*m.kw*mode.watts*pue*(tune?.powerFactor??1)/1000,hash:rigs*m.hash*mode.hash*efficiency*(tune?.hashFactor??1)*(1-mineWearValue(lot)*.0015),service:cool.maint};
}
function mineGroupProfiles(lot){
 const base=lot.profile??"normal", p=lot.groupProfiles;
 return Object.fromEntries(["pool","solo"].map(k=>[k,Object.hasOwn(MINE_BOOK.profiles,p?.[k])?p[k]:base]));
}
function mineGroupEnvelope(lot,temp,building){
 const row={...lot,rdTune:lot.rdTune?.usageUntil!=null?null:lot.rdTune};
 const base=mineRig(row,temp,building).watts;
 if(!lot.groupProfiles)return base;
 const a=mineRewardAllocation(lot),p=mineGroupProfiles(lot);
 const demand=(rigs,profile)=>mineRig({...row,rigs,profile},temp,building).watts;
 return Math.max(base,demand(a.pool,p.pool)+demand(a.solo,p.solo)+demand(a.reserve,lot.profile??"normal"));
}
function minePowerReserve(lot,building){
 return lot.rigs===undefined&&!lot.groupProfiles?warehousePower(lot.machine,building):mineGroupEnvelope({...lot,host:"local"},55,building);
}
function mineMaxRigs(l,max,available,draw){
 const a=mineRewardAllocation(l);
 let lo=a.custom?Math.max(1,a.active):1,hi=max,fit=0;
 while(lo<=hi){
  const mid=Math.floor((lo+hi)/2);
  if(draw(mid)<=available+1e-8){fit=mid;lo=mid+1;}else hi=mid-1;
 }
 return fit;
}
function mineGroupEditReason(s,l){
 if(l.host!=="local"&&l.host!=="madridsite")return "Le réglage appartient à l’hébergeur.";
 if(l.host==="madridsite"&&!madridOperational(s))return "Le site espagnol doit être autorisé et raccordé.";
 if(l.host==="local"){
  const b=s.mining.buildings.find(x=>x.id===l.building);
  if(!b||b.stage!=="ready"||b.end!=null&&b.end<=s.t)return "Hangar indisponible.";
 }
 if(l.at>s.t||l.serviceUntil>s.t||l.resizeUntil>s.t||l.wireAt==null||l.wireAt>s.t)return "Attends la livraison et la fin des interventions.";
 if(!l.paused)return "Mets le lot en pause avant de modifier les profils.";
 return "";
}
function mineProfileOptions(s,l){
 if(!l)return [];
 const b=s.mining.buildings.find(x=>x.id===l.building),spec=MINE_BOOK.buildings[b?.kind];
 const rig={...l,rigs:l.rigs??MINE_BOOK.machines[l.machine].n};
 const prior=spec?Math.max(0,warehouseUse(s,l.building)-minePowerReserve(l,spec)):0;
 const blocked=l.host!=="local"?"Le réglage appartient à l’hébergeur.":!b||b.stage!=="ready"||b.end!=null&&b.end<=s.t||l.end!=null&&l.end<=s.t?"Contrat ou hangar indisponible.":l.at>s.t||l.resizeUntil>s.t||l.wireAt==null||l.wireAt>s.t?"Attends la livraison et les essais.":!l.paused?"Mets le lot en pause avant de modifier le réglage.":"";
 return Object.entries(MINE_BOOK.profiles).map(([key,opt])=>{
  const reserveMW=spec?minePowerReserve({...rig,profile:key,groupProfiles:null},spec):null,current=!l.groupProfiles&&key===(l.profile??"normal");
  const reason=(key==="overclock"?mineOverclockBlock(l.machine,l.cooling??"air"):"")||blocked||(spec&&reserveMW+prior>spec.cap+1e-8?"Puissance admissible du hangar dépassée.":"");
  return {key,label:opt.label,description:opt.desc,reserveMW,current,allowed:!current&&!reason,reason};
 });
}
function mineReprice(asset,w){
 if(asset==="BTC")return [w.btcEUR,w.networkTH,w.rewardDay];
 return typeof MINE_HISTORY==="undefined"||!w.archive?[]:MINE_HISTORY[asset]?.[Math.floor(w.hourSample/24)]??[];
}
function mineResale(lot,t){
 const m=MINE_BOOK.machines[lot.machine], age=Math.max(0,(t-(lot.serviceMaterialAt??lot.at))/288);
 const stock=m.cost*((lot.rigs??m.n)/m.n),basis=Math.min(stock,lot.resaleBasis??stock);
 return Math.floor(basis*(lot.at>t?.54:Math.max(.28,.73-.0025*age))*(1-mineWearValue(lot)*.005));
}

const MINE_IDS=Object.fromEntries(Object.entries(MINE_BOOK.assets).map(([k,a])=>[a.ticker,k]));
const mineId=k=>typeof k!=="string"?null:Object.hasOwn(MINE_IDS,k)?MINE_IDS[k]:Object.hasOwn(MINE_BOOK.assets,k)?k:null;
// Fictional contracts, real payout terminology. Legacy lots keep their existing settlement.
const MINE_POOL_TERMS=Object.freeze({
 legacy:{label:"Contrat historique",fee:.02,reject:0,variance:0},
 standard:{label:"FPPS · standard",fee:.01,reject:.016,variance:.014},
 priority:{label:"FPPS · connexion redondante",fee:.018,reject:.002,variance:.002}
});
function minePoolTerms(lot,coin,tick,seed=491){
 const id=coin==="BTC"&&Object.hasOwn(MINE_POOL_TERMS,lot.poolContract)?lot.poolContract:"legacy";
 const {label,fee,reject,variance}=MINE_POOL_TERMS[id];
 const x=Math.sin((tick+1)*12.9898+(lot.id??0)*78.233+seed*.00013)*43758.5453;
 const rejected=Math.max(0,reject+(2*(x-Math.floor(x))-1)*variance);
 return {id,label,fee,rejected,factor:(1-fee)*(1-rejected)};
}
// Chia-style proof of space, simulation only. Pricing and network scale are explicit gameplay parameters.
const CHIA_PLOT_BYTES=108900000000,CHIA_PRICE=35,CHIA_POOL_FEE=.01;
const CHIA_EQUIPMENT=Object.freeze({
 one:{tb:1,ht:99,kw:.012,plotKW:.062,plotHours:6,cpu:"CPU · 1 cœur minimum",ram:"3 390 Mio de RAM par plot",temp:"239 Gio d’espace temporaire par plot"},
 four:{tb:4,ht:330,kw:.022,plotKW:.110,plotHours:2,cpu:"CPU · 6 cœurs (configuration du jeu)",ram:"16 Go de RAM",temp:"SSD temporaire 512 Go"},
 sixteen:{tb:16,ht:1100,kw:.055,plotKW:.180,plotHours:1,cpu:"CPU · 12 cœurs (configuration du jeu)",ram:"32 Go de RAM",temp:"SSD temporaire 1 To"}
});
const chiaCapacity=x=>Math.floor(x.tb*1e12/CHIA_PLOT_BYTES);
const CHIA_CPU=Object.freeze({compact:{label:"Cèdre C4 · 4 cœurs",ht:85,lanes:1,hours:5.2,kw:.064},
 atelier:{label:"Roche R8 · 8 cœurs",ht:210,lanes:2,hours:3.2,kw:.116},rack:{label:"Alizé A16 · 16 cœurs",ht:470,lanes:4,hours:2.65,kw:.205}});
const CHIA_RAM=Object.freeze({8:24,16:53,32:106,64:195});
const CHIA_COOLING=Object.freeze({air:{label:"Air ventilé",ht:35,kw:.012,ceiling:29},duct:{label:"Air canalisé",ht:100,kw:.024,ceiling:35},liquid:{label:"Boucle liquide",ht:255,kw:.047,ceiling:43}});
const chiaHardwareBook=()=>({cpus:Object.entries(CHIA_CPU).map(([id,o])=>({id,label:o.label,lanes:o.lanes,ht:o.ht})),
 ram:Object.keys(CHIA_RAM).map(Number),cooling:Object.entries(CHIA_COOLING).map(([id,o])=>({id,label:o.label,ht:o.ht,ceiling:o.ceiling}))});
function chiaHardware(raw){
 if(!raw||!Object.hasOwn(CHIA_CPU,raw.cpu)||!Number.isSafeInteger(raw.ram)||!Object.hasOwn(CHIA_RAM,raw.ram)||
  !Object.hasOwn(CHIA_COOLING,raw.cooling)||!["blank","ready"].includes(raw.media))return null;
 return {cpu:raw.cpu,ram:raw.ram,cooling:raw.cooling,media:raw.media};
}
function chiaSizedKit(kit,raw){
 const cfg=chiaHardware(raw);if(!cfg)return null;
 const cpu=CHIA_CPU[cfg.cpu],cool=CHIA_COOLING[cfg.cooling], lanes=Math.min(cpu.lanes,Math.max(1,Math.floor((cfg.ram-4)/4)));
 const prepared=cfg.media==="ready",prepareFee=prepared?Math.ceil(chiaCapacity(kit)*3.2):0;
 const plotHours=cpu.hours/lanes,kw=kit.kw+.011+cool.kw*.24,plotKW=kw+cpu.kw*(.68+.08*lanes)+cool.kw;
 return {...kit,hardware:{...cfg,cpuName:cpu.label,coolingName:cool.label,lanes,ceiling:cool.ceiling},
  plotHours,plotKW,kw,readyHours:prepared?36:0,
  ht:kit.ht+cpu.ht+CHIA_RAM[cfg.ram]+cool.ht+prepareFee};
}
function chiaFarmKit(f){
 const kit=CHIA_EQUIPMENT[f.key];
 return f.hardware?chiaSizedKit(kit,f.hardware)??kit:kit;
}

const chiaCountry=s=>({France:"FR",Espagne:"ES",Allemagne:"DE",Belgique:"BE",Suisse:"CH"})[regionBook[s.hq]?.country]??null;
const chiaVAT={FR:2000,ES:2100,DE:1900,BE:2100,CH:810};
const chiaFarms=s=>s.mining.chia?[s.mining.chia,...(s.mining.chiaAdditional??[])]:[];
const chiaFarmId=(f,i)=>f.id??i+1;
function chiaOffer(s,key,site=0,hardware){
 const base=CHIA_EQUIPMENT[key],x=base&&hardware!==undefined?chiaSizedKit(base,hardware):base,country=chiaCountry(s);
 if(!x||!country||!Number.isSafeInteger(site)||site<0||!s.owned.includes(site))return null;
 const {net,tax,total}=quoteVatCents(x.ht*100,chiaVAT[country]);
 return {key,...x,site,plots:chiaCapacity(x),ht:net/100,vat:tax/100,ttc:total/100,country,vatRate:chiaVAT[country]/100};
}
function chiaRate(s){
 // Same campaign seed, same day: same netspace. A different seed changes the simulated progression.
 const day=Math.floor(s.t/288);
 const x=Math.sin((s.geoSeed??491)*3.17+day*9.39)*43758.5453;
 return .0028*(.92+.16*(x-Math.floor(x)));
}
const chiaActiveJob=f=>f.plotJob?.status==="active"?f.plotJob:null;
// The local client base is shared by all farms. Reservation lasts for this
// week even if the client order misses its deadline; accepted contracts stand.
const CHIA_CLIENT_WEEK=7*288;
function chiaClientMarket(s,farms=chiaFarms(s)){
 const cycle=Math.floor(s.t/CHIA_CLIENT_WEEK),catalog={};
 for(const z of s.owned){
  if(!s.linked.includes(z))continue;
  const roll=Math.sin((s.geoSeed??491)*.73+z*47.21+cycle*19.13)*43758.5453;
  const demand=[36,48,60,72][Math.floor((roll-Math.floor(roll))*4)];
  catalog[z]={z,cycle,demand,reserved:0,remaining:demand,refreshAt:(cycle+1)*CHIA_CLIENT_WEEK};
 }
 for(const f of farms){
  const market=catalog[f.site??0];
  if(market&&f.lastPlotJobCycle===cycle&&Number.isSafeInteger(f.plotJob?.plots)&&f.plotJob.plots>0)market.reserved+=f.plotJob.plots;
 }
 for(const market of Object.values(catalog))market.remaining=Math.max(0,market.demand-market.reserved);
 return catalog;
}
function chiaPlotServiceQuote(s,id,farms=chiaFarms(s),catalog=chiaClientMarket(s,farms)){
 const f=farms.find((f,i)=>chiaFarmId(f,i)===id),market=catalog[f?.site??0];
 if(!f||f.readyAt>s.t||!market?.remaining||chiaActiveJob(f)||f.lastPlotJobCycle===market.cycle)return null;
 const {cycle,remaining}=market;
 const kit=chiaFarmKit(f), plots=Math.min(chiaCapacity(kit),remaining,[12,18,24][((s.geoSeed??491)+cycle+id)%3]);
 const productEUR=[6,7,8][(cycle+id)%3],hours=plots*kit.plotHours,windowHours=48+Math.ceil(hours*1.3);
 return {id,cycle,plots,payEUR:plots*productEUR,hours,windowHours,
  token:["xp",id,cycle,plots,productEUR,windowHours].join(":")};
}
const chiaRequested=f=>{const x=chiaFarmKit(f);return f.readyAt!=null||!chiaActiveJob(f)&&f.plots>=chiaCapacity(x)?x.kw:x.plotKW;};
function chiaDispatch(s,{spare,importRoom,siteRoom,siteImportRoom,siteTemp,served,allocate,spotPaused=false}){
 const rows=[],used={},importedAt={};let own=0,buy=0;
 for(const [i,f] of chiaFarms(s).entries()){
  const id=chiaFarmId(f,i),site=f.site??0,kw=chiaRequested(f),need=kw/1000;
  const kit=chiaFarmKit(f), temperature=siteTemp?.(site)??20,pace=kit.hardware?Math.max(.35,1-Math.max(0,temperature-kit.hardware.ceiling)*.04):1;
  let reason=f.readyAt>s.t?"delivery":f.paused?"paused":!s.linked.includes(site)?"disconnected":!served?"network-first":spotPaused?"spot-threshold":"capacity";
  if(allocate){
   const assigned=reason==="capacity"?allocate(site,need,importedAt[site]??0):null;
   if(assigned){own+=assigned.own;buy+=assigned.buy;importedAt[site]=(importedAt[site]??0)+assigned.buy;
    rows.push({id,site,kw,reason:null,boughtKW:assigned.buy*1000,pace});}
   else rows.push({id,site,kw:0,reason,bottleneck:reason==="capacity"?(siteRoom(site)+1e-12<need?"line":"supply"):null,boughtKW:0});
   continue;
  }
  const available=Math.max(0,siteRoom(site)-(used[site]??0));
  const siteBuy=siteImportRoom?Math.max(0,Math.min(importRoom,siteImportRoom(site)-(importedAt[site]??0))):importRoom;
  if(reason==="capacity"&&available+1e-12>=need&&spare+siteBuy+1e-12>=need){
   const local=Math.min(need,Math.max(0,spare)),market=need-local;
   spare=Math.max(0,spare-local);importRoom=Math.max(0,importRoom-market);own+=local;buy+=market;
   used[site]=(used[site]??0)+need;importedAt[site]=(importedAt[site]??0)+market;reason=null;
   rows.push({id,site,kw,reason,boughtKW:market*1000,pace});
  }else rows.push({id,site,kw:0,reason,bottleneck:reason==="capacity"?(available+1e-12<need?"line":"supply"):null,boughtKW:0});
 }
 return {rows,own,buy,kw:(own+buy)*1000};
}
function chiaView(s,spot,power,names,options={}){
 const rate=chiaRate(s),stock=chiaFarms(s),market=chiaClientMarket(s,stock);
 const poolXCHPerPlotDay=CHIA_PLOT_BYTES/1e12*rate*(1-CHIA_POOL_FEE);
 const reference=options.priceCents??(typeof xchReferencePriceCents==="function"?xchReferencePriceCents(s.t):null);
 const priceCents=Number.isSafeInteger(reference)&&reference>=0?reference:Math.round(CHIA_PRICE*100);
 const stepHours=1/12,spotEURPerMWh=Number.isFinite(spot)?spot:0;
 const farms=stock.map((farm,i)=>{
  const id=chiaFarmId(farm,i),site=farm.site??0,x=chiaFarmKit(farm),supply=power?.rows.find(r=>r.id===id),target=chiaCapacity(x),siteName=names?.(site);
  const report=chiaFarmReport({site,siteName,plotCount:farm.plots,targetPlots:target,computeProgressHours:farm.progress,
   plotHours:x.plotHours,readyAtTick:farm.readyAt,atTick:s.t,job:farm.plotJob,paused:farm.paused,dispatch:supply,
   operatingPowerKW:chiaRequested(farm),lifetimeKWh:farm.energyKWh??0,lifetimeImportEUR:farm.gridImportEUR??0,
   paidXCH:farm.xch??0,pendingXCH:farm.pendingXCH??0,poolXCHPerPlotDay:poolXCHPerPlotDay*COMPUTE7.pqFactor(s,farm,"chia-"+id,s.t,MUTATION7.pqDeadlineTick),xchPriceCents:priceCents,spotEURPerMWh,stepHours,saleFeeRate:.01});
  return {...farm,id,site,siteName,tb:x.tb,target,plotHours:x.plotHours,kw:supply?.kw??0,privateKW:supply?.privateKW??0,
   why:supply?.reason??null,bottleneck:supply?.bottleneck??null,clientOffer:chiaPlotServiceQuote(s,id,stock,market),
   requestedKW:farm.paused?0:chiaRequested(farm),projectedDaily:report.projectedXCHPerDay,report};
 });
 return {offers:Object.keys(CHIA_EQUIPMENT).map(k=>chiaOffer(s,k)).filter(Boolean),sites:s.owned.map(z=>({z,name:names?.(z),linked:s.linked.includes(z)})),
  price:priceCents/100,poolFee:CHIA_POOL_FEE,hardwareBook:chiaHardwareBook(),clientMarkets:Object.values(market),farms,farm:farms[0]??null,
  report:{atTick:s.t,stepMinutes:stepHours*60,cashEUR:s.cash*1000,...chiaSitesReport(farms.map(f=>f.report))}};
}
function chiaTick(s,dt,post,power,spot){
 for(const [i,f] of chiaFarms(s).entries()){
  const x=chiaFarmKit(f),target=chiaCapacity(x),supply=power.rows[i];
  if(Number.isFinite(f.readyAt)&&f.readyAt!==null&&s.t>=f.readyAt){f.plots=target;delete f.readyAt;}
  const current=chiaActiveJob(f);if(current&&s.t>=current.due){current.status="expired";current.expiredAt=s.t;}
  const job=chiaActiveJob(f);
  if(supply?.kw>0){
   const kWh=supply.kw*dt;
   f.energyKWh+=kWh;f.pendingKWh+=kWh;
   // Actual imported energy is charged by the shared grid, never debited twice.
   f.gridImportEUR=(f.gridImportEUR??0)+supply.boughtKW*dt*spot/1000;
   const pqID="chia-"+chiaFarmId(f,i), deadline=MUTATION7.pqDeadlineTick;
   const farmRate=COMPUTE7.pqFactor(s,f,pqID,s.t,deadline);
   if(job){
    job.progress+=dt*(supply.pace??1)*COMPUTE7.pqFactor(s,job,pqID,s.t,deadline);
    if(job.progress+1e-8>=x.plotHours){
     job.done++;job.progress=Math.max(0,job.progress-x.plotHours);
     if(job.done>=job.plots){
      job.status="delivered";job.paid=true;job.deliveredAt=s.t;
      post(s,job.payEUR/1000,"Plotting Chia · livraison client");f.serviceCashEUR=(f.serviceCashEUR??0)+job.payEUR;
     }
    }
   }else if(f.plots<target){f.progress+=dt*(supply.pace??1)*farmRate;if(f.progress+1e-8>=x.plotHours){f.plots++;f.progress=f.hardware?Math.max(0,f.progress-x.plotHours):0;}}
   f.pendingXCH+=f.plots*CHIA_PLOT_BYTES/1e12*chiaRate(s)*dt/24*(1-CHIA_POOL_FEE)*farmRate;
  }
  if((s.t+1)%288!==0)continue;
  const eur=f.pendingEUR??0; // settle any previously accrued legacy bill exactly once
  if(eur>0){post(s,-eur/1000,"Chia (XCH) · électricité facturée");f.electricityEUR+=eur;}
  f.xch+=f.pendingXCH;f.mined+=f.pendingXCH;
  f.pendingKWh=0;f.pendingEUR=0;f.pendingXCH=0;
 }
}
const mineTicker=k=>MINE_BOOK.assets[k]?.ticker??"";
function mineLogText(text){
 return text.replace(/\b(?:Bitcoin Cash|Bitcoin|Litecoin|Dogecoin|Monero|BTC|BCH|LTC|DOGE|XMR)\b/g,key=>{
  const aliases={"Bitcoin Cash":"BCH",Bitcoin:"BTC",Litecoin:"LTC",Dogecoin:"DOGE",Monero:"XMR"};
  return Object.hasOwn(aliases,key)?MINE_BOOK.assets[aliases[key]].label:mineTicker(key);
 });
}

const buildingLeaseDays=60;
function warehousePower(machine,building){const m=MINE_BOOK.machines[machine];return m.n*m.kw/1000*(1.30*(building?.pue??1));}
function warehouseUse(s,id){return s.mining.fleet.filter(l=>l.building===id&&(l.end===null||l.end>s.t)).reduce((sum,l)=>sum+minePowerReserve(l,MINE_BOOK.buildings[s.mining.buildings.find(b=>b.id===id)?.kind]),0);}
const CITY_QUESTIONS=[
 {title:"Bruit de ventilation",prompt:"Les riverains s’inquiètent du bruit des ventilateurs. Quel engagement proposez-vous ?",answers:[
  {label:"Maintenir le dossier sans mesure supplémentaire",fee:0,adjust:.14},
  {label:"Financer une étude acoustique",fee:28,adjust:-.12},
  {label:"Prévoir un caisson insonorisé et un contrôle",fee:68,adjust:-.24}]},
 {title:"Pointes électriques",prompt:"Le secteur consomme déjà beaucoup aux heures de pointe. Comment comptez-vous limiter la pression sur le réseau ?",answers:[
  {label:"Conserver le dimensionnement annoncé",fee:0,adjust:.13},
  {label:"Financer le suivi des pointes",fee:23,adjust:-.10},
  {label:"Cofinancer une étude réseau avec la commune",fee:64,adjust:-.23}]},
 {title:"Retombées locales",prompt:"Le conseil municipal demande des retombées pour la commune. Pouvez-vous étoffer votre dossier ?",answers:[
  {label:"Ne pas prendre d’engagement",fee:0,adjust:.12},
  {label:"Budgéter un diagnostic chaleur pour les bâtiments publics",fee:31,adjust:-.11},
  {label:"Financer une étude de réutilisation de la chaleur",fee:75,adjust:-.25}]}
];

// Cumulative counters are bounded by the five assets. Only manual orders get individual entries.
const mineLedgerMax=24;
const mineNewLedger=(from=0,complete=true)=>({from,complete,byAsset:{},recent:[]});
const mineLedgerWith=m=>m.ledger??null;
function mineLedgerAsset(ledger,id){
 if(!Object.hasOwn(MINE_BOOK.assets,id))return null;
 return (ledger.byAsset[id]??={mined:0,autoUnits:0,autoCash:0,manualUnits:0,manualCash:0,bought:0,paid:0});
}
function mineLedgerMined(s,id,units,sold=0,cash=0){
 if(!(Number.isFinite(units)&&units>0))return;
 const led=mineLedgerWith(s.mining), asset=led&&mineLedgerAsset(led,id);if(!asset)return;
 asset.mined+=units;
 if(sold>0&&Number.isFinite(cash)){asset.autoUnits+=sold;asset.autoCash+=cash;}
}
function mineLedgerLegacyAuto(s,units,cash){
 if(!(Number.isFinite(units)&&units>0&&Number.isFinite(cash)&&cash>=0))return;
 const led=mineLedgerWith(s.mining), asset=led&&mineLedgerAsset(led,"BTC");if(!asset)return;
 asset.autoUnits+=units;asset.autoCash+=cash;
}
function mineLedgerTrade(s,id,kind,units,cash,venue){
 if(!(Number.isFinite(units)&&units>0&&Number.isFinite(cash)&&cash>=0)||!["buy","sell"].includes(kind))return;
 const led=mineLedgerWith(s.mining), asset=led&&mineLedgerAsset(led,id);if(!asset)return;
 if(kind==="buy"){asset.bought+=units;asset.paid+=cash;}
 else{asset.manualUnits+=units;asset.manualCash+=cash;}
 led.recent.unshift({at:s.t,id,kind,units,cash,venue});
 led.recent.length=Math.min(led.recent.length,mineLedgerMax);
}
function chiaPortfolio(s){
 return chiaFarms(s).reduce((a,f)=>{
  const positive=n=>Number.isFinite(n)&&n>0?n:0;
  a.balance+=positive(f.xch);a.pending+=positive(f.pendingXCH);
  a.produced+=positive(f.mined);a.receiptsEUR+=positive(f.receiptsEUR);
  return a;
 },{balance:0,pending:0,produced:0,receiptsEUR:0});
}
function mineLedgerView(s,w){
 const m=s.mining, t=mineLedgerWith(m)??mineNewLedger(s.t,false);
 let value=0, unpriced=0, autoCash=0, manualCash=0, paid=0;
 const assets=Object.entries(MINE_BOOK.assets).map(([id,a])=>{
  const [raw]=mineReprice(id,w),price=Number.isFinite(raw)&&raw>0?raw:null;
  const b=t.byAsset[id]??{},legacy=id==="BTC"?(m.wallet??0):0,side=m.sideWallet?.[id]??0,balance=legacy+side;
  const priceValue=price==null?(balance>0?null:0):price*balance/1000;
  if(priceValue==null)unpriced++;else value+=priceValue;
  autoCash+=b.autoCash??0;manualCash+=b.manualCash??0;paid+=b.paid??0;
  return {id:a.ticker,label:a.label,price,balance,side,legacy,value:priceValue,produced:(b.mined??0)+(id==="BTC"?(m.totalBTC??0):0),autoUnits:b.autoUnits??0,autoCash:b.autoCash??0,manualUnits:b.manualUnits??0,manualCash:b.manualCash??0,bought:b.bought??0,paid:b.paid??0};
 });
 const chia=chiaPortfolio(s),chiaPrice=typeof xchReferencePriceCents==="function"?xchReferencePriceCents(s.t)/100:CHIA_PRICE, chiaValue=chia.balance*chiaPrice/1000, chiaCash=chia.receiptsEUR/1000;
 if(chiaFarms(s).length)assets.push({id:"XCH",label:"Chia",price:chiaPrice,balance:chia.balance,side:chia.balance,
  legacy:0,value:chiaValue,produced:chia.produced,pending:chia.pending,source:"chia",
  liquidation:typeof xchCampaignLiquidationPreview==="function"?xchCampaignLiquidationPreview(s):null});
 return {assets,complete:t.complete,from:t.from,value:value+chiaValue,unpriced,autoCash,manualCash,paid,chiaCash,
  allReceipts:(m.totalFiat??0)+(m.fleetFiat??0)+chiaCash,
  recent:t.recent.slice(0,mineLedgerMax).map(({id,...row})=>({ticker:mineTicker(id),...row}))};
}

// Target cadence; payouts draw from the archived daily issuance and fees.
const MINE_BLOCKS_DAY={BTC:144,BCH:144,LTC:576,DOGE:1440,XMR:720};
const MINE_MADRID_SOLO_SHARE=.05;
// Read-only network quote. Bitcoin uses the model's target block interval, not a second difficulty feed.
function mineNetworkPublic(w){
 const positive=n=>Number.isFinite(n)&&n>0?n:null;
 return Object.entries(MINE_BOOK.assets).map(([id,a])=>{
  const [price,n,emission]=mineReprice(id,w), network=positive(n), daily=positive(emission), blocksDay=MINE_BLOCKS_DAY[id]??null;
  return {ticker:a.ticker,label:a.label,algo:a.algo,price:positive(price),network,daily,blocksDay,
   difficulty:id==="BTC"&&network&&blocksDay?network*1e12*(86400/blocksDay)/2**32:null};
 });
}
const mineSoloCadence=(s,lot)=>lot.soloCadence==="adapted"&&s.difficulty!=="realistic"?(s.difficulty==="medium"?2:4):1;
function mineBlockModel(asset,hash,network,daily,cadence=1){
 const blocks=MINE_BLOCKS_DAY[asset];
 const share=network>0?Math.max(0,Math.min(1,hash/network)):0;
 const lambdaHour=blocks?blocks*share*cadence/24:0;
 return {share,lambdaHour,reward:blocks&&daily>0?daily/blocks/cadence:0,waitHours:lambdaHour?1/lambdaHour:null,p30:-Math.expm1(-lambdaHour*720)};
}
function mineBlockCount(lambda,u){
 if(!Number.isFinite(lambda)||lambda<=0)return 0;
 let i=0,p=Math.exp(-lambda),cdf=p;
 while(u>cdf&&i<60){i++;p*=lambda/i;cdf+=p;}
 return i;
}
function mineBlockRoll(s,id){
 const seed=s.mining.soloSeed??[314159,271828,98765,4321];
 let x=(Math.imul(id,0x9e3779b9)^Math.imul(s.t,0x85ebca6b)^seed[s.t&3]^(s.worldSeed?Math.imul(s.geoSeed,0x632be5ab):0))|0;
 x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
 return (((x^(x>>>16))>>>0)+.5)/4294967296;
}
function mineSoloRoyalty(l){return l.host==="madridsite"&&l.soloMadridTerms===true?MINE_MADRID_SOLO_SHARE:0;}
function mineAssetMatches(machine,asset){
 return typeof asset==="string"&&Object.hasOwn(MINE_BOOK.assets,asset)&&MINE_BOOK.assets[asset].algo===MINE_BOOK.machines[machine]?.algo;
}
function mineGroupAssets(lot){
 return Object.fromEntries(["pool","solo"].map(k=>[k,mineAssetMatches(lot.machine,lot.groupAssets?.[k])?lot.groupAssets[k]:lot.asset]));
}
function mineRewardAllocation(l){
 const total=l.rigs??MINE_BOOK.machines[l.machine].n, a=l.rewardAllocation;
 const valid=!!a&&[a.pool,a.solo].every(x=>Number.isSafeInteger(x)&&x>=0)&&a.pool+a.solo<=total;
 const solo=valid?a.solo:l.rewardMode==="solo"?total:0, pool=valid?a.pool:total-solo;
 return {pool,solo,reserve:total-solo-pool,total,active:pool+solo,custom:valid};
}
function mineRecordBlocks(s,rows,step){
 for(const r of rows){
  if(!(r.rewardAllocation?(r.soloRunning??r.rewardAllocation.solo)>0:r.rewardMode==="solo")||!(r.mw>0))continue;
  const l=s.mining.fleet.find(x=>x.id===r.id);if(!l)continue;
  l.soloHours=(l.soloHours??0)+step;
  if(!r.wonBlocks)continue;
  l.soloBlocks=(l.soloBlocks??0)+r.wonBlocks;
  const ticker=r.groupAssets?.solo??mineTicker(l.asset),qty=n=>Number(n.toFixed(8));
  l.soloLast={at:s.t,count:r.wonBlocks,gross:r.blockGross,royalty:r.blockRoyalty,net:r.blockGross-r.blockRoyalty,asset:ticker};
  mineFleetJournal(s,l,r.wonBlocks+" bloc(s) trouvé(s) · lot "+l.id+" : "+qty(l.soloLast.net)+" "+ticker+(r.blockRoyalty>0?" nets ; "+qty(r.blockRoyalty)+" "+ticker+" de redevance espagnole.":"."));
 }
}
