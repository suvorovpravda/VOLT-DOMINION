"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({e:String,money:n=>n+" k€",unit:(n,u)=>n+" "+u,caseMoment:t=>"J"+t,remain:()=>"",
 row:(k,v)=>"<div>"+k+" "+v+"</div>",card:(k,v)=>"<section>"+k+v+"</section>",button:(k,s,attrs)=>'<button data-a="'+k+'" '+attrs+'>'+s+'</button>',
 modal:s=>ctx.markup=s});
const U=vm.runInContext(fs.readFileSync("web/atlas/gpu-compute.js","utf8")+"\n;({gpuPatchDom,gpuOrderModal,gpuPanel})",ctx);
class Node{
 constructor(name,data="",attrs={}){this.nodeType=name==="#text"?3:1;this.nodeName=name;this.data=data;this.attrs={...attrs};this.childNodes=[];this.parentNode=null;}
 get dataset(){return Object.fromEntries(Object.entries(this.attrs).filter(([k])=>k.startsWith("data-")).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase()),v]));}
 get attributes(){return Object.entries(this.attrs).map(([name,value])=>({name,value}));}
 get firstChild(){return this.childNodes[0]??null;}
 get nextSibling(){return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this)+1]??null;}
 insertBefore(n,b){if(n.parentNode)n.remove();let i=b?this.childNodes.indexOf(b):this.childNodes.length;this.childNodes.splice(i,0,n);n.parentNode=this;return n;}
 remove(){const p=this.parentNode;if(!p)return;p.childNodes.splice(p.childNodes.indexOf(this),1);this.parentNode=null;}
 cloneNode(deep){const copy=new Node(this.nodeName,this.data,this.attrs);if(deep)for(const n of this.childNodes)copy.insertBefore(n.cloneNode(true),null);return copy;}
 setAttribute(k,v){this.attrs[k]=v;} hasAttribute(k){return Object.hasOwn(this.attrs,k);} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];}
}
function node(name,attrs,...children){const d=new Node(name,"",attrs);for(const n of children)d.insertBefore(typeof n==="string"?new Node("#text",n):n,null);return d;}
const aCard=(id,msg)=>node("ARTICLE",{"data-gpu-key":"offer-"+id},node("P",{},msg),node("BUTTON",{"data-a":"gpu-client-review","data-id":"1","data-offer":String(id)},"Examiner avec la baie 1"));
const old=node("DIV",{},aCard(1,"Ancien"),aCard(2,"Ancien"));
const card=old.childNodes[1], control=card.childNodes[1];
for(let step=0;step<12;step++)U.gpuPatchDom(old,node("DIV",{},aCard(1,"Relevé "+step),aCard(2,"Relevé "+step)));
a.equal(old.childNodes.length,2);a.equal(old.childNodes[1],card);a.equal(old.childNodes[1].childNodes[1],control);
U.gpuPatchDom(old,node("DIV",{},aCard(2,"Relevé demain"),aCard(3,"Nouvelle offre")));
a.equal(old.childNodes[0],card);a.equal(old.childNodes[0].childNodes[1],control);
a.equal(old.childNodes[1].dataset.gpuKey,"offer-3");a.equal(old.childNodes.length,2);
const quote={id:"gq-cur",rack:2,offer:41,client:"Institut",volume:320,hours:24,total:.94,penalty:.21,expires:576,status:"issued"};
U.gpuOrderModal(quote,true);
a.match(ctx.markup,/Nº 2/);a.match(ctx.markup,/data-a="gpu-client-confirm".*data-quote="gq-cur"/s);
U.gpuOrderModal(quote,false);
a.doesNotMatch(ctx.markup,/gpu-client-confirm/);a.match(ctx.markup,/Statut à vérifier/);a.match(ctx.markup,/Vérifier le statut/);
const rack={id:2,spec:{label:"GPU de test",vram:48,kw:.58},at:0,end:700,count:16,mode:"surplus",ready:true,execution:"surplus",powerKW:0,stepGPUh:0,retainedGPUh:170,deal:"lease",cost:9};
const panel=U.gpuPanel({t:20},{racks:[rack],offers:[],jobs:[],orders:[quote],marketAt:288,power:0,imports:0,totals:{receipts:0,direct:0,penalties:0,capex:9},book:[]});
a.match(panel,/En attente de surplus/);a.match(panel,/0 kW · 0 GPU·h/);a.match(panel,/170 GPU·h/);a.match(panel,/Location payée à la commande/);
console.log("PASS : nœuds de cartes et boutons stables, devis précis, statut en lecture seule et définition distincte des GPU·h.");
