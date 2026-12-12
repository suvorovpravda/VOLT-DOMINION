const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const modelModules=require("./test-model-modules.cjs");
const file=fs.readFileSync("web/atlas/europe.js","utf8");
const render=vm.runInNewContext(modelModules+file+`
({draw:(opts,key=null,layer="rivals",asset=null)=>{euroLayer=layer;euroRivalKey=key;euAssetId=asset;return euroAtlas(opts);},atlasRivalKey,euroIgnState,euroLimitIgn,euroIgnCoverage})`,{
 window:{addEventListener(){}},document:{addEventListener(){}}, EURO_DATA:{bounds:[-25,30,45,75],towns:[]}, snapshot:{game:{hq:"aix"}},eoMode:false,eoPendingPoint:null,eoCampaignPoint:null,eoPoint:null,eoPointArmed:false,
 caseMoment:t=>"J "+t,money:String,e:String,unit:(n,u)=>n+" "+u,button:(act,label)=>act+":"+label,assetMapState:{on:"En service",build:"En chantier"},assetMapSymbol:{solar:"☀"}
});
const site={z:0,geo:[5.44,43.53],name:"Pays d’Aix"};
const a1={id:1,z:0,title:"Parc solaire",k:"solar",ready:"on"};
const rival={i:1,z:0,name:"La Rhodanienne",geo:site.geo,place:site.name,capacity:45};
const base={...rival,ownership:"base"}, project={...rival,ownership:"project"};
const opts={key:"demo",scope:"local",items:[site],selected:0,assets:[a1],mineSites:[{id:7,z:0}],rivals:[base,project]};
const html=render.draw(opts,render.atlasRivalKey(project));
a.match(html,/Qui possède quoi/);a.match(html,/Ton parc et les rivaux/);
a.match(html,/Ton groupe : Parc solaire · En exploitation/);a.match(html,/1 lot de minage sur site · Pays d’Aix/);
a.match(html,/data-k="base" data-z="0"/);
a.match(html,/data-k="project" data-z="0"[^>]+aria-pressed="true"/);
a.match(html,/Base rivale/);a.match(html,/Projet annoncé/);
a.doesNotMatch(html,/45 MW/,"la capacité du groupe ne se répète pas sur les points");
const region=render.draw({...opts,key:"demo-fr",scope:"france",items:[{...site,id:"aix"}],assetSites:[site]});
a.match(region,/Ton groupe : 1 ouvrage dans le secteur Pays d’Aix/);
for(const scope of ["europe","france"]){
 const overview={...opts,key:"install-"+scope,scope,items:[{...site,id:"aix"}],assetSites:[site]};
 const shown=render.draw(overview,null,"assets");
 a.match(shown,/Installations par secteur/);
 a.match(shown,/class="eu-asset-pin eu-owner-count" data-a="eu-asset" data-id="-1" data-z="0"[^>]*>▣ 1<\/button>/);
 a.doesNotMatch(shown,/eu-rival-dot|1 lot de minage/);
 const hidden=render.draw({...overview,assetSites:[]},null,"assets");
 a.doesNotMatch(hidden,/eu-owner-count/);
}
const list=render.draw(opts,null,"assets",-1);
a.match(list,/<h3>1 ouvrage · Pays d’Aix<\/h3>/);
a.match(list,/eu-asset:Parc solaire/);
const rivalsDefault=render.draw(opts,render.atlasRivalKey(base),"base");
a.match(rivalsDefault,/class="eu-rival-name">La Rhodanienne</);
a.match(rivalsDefault,/id=euro-selection[\s\S]*?<h3>La Rhodanienne<\/h3>/);
a.match(rivalsDefault,/Ouvrir le dossier de La Rhodanienne/);
const asset=render.draw(opts,null,"assets",1);
a.match(asset,/id=euro-selection[\s\S]*?<h3>Parc solaire<\/h3>/);
a.match(asset,/Ouvrir cette installation/);
const full=render.draw({...opts,assets:Array.from({length:11},(_,i)=>({...a1,id:i+1}))},null,"assets",-1);
a.match(full,/data-id="-1" data-z="0"[^>]*>\+3<\/button>/);
a.match(full,/11 ouvrages · Pays d’Aix/);
const chia={id:1,z:0,title:"Ferme Chia nº 1",k:"chia",kind:"chia",ready:"on",out:null};
const mixed=render.draw({...opts,assets:[a1,chia]},null,"assets",-1);
a.match(mixed,/data-a="workspace-target" data-v="mining" data-k="chia"[^>]*aria-label="Ferme Chia nº 1/);
a.match(mixed,/<h3>1 ouvrage · Pays d’Aix<\/h3>/);
a.doesNotMatch(mixed,/eu-asset:Ferme Chia/);
const lines=render.draw({...opts,items:[site,{z:1,name:"Est",geo:[5.7,43.5],linked:true}],locks:[{z:1,mw:4,netMW:-4,capacity:10}]},null,"assets");
a.match(lines,/eu-line-live/);
a.doesNotMatch(lines,/eu-line-locked/);
a.match(lines,/Flux net.*4 MW vers le secteur.*10 MW/);
a.doesNotMatch(lines,/réservés au stockage/);
a.match(mixed,/XCH : ferme Chia du groupe/);
const saturated=render.draw({...opts,items:[site,{z:1,name:"Est",geo:[5.7,43.5],linked:true}],
 routes:[{z:1,linked:true,distanceKm:30,legs:[{from:{lon:5.44,lat:43.53},to:{lon:5.7,lat:43.5}}]}],
 locks:[{z:1,mw:10,netMW:10,capacity:10}]},null,"assets");
a.match(saturated,/eu-built-route eu-line-locked/);
a.match(saturated,/Flux net.*10 MW vers le siège.*10 MW/);

const partial=render.euroIgnState(true,{x:0,y:50,w:100},1,[0,0,100,100]);
a.equal(partial.visible,true);a.equal(partial.complete,false);
a.equal(render.euroIgnState(true,{x:-100,y:50,w:100},1,[0,0,100,100]).visible,false);
a.equal(render.euroIgnState(false,{x:50,y:50,w:100},1,[0,0,100,100]).visible,false);
const limits=[0,0,100,60];
for(const aspect of [.55,1.8,2.6])for(const before of [{x:-100,y:400,w:1000},{x:90,y:1,w:20},{x:50,y:30,w:80}]){
 const after=render.euroLimitIgn({...before},aspect,limits);
 a.ok(render.euroIgnCoverage(after,aspect,limits)>.99999,"toute la fenêtre reste dans le fond IGN");
 a.ok(after.w<=Math.min(100,60*aspect));
}
console.log("PASS : ouvrages propres et marqueurs publics rivaux, légende, sélection distincte et vue France.");
