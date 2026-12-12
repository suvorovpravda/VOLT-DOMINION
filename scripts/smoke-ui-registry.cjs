const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,"..");
const source=fs.readFileSync(path.join(root,"dist/server/index.js"),"utf8");
const raw=source.match(/^const CLIENT=(.*);$/m);
assert.ok(raw);
const client=JSON.parse(raw[1]);
const registry=fs.readFileSync(path.join(root,"web/ui/registry.js"),"utf8");
const shell=fs.readFileSync(path.join(root,"web/ui/shell.js"),"utf8");
const manifest=JSON.parse(client.match(/^const VOLT_UI_MANIFEST=(.*);$/m)[1]);
const render=data=>vm.runInNewContext(registry+"\n"+shell+"\nthis.reg=uiRegistry;this.dock=uiShellDockMarkup;this.tabs=uiShellTabsMarkup;this.search=uiShellSearch;this.catalog=uiShellCatalogMarkup;({reg,dock,tabs,search,catalog});",{
 VOLT_UI_MANIFEST:data,e:String,voltAppIcon:()=>"•"
});
const normal=render(manifest);
assert.equal(normal.reg.match("#poste-mining/room/42").params.id,"42");
assert.equal(normal.reg.match("#poste-mining/room/00"),null);
assert.equal(normal.reg.match("#service-records").module.legacy.directory,"records");
assert.equal(normal.reg.forLegacy("market","statement").appId,"bank");
assert.match(normal.tabs("bank","bank.market-statement"),/Relevé du compte/);
assert.ok(Object.isFrozen(normal.reg.modules[0].route.aliases));

const fixture=fs.mkdtempSync(path.join(os.tmpdir(),"volt-registry-"));
try {
 fs.cpSync(path.join(root,"ui"),path.join(fixture,"ui"),{recursive:true});
 fs.mkdirSync(path.join(fixture,"scripts"));
 for(const f of ["ui_registry.py","build.py"])fs.copyFileSync(path.join(root,"scripts",f),path.join(fixture,"scripts",f));
 const puts=(dir,name,value)=>fs.writeFileSync(path.join(fixture,"ui",dir,name+".json"),JSON.stringify(value));
 const extra={schemaVersion:1,id:"essai.donnees",appId:"essai",label:"Données témoin",order:0,route:{path:"/app/essai.donnees",aliases:[]},nav:{placement:"tab",keywords:["testdex"],shortcut:"Alt+Shift+G"},legacy:{view:"overview"}};
 const newApp={...manifest.apps[0],id:"essai",label:"App témoin",theme:"atlas",defaultRoute:extra.id,order:999};
 puts("apps","essai",newApp);puts("modules","essai.donnees",extra);
 const build=()=>spawnSync("python3",["-B","-c","from pathlib import Path;from ui_registry import compile_registry;import json; print(json.dumps(compile_registry(Path('..'))))"],{cwd:path.join(fixture,"scripts"),encoding:"utf8"});
 const success=build();assert.equal(success.status,0,success.stderr);
 const model=render(JSON.parse(success.stdout));
 assert.match(model.dock(),/App témoin/);
 assert.match(model.catalog(),/App témoin/);
 assert.match(model.tabs("essai",extra.id),/Données témoin/);
 assert.equal(model.search("testdex")[0].theme,"atlas");
 assert.equal(model.reg.match("#/app/essai.donnees").module.id,extra.id);
 for(const [type,duplicate] of [
  ["id",{...extra,route:{path:"/app/essai.clone",aliases:[]}}],["route",{...extra,id:"essai.clone"}],
  ["alias",{...extra,id:"essai.clone",route:{path:"/app/essai.clone",aliases:["#poste-mining"]},nav:{...extra.nav,shortcut:null}}],
  ["shortcut",{...extra,id:"essai.clone",route:{path:"/app/essai.clone",aliases:[]}}]
 ]){
  puts("modules","collision",duplicate);
  const x=spawnSync("python3",["-B","scripts/build.py"],{cwd:fixture,encoding:"utf8"});
  assert.notEqual(x.status,0);
  assert.match(x.stderr,new RegExp("duplicate "+type));
  assert.equal(fs.existsSync(path.join(fixture,"dist")),false,"Validation avant d’écrire le build");
 }
}finally{fs.rmSync(fixture,{recursive:true,force:true});}
console.log("PASS registre réel : extension dans Dock, lanceur, onglets, Spotlight et thème ; collisions ID, chemin, alias et raccourci refusées au build.");
