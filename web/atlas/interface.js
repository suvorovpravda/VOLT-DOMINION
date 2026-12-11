"use strict";
const A=ATLAS_CORE;
const cameras={frame:[...A.frame],layer:"network",drag:null};
const pinCoords=A.points;
const min=(x,l,h)=>Math.min(h,Math.max(l,x));
const layerNames={network:"Réseau",weather:"Météo",terrain:"Relief"};
const symbols={
 map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',ops:'<path d="M12 3 2 21h20L12 3Zm0 6v5m0 3v1"/>',plant:'<path d="M3 21V10l6 4V9l6 4 1-10h4l1 18H3Zm4-4h1m3 0h1m4 0h1"/>',market:'<path d="M3 4v16h18M6 15l5-5 4 3 5-7m-4 0h4v4"/>',archive:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',mining:'<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zm0-7v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',rivals:'<path d="M3 21v-5h6v5m0 0v-9h6v9m0 0V7h6v14H3m6-17v2m-1-1h2"/>',log:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',sources:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
 cash:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 9h18m-6 5h3"/>',energy:'<path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"/>',demand:'<path d="M3 13h4l3-7 4 13 3-6h4"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',cross:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>'
};
function icon(n,extra=""){return `<svg class="ico ${extra}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[n]??symbols.energy}</svg>`;}
function atlasBox(){return cameras.frame;}
function projectPct(p){const [vx,vy,vw,vh]=atlasBox();return [(p[0]-vx)/vw*100,(p[1]-vy)/vh*100];}
function clampAtlas(v){
 let [x,y,w,h]=v;const ratio=A.frame[2]/w;const extend=ratio<1?70:20;
 x=min(x,-extend,Math.max(-extend,A.w-w+extend));y=min(y,-extend,Math.max(-extend,A.h-h+extend));return [x,y,w,h];
}
function updateCamera(){
 const el=document.getElementById("atlas-svg");if(!el)return;
 const box=atlasBox();el.setAttribute("viewBox",box.map(x=>x.toFixed(2)).join(" "));
 document.querySelectorAll("[data-atlas-pin]").forEach(pin=>{
  const [x,y]=projectPct(pinCoords[Number(pin.dataset.atlasPin)]);
  pin.style.left=x+"%";pin.style.top=y+"%";pin.hidden=x<0||x>100||y<0||y>100;
 });
 const panel=document.getElementById("atlas-map");panel.dataset.zoom=box[2]<A.frame[2]*.76?"close":"regional";
 const sc=document.getElementById("scale-text");if(sc){const width=panel.getBoundingClientRect().width, km=box[2]*Math.cos(.7633)*40075/(256*2**A.zoom), px=width/km;const mark=[1,2,5,10,20,50,100].find(i=>i*px>=40)??100;sc.textContent=mark+" km";sc.parentElement.style.width=Math.min(90,mark*px)+"px";}
}
function zoomAtlas(factor,rx=.5,ry=.5){
 const [x,y,w,h]=atlasBox(),newW=min(w*factor,A.frame[2]/4.8,A.frame[2]*1.14),newH=h*(newW/w);
 cameras.frame=clampAtlas([x+(w-newW)*rx,y+(h-newH)*ry,newW,newH]);updateCamera();
}
function focusAtlas(z,zoom=false){
 const [px,py]=pinCoords[z], [, ,w,h]=atlasBox(), nw=zoom?Math.min(w,A.frame[2]*.57):w, nh=h*nw/w;
 cameras.frame=clampAtlas([px-nw*.50,py-nh*.53,nw,nh]);updateCamera();
}
function atlasKey(ev){
 if(ev.target?.id!=="atlas-map")return false;
 const [x,y,w,h]=atlasBox(), off={ArrowLeft:[-w*.08,0],ArrowRight:[w*.08,0],ArrowUp:[0,-h*.08],ArrowDown:[0,h*.08]}[ev.key];
 if(off){ev.preventDefault();cameras.frame=clampAtlas([x+off[0],y+off[1],w,h]);updateCamera();return true;}
 if(ev.key==="+"||ev.key==="="||ev.key==="-"){ev.preventDefault();zoomAtlas(ev.key==="-"?1.22:.82);return true;}
 if(ev.key==="Home"){ev.preventDefault();cameras.frame=[...A.frame];updateCamera();return true;}
 return false;
}
document.addEventListener("wheel",ev=>{
 const el=ev.target.closest?.("#atlas-map");if(!el||ev.target.closest(".atlas-controls,.atlas-footer"))return;
 ev.preventDefault();const r=el.getBoundingClientRect();zoomAtlas(Math.exp(Math.max(-125,Math.min(125,ev.deltaY))*.0027),(ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height);
},{passive:false});
document.addEventListener("pointerdown",ev=>{
 const el=ev.target.closest?.("#atlas-map");if(!el||ev.button!==0||ev.target.closest("button,a"))return;
 const r=el.getBoundingClientRect();cameras.drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,at:[...atlasBox()],width:r.width,height:r.height};el.setPointerCapture(ev.pointerId);el.classList.add("dragging");
});
document.addEventListener("pointermove",ev=>{
 const d=cameras.drag;if(!d||d.id!==ev.pointerId)return;const [x,y,w,h]=d.at;
 cameras.frame=clampAtlas([x-(ev.clientX-d.x)*w/d.width,y-(ev.clientY-d.y)*h/d.height,w,h]);updateCamera();
});
function finishDrag(ev){if(cameras.drag?.id!==ev.pointerId)return;cameras.drag=null;document.getElementById("atlas-map")?.classList.remove("dragging");}
document.addEventListener("pointerup",finishDrag);document.addEventListener("pointercancel",finishDrag);
document.addEventListener("keydown",atlasKey);
window.addEventListener("resize",updateCamera);
function atlasTerrain(zs,rivals=[],locks=[]){
 const p=pinCoords;
 const links=[[2,0],[1,0],[0,3]].map(([a,b])=>{const[x,y]=p[a],[ex,ey]=p[b];const path=`M${x} ${y} Q${(x+ex)/2+((a===2)?18:-10)} ${(y+ey)/2-28} ${ex} ${ey}`;
 const live=zs[a].linked&&zs[b].linked, lock=locks?.find(l=>l.z===(a||b));return `<path d="${path}" class="route-shadow" vector-effect="non-scaling-stroke"/><path d="${path}" class="${lock?"storage-busy":live?"route-live flow":"route-plan"}" vector-effect="non-scaling-stroke"/>`;}).join("");
 const ai=rivals.map(({z,i,name})=>{const [x,y]=p[z];return `<circle class=ai-marker cx="${x+14+i*4}" cy="${y-15-i*4}" r="5" vector-effect="non-scaling-stroke"><title>${e(name)}</title></circle>`;}).join("");
 const cities=A.cities.map(c=>`<g class="atlas-town rank${c.rank}"><circle cx="${c.p[0]}" cy="${c.p[1]}" r="${c.rank===1?2.3:1.6}"/><text x="${c.p[0]+6}" y="${c.p[1]+3}">${e(c.name)}</text></g>`).join("");
 const weather=zs.map(z=>{const [x,y]=p[z.z], wind=z.weather?.wind??0, hue=wind>13?"wind":(z.weather?.ghi??0)>550?"sun":"mild";return `<circle class="wx-halo ${hue}" cx="${x}" cy="${y}" r="${29+wind*2}" />`;}).join("");
 return `<svg id="atlas-svg" class="terrain" viewBox="${atlasBox().join(" ")}" preserveAspectRatio="none" aria-hidden="true"><rect width="${A.w}" height="${A.h}" fill="#123147"/><image href="/assets/relief.webp" width="${A.w}" height="${A.h}" /><g class="atlas-borders">${(A.borders??[]).map(x=>`<path d="${x}"/>`).join("")}</g><g class="atlas-roads"><path d="${A.roads??""}"/></g><g class="atlas-cities">${cities}</g><text class="atlas-sea" x="${A.sea[0]}" y="${A.sea[1]}" text-anchor="middle">MÉDITERRANÉE</text><text class="atlas-alps" x="${A.relief[0]}" y="${A.relief[1]}">PRÉALPES</text><g class="atlas-weather">${weather}</g><g class="atlas-links">${links}</g><g class=ai-markers>${ai}</g></svg>`;
}
function atlasMarkup(zs,chosen,rivals,locks){
 const layerControls=Object.entries(layerNames).map(([k,n])=>button("atlas-layer",n,`data-k="${k}" aria-pressed="${k===cameras.layer}"`)).join("");
 const pins=zs.map(z=>{const [x,y]=projectPct(pinCoords[z.z]), active=z.z===chosen, value=cameras.layer==="weather"?unit(z.weather?.wind,"m/s"):cameras.layer==="terrain"?(z.linked?"Poste actif":"Secteur"):(z.linked?unit(z.output,"MW"):z.status);return `<button class="atlas-pin ${z.linked?"energized":"locked"} ${active?"selected":""} ${z.z===1?"near":""}" data-atlas-pin="${z.z}" data-a="zone" data-z="${z.z}" aria-pressed="${active}" aria-label="${e(z.name)}, ${e(z.status)}" style="left:${x}%;top:${y}%" ${x<0||x>100||y<0||y>100?"hidden":""}><span class="pin-dot">${icon(z.linked?"energy":"map")}</span><span class="pin-label"><b>${e(z.name)}</b><small>${e(value)}</small></span></button>`;}).join("");
 return `<section id="atlas-map" class="map atlas-surface" tabindex="0" aria-label="Carte interactive. Flèches pour déplacer, plus ou moins pour zoomer, Début pour réinitialiser." data-layer="${cameras.layer}">${atlasTerrain(zs,rivals,locks)}<div class="atlas-controls"><div class="atlas-layers" aria-label="Couches cartographiques">${layerControls}</div><div class="atlas-zoom" aria-label="Navigation de la carte">${button("atlas-zoom","+","data-k=in aria-label='Zoom avant'")}${button("atlas-zoom","−","data-k=out aria-label='Zoom arrière'")}${button("atlas-center",icon("cross"),"aria-label='Centrer sur le site sélectionné'")}${button("atlas-reset","Vue entière","aria-label='Vue entière'")}</div></div>
 <div class="atlas-compass" aria-hidden="true"><b>N</b><svg width=22 height=27 viewBox="0 0 24 30"><path d="M12 2 21 26 12 21 3 26Z" fill="#8be7d2" stroke="#10222b" stroke-width="2"/><path d="M12 4V20L4 25" fill="#35786f"/></svg></div>${pins}<div class="atlas-footer"><span class="atlas-scale"><b id="scale-text">20 km</b></span><span>Relief Mapzen · Géographie IGN / Etalab · Routes Natural Earth</span></div></section>`;
}
