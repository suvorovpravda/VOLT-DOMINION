// The new H₂ chain holds inventory in MWh PCI; Banque prices legacy H₂
// in €/kg. Valuate the distinct hub stocks at the same index (no green
// premium assumed), and book an owner's paid asset at commissioning only.
const LOT7_INFRA_FINANCE=(()=>{
 const KG_PER_MWH_PCI=30, TICKS_PER_YEAR=365*288;
 const types={
  electrolyser:{label:"Électrolyseur secteur",years:20},
  cavern:{label:"Cavité de stockage H₂",years:40},
  reconverter:{label:"Groupe de reconversion H₂",years:25}
 };
 const knownInstalled=new Set(["commissioned","online"]);
 const writeOff=new Set(["cancelled","canceled","refused","rejected","denied","writtenOff"]);
 const isTick=n=>Number.isSafeInteger(n)&&n>=0;
 const quantity=n=>Number.isFinite(n)&&n>0?n:0;
 const money=n=>Number.isSafeInteger(n)&&n>=0?n:null;
 function h2Stock(hubs){
  let greenMWh=0,otherMWh=0;
  for(const h of Object.values(hubs??{})){
   greenMWh+=quantity(h?.greenMWh);otherMWh+=quantity(h?.otherMWh);
  }
  return {greenMWh,otherMWh,kg:(greenMWh+otherMWh)*KG_PER_MWH_PCI};
 }
 function assets(projects,at,labelForZone=()=>null){
  const fixedLines=[],workLines=[],unpriced=[];
  const seen=new Set();
  if(!Array.isArray(projects)||!isTick(at))return {fixedLines,workLines,unpriced};
  for(const p of projects){
   if(!p||!Object.hasOwn(types,p.kind)||writeOff.has(p.status))continue;
   const identity=p.id==null?"zone:"+p.z+":"+p.kind:"id:"+p.id;
   if(seen.has(identity))continue;
   seen.add(identity);
   const spec=types[p.kind],zone=labelForZone(p.z),label=spec.label+(zone?" · "+zone:"")+(p.id==null?"":" nº "+p.id);
   const cents=money(p.capitalizedCents??p.paidCents),kind="lot7-"+p.kind;
   const installed=knownInstalled.has(p.status),from=p.commissionedAt??p.onlineAt;
   if(cents===null||installed&&!isTick(from)){unpriced.push(label);continue;}
   if(cents===0)continue;
   if(!installed||from>at){
    workLines.push({kind,label,amountEUR:cents/100});continue;
   }
   const remaining=Math.max(0,1-(at-from)/(TICKS_PER_YEAR*spec.years));
   fixedLines.push({kind,label,from,years:spec.years,grossEUR:cents/100,netEUR:Math.round(cents*remaining)/100,estimated:false});
  }
  return {fixedLines,workLines,unpriced};
 }
 return {h2Stock,assets};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=LOT7_INFRA_FINANCE;
