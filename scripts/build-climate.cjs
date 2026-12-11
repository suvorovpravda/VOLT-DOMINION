// Summarise the replay's hourly weather; figures are 2025 samples, not climate normals.
const fs=require("node:fs"),vm=require("node:vm");
const input=["history-2025.js","hubs.js","region-archive.js"].map(p=>fs.readFileSync("engine/"+p,"utf8")).join("\n");
const {places,source}=vm.runInNewContext(input+";({places:regionBook,source:{aix:ARCHIVE.weather[0], ...REGION_ARCHIVE.series}})");
const profile={};
for(const [id,zones] of Object.entries(places)){
 const rows=source[id];if(!rows?.length)throw new Error("Missing weather: "+id);
 const mean=c=>rows.reduce((s,r)=>s+r[c],0)/rows.length;
 const wind=mean(3), sun=mean(5)*.024;
 profile[id]={wind:Math.round(wind*10)/10,sun:Math.round(sun*10)/10,hours:rows.length};
}
fs.writeFileSync("engine/climate-2025.js","const REGION_CLIMATE="+JSON.stringify(profile)+";\n");
