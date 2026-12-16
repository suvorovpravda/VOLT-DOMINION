// Publications external to the campaign. No feed is started until the player asks for it.
const vmRefZones={FR:"France",BE:"Belgique","DE-LU":"Allemagne–Luxembourg",ES:"Espagne"};
const vmRefNames=[
 {name:"Électricité",view:"arena",text:"Prix de livraison day-ahead"},
 {name:"Cryptomonnaies",view:"cryptomarket",text:"Références journalières en dollars"},
 {name:"Actions",view:"rivals",text:"Capitalisation agrégée, pas indice coté"},
 {name:"Carbone",view:"carbon",text:"Résultats du marché primaire"}
];
let vmRefZone="FR",vmRefData={},vmRefCount=0,vmRefBusy=false,vmRefError="";
const vmRefStamp=(ms,withHour=true)=>Number.isFinite(ms)?new Intl.DateTimeFormat("fr-FR",withHour?{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Paris"}:{dateStyle:"short",timeZone:"UTC"}).format(ms):"—";
function vmRefDraw(){
 if(snapshot&&tab==="marketref")show(snapshot,true);
}
function marketReferenceReset(){
 vmRefCount++;vmRefData={};vmRefBusy=false;vmRefError="";vmRefZone="FR";
}
async function vmRefRefresh(){
 const zone=vmRefZone, ticket=++vmRefCount;
 vmRefBusy=true;vmRefError="";vmRefDraw();
 try{
  const result=await api("/api/market-observation",{zone});
  if(ticket!==vmRefCount)return;
  if(result.ok)vmRefData[zone]=result;else vmRefError=result.error||"Les publications ne sont pas disponibles.";
 }catch{if(ticket===vmRefCount)vmRefError="Impossible de joindre l’observatoire.";}
 finally{if(ticket===vmRefCount){vmRefBusy=false;vmRefDraw();}}
}
function marketReferenceCommand(type,a){
 if(type==="market-ref-zone"&&Object.hasOwn(vmRefZones,a.k)){
  vmRefZone=a.k;vmRefCount++;vmRefBusy=false;vmRefError="";vmRefDraw();return true;
 }
 if(type==="market-ref-refresh"){if(!vmRefBusy)void vmRefRefresh();return true;}
 return false;
}
function marketObservatory(g,u){
 const data=vmRefData[vmRefZone], source=data?.sources;
 const cite=(id,suffix="")=>source?.[id]?`<p class=meta><a href="${e(source[id].link)}" rel="noopener noreferrer" target="_blank">${e(source[id].name)}</a>${source[id].license?" · "+e(source[id].license):""}${suffix?" · "+e(suffix):""}</p>`:"";
 const miss=data?"<p>Aucun relevé vérifiable au dernier appel. Ce n’est pas un cours de campagne.</p>":"<p>Demande une mise à jour pour consulter les dernières données publiées.</p>";
 const energy=data?.energy, eq=data?.equity;
 const energyBody=energy?row("Prix pour le créneau",unit(energy.value,"€/MWh",2))+`<p class=meta>Créneau du ${vmRefStamp(energy.date)} (Paris).${energy.aged?" Dernier créneau reçu ancien.":""}</p>`+cite("energy",energy.credit):miss+cite("energy");
 const eqQuarter=eq?new Date(eq.date):null,quarter=eqQuarter?`T${Math.floor(eqQuarter.getUTCMonth()/3)+1} ${eqQuarter.getUTCFullYear()}`:"";
 const equityBody=eq?row("Capitalisation agrégée",unit(eq.value,"Md $US",1))+row("Variation sur un trimestre",unit(eq.change,"%",2))+`<p class=meta>Fin de ${quarter}${eq.aged?" · publication ancienne":""} · entreprises américaines non financières cotées. Publication trimestrielle, pas un indice de marché.</p>`+cite("equity"):miss+cite("equity");
 const cryptoBody=data?.crypto?.length?`<div class=mkt-scroll><table class=mkt-table><thead><tr><th scope=col>Actif</th><th scope=col>Référence USD</th><th scope=col>Écart au relevé précédent</th><th scope=col>Date (UTC)</th></tr></thead><tbody>${data.crypto.map(c=>`<tr><th scope=row>${e(c.name)}</th><td>${unit(c.latest?.value,"$US",c.latest?.value<1?5:2)}</td><td>${unit(c.change,"%",2)}</td><td>${c.latest?vmRefStamp(c.latest.date,false)+(c.aged?" · ancien":""):"Indisponible"}</td></tr>`).join("")}</tbody></table></div>`+cite("crypto","Références journalières, pas de carnet en direct"):miss;
 const carbonBody=`<p>Pas de cotation du marché secondaire dans ce tableau. EEX publie les résultats des enchères primaires : date, volume et prix de règlement.</p><p><a href="https://www.eex.com/en/markets/environmentals/eu-ets1-eu-ets2-auctions/eu-ets1-auctions" rel="noopener noreferrer" target="_blank">Ouvrir les résultats des enchères EEX</a></p>`;
 const zoneButtons=Object.entries(vmRefZones).map(([k,n])=>button("market-ref-zone",e(n),`data-k="${k}" aria-pressed="${k===vmRefZone}"`,k===vmRefZone?"primary":"ghost")).join("");
 const today=data?.checked?`Dernière vérification : ${vmRefStamp(data.checked)} (Paris). Chaque série conserve sa propre date de publication.`:"Aucune requête externe tant que tu n’actualises pas.";
 return marketOperatorNav("marketref")+`<section class="mkt-terminal mkt-reference">
  ${vdMarketHeader("reference","OBSERVATOIRE / PUBLICATIONS EXTERNES","Repères des marchés réels","Consultation séparée : les contrats, les ordres et les actifs de ta campagne suivent leur propre marché.","Accès","Lecture seule")}
  <div class=mkt-public-notice><b>Publications réelles · lecture seule</b><span>Ni ordres, ni flux en direct, ni effet sur ta partie. Les séries sont mises à jour à des rythmes différents.</span></div>${card("Zone de livraison électrique",`<div class=group>${zoneButtons}</div><div class=group>${button("market-ref-refresh",vmRefBusy?"Mise à jour…":"Actualiser les références",vmRefBusy?"disabled":"","primary")}</div><p class=meta role=status>${e(vmRefError||today)}</p>`)}
  <div class="mkt-desk mkt-public-grid"><div class=stack>${card("Électricité · "+e(vmRefZones[vmRefZone]),energyBody,"MARCHÉ DAY-AHEAD")}${card("Cryptomonnaies",cryptoBody,"COURS DE RÉFÉRENCE")}</div>
  <section class=stack>${card("Actions américaines",equityBody,"COMPTES FINANCIERS Z.1")}${card("Quotas d’émission · UE",carbonBody,"MARCHÉ PRIMAIRE")}</section></div>
  ${card("Retour aux marchés de la campagne",`<div class=group>${vmRefNames.map(x=>button("view",e(x.name),`data-v="${x.view}" title="${e(x.text)}"`,"ghost")).join("")}</div>`)}</section>`;
}
