import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import vm from "node:vm";

const worker=(await import(process.env.VOLT_WORKER?pathToFileURL(process.env.VOLT_WORKER):new URL("../dist/server/index.js",import.meta.url))).default;
const asset=await worker.fetch(new Request("https://atlas.test/assets/client.js"),{});
assert.equal(asset.status,200);
const bundle=await asset.text();

const handlers={};
let selection=null, pins=[], openedPause=0;
const dialog={open:false,addEventListener(){},querySelector(){return null;}};
const stub={addEventListener(){}};
const stage={id:"euro-stage",contains:node=>pins.includes(node),querySelector:s=>s==="#euro-selection"?selection:null,querySelectorAll:s=>s==="#euro-pins button"?pins:[],
 getBoundingClientRect:()=>({left:0,top:0,right:500,bottom:400}),focus(){document.activeElement=this;},closest:s=>s==="#euro-stage"?stage:null};
const document={
 documentElement:{dataset:{}},
 querySelectorAll(){return [];},
 querySelector:sel=>sel==="dialog[open]"&&dialog.open?dialog:sel==="#euro-selection"?selection:null,
 addEventListener(name,fn){(handlers[name]??=[]).push(fn);}, activeElement:null,
 getElementById(id){return id==="euro-stage"?stage:id==="euro-selection"?selection:id==="modal"?dialog:id==="vd-roadmap"?null:stub;},
};
const button=(dataset,{inFiche=false,onMap=true,left=10,hidden=false,group=false}={})=>({
 dataset,isConnected:true,
 classList:{contains:c=>group&&c==="eu-owner-count"},
 closest(selector){
  if(selector==="[data-a]")return this;
  if(selector==="#euro-stage")return onMap?stage:null;
  if(selector==="#euro-selection")return inFiche?selection:null;
  if(selector==="[hidden],[inert]")return hidden?this:null;
  return null;
 },
 getClientRects(){return hidden?[]:[this.getBoundingClientRect()];},
 getBoundingClientRect(){return {left,top:15,right:left+25,bottom:40};},
 focus(opts){assert.equal(opts?.preventScroll,true);document.activeElement=this;},
});
const ctx=vm.createContext({
 document,window:{addEventListener(){}},getComputedStyle:()=>({visibility:"visible"}),
 Intl,URL,Set,setInterval(){},setTimeout(){},clearTimeout(){},testPause(){openedPause++;},
 setFiche(isOpen){
  selection=isOpen?{querySelector:()=>buttonClose}:null;
 },
});
const buttonClose=button({a:"euro-close-selection"},{inFiche:true});
const run=code=>vm.runInContext(code,ctx);
run(bundle.replace("void boot();","").replace("mountSpotifyPanel();",""));
run(`
 active=true;hubScreen="game";tab="map";mapscope="local";zone=0;
 snapshot={game:{hq:"aix"},ui:{zones:[{z:0,geo:[5.44,43.53]}],competitors:[{i:8,z:0,ownership:"base",geo:[5.44,43.53]}]}};
 show=()=>setFiche(euAssetId!==null||euroRivalKey!==null);
 uiShellKeyboard=()=>false;workspaceKeyboard=()=>false;pcHandleKey=()=>false;voltCommandKeyboard=()=>false;
 hubPause=()=>"Pause";modal=()=>testPause();
 euroFocus=()=>{};euroReset=()=>{throw Error("cadrage perdu")};
 euroInit("test-aix","local",[{z:0,geo:[5.44,43.53]}]);
 euroActive={cameraKey:"test-aix"};
 euCamera().x=100;euCamera().y=200;euCamera().w=80;
`);
const camera=()=>run("JSON.stringify(euCamera())");
const dispatchClick=handlers.click.find(fn=>String(fn).includes('type==="euro-close-selection"'));
const click=(target)=>dispatchClick({target});
function escape(target,{repeat=false,alreadyHandled=false}={}){
 const ev={key:"Escape",target,repeat,defaultPrevented:alreadyHandled, preventDefault(){this.defaultPrevented=true;}};
 for(const fn of handlers.keydown)fn(ev);
 return ev.defaultPrevented;
}

const p1=button({a:"eu-asset",id:"4",z:"0"});
pins=[p1];
await click(p1);
assert.ok(selection,"la fiche de l’ouvrage s’ouvre");
assert.equal(document.activeElement,buttonClose,"le clavier entre dans la fiche");
const before=camera();
assert.equal(escape(buttonClose),true,"Échap doit être consommé");
assert.equal(selection,null,"Échap doit fermer la fiche et non ouvrir Pause");
assert.equal(openedPause,0);
assert.equal(document.activeElement,p1,"focus rendu au repère de l’ouvrage");
assert.equal(camera(),before,"cadrage inchangé");

const r1=button({a:"eu-rival",id:"8",z:"0",k:"base"});
pins=[r1];await click(r1);
assert.ok(selection);
r1.isConnected=false;
const r2=button({...r1.dataset}), wrong=button({...r1.dataset,k:"project"});
pins=[wrong,r2];await click(buttonClose);
assert.equal(selection,null);
assert.equal(document.activeElement,r2,"rival rerendu : même type et même repère");
assert.equal(camera(),before);

const far=button({a:"eu-asset",id:"9",z:"0"},{left:600});
pins=[far];await click(far);
dialog.open=true;
assert.equal(escape(buttonClose),false,"la modale garde le comportement natif");
assert.ok(selection,"la fiche reste ouverte sous la modale");
dialog.open=false;
assert.equal(escape(buttonClose,{repeat:true}),true);
assert.ok(selection,"une répétition clavier ne ferme pas la fiche");
assert.equal(escape(buttonClose,{alreadyHandled:true}),true);
assert.ok(selection,"un autre composant peut consommer Échap en premier");
escape(buttonClose);
assert.equal(document.activeElement,stage,"repère hors cadre : focus rendu à la carte");
assert.equal(openedPause,0);
assert.equal(camera(),before);
escape(stage);
assert.equal(openedPause,1,"sans fiche, le raccourci de pause reste disponible");
console.log("PASS : Échap et clic ferment les fiches ; cadrage stable, focus restauré, modale prioritaire.");
