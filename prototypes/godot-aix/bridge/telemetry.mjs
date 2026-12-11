import {open,readFile} from 'node:fs/promises';
import {createServer as httpServer} from 'node:http';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {pathToFileURL} from 'node:url';

const bindings=Object.freeze({gas:{id:2,k:'gas',xM:7000,zM:-8000,yawDeg:0},solar:{id:3,k:'solar',xM:-8000,zM:-7000,yawDeg:0}});
const sceneIds=Object.freeze(['battery','gas','grid','liaison-batterie','liaison-solaire','solar']);
function encodeState(a,s,grid){
 if(a.readyAt>s.t)return 'build';
 if(a.inspection?.until>s.t)return 'inspection';
 if(a.repairUntil>s.t)return 'maintenance';
 if(!grid.wired(a,s.t)||!s.linked.includes(a.z)||grid.needsHighLine(s,a))return 'unwired';
 return a.on?'on':'off';
}
async function loadGrid(workerPath){
 if(!workerPath)throw Error("Indique explicitement le Worker local compilé.");
 const source=await readFile(workerPath,'utf8'),boundary=source.indexOf('\nconst HTML=');
 if(boundary<1)throw Error('Worker de Volt Dominion non reconnu.');
 // Only the read-only release's embedded engine code is initialized. The worker,
 // cookies, website and database connector never run in this fixture.
 return runInNewContext(source.slice(0,boundary)+'\nGRID;',{}, {timeout:10000,filename:'volt-engine-local'});
}

function exchangeView(s,p){
 const view={installedMW:s.exchange,limitMW:p.normalExchange,
  importMW:p.imported,exportMW:p.spot,shortageMW:p.shortage,
  generationMW:p.output,demandMW:p.demand};
 if(Object.values(view).some(n=>!Number.isFinite(n)||n<0||n>1000000))
  throw Error("Bilan d’interconnexion incohérent.");
 return view;
}

