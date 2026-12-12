const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),{execFileSync}=require("node:child_process");
const baseline=process.argv[2]; a.ok(baseline,"indique le dépôt qui contient la V98");
const files=manifest=>[...manifest.match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>m[1]);
const load=read=>vm.runInNewContext(files(read("scripts/build.py")).map(read).join("\n")+"\nGRID");
const old=load(f=>execFileSync("git",["-C",baseline,"show","4eea7ff:"+f],{encoding:"utf8",maxBuffer:8e6}));
const fresh=load(f=>fs.readFileSync(f,"utf8"));
function close(x,y,path=""){
  if(typeof x==="number"&&typeof y==="number"){a.ok(Math.abs(x-y)<1e-7,path+": "+x+" != "+y);return;}
  if(x&&y&&typeof x==="object"&&typeof y==="object"){a.deepEqual(Object.keys(x),Object.keys(y),path);Object.keys(x).forEach(k=>close(x[k],y[k],path+"."+k));return;}
  a.equal(x,y,path);
}
const metrics=p=>Object.fromEntries(["charged","discharged","spot","net","gross","imported","shortage","served","charge","batteryBalances","storageLines"].map(k=>[k,p[k]]));
for(const mode of ["stop","charge","discharge","auto"]){
 for(const cash of [-591,5000]) {
  const original=old.configure(old.campaign("normal","solo"),"aix","easy","producer",{guide:false});
  original.cash=cash;original.storageMode=mode;original.marketOn=true;
  original.plants.push({id:800,k:"battery",z:0,on:true,readyAt:0,wear:94,wireAt:0,repairUntil:0});
  original.batteryBalances={800:9};
  const previous=structuredClone(original),next=structuredClone(original);
  for(let i=0;i<24;i++){
   close(metrics(fresh.preview(next)),metrics(old.preview(previous)),mode+" / projection "+i);
   fresh.tick(next);old.tick(previous);
   close(next,previous,mode+" / sauvegarde "+i);
  }
 }
}
console.log("PASS : 192 pas V98 avant activation ; mêmes champs et valeurs à 1e-7 près.");
