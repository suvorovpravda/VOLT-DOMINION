const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync("web/ui/atlas-vector.js","utf8");
const {atlasVectorData}=vm.runInNewContext(src+"\n({atlasVectorData})");
const raw={hubs:[{id:"aix",geo:[5.45,43.53],country:"France",name:"Aix"},{id:"berlin",geo:[13.39,52.51],country:"Allemagne",name:"Berlin"}],zones:[{z:0,geo:[5.45,43.53],owned:true,linked:true,name:"Aix"},{z:1,geo:[5.14,43.47],owned:true,linked:false,name:"Berre"}],mapAssets:[{id:4,k:"gas",title:"Groupe",z:1},{id:4,k:"chia",kind:"chia",title:"Ferme XCH",z:1,loadMW:0.000062},{id:5,k:"chia",kind:"chia",z:99}],routes:[{z:1,linked:false,legs:[{from:{lon:5.45,lat:43.53},to:{lon:5.14,lat:43.47}}]}]};
function f(k){return atlasVectorData(raw,k,"aix").features;}
a.deepEqual(JSON.parse(JSON.stringify(f("france").map(x=>x.id))),["hub:aix","asset:gas:1:4","asset:chia:1:4","link:1"]);
const local=f("local"),farm=local.find(x=>x.id==="asset:chia:1:4"),sector=local.find(x=>x.id==="sector:1");
a.equal(farm.properties.loadMW,raw.mapAssets[1].loadMW);
a.deepEqual(JSON.parse(JSON.stringify(farm.geometry.coordinates)),raw.zones[1].geo);
a.equal(sector.properties.owned,true);a.equal(sector.properties.linked,false);a.equal(f("europe").filter(x=>x.properties.kind==="hub").length,2);
a.equal(local.filter(x=>x.properties.kind==="chia").length,1);
a.equal(local.find(x=>x.id==="link:1").geometry.coordinates.length,2);
console.log("PASS : exactes coordonnées, états de secteur, identités typées et marqueur Chia ; pas de calcul métier.");
