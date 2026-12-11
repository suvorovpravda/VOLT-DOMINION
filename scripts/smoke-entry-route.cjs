const a=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const s=fs.readFileSync("web/atlas/pc-desk.js","utf8"), client=fs.readFileSync("web/client.js","utf8");
const published=vm.runInNewContext(client.match(/const views=(\{[^\n]+\});/)[1].replace(/^\{/,"({")+")");
const origin="https://example.test",location={href:origin+"/?f=1&volt-actualiser=ancienne#poste-fuels",hash:"#poste-fuels"};
let cleaned, newLinks=[], scrolled=[], shows=0, reads=0;
const listeners={}, page={querySelector:sel=>({scrollIntoView:()=>scrolled.push(sel),focus(){}}),replaceChildren(){}},nav={querySelector:()=>({focus(){}})};
const history={state:{volt:true},replaceState(state,_title,url){cleaned=url;move(state,url);},pushState(state,_title,url){newLinks.push(url);move(state,url);}};
function move(state,url){location.href=new URL(url,location.href).href;location.hash=new URL(url,location.href).hash;history.state=state;}
const ctx=vm.createContext({URL,location,history,views:published,hubView:"overview",hubScreen:"home",active:true,tab:"mining",eoMode:false,
 mapscope:"europe",mineTab:"fleet",vdArenaMode:"market",vdBankTab:"overview",bankPortalSelect(part){ctx.vdBankTab=part;},window:{addEventListener(ev,fn){listeners[ev]=fn;}},
 $:id=>({viewpanel:page,nav,modal:{open:false}}[id]),button:(a,title,attrs)=>'<button data-a="'+a+'" '+attrs+'>'+title+'</button>',icon:()=>"",e:String,navigation(){},read(){reads++;},show(){shows++;}
});
vm.runInContext(s,ctx);
const run=code=>vm.runInContext(code,ctx);
a.equal(run("pcEntry({hq:'aix'})"),"fuels");a.equal(cleaned,"/?f=1#poste-fuels");
a.equal(run("pcEntry({hq:null})"),null);
location.hash="#poste-inconnu";a.equal(run("pcEntry({hq:'aix'})"),null);
location.hash="#poste-mining/invalid";a.equal(run("pcEntry({hq:'aix'})"),"mining");a.equal(ctx.mineTab,"fleet");
location.hash="";a.equal(run("pcEntry({hq:'aix'})"),null);
location.hash="#poste-mining/configure";a.equal(run("pcEntry({hq:'aix'})"),"mining");a.equal(ctx.mineTab,"configure");
const mining=run("pcNavigateMarkup('mining')");
a.match(mining,/Actifs[\s\S]+Atelier de minage[\s\S]+Nouveau lot/);a.match(mining,/pc-part data-v="mining" data-k="configure" aria-current="location"/);
a.match(mining,/aria-current="page"/);a.doesNotMatch(mining,/data-v="projects"/);
ctx.hubScreen="game";ctx.snapshot={view:"mining",game:{hq:"aix"}};
run("pcRouteSync('mining');pcGoPart('mining','sites');pcRouteSync('mining')");
a.equal(shows,1);a.equal(ctx.mineTab,"sites");a.equal(newLinks.at(-1),"#poste-mining/sites");
location.hash="#poste-mining/configure";listeners.popstate({state:{volt:true,idx:0}});
a.equal(shows,2);a.equal(reads,0);a.equal(ctx.mineTab,"configure");
run("pcSelectGroup('network');pcRouteSync('mining')");
a.equal(newLinks.at(-1),"#service-network");
const adjacent=run("pcNavigateMarkup('mining')");
a.match(adjacent,/Réseau[\s\S]+Vue d’ensemble/);
a.doesNotMatch(adjacent,/data-a=pc-part data-v="mining"/);
const directory=run("pcDirectoryMarkup({speed:4})");
a.match(directory,/Construire et conduire/);
a.match(directory,/data-a=view data-v="projects"/);
a.match(directory,/data-a="pc-part" type="button" data-v="map" data-k="local"/);
const otherServices={enterprise:"Piloter l’entreprise",network:"Construire et conduire",energy:"Négocier l’énergie",assets:"Développer les actifs",records:"Suivre les dossiers"};
for(const [key,heading] of Object.entries(otherServices)){
 location.hash="#service-"+key;
 a.ok(run("pcEntry({hq:'aix'})"));
 a.equal(run("pcDirectory"),key);
 const html=run("pcDirectoryMarkup({speed:0})");
 a.ok(html.includes(heading)&&html.includes("pc-directory--"+key));
}
location.hash="#service-inconnu";a.equal(run("pcEntry({hq:'aix'})"),null);a.equal(run("pcDirectory"),null);
location.hash="#service-assets";listeners.popstate({state:{idx:2}});
a.equal(run("pcDirectory"),"assets");
run("pcGo('mining');pcRouteSync('mining')");
a.equal(run("pcDirectory"),null);
a.match(newLinks.at(-1),/#poste-mining/);
location.hash="#poste-fuels/h2";a.equal(run("pcEntry({hq:'aix'})"),"fuels");run("pcJumpSection('fuels')");
a.equal(scrolled.at(-1),"#gas-electrolysers");
location.hash="#poste-projects/municipal";a.equal(run("pcEntry({hq:'aix'})"),"projects");run("pcJumpSection('projects')");
a.equal(scrolled.at(-1),".layout > aside.stack > .card:last-child");
location.hash="#poste-market/credit";a.equal(run("pcEntry({hq:'aix'})"),"market");a.equal(ctx.vdBankTab,"credit");
location.hash="#poste-map/local";a.equal(run("pcEntry({hq:'aix'})"),"map");a.equal(ctx.mapscope,"local");
location.hash="#poste-arena/intelligence";a.equal(run("pcEntry({hq:'aix'})"),"arena");a.equal(ctx.vdArenaMode,"intelligence");
console.log("PASS : accès direct, sous-sections réelles, ménage de l’URL, rubriques, retour et reprise du sous-menu.");

location.hash="#poste-mining/room/9";a.equal(run("pcEntry({hq:'aix'})"),"mining");
a.equal(run("mineRoomId"),9);a.equal(ctx.mineTab,"room");
run("pcRouteSync('mining')");a.equal(location.hash,"#poste-mining/room/9");
location.hash="#poste-mining/room/0";a.equal(run("pcReadLocation()"),null);
location.hash="#poste-projects/mining";a.equal(run("pcEntry({hq:'aix'})"),"projects");
run("pcJumpSection('projects')");a.equal(scrolled.at(-1),"#mining-project-files");