export async function createFixture(workerPath,{run=randomUUID(),historyLimit=32,skipTicks=0,pilot=false}={}){
 if(!workerPath)throw Error('Indique explicitement le Worker local compilé.');
 if(!Number.isSafeInteger(historyLimit)||historyLimit<1||historyLimit>128)throw Error('Historique invalide.');
 if(!Number.isSafeInteger(skipTicks)||skipTicks<0||skipTicks>576)throw Error('Préchauffage hors limites.');
 const grid=await loadGrid(workerPath);
 let s=grid.configure(grid.campaign('normal','solo'),'aix','easy','producer',{guide:false});
 if(!s)throw Error('Campagne témoin non initialisée.');
 let seq=0,full=null;
 const history=new Map();
 const receipts=new Map();
 const token=pilot?randomBytes(32).toString('hex'):null;
 const poses=Object.fromEntries(Object.entries(bindings).map(([key,{xM,zM,yawDeg}])=>[key,{xM,zM,yawDeg}]));
 const projection=()=>grid.preview(s);
 const produce=()=>{
  const p=projection(),nodes=Object.create(null);
  for(const [key,bound] of Object.entries(bindings)){
   const a=s.plants.find(v=>v.id===bound.id&&v.k===bound.k&&v.z===0);
   if(!a)continue;
   const mw=p.powers[a.id]??0,nominalMW=grid.assetSpec(a)?.cap;
   if(!Number.isFinite(mw)||mw<0)throw Error('Projection de puissance incohérente.');
   if(!Number.isFinite(nominalMW)||nominalMW<=0)throw Error("Capacité nominale absente du catalogue.");
   const costEURh=p.assets[a.id]?.costHour??null,marginalEURMWh=p.assets[a.id]?.marginal??null;
   if([costEURh,marginalEURMWh].some(n=>n!==null&&(!Number.isFinite(n)||Math.abs(n)>1000000000)))
    throw Error("Coût d’ouvrage incohérent.");
   nodes[key]={sourceId:a.id,mw,nominalMW,costEURh,marginalEURMWh,state:encodeState(a,s,grid),assetType:bound.k,...poses[key]};
  }
  full={v:1,kind:'snapshot',run,seq:++seq,tick:s.t,nodes,exchange:exchangeView(s,p),unmodeled:sceneIds.filter(id=>!Object.hasOwn(nodes,id))};
  history.set(full.seq,full);
  while(history.size>historyLimit)history.delete(history.keys().next().value);
 };
 for(let i=0;i<skipTicks;i++)grid.tick(s);
 produce();
 const command=(payload)=>{
  const {id,run:target,node,desired}=payload??{};
  const deny=(status,reason)=>({status,body:{id,accepted:false,reason}});
  if(typeof id!=="string"||!(/^[a-f0-9]{32}$/).test(id)||target!==run||
     node!=="gas"||!["on","off"].includes(desired))return deny(400,"Ordre incompatible avec cette session.");
  const past=receipts.get(id);
  if(past)return past.desired===desired?past.result:deny(409,"Identifiant déjà utilisé pour un autre ordre.");
  if(receipts.size>=512)return deny(429,"Ce banc a atteint son quota d’ordres.");
  let result;
  const unit=s.plants.find(a=>a.id===bindings.gas.id&&a.k==='gas'&&a.z===0);
  if(!unit||!["on","off"].includes(encodeState(unit,s,grid))){
   result=deny(422,"Centrale indisponible sur le banc.");
  }else{
   const wantsOn=desired==="on";
   if(unit.on!==wantsOn){
    const [next,msg]=grid.act(s,{type:'toggle',id:unit.id});
    if(next===s||next.plants.find(a=>a.id===unit.id)?.on!==wantsOn)result=deny(422,String(msg||"Ordre refusé par le moteur."));
    else{
     const previous=s;
     s=next;
     try{produce();}catch(error){s=previous;throw error;}
    }
   }
   if(!result)result={status:200,body:{id,accepted:true,seq:full.seq,tick:s.t}};
  }
  receipts.set(id,{desired,result});
  return result;
 };
 return {
  ...(pilot?{pilotToken:token,command}:{}),
  advance(){grid.tick(s);produce();},
  latest(){return structuredClone(full);},
  // Harness-only mutations of the isolated specimen. Never reachable over HTTP.
  setFixturePose(key,{xM,zM,yawDeg}){
   if(!Object.hasOwn(full.nodes,key)||!Number.isFinite(xM)||Math.abs(xM)>36500||
    !Number.isFinite(zM)||Math.abs(zM)>47500||!Number.isFinite(yawDeg)||Math.abs(yawDeg)>360)throw Error('Pose du banc invalide.');
   poses[key]={xM,zM,yawDeg};produce();
  },
  removeFixtureAsset(key){
   if(!Object.hasOwn(full.nodes,key))throw Error('Ouvrage témoin inconnu.');
   s.plants=s.plants.filter(a=>a.id!==bindings[key].id);produce();
  },
  engineExchange(){return exchangeView(s,projection());},
  sampleState(){return structuredClone(s);},
  setFixtureExchangeLimit(mw){
   if(!Number.isFinite(mw)||mw<0||mw>1000)throw Error("Limite de banc invalide.");
   s.exchange=mw;produce();
  },
  engineValues(){const p=projection();return Object.fromEntries(Object.entries(bindings).map(([name,b])=>[name,p.powers[b.id]??0]));},
  response(clientRun,seq){
   if(clientRun!==run||!history.has(seq))return structuredClone(full);
   if(seq===full.seq)return null;
   const prior=history.get(seq);
   if(prior.unmodeled.join(',')!==full.unmodeled.join(',')||
    Object.keys(full.nodes).some(id=>full.nodes[id].sourceId!==prior.nodes[id]?.sourceId||full.nodes[id].assetType!==prior.nodes[id]?.assetType))return structuredClone(full);
   const nodes=Object.fromEntries(Object.entries(full.nodes).filter(([id,n])=>{
    const previous=prior.nodes[id];return !previous||n.mw!==previous.mw||n.nominalMW!==previous.nominalMW||n.costEURh!==previous.costEURh||n.marginalEURMWh!==previous.marginalEURMWh||n.state!==previous.state||n.sourceId!==previous.sourceId||
     n.xM!==previous.xM||n.zM!==previous.zM||n.yawDeg!==previous.yawDeg;
   }));
   const frame={v:1,kind:'delta',run,base:seq,seq:full.seq,tick:full.tick,nodes};
   if(Object.keys(full.exchange).some(key=>full.exchange[key]!==prior.exchange[key]))frame.exchange=full.exchange;
   return structuredClone(frame);
  }
 };
}
const COPY_LIMIT=8*1024*1024;
async function readCopy(path){
 const f=await open(path,'r');
 try{
  const stat=await f.stat();
  if(!stat.isFile()||stat.size<1||stat.size>COPY_LIMIT)throw Error("Copie hors limites.");
  const raw=Buffer.alloc(stat.size);
  for(let at=0;at<raw.length;){
   const {bytesRead}=await f.read(raw,at,raw.length-at,at);
   if(bytesRead===0)throw Error("Copie tronquée.");
   at+=bytesRead;
  }
  const {bytesRead}=await f.read(Buffer.alloc(1),0,1,raw.length);
  if(bytesRead)throw Error("La copie a changé pendant la lecture.");
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 }finally{await f.close();}
}
export async function createCampaignInspector(workerPath,path){
 const file=await readCopy(path);
 if(file?.format!=="volt-campaign-copy/v2"||file.encoding!=="utf-8"||
  !Number.isSafeInteger(file.revision)||file.revision<0||typeof file.gameJson!=="string"||
  !Number.isSafeInteger(file.bytes)||file.bytes<1||file.bytes>COPY_LIMIT||
  typeof file.sha256!=="string"||!(/^[a-f0-9]{64}$/).test(file.sha256))throw Error("Format de copie inattendu.");
 const data=Buffer.from(file.gameJson,'utf8');
 if(data.length!==file.bytes)throw Error("Longueur de sauvegarde incohérente.");
 if(createHash('sha256').update(data).digest('hex')!==file.sha256)throw Error("L’empreinte de la sauvegarde ne correspond pas.");
 const state=JSON.parse(file.gameJson,(key,value)=>{
  if(key==='__proto__'||key==='constructor'||key==='prototype')throw Error("Clé de sauvegarde interdite.");
  return value;
 });
 if(!state||Array.isArray(state)||!Number.isSafeInteger(state.t)||state.t<0||
  !Number.isFinite(state.cash)||!Array.isArray(state.plants)||!state.mining||
  typeof state.mining!=="object"||Array.isArray(state.mining))throw Error("Campagne incompatible.");
 const grid=await loadGrid(workerPath);
 const snapshot={
  v:1,kind:'snapshot',mode:'campaign_copy',run:randomUUID(),seq:1,tick:state.t,
  // No fabricated positional link to the demo. Only aggregate data crosses this boundary.
  nodes:{},unmodeled:[...sceneIds],exchange:exchangeView(state,grid.preview(state))
 };
 return {response(run,seq){return run===snapshot.run&&seq===1?null:structuredClone(snapshot);}};
}
export async function createServer(fixture,{port=0,dropReceipt=null}={}){
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('Port invalide.');
 const server=httpServer({maxHeaderSize:4096,requestTimeout:2500,headersTimeout:2000,keepAliveTimeout:1200},(req,res)=>{
  const finish=(code,payload,headers={})=>{
   res.writeHead(code,{'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff',...headers});
   res.end(payload?JSON.stringify(payload):undefined);
  };
  if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.origin!==undefined||
     req.headers.host!=='127.0.0.1:'+server.address().port)return finish(403,{error:'Accès local uniquement'});
  if((req.url??'').length>300)return finish(414,{error:'URL trop longue'});
  let path;try{path=new URL(req.url,'http://127.0.0.1');}catch{return finish(400,{error:'URL invalide'});}
  if(path.origin!=='http://127.0.0.1')return finish(404,{error:'Route inconnue'});
  if(path.pathname==='/v1/command'&&req.method==='POST'&&fixture.command){
   if(req.headers.authorization!=='Bearer '+fixture.pilotToken)return finish(403,{error:'Pilotage local non autorisé.'});
   const length=Number(req.headers['content-length']);
   if(req.headers['content-type']!=='application/json'||!Number.isInteger(length)||length<1||length>768||
      req.headers['transfer-encoding'])return finish(400,{error:'Corps de commande invalide.'});
   let raw='',bytes=0;
   req.on('data',part=>{
    bytes+=part.length;
    if(bytes>length){req.destroy();return;}
    raw+=part;
   });
   req.on('end',()=>{
    let payload;try{payload=JSON.parse(raw);}catch{return finish(400,{error:'Commande illisible.'});}
    let result;try{result=fixture.command(payload);}catch{return finish(500,{error:"Ordre non confirmé."});}
    if(dropReceipt?.(result))return req.socket.destroy(); // fault injection in test harness only
    finish(result.status,result.body);
   });
   return;
  }
  if(req.method!=='GET')return finish(405,{error:'Ce serveur ne lit que les requêtes GET'},{Allow:'GET'});
  if(path.pathname!=='/v1/telemetry')return finish(404,{error:'Route inconnue'});
  if(req.headers['content-length']||req.headers['transfer-encoding'])return finish(400,{error:'Aucun corps attendu'});
  const since=path.searchParams.get('since'),run=path.searchParams.get('run');
  const frame=fixture.response(run,/^[0-9]{1,15}$/.test(since??'')?Number(since):-1);
  return finish(frame?200:204,frame);
 });
 server.maxConnections=8;
 return await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve(server);});});
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [workerPath,arg='0',path,...extra]=process.argv.slice(2);
 const inspection=arg==='--save-copy';
 const piloting=arg==='--sandbox'&&path==='--allow-commands';
 if(extra.length||(inspection?!path:!piloting&&path!==undefined))throw Error("Utilise un seul mode de démarrage.");
 const fixture=inspection?await createCampaignInspector(workerPath,path):await createFixture(workerPath,{skipTicks:42,pilot:piloting});
 const server=await createServer(fixture,{port:inspection||piloting?0:Number(arg)});
 const timer=inspection?null:setInterval(()=>fixture.advance(),500);
 console.log('VOLT_TELEMETRY '+server.address().port);
 if(piloting)console.log('VOLT_PILOT_TOKEN '+fixture.pilotToken);
 const stop=()=>{clearInterval(timer);server.closeAllConnections();server.close();};
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
}
