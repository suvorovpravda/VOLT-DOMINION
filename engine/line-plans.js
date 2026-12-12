// Corridor estimates for the strategy simulation. All prices use the engine's k€ unit.
// A single voltage applies to every segment; substations separate electrical reaches.
const LINE_ROUTE_RULES=Object.freeze({
 standard:Object.freeze({maxLegKm:100,perKm:27,terminal:160,station:320,baseHours:12,hoursPerKm:.28,stationHours:12,capacityMW:28,lossPer100Km:.095}),
 high:Object.freeze({maxLegKm:200,perKm:43,terminal:290,station:610,baseHours:18,hoursPerKm:.34,stationHours:18,capacityMW:68,lossPer100Km:.042})
});
const LINE_ROUTE_POINT_LIMIT=6,LINE_ROUTE_MIN_KM=1,LINE_ROUTE_MAX_KM=1000;
function lineRoutePoint(x,end=false){
 const lat=end&&Array.isArray(x)?x[1]:x?.lat,lon=end&&Array.isArray(x)?x[0]:x?.lon;
 if(!x||typeof x!=="object"||Array.isArray(x)!==end||end&&x.length!==2)return null;
 return Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat,lon}:null;
}
function lineRouteKm(a,b){
 const radians=Math.PI/180,dLat=(b.lat-a.lat)*radians,dLon=(b.lon-a.lon)*radians;
 const h=Math.sin(dLat/2)**2+Math.cos(a.lat*radians)*Math.cos(b.lat*radians)*Math.sin(dLon/2)**2;
 return 2*6371.0088*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
// Scenario calibration: converters have a fixed loss, AC losses rise faster
// over the long haul. Older stored routes without a meter retain legacy physics.
function linePhysicalLossRate(distanceKm,voltage){
 return voltage==="hvdc"?Math.min(.065,.012+.000018*distanceKm):
  voltage==="high"?Math.min(.12,.004+.000070*distanceKm):Math.min(.18,.006+.000095*distanceKm);
}
function quoteLineRoute(from,to,points=[],voltage="standard"){
 const rules=typeof voltage==="string"&&Object.hasOwn(LINE_ROUTE_RULES,voltage)?LINE_ROUTE_RULES[voltage]:null;
 const result={
  valid:false,reason:"",voltage:rules?voltage:null,maxLegKm:rules?.maxLegKm??null,
  distanceKm:0,straightKm:0,legs:[],substations:0,cost:0,lineCost:0,stationCost:0,ticks:0,capacityMW:0
 };
 if(!rules)return {...result,reason:"Choisis une tension valide pour l’ensemble du tracé."};
 const start=lineRoutePoint(from,true),end=lineRoutePoint(to,true);
 if(!start||!end)return {...result,reason:"Les coordonnées des deux secteurs sont invalides."};
 if(!Array.isArray(points)||points.length>LINE_ROUTE_POINT_LIMIT)return {...result,reason:"Le tracé accepte au maximum six postes intermédiaires."};
 const stops=Array.from(points,x=>lineRoutePoint(x));
 if(stops.some(x=>!x))return {...result,reason:"Un poste intermédiaire a des coordonnées invalides."};
 const track=[start,...stops,end],roundKm=n=>Math.round(n*100)/100;
 let total=0,furthest=0,geometryConflict=null;
 for(let i=1;i<track.length;i++){
  const a=track[i-1],b=track[i],km=lineRouteKm(a,b);
  total+=km;
  furthest=Math.max(furthest,km);
  const tooNear=km<LINE_ROUTE_MIN_KM,tooFar=km>rules.maxLegKm;
  const reason=tooNear?"Séparation minimale entre postes : 1 km.":tooFar?`Portée dépassée : maximum ${rules.maxLegKm} km par tronçon.`:"";
  result.legs.push({from:a,to:b,km:roundKm(km),valid:!reason,reason});
  if(!geometryConflict){
   for(let j=0;j<i-1;j++){
    if(lineRouteKm(track[j],b)<LINE_ROUTE_MIN_KM){geometryConflict=[j,i];break;}
   }
  }
 }
 const badLeg=result.legs.findIndex(leg=>!leg.valid);
 const name=i=>i===0?"Départ":i===track.length-1?"Arrivée":"Poste "+i;
 result.reason=badLeg>=0?`Tronçon ${badLeg+1} : ${result.legs[badLeg].reason}`:
  geometryConflict?`${name(geometryConflict[0])} et ${name(geometryConflict[1])} sont trop proches : 1 km minimum.`:
  total>LINE_ROUTE_MAX_KM?"Longueur totale supérieure à 1 000 km. Reviens vers les secteurs à relier.":"";
 result.valid=!result.reason;
 result.distanceKm=roundKm(total);
 result.lossRate=linePhysicalLossRate(result.distanceKm,voltage);
 result.straightKm=roundKm(lineRouteKm(start,end));
 result.substations=stops.length;
 result.lineCost=rules.terminal+Math.round(total*rules.perKm);
 result.stationCost=result.substations*rules.station;
 result.cost=result.lineCost+result.stationCost;
 result.ticks=Math.ceil((rules.baseHours+total*rules.hoursPerKm+result.substations*rules.stationHours)*12);
 // Line rating is limited by the worst reach and derated by cumulative distance.
 const derating=Math.max(.55,1-(total*.7+furthest*.3)*rules.lossPer100Km/100);
 result.capacityMW=result.valid?Math.max(1,Math.floor(rules.capacityMW*derating)):0;
 return result;
}
