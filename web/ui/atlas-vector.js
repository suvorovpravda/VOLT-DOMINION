// Projection-only adapter. No quote, permissions or economic computations.
const atlasGeo=(xy)=>Array.isArray(xy)&&xy.length===2&&xy.every(Number.isFinite)&&Math.abs(xy[0])<=180&&Math.abs(xy[1])<=85;
const atlasVectorEmpty=()=>({type:"FeatureCollection",features:[]});
function atlasVectorData(u,scope,hq){
 const out=atlasVectorEmpty(), add=(id,type,coordinates,properties)=>out.features.push({type:"Feature",id,geometry:{type,coordinates},properties});
 const hubs=(u.hubs??[]).filter(h=>atlasGeo(h.geo)&&(scope!=="france"||h.country==="France"));
 const own=scope!=="france"||hubs.some(h=>h.id===hq);
 const zones=new Map((own?u.zones??[]:[]).filter(s=>atlasGeo(s.geo)).map(s=>[s.z,s]));
 for(const z of scope==="local"?zones.values():[]){add("sector:"+z.z,"Point",z.geo,{kind:"sector",z:z.z,name:z.name,owned:z.owned===true,linked:z.linked===true,status:z.status??""});}
 for(const h of scope==="local"?[]:hubs){add("hub:"+h.id,"Point",h.geo,{kind:"hub",hub:h.id,name:h.name,home:h.id===hq});}
 for(const a of u.mapAssets??[]){
  const z=zones.get(a.z);if(!z)continue;
  const chia=a.kind==="chia"||a.k==="chia", kind=chia?"chia":"asset";
  add("asset:"+String(chia?"chia":a.k)+":"+a.z+":"+a.id,"Point",z.geo,{kind,id:a.id,z:a.z,name:a.title??"",state:a.ready??"",...(Number.isFinite(a.loadMW)?{loadMW:a.loadMW}:{})});
 }
 for(const route of u.routes??[]){
  if(!zones.has(route.z)||!route.legs?.length)continue;
  const shape=[route.legs[0].from,...route.legs.map(r=>r.to)].map(p=>[p?.lon,p?.lat]);
  if(!shape.every(atlasGeo))continue;
  add("link:"+route.z,"LineString",shape,{kind:"link",z:route.z,linked:route.linked===true});
 }
 return out;
}
let atlasVectorLibrary,atlasVectorLive=null,atlasVectorWanted=false,atlasVectorLand=null,atlasVectorJob=0,atlasVectorFailure="";
function atlasVectorBasemap(){
 if(atlasVectorLand)return atlasVectorLand;
 const data=atlasVectorEmpty();
 for(const [id,path] of EURO_DATA.countries){
  for(const ring of path.match(/M[^M]+/g)??[]){
   const coords=Array.from(ring.matchAll(/([ML])(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g),m=>euUnproject([Number(m[2]),Number(m[3])]));
   if(coords.length<3||!coords.every(atlasGeo))continue;
   if(/Z$/i.test(ring))coords.push(coords[0]);
   data.features.push({type:"Feature",geometry:{type:"LineString",coordinates:coords},properties:{country:id}});
  }
 }
 return atlasVectorLand=data;
}
function atlasVectorLoad(){
 if(atlasVectorLibrary)return atlasVectorLibrary;
 const v=encodeURIComponent(voltLoadedBuild()??"local");
 atlasVectorLibrary=new Promise((resolve,reject)=>{
  const css=document.createElement("link");css.rel="stylesheet";css.href="/assets/maplibre.css?v="+v;document.head.append(css);
  const script=document.createElement("script");script.src="/assets/maplibre.js?v="+v;
  script.onload=()=>{if(!window.maplibregl)return reject(Error("MapLibre indisponible"));window.maplibregl.setWorkerUrl("/assets/maplibre-worker.js?v="+v);resolve(window.maplibregl);};
  script.onerror=()=>reject(Error("Ressource locale indisponible"));
  document.head.append(script);
 }).catch(e=>{atlasVectorLibrary=null;throw e;});
 return atlasVectorLibrary;
}
function atlasVectorStop(){
 ++atlasVectorJob;
 const old=atlasVectorLive;atlasVectorLive=null;
 if(!old)return;
 old.observer?.disconnect();
 old.map.remove();
 old.host.hidden=true;
}
function atlasVectorStatus(view,message){
 const out=view?.querySelector(".vd-atlas-vector-status");
 if(out&&out.textContent!==message)out.textContent=message;
}
function atlasVectorFallback(m,reason){
 if(m&&m!==atlasVectorLive)return;
 atlasVectorStop();atlasVectorWanted=false;atlasVectorFailure=reason;
 if(typeof snapshot!=="undefined"&&snapshot?.view==="map")show(snapshot,true);
}
function atlasVectorSelect(feature){
 const p=feature?.properties??{};
 const action=(sel)=>document.querySelector(sel)?.click();
 if(p.kind==="hub"&&/^[a-z-]+$/i.test(p.hub))action('.eum-sitebar [data-a="eu-pick"][data-k="'+p.hub+'"]');
 else if(p.kind==="chia"&&Number.isSafeInteger(p.z)){
  if(mapscope==="local")action('.eum-sitebar [data-a="eu-pick"][data-z="'+p.z+'"]');
  else if(typeof workspaceGoto==="function")workspaceGoto("mining","chia");
 }else if(Number.isSafeInteger(p.z)){
  if(mapscope==="local"){
   action('.eum-sitebar [data-a="eu-pick"][data-z="'+p.z+'"]');
   if(p.kind==="asset"&&Number.isSafeInteger(p.id)){
    zone=p.z;euAssetId=p.id;euroRivalKey=null;
    show(snapshot,true);focusEuroSelection();
   }
  }else if(typeof workspaceGoto==="function"){
   zone=p.z;workspaceGoto("map","local");
  }
 }
}
function atlasVectorFit(state){
 const {map,ml,scope,data}=state;
 const anchor=data.features.filter(f=>["hub","sector"].includes(f.properties.kind)).map(f=>f.geometry.coordinates);
 if(scope==="france")map.fitBounds([[-6.7,41.1],[9.5,51.7]],{padding:38,duration:0});
 else if(anchor.length>1){
  const bounds=anchor.reduce((b,pt)=>b.extend(pt),new ml.LngLatBounds(anchor[0],anchor[0]));
  map.fitBounds(bounds,{padding:55,maxZoom:scope==="local"?11:5,duration:0});
 }else if(anchor.length===1)map.jumpTo({center:anchor[0],zoom:8});
}
function atlasVectorRender(panel,x){
 const view=panel?.querySelector(".eum"),stage=view?.querySelector("#euro-stage");
 if(!view||x.view!=="map"||!uiVisibleShell()){atlasVectorStop();return;}
 let deck=view.querySelector(":scope > .vd-atlas-vector-deck");
 if(!deck){
  deck=document.createElement("section");deck.className="vd-atlas-vector-deck";
  deck.innerHTML='<div class=vd-atlas-vector-bar><div class=group role=group aria-label="Rendu de la carte"><button type=button class="btn ghost" data-atlas-render="compat">Carte historique / IGN</button><button type=button class="btn ghost" data-atlas-render="vector">Carte vectorielle</button></div><p class="meta vd-atlas-vector-status" role=status></p></div><div class=vd-atlas-vector-canvas hidden aria-label="Carte vectorielle des secteurs et installations"></div>';
  view.insertBefore(deck,stage??view.querySelector(".eum-vector-details"));
  deck.addEventListener("click",ev=>{
   const b=ev.target.closest?.("[data-atlas-render]");if(!b)return;
   atlasVectorWanted=b.dataset.atlasRender==="vector";atlasVectorFailure="";
   show(snapshot,true);
  });
 }
 for(const b of deck.querySelectorAll("[data-atlas-render]"))b.setAttribute("aria-pressed",String((b.dataset.atlasRender==="vector")===atlasVectorWanted));
 const host=deck.querySelector(".vd-atlas-vector-canvas");
 if(!atlasVectorWanted){
  atlasVectorStop();host.removeAttribute("data-vd-vector-active");host.hidden=true;
  atlasVectorStatus(deck,atlasVectorFailure||"Carte historique : fonds IGN et relief, mesures et calques détaillés.");
  return;
 }
 if(atlasVectorLive?.host!==host&&atlasVectorLive)atlasVectorStop();
 const data=atlasVectorData(x.ui,mapscope,x.game.hq), signature=JSON.stringify(data);
 if(atlasVectorLive){
  const state=atlasVectorLive,scopeChanged=state.scope!==mapscope;state.data=data;state.scope=mapscope;
  if(state.signature!==signature&&state.map.getSource("volt-positions")){
   state.map.getSource("volt-positions").setData(data);state.signature=signature;
  }
  if(scopeChanged&&state.ready)atlasVectorFit(state);
  return;
 }
 const job=++atlasVectorJob;
 atlasVectorStatus(deck,"Chargement de la carte vectorielle…");
 atlasVectorLoad().then(ml=>{
  if(job!==atlasVectorJob||!host.isConnected||!atlasVectorWanted)return;
  const probe=document.createElement("canvas");
  const gl=probe.getContext("webgl2",{failIfMajorPerformanceCaveat:false});
  if(!gl){atlasVectorFallback(null,"WebGL indisponible : carte historique active.");return;}
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  host.hidden=false;
  const state={host,map:null,observer:null,ml,scope:mapscope,data,signature:"",ready:false};
  const map=new ml.Map({container:host,style:{version:8,sources:{},layers:[{id:"mer",type:"background",paint:{"background-color":"#0b2439"}}]},center:[5.4,44],zoom:mapscope==="local"?9:mapscope==="france"?4.7:3.4,attributionControl:false,renderWorldCopies:false,maxZoom:15,fadeDuration:0,pitchWithRotate:false,dragRotate:false,rollEnabled:false});
  state.map=map;atlasVectorLive=state;
  const fail=()=>atlasVectorFallback(state,"Carte vectorielle indisponible : carte historique active.");
  map.on("error",fail);map.on("webglcontextlost",fail);
  map.on("load",()=>{
   if(state!==atlasVectorLive)return;
   try{
    map.addSource("volt-boundaries",{type:"geojson",data:atlasVectorBasemap()});
    map.addLayer({id:"volt-boundaries",type:"line",source:"volt-boundaries",paint:{"line-color":"#52748d","line-width":["interpolate",["linear"],["zoom"],3,0.85,10,2]}});
    map.addSource("volt-positions",{type:"geojson",data:state.data});
    map.addLayer({id:"volt-links",type:"line",source:"volt-positions",filter:["==",["get","kind"],"link"],paint:{"line-color":["case",["get","linked"],"#50ccbc","#edd096"],"line-width":2}});
    map.addLayer({id:"volt-sites",type:"circle",source:"volt-positions",filter:["match",["get","kind"],["sector","hub"],true,false],paint:{"circle-color":["case",["any",["==",["get","linked"],true],["==",["get","home"],true]],"#83e9cf","#bcdbff"],"circle-radius":7,"circle-stroke-color":"#081724","circle-stroke-width":2}});
    map.addLayer({id:"volt-assets",type:"circle",source:"volt-positions",filter:["==",["get","kind"],"asset"],paint:{"circle-color":"#a8baf7","circle-radius":5,"circle-stroke-width":1,"circle-stroke-color":"#152444","circle-translate":[10,12]}});
    map.addLayer({id:"volt-chia",type:"circle",source:"volt-positions",filter:["==",["get","kind"],"chia"],paint:{"circle-color":"#a6e467","circle-radius":6,"circle-stroke-width":2,"circle-stroke-color":"#19382a","circle-translate":[-10,12]}});
    for(const layer of ["volt-sites","volt-assets","volt-chia"])map.on("click",layer,ev=>atlasVectorSelect(ev.features?.[0]));
    atlasVectorFit(state);state.ready=true;
    map.addControl(new ml.NavigationControl({showCompass:false}),"top-right");
    map.addControl(new ml.ScaleControl({unit:"metric"}),"bottom-left");
    state.observer=new ResizeObserver(()=>{if(state===atlasVectorLive)map.resize();});state.observer.observe(host);
    state.signature=JSON.stringify(state.data);
    host.setAttribute("data-vd-vector-active","");
    atlasVectorStatus(deck,"Carte vectorielle · Natural Earth · points et liaisons de campagne. Vert clair : Chia. Positions par secteur, non cadastrales.");
    map.resize();
   }catch{fail();}
  });
 }).catch(()=>{if(job===atlasVectorJob)atlasVectorFallback(null,"Carte vectorielle indisponible : carte historique active.");});
}
