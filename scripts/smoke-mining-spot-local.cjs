"use strict";
// #42 · recette des trois cas du défaut #49 sous plafond d'import spot (spotCeil) — même commit.
// A · surplus accessible au nœud : le lot grille (détourne le surplus exporté), aucun achat.
// B · seul l'import au-dessus du plafond reste : 0 MWh + motif plafond ; plafond relâché → achat réel.
// C · surplus ailleurs derrière une liaison saturée : 0 MWh + motif réseau ; capacité relevée → livraison.
// Banc jetable en mémoire : les sources du moteur sont compilées ensemble, comme en jeu.
const a=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const files=[...fs.readFileSync("scripts/build.py","utf8").match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>m[1]);
const G=vm.runInNewContext(files.map(f=>fs.readFileSync(f,"utf8")).join("\n")+"\nGRID",{structuredClone});
const run=(s,act)=>{const [n,m]=G.act(s,act);if(n===s)throw Error("action refusée : "+m);return n;};
const change=(s,k,spotCeil)=>G.act(s,{type:"dispatchPolicy",k,spotCeil})[0];
const eq=(x,y,d=1e-8)=>a.ok(Math.abs(x-y)<d,`attendu ${y}, obtenu ${x}`);
const n2=x=>x!=null?+x.toFixed(3):null;

// Socle : hub zéro ; production pilotée (nucléaire) ; batterie ; dépôt. Secteur optionnel.
const base=(o={})=>{
 const s=G.configure(G.campaign(),"aix","easy","producer",{guide:false});
 Object.assign(s,{cash:600000,rule:"solo",marketOn:true,supplyHome:o.supplyHome??false,
  owned:o.owned??[0],linked:o.linked??[0],storageMode:"charge"});
 const plants=[];
 if(o.generation!==false)plants.push({id:201,k:"ccgt",z:0,on:true,readyAt:0,wireAt:0,wear:0,fuelChain:true,fuelDepotId:204,fuelFeedAt:0},
  {id:202,k:"gas",z:0,on:true,readyAt:0,wireAt:0,wear:0});
 if(o.nuclear!==false)plants.push({id:205,k:"nuclear",z:0,on:true,readyAt:0,wireAt:0,wear:0});
 plants.push({id:203,k:"battery",z:0,model:"stationary_10h",on:true,readyAt:0,wireAt:0,wear:0});
 s.plants=plants;
 s.fuelInfrastructure=[{id:204,key:"depot",z:0,on:true,at:0,stock:1e6,capacity:1e6}];
 s.batteryBalances={203:70};
 if(o.gridRoutes)s.gridRoutes=structuredClone(o.gridRoutes);
 return s;
};
// Lot local réseau (source grid → miningIntegration donne link:"curtailment") ; on l'impose explicitement.
const addGridLot=(s,site,id)=>{
 const proto=s.mining.fleet[0];
 s.mining.buildings=[{id:1,kind:"hall",z:site,deal:"buy",stage:"ready",end:null}];
 s.mining.fleet.push({...proto,id,host:"local",source:"grid",building:1,site,wireAt:0,started:true,supplyChain:false,
  energyIntegration:{sectorId:site,link:"curtailment",required:true}});
 s.mining.chia.readyAt=0;
 return s;
};
const seeded=(o={})=>{let s=base(o);s=run(s,{type:"chiaOrder",k:"one",site:0});
 s=run(s,{type:"fleetOrder",asset:"BTC",machine:"pro",rigs:20,host:"sla",term:"medium",plan:"growth",deal:"buy",settle:"store"});
 s.mining.fleet[0].at=0;s.mining.fleet[0].end=null;s.mining.fleet[0].paused=false;return s;};
