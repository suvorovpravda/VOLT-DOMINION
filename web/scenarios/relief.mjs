const el=id=>document.getElementById(id);
const canvas=el("scene"), status=el("status"), run=el("run"), stop=el("stop");
const mesh=el("mesh"), size=el("size"), download=el("download"), results=[];
const WARM=120, COUNT=480, COLS=193, ROWS=241;
let pass=null, lost=false;
const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,powerPreference:"high-performance"});
const vSource=`#version 300 es
layout(location=0) in vec3 point;
uniform float angle; uniform float zoom;
out float h; out vec3 pos;
void main(){
 float c=cos(angle),s=sin(angle);
 vec3 p=vec3(c*point.x+s*point.z,point.y,-s*point.x+c*point.z);
 float y=p.y*.75+p.z*.61;
 float depth=3.0+p.z*.75-p.y*.61;
 gl_Position=vec4(p.x*zoom*.5625,y*zoom,(depth-3.0)*.4,depth);
 h=point.y;pos=point;
}`;
const fSource=`#version 300 es
precision highp float; in float h; in vec3 pos; out vec4 color;
void main(){
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 vec3 land=mix(vec3(.23,.38,.28),vec3(.62,.54,.36),smoothstep(.012,.13,h));
 vec3 base=mix(vec3(.10,.29,.41),land,step(.0006,h));
 float light=.61+.37*abs(dot(n,normalize(vec3(.45,.86,.27))));
 color=vec4(base*light,1.0);
}`;
function shader(type,source){
 const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error("Shader incompatible");
 return s;
}
function makeTerrain(subsample,height){
 const nx=(COLS-1)/subsample+1,nz=(ROWS-1)/subsample+1;
 const vertices=new Float32Array(nx*nz*3);
 const indices=new Uint32Array((nx-1)*(nz-1)*6);
 let k=0;
 for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
  const i=(z*subsample*COLS+x*subsample)*2;
  const meters=height.charCodeAt(i)*256+height.charCodeAt(i+1);
  vertices[k++]=(x/(nx-1)-.5)*1.98;
  vertices[k++]=meters/8400;
  vertices[k++]=(z/(nz-1)-.5)*2.53;
 }
 k=0;
 for(let z=0;z<nz-1;z++)for(let x=0;x<nx-1;x++){
  const i=z*nx+x;indices[k++]=i;indices[k++]=i+nx;indices[k++]=i+1;
  indices[k++]=i+1;indices[k++]=i+nx;indices[k++]=i+nx+1;
 }
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const vertex=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);
 const index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 return {vao,count:indices.length};
}
function locked(on){run.disabled=on||lost;mesh.disabled=size.disabled=on||lost;stop.disabled=!on;}
function end(text){pass=null;locked(false);status.textContent=text;}
try{
 if(!gl)throw Error("WebGL 2 indisponible sur ce navigateur");
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,vSource));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fSource));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Programme de rendu indisponible");
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const u=gl.getUniformLocation(program,"angle"),zoom=gl.getUniformLocation(program,"zoom");
 const heights=atob(RELIEF_HEIGHTS);
 if(heights.length!==COLS*ROWS*2)throw Error("Relief incomplet");
 const terrain={standard:makeTerrain(2,heights),detail:makeTerrain(1,heights)};
 function frame(g,n){
  gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clearColor(.09,.16,.18,1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(u,-.84+1.68*n);
  gl.uniform1f(zoom,3.8+1.5*(1-Math.cos(n*2*Math.PI)));
  gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_INT,0);
 }
 frame(terrain.standard,.23);
 status.textContent="Prêt · choisis un maillage et une résolution.";locked(false);
 canvas.addEventListener("webglcontextlost",ev=>{ev.preventDefault();lost=true;end("Contexte graphique perdu. Recharge cette page avant de réessayer.");});
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&pass)end("Passe annulée : l’onglet est passé en arrière-plan.");});
 stop.addEventListener("click",()=>end("Passe annulée. Les résultats précédents sont conservés."));
 run.addEventListener("click",()=>{
  if(pass||lost)return;
  const h=Number(size.value),w=h===2160?3840:2560,g=terrain[mesh.value];
  canvas.width=w;canvas.height=h;
  if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h){end("Cette résolution interne n’est pas disponible. Essaie la résolution inférieure.");return;}
  const sample={i:0,last:null,ms:[],mesh:mesh.value,w,h,g};
  pass=sample;locked(true);status.textContent="Chauffe en cours…";
  const tick=t=>{
   if(pass!==sample)return;
   if(sample.i>WARM&&sample.last!==null)sample.ms.push(t-sample.last);
   sample.last=t;
   if(sample.ms.length<COUNT){
    frame(g,Math.max(0,sample.i-WARM)/COUNT);
    if(sample.i===WARM)status.textContent="Mesure en cours · garde cet onglet au premier plan.";
    sample.i++;requestAnimationFrame(tick);return;
   }
   const sorted=sample.ms.slice().sort((a,b)=>a-b);
   const total=sorted.reduce((a,b)=>a+b,0),slow=sorted.slice(-5).reduce((a,b)=>a+b,0);
   const result={type:"volt-web-relief",recorded_at:new Date().toISOString(),renderer:"WebGL2",mesh:sample.mesh,
    resolution:[w,h],warmup_frames:WARM,frames:COUNT,triangles:g.count/3,draw_calls_per_frame:1,
    fps_avg:COUNT*1000/total,fps_low_1pct:5000/slow,frame_ms_p95:sorted[Math.ceil(COUNT*.95)-1],
    gpu_render_ms:null,video_memory_bytes:null};
   results.push(result);
   const li=document.createElement("li");
   li.textContent=`${sample.mesh==="detail"?"Détaillé":"Standard"} · ${w} × ${h} · ${result.fps_avg.toFixed(1)} FPS · 1 % bas ${result.fps_low_1pct.toFixed(1)} FPS · p95 ${result.frame_ms_p95.toFixed(1)} ms · ${result.triangles.toLocaleString("fr-FR")} triangles`;
   el("log").append(li);download.disabled=false;end("Passe terminée. Tu peux lancer une autre mesure ou télécharger le journal.");
  };
  requestAnimationFrame(tick);
 });
 download.addEventListener("click",()=>{
  const url=URL.createObjectURL(new Blob([results.map(r=>JSON.stringify(r)).join("\n")+"\n"],{type:"application/x-ndjson"}));
  const a=document.createElement("a");a.href=url;a.download="volt-web-relief.ndjson";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 });
}catch(err){lost=true;end(err.message||"Impossible de démarrer WebGL.");}
