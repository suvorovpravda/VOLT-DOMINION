// One project room. Positions never affect another project's assets or create machines.
const MINE_FLOOR_CELLS=[{id:1,label:"Arrivée électrique",kind:"power"},{id:2,label:"R01",kind:"rack"},{id:3,label:"R02",kind:"rack"},{id:4,label:"R03",kind:"rack"},
 {id:5,label:"R04",kind:"rack"},{id:6,label:"Allée centrale",kind:"aisle"},{id:7,label:"R05",kind:"rack"},{id:8,label:"R06",kind:"rack"},
 {id:9,label:"R07",kind:"rack"},{id:10,label:"R08",kind:"rack"},{id:11,label:"R09",kind:"rack"},{id:12,label:"Refroidissement",kind:"cooling"}];
function mineFloorView(s,lot){
 if(!lot||lot.host!=="local")return null;
 const count=lot.rigs??MINE_BOOK.machines[lot.machine]?.n??0;
 const groups=Math.min(6,Math.ceil(count/24)), slots=MINE_FLOOR_CELLS.filter(c=>c.kind==="rack").map(c=>c.id);
 const b=s.mining.buildings.find(x=>x.id===lot.building);
 const reason=lot.end!=null&&lot.end<=s.t?"Ce contrat est terminé.":lot.at>s.t?"Attends la livraison du matériel.":
  !b||b.stage!=="ready"||b.end!=null&&b.end<=s.t?"Le hangar n’est pas exploitable.":
  lot.resizeUntil>s.t?"Un redimensionnement est en cours.":lot.wireAt==null?"Raccorde le lot avant de le déplacer.":
  lot.wireAt>s.t?"Attends la fin des essais électriques.":null;
 const picked=new Set(), units=Array.from({length:groups},(_,i)=>{
  const id=i+1,cell=lot.floorPositions?.[id];
  if(slots.includes(cell)&&!picked.has(cell)){picked.add(cell);return {id,count:Math.floor(count/groups)+(i<count%groups?1:0),cell};}
  return {id,count:Math.floor(count/groups)+(i<count%groups?1:0),cell:null};
 });
 for(const x of units)if(x.cell==null){x.cell=slots.find(y=>!picked.has(y));picked.add(x.cell);}
 return {units,cells:MINE_FLOOR_CELLS,ready:!reason,reason};
}
function mineFloorMove(s,a){
 const lot=s.mining.fleet.find(x=>x.id===a.id), info=mineFloorView(s,lot);
 const fail=message=>({ok:false,message});
 if(!info||!info.ready)return fail(info?.reason??"Seuls les sites exploités en propre peuvent déplacer le matériel.");
 const source=info.units.find(x=>x.id===a.group);
 if(!source||source.cell!==a.from||!info.cells.some(x=>x.id===a.cell&&x.kind==="rack")||info.units.some(x=>x.cell===a.cell))return fail("L’implantation a changé ou l’emplacement est occupé. Réouvre le plan.");
 lot.floorPositions=Object.fromEntries(info.units.map(x=>[x.id,x.id===a.group?a.cell:x.cell]));
 lot.paused=true;lot.wireAt=s.t+6;
 const message="Groupe déplacé · "+source.count+" machines. Lot consigné pour 30 min simulées ; redémarrage manuel après les essais.";
 mineFleetJournal(s,lot,message);return {ok:true,message};
}
