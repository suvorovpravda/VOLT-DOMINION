const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function element(){
 const h={},attrs={};
 return {attrs,h,value:"",focused:false,isConnected:true,addEventListener(type,f){h[type]=f;},setAttribute(k,v){attrs[k]=v;},getAttribute(k){return attrs[k];},removeAttribute(k){delete attrs[k];},focus(){this.focused=true;},scrollIntoView(){this.scrolled=true;}};
}
const input=element(),status=element(),output=element(),close=element(),dialog=element(),origin=element(),events={},jumps=[];
let elements=[];
Object.defineProperty(output,"innerHTML",{get(){return this.markup;},set(markup){this.markup=markup;elements=Array.from(markup.matchAll(/id=workspace-spotlight-opt-(\d+)/g),(_,i)=>({...element(),id:"workspace-spotlight-opt-"+i}));}});
output.querySelectorAll=()=>elements;
dialog.open=false;dialog.querySelector=k=>({
 "#workspace-spotlight-query":input,"#workspace-spotlight-list":output,"#workspace-spotlight-status":status,"[data-workspace-spotlight-close]":close,".workspace-spotlight":input
}[k]);
dialog.close=()=>{dialog.open=false;dialog.h.close?.();};
const index=[
 {kind:"lot",id:5,label:"Lot 5 · Sélène",detail:"Aix · 0,00 MW",view:"mining",part:"room"},
 {kind:"lot",id:50,label:"Lot 50 · Forge",detail:"Aix · 10 MW · chantier 5",view:"mining",part:"room"},
 {kind:"sector",id:0,label:"Siège d’Aix",detail:"Pays d’Aix · 42 MW",view:"map",part:"local"},
 {kind:"site",id:"<opaque>",label:"Fixture <script>",detail:"Donnée <img>",view:"map"},
 {kind:"sector",id:90,label:"Masqué",view:"unknown"}
];
const known={overview:"Accueil",map:"Atlas",ops:"Conduite",mining:"Minage",market:"Banque"};
const context={active:true,views:known,snapshot:{game:{hq:"aix",commandBar:{index}}},document:{activeElement:origin,addEventListener(type,fn){events[type]=fn;}},$:()=>dialog,
 modal(mark){assert.match(mark,/role=combobox/);assert.match(mark,/role=listbox/);dialog.open=true;},
 workspaceGoto(...data){jumps.push(data);}};
const f=vm.runInNewContext(fs.readFileSync("web/atlas/workspace-spotlight.js","utf8")+"\n({open:workspaceSpotlightOpen,find:workspaceSpotlightFind})",context);
const matches=q=>Array.from(f.find(q,index,known));
assert.equal(matches("selene")[0].id,5);
assert.equal(matches("0 mw").length,1);
assert.equal(matches("0mw")[0].id,5);
assert.equal(matches("lot 5").length,1);
assert.equal(matches("siège aix")[0].id,0);
assert.equal(matches("masque").length,0);
assert.match(matches("crédit")[0].label,/Banque/);
function event(key,other={}){return {key,preventDefault(){this.defaultPrevented=true;},...other};}
const launch=event("k",{ctrlKey:true});events.keydown(launch);assert.equal(launch.defaultPrevented,true);
assert.equal(input.focused,true);assert.equal(dialog.attrs["aria-labelledby"],"workspace-spotlight-title");
input.value="aix";input.h.input();assert.ok(elements.length>=3);
const start=input.attrs["aria-activedescendant"];
input.h.keydown(event("ArrowDown"));assert.notEqual(input.attrs["aria-activedescendant"],start);assert.equal(elements[1].scrolled,true);
input.h.keydown(event("ArrowUp"));assert.equal(input.attrs["aria-activedescendant"],start);
input.value="lot 5";input.h.input();input.h.keydown(event("Enter"));
assert.deepEqual(jumps[0],["mining","room","lot",5]);
assert.equal(dialog.open,false);
assert.equal(f.open(),true);
input.value="fixture";input.h.input();
assert.match(output.innerHTML,/&lt;script&gt;/);assert.doesNotMatch(output.innerHTML,/<img>/);
input.h.keydown(event("Escape"));assert.equal(origin.focused,true);
dialog.open=true;assert.equal(f.open(),false);
console.log("PASS : accents, identifiants exacts, 0 MW, raccourci, clavier, résultat sécurisé et restauration du focus.");
