"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("web/atlas/europe.js","utf8"), hooks={};
const frames=new Map();let next=0, paints=0, labels=0;
const stage={classList:{add(){},remove(){}},getBoundingClientRect(){return {left:0,top:0,width:800,height:400};},setPointerCapture(){}};
const target={closest(sel){return sel==="#euro-stage"?stage:null;}};
const context=vm.createContext({
 document:{addEventListener(type,fn){(hooks[type]??=[]).push(fn);},getElementById(id){return id==="euro-stage"?stage:null;}},
 window:{addEventListener(){}},EURO_DATA:{bounds:[-25,30,45,75],towns:[]},
 requestAnimationFrame(fn){let id=++next;frames.set(id,fn);return id;},
 cancelAnimationFrame(id){frames.delete(id);}
});
vm.runInContext(src+"\nthis.schedule=euQueueDraw; this.flush=euFlushDraw; this.paintHook=fn=>{euDraw=fn}; this.mount=()=>{euroActive={cameraKey:'fixture',items:[],local:true};const c={x:0,y:0,w:100,aspect:2};euroCams.set(euroActive.cameraKey,c);return c};",context);
context.paintHook(mode=>{paints++;if(!mode?.moving)labels++;});
for(let i=0;i<120;i++)context.schedule(true);
assert.equal(frames.size,1);assert.equal(paints,0);
let [[id,run]]=frames;frames.delete(id);run();
assert.equal(paints,1);assert.equal(labels,0);
for(let i=0;i<20;i++)context.schedule(true);
context.flush();
assert.equal(frames.size,0);assert.equal(paints,2);assert.equal(labels,1);
context.schedule(true);context.schedule(false);
[[id,run]]=frames;frames.delete(id);run();
assert.equal(labels,2,"Un rendu complet demandé doit primer sur le mouvement.");
const cam=context.mount();
hooks.pointerdown[0]({target,pointerId:1,clientX:100,clientY:150,pointerType:"mouse",button:0});
for(let i=1;i<=30;i++)for(const move of hooks.pointermove)move({target,pointerId:1,clientX:100+i,clientY:150});
assert.equal(cam.x,-3.75,"Le rendu en différé ne doit pas ralentir ou quantifier le déplacement logique.");
assert.equal(frames.size,1);
hooks.pointerup[0]({target,pointerId:1,clientX:130,clientY:150});
assert.equal(frames.size,0);assert.equal(paints,4);assert.equal(labels,3);
assert.match(src,/pointermove[\s\S]+c\.fit=false;euQueueDraw\(true\)/);
console.log("PASS : 120 événements coalescés en 1 rendu, puis placement des libellés au relâchement.");
