/* Independent read-only renderer. It has no access to simulation, storage or network. */
const voltInstallationRenderer=(()=>{
 const norm=v=>v.map(x=>x/Math.hypot(...v));
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const light=norm([-.52,.96,.59]);
 const basis=v=>{const x=norm(cross([0,1,0],v));return [x,cross(v,x),v];};
 const ortho=(v,target,w,h,d)=>{const [r,u,b]=basis(v);return new Float32Array([
  r[0]/w,u[0]/h,-b[0]/d,0,r[1]/w,u[1]/h,-b[1]/d,0,r[2]/w,u[2]/h,-b[2]/d,0,
  -dot(r,target)/w,-dot(u,target)/h,dot(b,target)/d,1]);};
 const vtx=`#version 300 es
 layout(location=0) in vec3 p;
 layout(location=1) in vec3 n;
 layout(location=2) in vec4 tint;
 uniform mat4 camera, lightSpace;
 out vec3 world, normal, shadowUV;
 out vec4 material;
 void main(){world=p;normal=n;material=tint;shadowUV=(lightSpace*vec4(p,1.)).xyz*.5+.5;gl_Position=camera*vec4(p,1.);}`;
 const frag=`#version 300 es
 precision highp float;
 uniform vec3 eye, sun;
 uniform sampler2D shadowMap;
 in vec3 world, normal, shadowUV;
 in vec4 material;
 out vec4 color;
 void main(){
  vec3 n=normalize(normal);
  float nl=max(dot(n,sun),0.);
  float shade=1.;
  if(nl>0. && min(shadowUV.x,shadowUV.y)>.001 && max(shadowUV.x,shadowUV.y)<.999){
   vec2 px=1./vec2(textureSize(shadowMap,0));
   float bias=.0014+.0027*(1.-nl);
   float lit=0.;
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    lit+=step(shadowUV.z-bias,texture(shadowMap,shadowUV.xy+vec2(float(x),float(y))*px*1.7).r);
   }
   shade=mix(.29,1.,lit/9.);
  }
  float noise=fract(sin(dot(floor(world*118.),vec3(17.3,91.7,42.9)))*43758.54);
  float grain=mix(.94,1.035,noise);
  vec3 warm=vec3(1.11,1.04,.91);
  vec3 sky=mix(vec3(.51,.57,.65),vec3(.63,.71,.79),max(n.y,0.));
  vec3 rim=normalize(sun+eye);
  float spec=pow(max(dot(n,rim),0.),mix(65.,12.,material.a))*(1.-material.a)*.32*shade;
  vec3 outRgb=material.rgb*grain*(sky+nl*shade*.49*warm)+spec*warm;
  color=vec4(clamp(outRgb,0.,1.),1.);
 }`;
 const shadowVertex=`#version 300 es
 layout(location=0) in vec3 p;uniform mat4 lightSpace;
 void main(){gl_Position=lightSpace*vec4(p,1.);}`;
 const shadowFragment=`#version 300 es
 precision mediump float;void main(){}`;
 function init(canvas){
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,depth:true,stencil:false,powerPreference:"default"});
  if(!gl)return null;
  const shader=(type,src)=>{
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error("Shader 3D indisponible");}
   return s;
  };
  const programs=[];
  const build=(v,f)=>{
   const pr=gl.createProgram();programs.push(pr);
   const vs=shader(gl.VERTEX_SHADER,v);
   try{const fs=shader(gl.FRAGMENT_SHADER,f);gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.deleteShader(fs);}
   finally{gl.deleteShader(vs);}
   gl.linkProgram(pr);
   if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error("Programme 3D indisponible");
   return pr;
  };
  const vbo=gl.createBuffer(),vao=gl.createVertexArray(),tex=gl.createTexture(),fbo=gl.createFramebuffer();
  const dispose=()=>{
   gl.deleteFramebuffer(fbo);gl.deleteTexture(tex);gl.deleteBuffer(vbo);gl.deleteVertexArray(vao);
   programs.forEach(p=>gl.deleteProgram(p));
  };
  try{
   const main=build(vtx,frag),depth=build(shadowVertex,shadowFragment);
   const uni=Object.fromEntries(["camera","lightSpace","eye","sun","shadowMap"].map(k=>[k,gl.getUniformLocation(main,k)]));
   const depthMat=gl.getUniformLocation(depth,"lightSpace");
   const lightMatrix=ortho(light,[0,.7,0],8.3,8.3,11);
   const N=1024;
   gl.bindVertexArray(vao);
   gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
   for(const [index,size,offset] of [[0,3,0],[1,3,12],[2,4,24]]){
    gl.vertexAttribPointer(index,size,gl.FLOAT,false,40,offset);gl.enableVertexAttribArray(index);
   }
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,N,N,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Tampon d’ombres indisponible");
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.enable(gl.DEPTH_TEST);
   let count=0;
   return {dispose,
    model(data){
     count=data.length/10;
     gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
     gl.viewport(0,0,N,N);gl.clear(gl.DEPTH_BUFFER_BIT);
     gl.useProgram(depth);gl.uniformMatrix4fv(depthMat,false,lightMatrix);gl.drawArrays(gl.TRIANGLES,0,count);
     gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,tex);
    },
    frame(yaw,pitch,zoom){
     const ratio=Math.min(window.devicePixelRatio||1,1.65);
     const w=Math.min(1920,Math.max(1,Math.round(canvas.clientWidth*ratio)));
     const h=Math.min(1080,Math.max(1,Math.round(canvas.clientHeight*ratio)));
     if(canvas.width!==w)canvas.width=w;
     if(canvas.height!==h)canvas.height=h;
     const eye=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
     const hw=Math.max(7.95,5.6*w/h)/zoom,hh=hw*h/w;
     gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
     gl.useProgram(main);gl.uniformMatrix4fv(uni.camera,false,ortho(eye,[0,1,0],hw,hh,13));
     gl.uniformMatrix4fv(uni.lightSpace,false,lightMatrix);gl.uniform3fv(uni.eye,eye);gl.uniform3fv(uni.sun,light);gl.uniform1i(uni.shadowMap,0);
     gl.drawArrays(gl.TRIANGLES,0,count);
    }};
  }catch(err){dispose();throw err;}
 }
 return {init};
})();
function voltModelImage(kind){
 if(!Object.hasOwn(voltModels.catalog,kind))return "";
 return `<figure class="volt-model-still"><img alt="" src="/assets/installations/${kind}.webp?v=${VOLT_CLIENT_VERSION}" width="560" height="400" loading="lazy" decoding="async"></figure>`;
}
function voltModelAction(kind, label="Voir en 3D", title=""){
 if(!Object.hasOwn(voltModels.catalog,kind)&&kind!=="catalog")return "";
 return `<button type="button" class="btn ghost volt-model-open" data-volt-model="${kind}" data-volt-model-name="${e(title)}">${e(label)}</button>`;
}
(()=>{
 const reset=()=>({yaw:.63,pitch:.47,zoom:1});
 const limit=(v,a,b)=>Math.max(a,Math.min(v,b));
 let state=reset(), dialog, current, renderer, observer, raf=0, dirty=false, pointer=null, opener=null;
 const shell=()=>dialog.querySelector(".volt-model-stage");
 function schedule(){
  if(raf||!dialog?.open||!renderer||document.hidden)return;
  raf=requestAnimationFrame(()=>{
   raf=0;
   if(!dialog.open||!renderer||document.hidden)return;
   if(dirty){renderer.model(voltModels.mesh(current));dirty=false;}
   renderer.frame(state.yaw,state.pitch,state.zoom);
   shell().dataset.rendered=current;
  });
 }
 function fallback(message){
  const stage=shell();delete stage.dataset.rendered;
  stage.querySelector("canvas").hidden=true;
  const p=stage.querySelector("[data-volt-fallback]");p.hidden=false;p.textContent=message;
  const poster=stage.querySelector(".volt-model-poster");poster.hidden=false;
  if(current)poster.src="/assets/installations/"+current+".webp?v="+VOLT_CLIENT_VERSION;
 }
 function show(kind,title){
  current=kind;
  const type=voltModels.catalog[kind];
  dialog.querySelector("#volt-model-title").textContent=title||type.name;
  dialog.querySelector(".volt-model-type").textContent=title&&title!==type.name?type.name:"Modèle industriel";
  dialog.querySelector("select").value=kind;
  const poster=shell().querySelector(".volt-model-poster");if(!poster.hidden)poster.src="/assets/installations/"+kind+".webp?v="+VOLT_CLIENT_VERSION;
  const list=dialog.querySelector(".volt-model-parts");
  list.replaceChildren(...type.parts.map(part=>{const li=document.createElement("li");li.textContent=part;return li;}));
  delete shell().dataset.rendered;
  state=reset();dirty=true;schedule();
 }
 function key(ev){
  ev.stopPropagation(); // Keep global game shortcuts (including Escape/Space) out of the viewer.
  if(ev.target.closest("button,select"))return;
  if(ev.key==="ArrowLeft")state.yaw-=.22;
  else if(ev.key==="ArrowRight")state.yaw+=.22;
  else if(ev.key==="ArrowUp")state.pitch=limit(state.pitch+.1,.12,1.28);
  else if(ev.key==="ArrowDown")state.pitch=limit(state.pitch-.1,.12,1.28);
  else if(["+","="].includes(ev.key))state.zoom=limit(state.zoom+.13,.67,2.2);
  else if(ev.key==="-")state.zoom=limit(state.zoom-.13,.67,2.2);
  else return;
  ev.preventDefault();schedule();
 }
 function setup(){
  dialog=document.createElement("dialog");dialog.className="volt-model-dialog";dialog.setAttribute("aria-labelledby","volt-model-title");
  dialog.innerHTML=`<header class="volt-model-header"><div><p>PARC INDUSTRIEL / VISITE 3D</p><h2 id="volt-model-title"></h2></div><button type="button" class="ghost" data-volt-view="close" autofocus>Fermer</button></header>
  <div class="volt-model-content"><div class="volt-model-stage">
   <canvas aria-label="Vue 3D, flèches pour tourner, plus et moins pour zoomer" tabindex="0"></canvas><img class="volt-model-poster" alt="" hidden><p data-volt-fallback role="status" hidden></p>
   <div class="volt-model-controls" aria-label="Commandes de la vue">
    <button type="button" data-volt-view="left" aria-label="Tourner à gauche">↶</button><button type="button" data-volt-view="right" aria-label="Tourner à droite">↷</button>
    <button type="button" data-volt-view="out" aria-label="Zoom arrière">−</button><button type="button" data-volt-view="in" aria-label="Zoom avant">+</button><button type="button" data-volt-view="reset">Recentrer</button></div>
   <span class="volt-model-coordinate">VUE ORBITALE · MODÈLE DE RÉFÉRENCE</span></div>
   <aside class="volt-model-info"><label for="volt-model-kind">Famille d’installation</label><select id="volt-model-kind"></select>
   <h3 class="volt-model-type"></h3><ol class="volt-model-parts"></ol>
   <p>Modèle de référence : ni relevé du terrain ni implantation exacte des ouvrages de ta partie.</p></aside>
  </div><footer>Glisse pour tourner · Molette pour zoomer · Échap pour fermer</footer>`;
  document.body.append(dialog);
  const canvas=dialog.querySelector("canvas"),select=dialog.querySelector("select");
  for(const [key,type] of Object.entries(voltModels.catalog)){const opt=document.createElement("option");opt.value=key;opt.textContent=type.name;select.append(opt);}
  select.addEventListener("change",()=>show(select.value,""));
  dialog.addEventListener("click",ev=>{
   if(ev.target===dialog){dialog.close();return;}
   const action=ev.target.closest("[data-volt-view]")?.dataset.voltView;
   if(action==="close"){dialog.close();return;}
   if(action==="left")state.yaw-=.3;
   else if(action==="right")state.yaw+=.3;
   else if(action==="in")state.zoom=limit(state.zoom+.16,.67,2.2);
   else if(action==="out")state.zoom=limit(state.zoom-.16,.67,2.2);
   else if(action==="reset")state=reset();
   else return;
   schedule();
  });
  dialog.addEventListener("keydown",key);
  canvas.addEventListener("pointerdown",ev=>{
   if(pointer||ev.button!==0)return;
   pointer={id:ev.pointerId,x:ev.clientX,y:ev.clientY};canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener("pointermove",ev=>{
   if(pointer?.id!==ev.pointerId)return;
   state.yaw=(state.yaw+(ev.clientX-pointer.x)*.009)%(2*Math.PI);
   state.pitch=limit(state.pitch+(ev.clientY-pointer.y)*.007,.12,1.28);
   pointer={id:ev.pointerId,x:ev.clientX,y:ev.clientY};schedule();
  });
  for(const k of ["pointercancel","pointerup","lostpointercapture"])canvas.addEventListener(k,()=>{pointer=null;});
  canvas.addEventListener("wheel",ev=>{ev.preventDefault();state.zoom=limit(state.zoom*Math.exp(-Math.sign(ev.deltaY)*.105),.67,2.2);schedule();},{passive:false});
  canvas.addEventListener("webglcontextlost",ev=>{
   ev.preventDefault();renderer=null;fallback("Contexte graphique interrompu. Ferme puis rouvre la vue pour réessayer.");
  });
  canvas.addEventListener("webglcontextrestored",()=>{if(dialog.open&&!renderer){initRenderer();dirty=true;schedule();}});
  observer=new ResizeObserver(schedule);observer.observe(canvas);
  document.addEventListener("visibilitychange",schedule);
  dialog.addEventListener("close",()=>{
   if(raf)cancelAnimationFrame(raf);raf=0;
   renderer?.dispose();renderer=null;pointer=null;
   if(opener?.isConnected)opener.focus({preventScroll:true});
   else {[...document.querySelectorAll("[data-volt-model]")].find(n=>n.dataset.voltModel===opener?.dataset.voltModel&&n.dataset.voltModelName===opener?.dataset.voltModelName)?.focus({preventScroll:true});}
  });
 }
 function initRenderer(){
  const canvas=dialog.querySelector("canvas");
  canvas.hidden=false;dialog.querySelector("[data-volt-fallback]").hidden=true;
  shell().querySelector(".volt-model-poster").hidden=true;
  try{renderer=voltInstallationRenderer.init(canvas);}catch{renderer=null;}
  if(!renderer)fallback("WebGL 2 indisponible : aperçu fixe du modèle.");
 }
 if(typeof document==="undefined"||!document.addEventListener)return;
 document.addEventListener("click",ev=>{
  const b=ev.target.closest("[data-volt-model]");
  if(!b)return;
  const kind=b.dataset.voltModel;
  if(kind!=="catalog"&&!Object.hasOwn(voltModels.catalog,kind))return;
  if(!dialog)setup();
  if(!dialog.open){opener=b;dialog.showModal();initRenderer();}
  show(kind==="catalog"?"gas":kind,b.dataset.voltModelName);
 });
})();