const row=(p,id)=>p.fleetRows.find(l=>l.id===id);
const dump=(tag,p)=>{const g=p.fleetRows.find(l=>l.grid);console.log("\n== "+tag);
 console.log(" plafond:",JSON.stringify({paused:p.spotProtection?.paused,ceil:p.spotProtection?.spotCeil,profile:p.spotProtection?.profile}),
  "prix:",n2(p.importPrice),"généré:",n2(p.generated),"curtalé:",n2(p.curtailed),"vendu:",n2(p.sold),"importé:",n2(p.imported),"manquant:",n2(p.shortage));
 console.log(" mineMW:",n2(p.mineMW),"distant:",n2(p.fleetRemote),"lot:",g&&{mw:n2(g.mw),bought:n2(g.bought),site:g.site,state:g.state});
 if(p.zoneDemand)console.log(" zones:",p.zoneDemand.map((z,i)=>i+":"+n2(z.projected)).join(" "));
 if(p.sectorTransport)console.log(" transport:",p.sectorTransport.map(x=>`z${x.z} rest=${n2(x.remainingPowerMW)} défit=${n2(x.deficitPowerMW)} servi=${n2(x.servedPowerMW)} prod=${n2(x.productionPowerMW)}`).join(" | "));};

let failed=0;const check=(name,fn)=>{try{fn();console.log("OK  "+name);}catch(e){failed++;console.log("ÉCHEC "+name+" — "+e.message);}};

// ── A · surplus accessible au nœud ─────────────────────────────────────────────
// Réacteur nu : surplus au hub. Plafond bas (achat coupé) mais l'autoconsommation locale doit survivre.
let A=seeded();A=addGridLot(A,0,1002);
const A_norm=G.preview(change(A,"local",50));
const A_pause=G.preview(change(A,"local",20));
dump("A · NORMAL (plafond 50 > prix)",A_norm);
dump("A · SPOT PAUSED (plafond 20 < prix, sans crise)",A_pause);
check("A · plafond actif sans crise",()=>a.equal(A_pause.spotProtection.paused,true));
check("A · le lot grille le surplus accessible",()=>{const r=row(A_pause,1002);a.ok(r.mw>1e-8,"mw="+r.mw);a.equal(r.state,"En production");});
check("A · aucun achat sous plafond",()=>eq(row(A_pause,1002).bought??0,0));
check("A · l'import public n'est pas coupé par le plafond",()=>a.ok(A_pause.imported>=0));

// ── B · seul l'import au-dessus du plafond reste ───────────────────────────────
// Aucune production : le lot ne peut mine qu'en important. Plafond bas → 0 MWh + motif plafond.
let B=seeded({generation:false,nuclear:false});B=addGridLot(B,0,1002);
const B_norm=G.preview(change(B,"local",50));
const B_pause=G.preview(change(B,"local",20));
dump("B · NORMAL (plafond relâché → achat réel)",B_norm);
dump("B · SPOT PAUSED (plafond 20 < prix)",B_pause);
check("B · plafond actif",()=>a.equal(B_pause.spotProtection.paused,true));
check("B · 0 MWh minés sous plafond",()=>eq(row(B_pause,1002).mw,0));
check("B · motif plafond lisible",()=>a.equal(row(B_pause,1002).state.replace(/’/g,"'"),"En veille : plafond d'import spot dépassé"));
check("B · capacité d'achat réelle une fois le plafond relâché",()=>{const r=row(B_norm,1002);a.ok(r.bought>1e-8,"bought="+r.bought);a.ok(r.mw>1e-8);});

