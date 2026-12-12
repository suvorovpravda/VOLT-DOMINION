const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const dead=/\b(?:pc-nav-(?:line|lower|categories|tools|local|path)|pc-location)\b/;
const files=[];
function walk(dir){
 for(const d of fs.readdirSync(dir,{withFileTypes:true})){
  const name=path.join(dir,d.name);
  if(d.isDirectory())walk(name);else if(/\.(?:js|mjs|html|json)$/.test(name))files.push(name);
 }
}
walk("web");walk("ui");
for(const file of files)assert.doesNotMatch(fs.readFileSync(file,"utf8"),dead,file);
for(const name of ["pc-desk.css","desktop-toolbar.css"]){
 const css=fs.readFileSync("web/atlas/"+name,"utf8");
 assert.doesNotMatch(css,dead,name);
 assert.match(css,/\.pc-nav-pages\b/,name+" garde les règles partagées");
}
const markup=fs.readFileSync("web/atlas/pc-desk.js","utf8");
assert.match(markup,/pc-nav-shell/);
assert.match(markup,/\bid=pc-nav-pages\s+class=pc-nav-tree-posts\b/);
assert.match(markup,/\bpc-nav-tree-sections\b/);
assert.match(fs.readFileSync("web/index.html","utf8"),/id="volt-system-menu"/);
console.log("PASS : sélecteurs historiques sans producteur retirés, arbre et menu de repli conservés.");
