import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const phases=['strategique','transition','inspection'];
const metrics=['frame','cpu','gpu'];
const keys=['profile','engine','renderer','width_px','height_px','msaa','render_scale','nominal_hz','frames'];
export function compare(windows,mac){
 if(windows.os!=='Windows'||mac.os!=='macOS')throw Error('Deux mesures natives requises : Windows puis macOS.');
 if(windows.renderer!=='forward_plus'||mac.renderer!=='forward_plus')throw Error('Forward+ requis pour les deux mesures.');
 if(windows.profile!=='aix-forward-plus-v1'||windows.width_px!==1600||windows.height_px!==900||windows.frames!==900)throw Error('Le profil de référence est 900 images à 1600 × 900.');
 for(const k of keys)if(windows[k]===undefined||windows[k]!==mac[k])throw Error('Mesures non comparables : '+k);
 if(windows.vsync_reported!==mac.vsync_reported)throw Error('VSync différent : les temps d’image ne sont pas comparables.');
 const rows=[];
 for(const phase of phases)for(const metric of metrics){
  const a=windows.summary?.[phase]?.[metric],b=mac.summary?.[phase]?.[metric];
  for(const stat of [a,b])if(!stat||stat.valid<290||!['p50_ms','p95_ms','p99_ms','max_ms'].every(k=>Number.isFinite(stat[k])&&stat[k]>0))throw Error('Mesures incomplètes : '+phase+'/'+metric);
  rows.push({phase,metric,windows_p95_ms:a.p95_ms,mac_p95_ms:b.p95_ms,delta_mac_pct:(b.p95_ms/a.p95_ms-1)*100,windows_max_ms:a.max_ms,mac_max_ms:b.max_ms});
 }
 return rows;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
  const [a,b]=process.argv.slice(2);
  if(!a||!b)throw Error('Usage : node benchmark/compare.mjs perf_windows.json perf_macos.json');
  const load=async path=>JSON.parse(await readFile(path,'utf8'));
  console.table(compare(await load(a),await load(b)));
 }catch(error){console.error(error.message);process.exitCode=1;}
}
