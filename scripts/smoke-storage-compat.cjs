const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),{execFileSync}=require("node:child_process");
const baseline=process.argv[2]; a.ok(baseline,"indique le dépôt qui contient la V98");
const files=manifest=>[...manifest.match(/^inputs=\[(.*)\]$/m)[1].matchAll(/root\/'([^']+)'/g)].map(m=>m[1]);
const load=read=>vm.runInNewContext(files(read("scripts/build.py")).map(read).join("\n")+"\nGRID");
const old=load(f=>execFileSync("git",["-C",baseline,"show","4eea7ff:"+f],{encoding:"utf8",maxBuffer:8e6}));
const fresh=load(f=>fs.readFileSync(f,"utf8"));
const metrics=p=>Object.fromEntries(["charged","discharged","spot","net","gross","imported","shortage","served","charge","batteryBalances","storageLines"].map(k=>[k,p[k]]));
for(const mode of ["stop","charge","discharge","auto"]){
 for(const cash of [-591,5000]) {
  const original=old.configure(old.campaign("normal","solo"),"aix","easy","producer",{guide:false});
  original.cash=cash;original.storageMode=mode;original.marketOn=true;
  original.plants.push({id:800,k:"battery",z:0,on:true,readyAt:0,wear:94,wireAt:0,repairUntil:0});
  original.batteryBalances={800:9};
  const previous=structuredClone(original),next=structuredClone(original);
  for(let i=0;i<24;i++){
   a.equal(JSON.stringify(metrics(fresh.preview(next))),JSON.stringify(metrics(old.preview(previous))),mode+" pas "+i);
   fresh.tick(next);old.tick(previous);
   a.equal(JSON.stringify(next),JSON.stringify(previous),mode+" : aucune modification du comportement avant activation");
  }
 }
}
console.log("PASS : 192 pas V98 avant activation ; état, caisse, flux et stockage identiques.");
