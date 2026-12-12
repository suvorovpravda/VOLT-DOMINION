import assert from "node:assert/strict";
import {runInNewContext} from "node:vm";
import worker from "../dist/server/index.js";

const response=await worker.fetch(new Request("https://qa.invalid/assets/secteur-aix.mjs"),{});
assert.equal(response.status,200);
const original=await response.text(), entry='try{start();}catch(err){try{startFallback();}catch(e){fail(e.message);}}';
assert(original.includes(entry));
const program=original.replace(entry,"").replace(/export function /g,"function ");
const nodes=new Map();
const node=()=>({style:{},dataset:{},textContent:"",hidden:false,disabled:false,replaceChildren(){},append(){},cloneNode:node,
 addEventListener(){},setAttribute(){},removeAttribute(){}});
const document={
 documentElement:{dataset:{aixMode:"campagne"}},hidden:false,
 getElementById(key){if(!nodes.has(key))nodes.set(key,node());return nodes.get(key);},
 createElement:node,querySelectorAll(){return [];},addEventListener(){}
};
const view=runInNewContext(program+"\n;({applyCampaign,setParkStatus,select})",{
 document,ResizeObserver:class{observe(){}},requestAnimationFrame:()=>0,atob,Intl
});
const values={ok:true,version:1,revision:2,tick:15,clock:{day:1,hour:1,minute:15},sites:[
 {id:1,kind:"solar",label:"A",zone:"Aix",lon:5.4,lat:43.5,slot:0,status:"on",mw:1},
 {id:2,kind:"gas",label:"B",zone:"Aix",lon:5.4,lat:43.5,slot:1,status:"on",mw:2}
]};
const stamp=()=>nodes.get("feed-status").textContent;
const detail=()=>nodes.get("summary").textContent, mark=/dernier relevé, actualisation interrompue/;
view.applyCampaign({...values,outside:3,unsupported:2,more:4},Date.UTC(2026,0,1,12));view.select("1");
assert.match(stamp(),/Sauvegarde · J1 01:15/);
assert.match(stamp(),/Lecture réussie le/);
assert.match(stamp(),/3 hors champ.*2 sans modèle 3D.*4 masqués par le plafond/);
assert.doesNotMatch(detail(),mark);
view.setParkStatus("Coupure",{stale:true});
assert.match(detail(),mark);
assert.match(stamp(),/Coupure.*Dernière lecture réussie le/);
view.select("2");
assert.match(detail(),mark);
view.applyCampaign({...values,tick:14});
assert.match(detail(),mark);
assert.throws(()=>view.applyCampaign({...values,tick:16,sites:[{}]}),/Ouvrage incompatible/);
assert.match(detail(),mark);
view.applyCampaign(values); // A valid response can have the same revision/tick while paused.
assert.doesNotMatch(detail(),mark);
view.select("1");
assert.doesNotMatch(detail(),mark);
view.setParkStatus("Coupure",{stale:true});
view.setParkStatus("Session à rouvrir",{clear:true});
assert.doesNotMatch(stamp(),/lecture réussie/);
assert.doesNotMatch(detail(),/MW/);
assert.doesNotMatch(detail(),mark);
console.log("PASS : état périmé sur plusieurs fiches, relevé ancien/incorrect refusé, reconnexion à horloge figée, session perdue.");
