"use strict";
const fs=require("node:fs"),vm=require("node:vm"),a=require("node:assert/strict");
const env={document:{addEventListener(){}},window:{addEventListener(){}},EURO_DATA:{bounds:[-25,30,45,75],towns:[]},Intl,e:String,
 unit:(n,u)=>n==null?"—":n+" "+u,money:n=>n+" k€",caseMoment:t=>"J1 · "+t,
 card:(h,b)=>"<section><h2>"+h+"</h2>"+b+"</section>",button:(a,l,x="")=>'<button data-a="'+a+'" '+x+'>'+l+'</button>'};
const code=["europe","empire-ui"].map(k=>fs.readFileSync("web/atlas/"+k+".js","utf8")).join("\n");
const api=vm.runInNewContext(code+`\n({ guide:atlasScopeGuide, state:atlasSectorAuthority,
 compare:(all,base,selected,keys,scope)=>{euroCompare=keys;return euroComparePanel(all,base,selected,scope);}, chia:atlasChiaSector })`,env);
const europe=api.guide("europe",{t:40,status:"active"},true);
a.match(europe,/Prospection/);
a.match(europe,/Horloge simulée/);
a.match(europe,/Horodatage propre aux sources/);
a.match(api.guide("france",{t:40},false),/Pôles du jeu en France/);
const local=api.guide("local",{t:40},false);
a.match(local,/Exploitation/);
a.match(local,/secteur raccordé/);
a.match(api.state({owned:true,linked:true}).label,/Exploitable/);
a.match(api.state({owned:true,linked:false}).label,/À raccorder/);
a.match(api.state({owned:true,linked:false,link:47}).label,/Raccordement en cours/);
a.match(api.state({owned:false,linked:false,bid:49}).label,/Offre en instruction/);
a.match(api.state({owned:false,linked:false}).label,/Non exploitable/);
const row=(key,name)=>({key,name,rows:[["Demande","12 MW"]]});
const aix=row("hub-aix","Aix"),lyon=row("hub-lyon","Lyon"),madrid=row("hub-madrid","Madrid");
a.doesNotMatch(api.compare([aix,lyon],aix,aix,[],"france"),/Lyon|Site affiché/);
const cross=api.compare([aix,lyon],madrid,lyon,["hub-londres"],"france");
a.match(cross,/Référence hors périmètre/);
a.match(cross,/Lyon/);
a.match(cross,/1 site épinglé hors périmètre/);
a.doesNotMatch(cross,/construction autorisée|data-k="hub-londres"/i);
const farms=api.chia({mapAssets:[{id:1,k:"solar",z:0,out:7},{id:1,k:"chia",z:0,loadMW:.000062},{id:2,k:"chia",z:1,loadMW:.000104}]},{z:0,name:"Aix"});
a.match(farms,/Ferme n° 1/);
a.match(farms,/62 W/);
a.match(farms,/data-v="mining" data-k="chia"/);
a.doesNotMatch(farms,/Ferme n° 2|>7 MW/);
console.log("PASS Atlas : trois portées, droits affichés, deux horloges, sites comparés sans sélection inventée, Chia sectorisée.");
