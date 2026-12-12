"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=process.env.VOLT_SOURCE??process.cwd(),file=x=>fs.readFileSync(path.join(root,x),"utf8");
const client=file("web/client.js"), dialog={open:false,innerHTML:"",showModal(){this.open=true;},close(){this.open=false;}};
const stored=new Map(),calls=[], warnings=[];
let apiReply;
const h="hw-"+"1".repeat(32),h2="hw-"+"2".repeat(32),g="gq-"+"1".repeat(32),g2="gq-"+"2".repeat(32);
const portal={checked:true};const ctx=vm.createContext({
 active:true,busy:false,tab:"mining",mineTab:"compute",hubScreen:"game",pcDirectory:null,pcPart:()=>ctx.mineTab,
 location:{hash:"#poste-mining/compute"},window:{addEventListener(){}},document:{addEventListener(){},activeElement:null},
 $:k=>k==="modal"?dialog:k==="gpu-power-risk-ack"?portal:{},e:String,row:(k,v)=>k+" "+v,
 button:(k,l,a)=>`<button data-a="${k}" ${a}>${l}</button>`,unit:(v,u)=>v+" "+u,
 caseMoment:t=>"t="+t,read:async()=>{},toast:x=>warnings.push(x),
 api:async(p,x)=>{calls.push({p,x});return apiReply(p,x);},
 sessionStorage:{setItem:(k,v)=>stored.set(k,v),getItem:k=>stored.get(k)??null,removeItem:k=>stored.delete(k)},
 localStorage:{setItem:(k,v)=>stored.set(k,v),getItem:k=>stored.get(k)??null,removeItem:k=>stored.delete(k)}});
const core=client.slice(client.indexOf("let voltDialogSession="),client.indexOf("function openRotate()"));
vm.runInContext(core+"\n"+file("web/atlas/gpu-compute.js")+"\n"+file("web/atlas/mining-console.js"),ctx);
const ctl=id=>({dataset:{quote:id},isConnected:true,disabled:false});
const pending=(key,id)=>a.equal(stored.get(key),id);
const last=(p,op,id)=>{const got=calls.at(-1);a.equal(got.p,p);a.equal(got.x.op,op);a.equal(got.x.id,id);};
const hold=()=>{let resolve;const wait=new Promise(r=>{resolve=r;});return {wait,resolve};};
const hardware=(status,id=h)=>({order:{id,status,family:"chia",capacityTB:1,quantity:1,cost:.1188,supply:"Aix",hours:12}});
const gpu=(status,id=g)=>({order:{id,status,client:"Entreprise test",rack:3,total:2,penalty:.3,volume:60,hours:3,expires:50}});
(async()=>{
 let d=hold();apiReply=()=>d.wait;let p=ctx.hardwareIssueUi({type:"chiaOrder",k:"one",site:0});
 last("/api/play","hardwareIssue",undefined);
 ctx.modal("<h2>Pause</h2>");d.resolve(hardware("issued"));await p;
 a.match(dialog.innerHTML,/Pause/,"Un devis matériel tardif ne remplace pas Pause");
 dialog.close();apiReply=()=>{throw Error("réponse perdue");};
 await ctx.hardwareConfirmUi(ctl(h));pending("vd.hardware.pending",h);
 last("/api/play","hardwareConfirm",h);
 apiReply=()=>({order:{status:"missing"}});
 await ctx.hardwareConfirmUi(ctl(h2));last("/api/hardware/status",undefined,h);pending("vd.hardware.pending",h);
 apiReply=()=>hardware("completed");await ctx.hardwareStatusUi(h);
 pending("vd.hardware.pending",undefined);a.match(dialog.innerHTML,/Débit enregistré/);
 dialog.close();d=hold();apiReply=()=>d.wait;p=ctx.gpuIssueUi({id:3,offer:5});
 last("/api/play","gpuIssue",3);ctx.modal("<h2>Pause</h2>");d.resolve(gpu("issued"));await p;a.match(dialog.innerHTML,/Pause/);
 dialog.close();apiReply=()=>{throw Error("réponse perdue");};
 await ctx.gpuConfirmUi(ctl(g));pending("vd.gpu.pending",g);
 last("/api/play","gpuConfirm",g);a.equal(calls.at(-1).x.acceptPowerRisk,true);
 apiReply=()=>gpu("issued");await ctx.gpuConfirmUi(ctl(g2));last("/api/gpu/status",undefined,g);
 pending("vd.gpu.pending",g);a.match(dialog.innerHTML,/Signer ce devis/);
 d=hold();apiReply=()=>d.wait;p=ctx.gpuConfirmUi(ctl(g));
 ctx.modal("<h2>Pause</h2>");d.resolve(gpu("signed"));await p;
 a.match(dialog.innerHTML,/Pause/);pending("vd.gpu.pending",undefined);
 for(const [part,title] of Object.entries({fleet:"Exploitation",configure:"Nouveau lot",sites:"Implantations",market:"Marché du matériel",networks:"Pools et calcul",compute:"Calcul GPU",chia:"Farming Chia",wallet:"Portefeuille miné"})){
  const html=ctx.mineOSHeading({t:27},part);a.match(html,new RegExp(title));a.match(html,/Relevé serveur · t=27/);
 }
 console.log("PASS : 8 vues Minage avec relevé serveur ; devis matériel/GPU tardifs ignorés, reprise de la même référence après perte réseau, aucune seconde signature implicite.");
})().catch(e=>{console.error(e);process.exitCode=1;});
