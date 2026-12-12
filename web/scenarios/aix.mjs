const $=k=>document.getElementById(k), canvas=$("scene"), label=$("stage-label"), error=$("failure");
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)), dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), times=(a,k)=>a.map(x=>x*k);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const norm=v=>times(v,1/(Math.hypot(...v)||1)), lerp=(a,b,t)=>add(a,times(sub(b,a),t));
const WIDTH=79.2,LENGTH=101.2,HEIGHT=.008,NX=193,NZ=241;
const TILE_SIZE=128,TILE_KM=1.18;
const initial=[-.9,0,0],eye=norm([18,68,63]),right=norm(cross([0,1,0],eye)),up=cross(eye,right);
const ownPark=document.documentElement.dataset.aixMode==="campagne";
let sites=ownPark?[]:AIX.sites,routes=ownPark?[]:AIX.routes,catalog=[...sites,...routes];
let drawnSignature="",lastRevision=-1,lastTick=-1,lastFeed=false,isStale=false,parkReadAt=null;
let detailEnabled=true;
const palette={steel:[.57,.67,.70,.57],wire:[.80,.83,.78,.58],selected:[.37,.97,.83,1],wide:[.98,.73,.35,1]};
const vSource=`#version 300 es
layout(location=0) in vec3 point; layout(location=1) in vec3 normal; layout(location=2) in vec4 color;
uniform mat4 view;
out vec3 pos,n;out vec4 m;
void main(){pos=point;n=normal;m=color;gl_Position=view*vec4(point,1.);}`;
const fSource=`#version 300 es
precision highp float;
in vec3 pos,n;in vec4 m;
uniform sampler2D ortho, groundDetail;
uniform vec3 eye; uniform vec3 sites[4]; uniform vec3 cameraTarget; uniform int glow;
uniform float zoomScale;
out vec4 color;
void main(){
 vec3 normal=normalize(n); vec3 sun=normalize(vec3(-.49,.92,.57));
 float facing=max(0.,dot(normal,sun));
 vec3 c;
 if(glow==1){c=vec3(.48,1.,.85);}
 else if(m.a<0.){
  vec2 uv=vec2(pos.x/79.2+.5,pos.z/101.2+.5)*vec2(.99481865,.99585062)+vec2(.00259067,.00207469);
  vec3 t=texture(ortho,uv).rgb;
  float water=smoothstep(.034,.126,t.b-t.r)*(1.-smoothstep(.015,.12,pos.y));
  float contact=0.;
  for(int i=0;i<4;i++){vec2 d=pos.xz-sites[i].xz-vec2(.71,-.48);contact=max(contact,exp(-dot(d,d)*.34)*.23);}
  float detail=1.-smoothstep(6.,14.,zoomScale);
  vec2 tiled=(pos.xz+vec2(39.6,50.6))/${TILE_KM};
  vec3 grain=vec3(.5);
  if(detail>.001){
   grain=texture(groundDetail,tiled).rgb*.74+texture(groundDetail,tiled*3.37+vec2(.31,.63)).rgb*.26;
  }
  float ridge=clamp((facing-.72)*.91,-.25,.16);
  vec3 land=t*vec3(1.16,1.12,1.035)*(1.+ridge)*(1.-contact);
  land*=1.+(grain-.5)*(.74*detail*(1.-water));
  c=mix(land,vec3(.10,.27,.35)+t*.46,water*.74);
 }else{
  float dull=clamp(m.a,.06,.98);
  vec3 materialColor=m.rgb;
  if(m.a>1.){
   float upClose=1.-smoothstep(6.,14.,zoomScale);
   vec3 grains=texture(groundDetail,pos.xz*1.9).rgb;
   materialColor*=1.+(grains-.5)*(.63*upClose);
  }
  float spec=pow(max(dot(normal,normalize(eye+sun)),0.),mix(85.,9.,dull))*(1.-dull);
  vec3 reflectDir=reflect(-eye,normal);
  vec3 sky=mix(vec3(.43,.37,.30),vec3(.31,.58,.78),smoothstep(-.09,.64,reflectDir.y));
  float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
  float tint=(1.-dull)*(.08+.24*grazing);
  c=materialColor*(vec3(.49,.60,.71)+vec3(.60,.53,.39)*facing)+sky*tint+vec3(1.,.88,.72)*.24*spec;
  c=c/(.94+.12*c); // tame highlights without washing out the dark materials
 }
 float fog=smoothstep(29.,73.,length(pos.xz-cameraTarget.xz))*.25;
 // At the edge, reveal the same sky as the Canvas fallback; no invented terrain.
 vec2 edgeKm=vec2(39.6,50.6)-abs(pos.xz);
 float alpha=m.a<0.?smoothstep(.06,7.6,edgeKm.x)*smoothstep(.06,7.6,edgeKm.y):1.;
 color=vec4(mix(c,vec3(.51,.63,.67),fog),alpha);
}`;
let gl,program,loc,batches=[],markers=new Map(),selected="",focus=initial.slice(),target=initial.slice(),scale=20,goal=20;
let soft=null,groundPattern=null,grainTile=null,orthoImage=null,faces=[],raf=0,last=0,drag=null,anchor=null,showDetails=false,renderable=false,texture;
const pxScale=()=>Math.max(1,canvas.clientHeight)/(2*scale);
function xy(p){
 const q=sub(p,focus), s=pxScale();
 return [canvas.clientWidth*.5+dot(right,q)*s,canvas.clientHeight*.5-dot(up,q)*s,dot(q,eye)];
}
function ground(x,y){
 const s=pxScale(),v=add(focus,add(times(right,(x-canvas.clientWidth*.5)/s),times(up,(canvas.clientHeight*.5-y)/s)));
 return sub(v,times(eye,v[1]/eye[1]));
}
function bounds(p){return [clamp(p[0],-39,39),clamp(p[1],0,14),clamp(p[2],-48,48)];}
function matrix(){
 const hh=scale,hw=hh*canvas.clientWidth/Math.max(1,canvas.clientHeight),d=110;
 return new Float32Array([right[0]/hw,up[0]/hh,-eye[0]/d,0,right[1]/hw,up[1]/hh,-eye[1]/d,0,right[2]/hw,up[2]/hh,-eye[2]/d,0,-dot(right,focus)/hw,-dot(up,focus)/hh,dot(eye,focus)/d,1]);
}
function queue(){if(renderable&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);}
function frame(t){
 raf=0;if(!renderable||document.hidden)return;
 const step=1-Math.exp(-14*(last?Math.min(.06,(t-last)/1000):.016));last=t;
 const moving=Math.abs(goal-scale)>.002||Math.hypot(...sub(target,focus))>.002;
 const a=anchor?ground(...anchor):null;
 scale=moving?scale+(goal-scale)*step:goal;
 if(a){focus=bounds(add(focus,sub(a,ground(...anchor))));target=focus.slice();}
 else focus=moving?lerp(focus,target,step):target.slice();
 if(!moving){anchor=null;last=0;}
 const ratio=Math.min(devicePixelRatio||1,1.5,1920/Math.max(1,canvas.clientWidth),1080/Math.max(1,canvas.clientHeight));
 const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
 if(showDetails?scale>7:scale<6)showDetails=!showDetails;
 if(soft){softFrame(w,h);}
 else{
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniformMatrix4fv(loc.view,false,matrix());gl.uniform3fv(loc.cameraTarget,focus);gl.uniform1f(loc.zoomScale,detailEnabled?scale:20);
 for(const b of batches){
  if(b.kind==="trace"&&showDetails||b.kind==="wire"&&!showDetails)continue;
  gl.uniform1i(loc.glow,Number(b.id===selected&&b.kind!=="asset"&&!!b.id));
  gl.bindVertexArray(b.vao);gl.drawArrays(gl.TRIANGLES,0,b.count);
 }
 }
 for(const a of sites){
  const mark=markers.get(a.id),p=xy(add(a.point,[0,1.25,0]));
  mark.hidden=p[0]<46||p[0]>canvas.clientWidth-46||p[1]<27||p[1]>canvas.clientHeight-15;
  mark.style.left=p[0]+"px";mark.style.top=p[1]+"px";
 }
 label.textContent=(ownPark?(showDetails?"Inspection · parc de la campagne":"Vue secteur · parc de la campagne"):(showDetails?"Inspection · pylônes et conducteurs":"Vue secteur · tracés synthétiques"))+(soft?" · mode compatibilité":"");
 canvas.dataset.ready=showDetails?"inspection":"secteur";
 canvas.dataset.groundDetail=detailEnabled&&scale<14&&(!soft||groundPattern)?"active":"off";
 if(moving)queue();
}
function select(id,inspect=false){
 const a=catalog.find(x=>x.id===id);selected=a?.id??"";
 $("headline").textContent=a?.label??"Vue secteur";
 const staleNote=isStale&&lastFeed&&a&&sites.includes(a)?" · dernier relevé, actualisation interrompue.":"";
 $("summary").textContent=(a?.detail??(ownPark?"Sélectionne une installation du parc.":"Sélectionne une installation ou une liaison."))+staleNote;
 $("inspect").disabled=!a||!renderable;
 for(const button of document.querySelectorAll("[data-select]"))button.setAttribute("aria-pressed",String(button.dataset.select===selected));
 if(a&&inspect&&renderable){anchor=null;target=a.point.slice();goal=routes.includes(a)?4.2:3.8;}
 queue();
}
function zoom(x,y,k){if(!renderable)return;anchor=[x,y];target=focus.slice();goal=clamp(goal*k,2.7,37);queue();}
function pointDistance(p,a,b){
 const d=sub(b.slice(0,2),a.slice(0,2)),s=clamp(dot(sub(p,a.slice(0,2)),d)/(dot(d,d)||1),0,1);
 return [Math.hypot(...sub(p,add(a.slice(0,2),times(d,s)))),a[2]+(b[2]-a[2])*s];
}
function pick(x,y){
 const pixel=[x,y],hits=[];
 for(const a of sites){
  const p=xy(a.point);if(Math.hypot(x-p[0],y-p[1])<clamp(pxScale()*1.55,17,100))hits.push([a.id,p[2]]);
 }
 for(const r of routes){
  const tracks=showDetails?r.phases.flat():[r.points];
  for(const track of tracks)for(let i=1;i<track.length;i++){
   const [distance,d]=pointDistance(pixel,xy(track[i-1]),xy(track[i]));
   if(distance<8)hits.push([r.id,d]);
  }
  for(const support of r.supports){
   const [distance,d]=pointDistance(pixel,xy(support.base),xy(add(support.base,[0,support.height,0])));
   if(distance<8)hits.push([r.id,d]);
  }
 }
 return hits.sort((a,b)=>b[1]-a[1])[0]?.[0]??"";
}
function softFrame(w,h){
 const target=$("fallback-scene");
 if(target.width!==w)target.width=w;
 if(target.height!==h)target.height=h;
 const c=soft,cssW=canvas.clientWidth,cssH=canvas.clientHeight;
 c.setTransform(w/cssW,0,0,h/cssH,0,0);
 c.clearRect(0,0,cssW,cssH);
 const a=xy([-WIDTH/2,0,-LENGTH/2]),b=xy([WIDTH/2,0,-LENGTH/2]),d=xy([-WIDTH/2,0,LENGTH/2]);
 c.save();c.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
 if(orthoImage)c.drawImage(orthoImage,0,0,1,1);
 if(detailEnabled&&groundPattern&&orthoImage&&scale<14){
  const ramp=clamp((14-scale)/8,0,1);
  c.globalAlpha=.62*ramp*ramp*(3-2*ramp);
  c.globalCompositeOperation="soft-light";
  c.fillStyle=groundPattern;c.fillRect(.10,.08,.80,.84);
 }
 c.restore();
 for(const asset of sites){
  const [x,_,z]=asset.point, radius=clamp(pxScale()*(ownPark?.54:.86),3,95);
  const [u,v]=xy([x+.20,altitude(x,z)+.02,z-.22]);
  if(u+radius<0||u-radius>cssW||v+radius<0||v-radius>cssH)continue;
  c.save();c.translate(u,v);c.scale(1,.63);
  const shade=c.createRadialGradient(0,0,0,0,0,radius);
  shade.addColorStop(0,"rgba(15,22,28,.44)");shade.addColorStop(.56,"rgba(22,27,28,.24)");shade.addColorStop(1,"rgba(22,27,28,0)");
  c.fillStyle=shade;c.fillRect(-radius,-radius,2*radius,2*radius);c.restore();
 }
 drawFaces(true,c,cssW,cssH);
 for(const route of routes){
  const tracks=showDetails?route.phases.flat():[route.points];
  c.strokeStyle=route.id===selected?"#a5ffea":showDetails?"#eadcaa":"#ffc975";
  c.lineWidth=showDetails?1.45:2.5;c.lineJoin="round";
  for(const track of tracks){
   c.beginPath();for(let i=0;i<track.length;i++){const [x,y]=xy(track[i]);if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}c.stroke();
  }
 }
 drawFaces(false,c,cssW,cssH);
}
function drawFaces(lot,c,cssW,cssH){
 for(const f of faces){
  if((f.kind==="lot")!==lot)continue;
  if(f.kind==="tower"&&!showDetails)continue;
  const a=f.vertices.map(xy);
  if(a.every(p=>p[0]<0)||a.every(p=>p[0]>cssW)||a.every(p=>p[1]<0)||a.every(p=>p[1]>cssH))continue;
  c.beginPath();c.moveTo(a[0][0],a[0][1]);c.lineTo(a[1][0],a[1][1]);c.lineTo(a[2][0],a[2][1]);c.closePath();
  c.fillStyle=f.id===selected&&f.kind==="tower"?"#8bead8":f.color;c.fill();
 }
}
const raw=atob(AIX_HEIGHT);
function meter(i,j){const x=2*(clamp(j,0,NZ-1)*NX+clamp(i,0,NX-1));return (raw.charCodeAt(x)*256+raw.charCodeAt(x+1))*HEIGHT;}
function altitude(x,z){
 const xx=clamp((x/WIDTH+.5)*(NX-1),0,NX-1),zz=clamp((z/LENGTH+.5)*(NZ-1),0,NZ-1);
 const i=Math.floor(xx),j=Math.floor(zz),a=xx-i,b=zz-j;
 return a+b<=1?(1-a-b)*meter(i,j)+a*meter(i+1,j)+b*meter(i,j+1):
  (a+b-1)*meter(i+1,j+1)+(1-b)*meter(i+1,j)+(1-a)*meter(i,j+1);
}
// Small, seamless synthetic limestone and scrub tile. Coordinates wrap on both axes.
function groundTileBytes(){
 const cells=8, samples=[];
 let seed=2938127;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<cells*cells;i++)samples.push([random()*.72+.14,random()*.72+.14,random()]);
 const cell=(i,j)=>samples[((j%cells+cells)%cells)*cells+(i%cells+cells)%cells];
 const bytes=new Uint8ClampedArray(TILE_SIZE*TILE_SIZE*4);
 for(let py=0;py<TILE_SIZE;py++)for(let px=0;px<TILE_SIZE;px++){
  const x=(px+.5)*cells/TILE_SIZE,y=(py+.5)*cells/TILE_SIZE,ix=Math.floor(x),iy=Math.floor(y);
  let best=2,kind=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const [jx,jy,k]=cell(ix+dx,iy+dy);
   const a=x-ix-dx-jx,b=y-iy-dy-jy,d=a*a+1.25*b*b;
   if(d<best){best=d;kind=k;}
  }
  const stone=clamp(1-best/.54,0,1);
  const pin=(random()-.5)*31,body=(kind-.48)*116*stone+pin-10*stone;
  const index=(py*TILE_SIZE+px)*4;
  const scrub=kind<.32?12*stone:0;
  bytes[index]=128+body-scrub;
  bytes[index+1]=128+body+.32*scrub;
  bytes[index+2]=128+body-13*stone;
  bytes[index+3]=255;
 }
 return bytes;
}
function makeGroundPattern(){
 if(!grainTile){
  grainTile=document.createElement("canvas");grainTile.width=grainTile.height=TILE_SIZE;
  const c=grainTile.getContext("2d");
  if(!c)return null;
  c.putImageData(new ImageData(groundTileBytes(),TILE_SIZE,TILE_SIZE),0,0);
 }
 const pattern=soft.createPattern(grainTile,"repeat");
 if(!pattern||typeof pattern.setTransform!=="function")return null;
 pattern.setTransform({a:TILE_KM/(WIDTH*TILE_SIZE),d:TILE_KM/(LENGTH*TILE_SIZE)});
 return pattern;
}
// The Canvas fallback bakes the DEM lighting once, not on every zoom or pan.
function shadedOrtho(image){
 const map=document.createElement("canvas"), mask=document.createElement("canvas");
 const mapCtx=map.getContext("2d"), shade=mask.getContext("2d");
 if(!mapCtx||!shade)return image;
 map.width=Math.min(2048,image.naturalWidth);map.height=Math.min(2048,image.naturalHeight);
 mask.width=NX;mask.height=NZ;
 const pixels=shade.createImageData(NX,NZ);
 const sun=norm([-.49,.66,.57]);
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
  const xp=(meter(i-1,j)-meter(i+1,j))/(2*WIDTH/(NX-1));
  const zp=(meter(i,j-1)-meter(i,j+1))/(2*LENGTH/(NZ-1));
  const incidence=(xp*sun[0]+sun[1]+zp*sun[2])/Math.hypot(xp,1,zp);
  const grey=Math.round(clamp(128+(incidence-sun[1])*226,65,177));
  const px=(j*NX+i)*4;
  pixels.data[px]=grey;pixels.data[px+1]=grey;pixels.data[px+2]=grey;pixels.data[px+3]=255;
 }
 shade.putImageData(pixels,0,0);
 mapCtx.drawImage(image,0,0,map.width,map.height);
 mapCtx.globalCompositeOperation="soft-light";mapCtx.globalAlpha=.76;
 mapCtx.drawImage(mask,0,0,map.width,map.height);
 mapCtx.globalAlpha=1;
 mapCtx.globalCompositeOperation="destination-in";
 for(const [alongX,kilometres] of [[true,WIDTH],[false,LENGTH]]){
  const edge=7.6/kilometres;
  const g=mapCtx.createLinearGradient(0,0,alongX?map.width:0,alongX?0:map.height);
  for(const [pos,alpha] of [[0,0],[edge/2,.5],[edge,1],[1-edge,1],[1-edge/2,.5],[1,0]])g.addColorStop(pos,"rgba(255,255,255,"+alpha+")");
  mapCtx.fillStyle=g;mapCtx.fillRect(0,0,map.width,map.height);
 }
 return map;
}
const siteScale=()=>ownPark?.20:.31;
function lotGrade(x,z,k){
 let high=-Infinity;
 for(const dx of [-5,-2.5,0,2.5,5])for(const dz of [-3.7,-1.85,0,1.85,3.7])high=Math.max(high,altitude(x+dx*k,z+dz*k));
 return high+.012;
}
function siteEarthworks(x,y,z,k){
 const out=[];
 const dirt=[.42,.41,.34,1.06], limestone=[.45,.43,.36,1.06], gravel=[.54,.51,.45,1.08], drive=[.41,.40,.34,1.04];
 function tr(a,b,c,m){
  let n=norm(cross(sub(b,a),sub(c,a)));
  if(n[1]<0){[b,c]=[c,b];n=times(n,-1);}
  out.push(...a,...n,...m,...b,...n,...m,...c,...n,...m);
 }
 const quad=(a,b,c,d,m)=>{tr(a,b,c,m);tr(a,c,d,m);};
 const inner=[[-5,-3.7],[-2.5,-3.7],[0,-3.7],[2.5,-3.7],[5,-3.7],[5,0],[5,3.7],
  [2.5,3.7],[0,3.7],[-2.5,3.7],[-5,3.7],[-5,0]];
 const pad=inner.map(([dx,dz])=>[x+dx*k,y+.018,z+dz*k]);
 const foot=inner.map(([dx,dz],i)=>{
  const widen=1.33+(i%3)*.06;
  const u=x+dx*k*widen,v=z+dz*k*widen;
  return [u,altitude(u,v)+.008,v];
 });
 for(let i=0;i<pad.length;i++){
  const j=(i+1)%pad.length;
  tr([x,y+.018,z],pad[i],pad[j],gravel);
  quad(pad[i],foot[i],foot[j],pad[j],i%3===0?limestone:dirt);
 }
 let prior=null;
 for(let j=0;j<8;j++){
  const d=j/7,u=x+(4.54-d*.75)*k,v=z+(3.40+d*2.35)*k,w=(.28-.08*d)*k;
  const a=[u-w,Math.max(altitude(u-w,v)+.022,y+.026-(d*.105)),v];
  const b=[u+w,Math.max(altitude(u+w,v)+.022,y+.026-(d*.105)),v];
  if(j>0)quad(prior[0],prior[1],b,a,drive);
  prior=[a,b];
 }
 return out;
}
function geometry(includeGround=true){
 if(raw.length!==NX*NZ*2)throw Error("Grille de relief incomplète");
 if(!soft&&includeGround){
 const positions=[],normals=[],terrain=[],sz=2;
 for(let j=0;j<NZ;j+=sz)for(let i=0;i<NX;i+=sz){
  positions.push([(i/(NX-1)-.5)*WIDTH,meter(i,j),(j/(NZ-1)-.5)*LENGTH]);
  normals.push(norm([(meter(i-1,j)-meter(i+1,j))/(2*WIDTH/(NX-1)),1,(meter(i,j-1)-meter(i,j+1))/(2*LENGTH/(NZ-1))]));
 }
 const width=(NX+1)/2,height=(NZ+1)/2;
 for(let j=0;j<height-1;j++)for(let i=0;i<width-1;i++){
  const a=j*width+i;for(const k of [a,a+width,a+1,a+1,a+width,a+width+1])terrain.push(...positions[k],...normals[k],0,0,0,-1);
 }
 gpu(terrain,"ground");
 }
 for(const site of sites){
  const v=voltModels.mesh(site.kind??site.id,{diorama:false});if(!v)continue;
  const k=siteScale(),[x,y,z]=site.point;
  gpu(siteEarthworks(x,y,z,k),"lot",site.id);
  for(let i=0;i<v.length;i+=10){v[i]=v[i]*k+x;v[i+1]=v[i+1]*k+y;v[i+2]=v[i+2]*k+z;}
  gpu(v,"asset",site.id);
 }
 function rod(buf,a,b,r,mat,faces=6){
  const d=norm(sub(b,a)),u=norm(cross(Math.abs(d[1])>.9?[0,0,1]:[0,1,0],d)),v=cross(d,u);
  const at=(p,k)=>add(p,times(add(times(u,Math.cos(k)),times(v,Math.sin(k))),r));
  for(let i=0;i<faces;i++){
   const t=i*Math.PI*2/faces,s=(i+1)*Math.PI*2/faces,n=add(times(u,Math.cos((t+s)/2)),times(v,Math.sin((t+s)/2)));
   for(const pt of [at(a,t),at(a,s),at(b,s),at(a,t),at(b,s),at(b,t)])buf.push(...pt,...n,...mat);
  }
 }
 for(const route of routes){
  const steel=[],wires=[],trace=[];
  for(const a of route.supports){
   const across=a.side, direction=cross(across,[0,1,0]),corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>add(times(across,x),times(direction,z)));
   function foot(i,t){return add(a.base,add(times(corners[i],.12-.08*t),[0,a.height*t,0]));}
   for(let i=0;i<4;i++){
    rod(steel,foot(i,0),foot(i,1),.010,palette.steel,4);
    for(let j=0;j<4;j++){const t=j/4,u=(j+1)/4;rod(steel,foot(i,t),foot((i+1)%4,u),.006,palette.steel,4);rod(steel,foot(i,u),foot((i+1)%4,u),.006,palette.steel,4);}
   }
   const top=add(a.base,[0,a.height,0]);
   rod(steel,add(top,times(across,-.24)),add(top,times(across,.24)),.016,palette.steel,4);
   for(const x of [-.18,0,.18]){const p=add(top,times(across,x));rod(steel,p,add(p,[0,-.066,0]),.016,palette.wire);}
  }
  for(const phase of route.phases)for(const span of phase)for(let i=1;i<span.length;i++)rod(wires,span[i-1],span[i],.009,palette.wire);
  for(let i=1;i<route.points.length;i++)rod(trace,route.points[i-1],route.points[i],.024,palette.wide,4);
  gpu(steel,"tower",route.id);gpu(wires,"wire",route.id);gpu(trace,"trace",route.id);
 }
}
function gpu(data,kind,id=""){
 if(soft){
  if(kind==="wire"||kind==="trace")return;
  const sun=norm([-.49,.92,.57]), half=norm(add(eye,sun));
  for(let i=0;i<data.length;i+=30){
   const a=Array.from(data.slice(i,i+3)),b=Array.from(data.slice(i+10,i+13)),c=Array.from(data.slice(i+20,i+23));
   const n=Array.from(data.slice(i+3,i+6));
   if(dot(n,eye)<-.015)continue;
   const facing=Math.max(0,dot(n,sun)), rough=clamp(data[i+9],.06,.98);
   const rim=(1-rough)*(.06+.21*Math.pow(1-Math.max(0,dot(n,eye)),4));
   const gloss=(1-rough)*Math.pow(Math.max(0,dot(n,half)),85-76*rough)*.22;
   const color="rgb("+[6,7,8].map((k,j)=>{
    const val=data[i+k]*([.48,.58,.70][j]+[.63,.55,.41][j]*facing)+[.30,.54,.70][j]*rim+[1,.88,.72][j]*gloss;
    return Math.round(clamp(val/(.94+.12*val),0,1)*255);
   }).join(",")+")";
   faces.push({color,kind,id,vertices:[a,b,c],depth:(dot(a,eye)+dot(b,eye)+dot(c,eye))/3});
  }
  return;
 }
 const vao=gl.createVertexArray(),vbo=gl.createBuffer();
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
 for(const [i,count,offset] of [[0,3,0],[1,3,12],[2,4,24]]){gl.vertexAttribPointer(i,count,gl.FLOAT,false,40,offset);gl.enableVertexAttribArray(i);}
 batches.push({vao,vbo,count:data.length/10,kind,id});
}
function fail(message){
 renderable=false;error.hidden=false;error.textContent=message;label.textContent="Vue 3D indisponible";
 canvas.removeAttribute("data-ready");$("inspect").disabled=true;
 for(const b of document.querySelectorAll(".buttons button"))b.disabled=true;
 for(const m of markers.values())m.hidden=true;
}
function startFallback(){
 const surface=$("fallback-scene");
 soft=surface.getContext("2d",{alpha:true});
 if(!soft)throw Error("Ni WebGL 2 ni le dessin de compatibilité ne sont disponibles.");
 surface.hidden=false;error.hidden=true;batches=[];faces=[];
 try{groundPattern=makeGroundPattern();}catch{groundPattern=null;}
 geometry();faces.sort((a,b)=>a.depth-b.depth);
 renderable=true;
 const img=new Image();img.onload=()=>{if(!soft)return;try{orthoImage=shadedOrtho(img);}catch{orthoImage=img;}queue();};img.src="/assets/secteur-aix-ortho.webp";
 queue();
}
function start(){
 gl=canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:false,antialias:true});
 if(!gl){startFallback();return;}
 program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vSource],[gl.FRAGMENT_SHADER,fSource]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error("Programme de rendu incompatible.");
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Programme de rendu indisponible.");
 gl.useProgram(program);loc=Object.fromEntries(["view","cameraTarget","glow","eye","ortho","sites[0]","zoomScale","groundDetail"].map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.uniform3fv(loc.eye,eye);updateSunPoints();gl.uniform1i(loc.ortho,0);
 texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([104,121,93,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const terrainTile=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,terrainTile);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,TILE_SIZE,TILE_SIZE,0,gl.RGBA,gl.UNSIGNED_BYTE,groundTileBytes());
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.uniform1i(loc.groundDetail,1);
 gl.activeTexture(gl.TEXTURE0);
 gl.enable(gl.DEPTH_TEST);
 geometry();renderable=true;queue();
 const img=new Image();img.onload=()=>{
  if(!renderable)return;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);queue();
 };img.src="/assets/secteur-aix-ortho.webp";
}
function updateSunPoints(){
 if(!gl||soft||!loc)return;
 const points=Array.from({length:4},(_,i)=>sites[i]?.point??[500,0,500]).flat();
 gl.uniform3fv(loc["sites[0]"],points);
}
function updateCatalogue(){
 $("catalog").replaceChildren();$("markers").replaceChildren();markers.clear();
for(const a of catalog){
 const b=document.createElement("button");b.textContent=a.label;b.dataset.select=a.id;b.dataset.kind=routes.includes(a)?"route":"asset";b.type="button";
 b.addEventListener("click",()=>select(a.id,true));$("catalog").append(b);
 if(sites.includes(a)){
  const marker=b.cloneNode(true);marker.className="mark";marker.hidden=true;
  marker.addEventListener("click",()=>select(a.id,true));$("markers").append(marker);markers.set(a.id,marker);
 }
}
}
function refreshMeshes(){
 if(!renderable)return;
 if(soft){faces=[];geometry(false);faces.sort((a,b)=>a.depth-b.depth);}
 else{
  for(const b of batches)if(b.kind!=="ground"){gl.deleteVertexArray(b.vao);gl.deleteBuffer(b.vbo);}
  batches=batches.filter(b=>b.kind==="ground");updateSunPoints();geometry(false);
 }
 queue();
}
const WSTATUS={on:"En service",off:"À l’arrêt",build:"En construction",repair:"Maintenance",unwired:"Non raccordée",inspection:"Sous contrôle"};
const num=new Intl.NumberFormat("fr-FR",{maximumFractionDigits:3});
const pad=x=>String(x).padStart(2,"0");
const parkClock=new Intl.DateTimeFormat("fr-FR",{dateStyle:"short",timeStyle:"medium"});
const parkReadStamp=()=>parkReadAt!==null?parkClock.format(parkReadAt)+" (heure locale)":"";
const parkCount=n=>Number.isSafeInteger(n)&&n>0?n:0;
export function setParkStatus(message,{clear=false,stale=false}={}){
 $("feed-status").textContent=message+(stale&&!clear&&parkReadAt!==null?" · Dernière lecture réussie le "+parkReadStamp()+".":"");
 if(clear){sites=[];catalog=[];drawnSignature="";lastRevision=lastTick=-1;parkReadAt=null;lastFeed=false;isStale=false;refreshMeshes();updateCatalogue();select("");}
 else if(stale&&lastFeed){isStale=true;if(selected)select(selected);}
}
export function applyCampaign(data,readAt=Date.now()){
 if(!ownPark||!data?.ok||data.version!==1||!Number.isSafeInteger(data.revision)||!Number.isSafeInteger(data.tick)||!Array.isArray(data.sites)||data.sites.length>18)
  throw Error("Relevé incompatible.");
 if(data.revision<lastRevision||data.revision===lastRevision&&data.tick<lastTick)return false;
 const assets=[];
 for(const a of data.sites){
  if(!Number.isSafeInteger(a.id)||a.id<1||!Object.hasOwn(voltModels.catalog,a.kind)||typeof a.label!=="string"||typeof a.zone!=="string"||
   !Number.isFinite(a.lon)||!Number.isFinite(a.lat)||!Number.isSafeInteger(a.slot)||a.slot<0||a.slot>17||!Object.hasOwn(WSTATUS,a.status))
    throw Error("Ouvrage incompatible.");
  const deg=a.slot*2.399963,dist=a.slot?2.5*Math.sqrt(a.slot):0;
  const x=clamp((a.lon-5.0)/.98*WIDTH-WIDTH/2+Math.cos(deg)*dist,-37,37);
  const z=clamp((43.96-a.lat)/.91*LENGTH-LENGTH/2+Math.sin(deg)*dist,-48,48);
  const y=lotGrade(x,z,siteScale());
  const storage=[["En stock",a.storedMWh,"MWh"],["Charge",a.chargingMW,"MW"],["Décharge",a.dischargingMW,"MW"]]
   .filter(v=>Number.isFinite(v[1])).map(([label,n,unit])=>label+" : "+num.format(n)+" "+unit);
  const output=Number.isFinite(a.mw)?["Production calculée : "+num.format(a.mw)+" MW"]:storage;
  if(Number.isFinite(a.directEURh))output.push("Charges directes estimées : "+num.format(a.directEURh)+" €/h");
  assets.push({id:String(a.id),kind:a.kind,point:[x,y,z],label:a.label+" · #"+a.id,detail:[a.zone,WSTATUS[a.status],...output].join(" · ")});
 }
 const sig=JSON.stringify(assets.map(a=>[a.id,a.kind,a.point,a.label]));
 sites=assets;catalog=assets;lastRevision=data.revision;lastTick=data.tick;lastFeed=true;isStale=false;parkReadAt=readAt;
 if(sig!==drawnSignature){drawnSignature=sig;refreshMeshes();updateCatalogue();}
 select(selected);
 const c=data.clock??{},counts=[assets.length+" ouvrage"+(assets.length!==1?"s":"")+" visible"+(assets.length!==1?"s":"")];
 const outside=parkCount(data.outside),unsupported=parkCount(data.unsupported),more=parkCount(data.more);
 if(outside)counts.push(outside+" hors champ d’Aix");
 if(unsupported)counts.push(unsupported+" sans modèle 3D");
 if(more)counts.push(more+" masqué"+(more>1?"s":"")+" par le plafond");
 setParkStatus("Sauvegarde · J"+c.day+" "+pad(c.hour)+":"+pad(c.minute)+" · "+counts.join(" · ")+" · Lecture réussie le "+parkReadStamp()+".");
 return true;
}
if(ownPark){
 $("page-title").textContent="Mon parc · Aix";
 $("page-note").textContent="Vue limitée au champ d’Aix et à 18 ouvrages compatibles. Emplacements indicatifs. Relecture de la sauvegarde toutes les 12 s tant que cette page est visible. Elle n’avance pas l’horloge et ne passe aucun ordre.";
 $("catalog-title").textContent="Installations de la campagne";
 $("feed-status").hidden=false;
 $("refresh-park").hidden=false;
 $("switch-park").href="/banc/secteur-aix";
 $("switch-park").textContent="Secteur témoin";
}
if(!ownPark){
 sites=sites.map(site=>{
  const [x,,z]=site.point;
  return {...site,point:[x,lotGrade(x,z,siteScale()),z]};
 });
 catalog=[...sites,...routes];
}
updateCatalogue();
$("ground-detail").addEventListener("click",()=>{
 detailEnabled=!detailEnabled;
 $("ground-detail").setAttribute("aria-pressed",String(detailEnabled));
 queue();
});
$("inspect").addEventListener("click",()=>select(selected,true));
function reset(){anchor=null;target=initial.slice();goal=20;queue();}
$("reset").addEventListener("click",reset);
$("zoom-in").addEventListener("click",()=>zoom(canvas.clientWidth/2,canvas.clientHeight/2,.78));
$("zoom-out").addEventListener("click",()=>zoom(canvas.clientWidth/2,canvas.clientHeight/2,1.28));
const local=ev=>{const r=canvas.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top];};
canvas.addEventListener("wheel",ev=>{ev.preventDefault();zoom(...local(ev),ev.deltaY<0?.81:1.235);},{passive:false});
canvas.addEventListener("pointerdown",ev=>{if(!renderable||drag||ev.button!==0)return;const p=local(ev);drag={id:ev.pointerId,start:p,last:p,moved:false};canvas.setPointerCapture(ev.pointerId);});
canvas.addEventListener("pointermove",ev=>{
 if(drag?.id!==ev.pointerId)return;
 const p=local(ev);if(Math.hypot(...sub(p,drag.start))>5)drag.moved=true;
 if(drag.moved){anchor=null;focus=bounds(add(focus,sub(ground(...drag.last),ground(...p))));target=focus.slice();queue();}
 drag.last=p;
});
canvas.addEventListener("pointerup",ev=>{if(drag?.id!==ev.pointerId)return;if(!drag.moved)select(pick(...local(ev)));drag=null;});
for(const k of ["pointercancel","lostpointercapture"])canvas.addEventListener(k,()=>{drag=null;});
canvas.addEventListener("webglcontextlost",ev=>{ev.preventDefault();try{startFallback();}catch(e){fail(e.message);}});
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"){ev.preventDefault();reset();}});
document.addEventListener("visibilitychange",queue);
new ResizeObserver(queue).observe(canvas);
select("");
try{start();}catch(err){try{startFallback();}catch(e){fail(e.message);}}