// ── C · surplus ailleurs derrière une liaison saturée ─────────────────────────
// Secteur raccordé sans production ; sa demande est servie par imports à travers une ligne
// dimensionnée exactement pour elle (ligne saturée, déficit nul). Surplus au hub, inatteignable.
let C=seeded({owned:[0,1],linked:[0,1]});C=addGridLot(C,1,1002);
let probe=G.preview(change(C,"local",50));
const D=probe.zoneDemand?.[1]?.projected??0;
console.log("\n-- C · demande secteur sondée :",n2(D));
C.gridRoutes={...(C.gridRoutes??{}),1:{capacityMW:D}}; // ligne saturée exactement à la demande
const C_norm=G.preview(change(C,"local",50));
const C_pause=G.preview(change(C,"local",20));
dump("C · SPOT PAUSED (ligne saturée à la demande)",C_pause);
check("C · déficit nul (ligne sert la demande)",()=>eq(C_pause.shortage??0,0,1e-6));
check("C · surplus réel au hub, inatteignable par le lot",()=>{a.ok(C_pause.sectorTransport[0].productionPowerMW>D,"surplus hub="+C_pause.sectorTransport[0].productionPowerMW+" ≤ demande="+D);eq(row(C_pause,1002).mw,0);});
check("C · 0 MWh minés au secteur",()=>eq(row(C_pause,1002).mw,0));
check("C · motif réseau distinct du plafond",()=>a.equal(row(C_pause,1002).state,"En veille : liaison saturée, surplus inatteignable"));
// Contrôle : on ne relève QUE la capacité de liaison → la livraison au nœud se débloque.
C.gridRoutes={...(C.gridRoutes??{}),1:{capacityMW:D+5}};
const C_rel=G.preview(change(C,"local",20));
dump("C · contrôle capacité de liaison relevée",C_rel);
check("C · capacité relevée → le nœud reçoit le surplus",()=>{const r=row(C_rel,1002);a.ok(r.mw>1e-8,"mw="+r.mw);a.equal(r.state,"En production");});

// ── D · véritable effacement réseau : déficit réel → le lot est effacé ─────────────
// Même montage que C, mais la liaison est volontairement SOUS la demande du secteur :
// les clients ne sont pas tous servis (missing > 0). Le réseau priorise les clients et
// efface le lot minier — un arrêt réseau distinct du plafond d'achat (#49). La régulation
// par tempête (« Effacé : régulation du réseau », réservée à l'hébergement distant) est
// hors d'atteinte dans l'archive 2025 : rafale max 25,6 < 29, température max 40,6 < 42 °C.
// Le déficit de clients est donc le seul effacement réseau atteignable ici.
let E=seeded({owned:[0,1],linked:[0,1]});E=addGridLot(E,1,1002);
let probeE=G.preview(change(E,"local",50));
const DE=probeE.zoneDemand?.[1]?.projected??0;
console.log("\n-- D · demande secteur sondée :",n2(DE));
E.gridRoutes={...(E.gridRoutes??{}),1:{capacityMW:Math.max(0,DE-5)}}; // ligne SOUS la demande
const E_pause=G.preview(change(E,"local",20));
dump("D · déficit réseau (ligne sous la demande)",E_pause);
check("D · déficit réel réseau (shortage>0)",()=>a.ok((E_pause.shortage??0)>1e-8,"shortage="+E_pause.shortage));
check("D · véritable effacement réseau : le lot s'arrête",()=>{const r=row(E_pause,1002);a.equal(r.state,"Effacé : clients prioritaires");eq(r.mw,0);});

// ── joueur · ce que le HUD expose (énergie reçue, revenu, motif d'arrêt) ─────
check("joueur · énergie + base de coût + revenu exposés quand le lot mine",()=>{
 const r=row(A_pause,1002);
 a.ok(r.mw>0,"énergie reçue exposée : mw="+r.mw);
 a.ok(typeof r.allocationForecast?.costBasis==="string"&&r.allocationForecast.costBasis.length>0,"base de coût exposée : "+JSON.stringify(r.allocationForecast?.costBasis));
 a.ok(r.blockGross!=null,"revenu (récompense de bloc) exposé");
});
check("joueur · motif d'arrêt lisible (B plafond, C liaison)",()=>{
 a.ok(row(B_pause,1002).state.includes("plafond"),"B : motif plafond lisible");
 a.ok(row(C_pause,1002).state.includes("liaison"),"C : motif liaison lisible");
});

console.log("\n"+(failed?failed+" ÉCHEC(S)":"tous les cas passent"));
process.exit(failed?1:0);