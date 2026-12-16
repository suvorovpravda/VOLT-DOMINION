const enc=new TextEncoder(), LIVE=7000, BACKGROUND_LIVE=95000, SESSION_MS=12*60*60*1000;
const VIEW=new Set(["overview","map","plant","connections","market","archive","mining","rivals","log","sources","ops","fuels","upstream","offshore","tenders","projects","wiki","guide","cryptomarket","xchmarket","carbon","powerdesk","arena","advisory","marketref","agenda","operator","settings"]);
const EVENTS={setup:"Double authentification activée",login:"Connexion à deux facteurs",reject:"Connexion refusée",reset:"Partie remise à zéro",rotation:"Clé d’authentification renouvelée",password:"Mot de passe modifié",logout:"Déconnexion"};
const hex=x=>Array.from(new Uint8Array(x),n=>n.toString(16).padStart(2,"0")).join("");
const unhex=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const digest=async x=>hex(await crypto.subtle.digest("SHA-256",typeof x==="string"?enc.encode(x):x));
function eq(a,b){if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
async function secret(env,p){return unhex(await digest(p+":"+env.MEGAWATT_AUTH_KEY));}
function passwordText(value){
 if(typeof value!=="string"||value.length>256)return "";
 const normalized=value.normalize("NFC");
 if(/[\u0000-\u001f\u007f-\u009f]/u.test(normalized)||[...normalized].length>128)return "";
 return normalized;
}
const newPasswordOk=value=>[...value].length>=12&&/[A-Z]/.test(value)&&/[0-9]/.test(value)&&/[\p{P}\p{S}]/u.test(value);
const passwordHint="Minimum 12 caractères, avec une majuscule, un chiffre et un caractère spécial.";
async function pinHash(env,pin,salt){
 const pepper=await secret(env,"pin-v1");
 const signing=await crypto.subtle.importKey("raw",pepper,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const mac=await crypto.subtle.sign("HMAC",signing,enc.encode(pin));
 const key=await crypto.subtle.importKey("raw",mac,"PBKDF2",false,["deriveBits"]);
 return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:unhex(salt),hash:"SHA-256",iterations:100000},key,256));
}
async function crypt(env,data,reading=false){
 const key=await crypto.subtle.importKey("raw",await secret(env,"totp-v1"),"AES-GCM",false,[reading?"decrypt":"encrypt"]);
 if(reading){const [iv,body]=data.split(".");return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:unhex(iv),additionalData:enc.encode("mw:owner:1")},key,unhex(body)));}
 const iv=rnd(12);return hex(iv)+"."+hex(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode("mw:owner:1")},key,enc.encode(data)));
}
function seedBytes(s){const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567",r=[];let acc=0,bits=0;for(const c of s){acc=(acc<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;r.push((acc>>>bits)&255);}}return Uint8Array.from(r);}
async function totpMatch(seed,code,now){
 if(!/^\d{6}$/.test(code??""))return -1;
 const step=Math.floor(now/30000), key=await crypto.subtle.importKey("raw",seedBytes(seed),{name:"HMAC",hash:"SHA-1"},false,["sign"]);
 let matched=-1;
 for(const t of [step-1,step,step+1]){
  const msg=new DataView(new ArrayBuffer(8));msg.setBigUint64(0,BigInt(t));
  const tag=new Uint8Array(await crypto.subtle.sign("HMAC",key,msg.buffer)),off=tag[19]&15;
  const x=((tag[off]&127)*16777216+tag[off+1]*65536+tag[off+2]*256+tag[off+3])%1000000;
  if(eq(String(x).padStart(6,"0"),code))matched=Math.max(matched,t);
 }
 return matched;
}
const dbp=(db,sql,...params)=>db.prepare(sql).bind(...params);
const BASE={"Cache-Control":"no-store","X-Volt-Version":BUILD_VERSION,"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY","Permissions-Policy":"camera=(),geolocation=(),microphone=()","Content-Security-Policy":"default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-src https://open.spotify.com; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"};
const FRAME_ENTRY=`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VOLT DOMINION</title><style>body{background:#101815;color:#f2f6ec;font:16px system-ui,sans-serif;padding:22px;margin:0}main{max-width:520px;margin:auto}p{line-height:1.45;color:#c4d1c6}a{display:inline-block;border-radius:8px;padding:11px 17px;background:#def481;color:#182213;text-decoration:none;font-weight:750}a:focus-visible{outline:2px solid white;outline-offset:5px}</style><main><h1>VOLT DOMINION</h1><p>Pour conserver la connexion privée et les deux codes, ouvre le jeu dans son propre onglet.</p><a href="/" target="_blank" rel="noopener noreferrer">Ouvrir le jeu dans un nouvel onglet</a></main></html>`;
const response=(body,type,status=200,extra={})=>new Response(body,{status,headers:{...BASE,"Content-Type":type,...extra}});
const json=(obj,status=200,extra={})=>response(JSON.stringify(obj),"application/json; charset=utf-8",status,extra);
const failure=(error,status)=>json({ok:false,error},status);
const cookie=(token,age)=>`__Host-mw_session=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}`;
function tokenOf(req){return /(?:^|;\s*)__Host-mw_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.get("Cookie")??"")?.[1];}
async function session(req,db,now){
 const t=tokenOf(req);if(!t)return null;
 const sig=await digest("mw-session:"+t);
 return await dbp(db,"SELECT sig FROM mw_session WHERE sig=? AND expires>?",sig,now).first()?sig:null;
}
async function openSession(db,now,expected,expectedHash){
 const t=hex(rnd(32)), sig=await digest("mw-session:"+t);
 await dbp(db,"DELETE FROM mw_session WHERE expires<=?",now).run();
 const made=await dbp(db,"INSERT INTO mw_session (sig,expires) SELECT ?,? FROM mw_player WHERE id=1 AND totp_enc=? AND pin_hash=? RETURNING sig",sig,now+SESSION_MS,expected,expectedHash).first();
 if(!made)return failure("Clé renouvelée. Reconnecte-toi.",409);
 return json({ok:true},200,{"Set-Cookie":cookie(t,SESSION_MS/1000)});
}
async function audit(db,kind,now) {
 await db.batch([dbp(db,"INSERT INTO mw_audit (at,kind) VALUES (?,?)",now,kind),dbp(db,"DELETE FROM mw_audit WHERE at<? OR id NOT IN (SELECT id FROM mw_audit ORDER BY id DESC LIMIT 100)",now-30*86400000)]);
}
async function budget(db,key,now,window,n) {
 const slot=Math.floor(now/window);
 const hit=await dbp(db,`INSERT INTO mw_limiter(k,slot,count) VALUES(?,?,1)
  ON CONFLICT(k) DO UPDATE SET count=CASE WHEN slot=excluded.slot THEN count+1 ELSE 1 END,slot=excluded.slot
  WHERE slot<excluded.slot OR (slot=excluded.slot AND count<?) RETURNING count`,key,slot,n).first();
 return !!hit;
}
async function body(req){
 const reader=req.body?.getReader();if(!reader)return null;
 let size=0;const chunks=[];for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4096){await reader.cancel();return null;}chunks.push(value);}
 const data=new Uint8Array(size);let pos=0;for(const c of chunks){data.set(c,pos);pos+=c.length;}
 try{const x=JSON.parse(new TextDecoder().decode(data));return x&&typeof x==="object"&&!Array.isArray(x)?x:null;}catch{return null;}
}
function eventLog(s,msg){s.log.unshift({t:s.t,msg});s.log=s.log.slice(0,100);}
const SHIFT_TICK=100000, SHIFT_LENGTHS=[6,12,24,48];
const shiftHours=s=>SHIFT_LENGTHS.includes(s.nextShiftHours)?s.nextShiftHours:12;
const startShift=(s,now,hours)=>({until:now+hours*3600000,at:now,hours,beginT:s.t,cash:s.cash});
function finishShift(s){
 const a=s.shift;if(!a)return;
 s.releve={ticks:s.t-a.beginT,cash:s.cash-a.cash,events:s.log.filter(l=>l.t>a.beginT).slice(0,4).map(l=>({msg:mineLogText(l.msg)}))};
 s.shift=null;
}
function clockStep(row,s,now){
 let speed=row.speed, at=row.clock_at, lease=row.lease_until, changed=false, pending=0;
 if(s.insolvency?.phase==="hearing"&&!s.safeFlag){s.safeFlag={heading:"Audience de restructuration",detail:"Choisis la suite de la campagne dans Banque.",tab:"market"};changed=true;}
 if(s.safeFlag){
  if(s.shift){finishShift(s);changed=true;}
  if(s.autoContinue||s.backgroundLease){s.autoContinue=false;delete s.backgroundLease;changed=true;}
  return {s,speed:0,at:now,lease:0,changed:changed||!!speed,pending:0};
 }
 if(speed){
  const tickMs=5000/speed,to=Math.min(now,lease),due=Math.max(0,Math.floor((to-at)/tickMs+1e-9));
  const max=Math.min(128,due);
  let steps=0;for(;steps<max&&!s.safeFlag;steps++)GRID.tick(s);
  if(steps){at+=steps*tickMs;changed=true;}
  pending=s.safeFlag?0:due-steps;
  if(s.safeFlag){speed=0;lease=0;at=now;s.autoContinue=false;delete s.backgroundLease;changed=true;}
  else if(now>=lease&&!pending){
   if(s.autoContinue&&!s.shift&&!s.backgroundLease)s.shift=startShift(s,lease,shiftHours(s));
   if(s.backgroundLease){s.autoContinue=false;delete s.backgroundLease;}
   speed=0;at=now;lease=0;changed=true;
  }
 }
 if(!speed&&s.shift){
  const a=s.shift,to=Math.min(now,a.until),due=Math.max(0,Math.floor((to-a.at)/SHIFT_TICK)),max=Math.min(96,due);
  let steps=0;for(;steps<max&&!s.safeFlag;steps++)GRID.tick(s);
  if(steps){a.at+=steps*SHIFT_TICK;changed=true;}
  pending=s.safeFlag?0:Math.max(0,due-steps);
  if(s.safeFlag||now>=a.until&&steps===due){finishShift(s);s.autoContinue=false;changed=true;}
 }
 return {s,speed,at,lease,changed,pending};
}
function summary(p){
 return {clock:{day:p.w.day,hourInt:p.w.hourInt,minute:p.w.minute},archiveDate:GRID.formatArchive(p.w),archive:!!p.w.archive,price:p.powerPrice,aiPriceDelta:p.aiPriceDelta,referencePrice:p.w.price,output:p.output,demand:p.demand,shortage:p.shortage,coverage:p.coverage,criticalLoss:p.client.critical.unserved,flex:p.flexMW};
}
function rivalRegionalFootprint(s,r){
 const z=GRID.rivalDefs[r.i].focus, place=GRID.zoneAt(s,z);
 const presence={i:r.i,z,geo:place.geo,place:place.name,name:r.name,gen:r.gen};
 const holds=Object.entries(s.holds).filter(([,x])=>x.i===r.i&&x.at>s.t);
 return [
  {...presence,kind:"Base régionale",ownership:"base",capacity:r.cap},
  ...holds.map(([n,x])=>{const territory=GRID.zoneAt(s,Number(n));return {...presence,z:Number(n),geo:territory.geo,place:territory.name,kind:"Concession temporaire",ownership:"concession",at:x.at};}),
  ...(r.projectAt>s.t?[{...presence,kind:"Renfort de parc annoncé",ownership:"project",at:r.projectAt}]:[])
 ];
}
function atlasCompetition(s,country){
 const scopeOf=r=>GRID.rivalDefs[r.i];
 const actors=s.rule==="solo"?[]:s.rivals.filter(r=>!r.acquired&&["local","europe"].includes(scopeOf(r).scope));
 const threat=s.rule==="solo"?null:GRID.publicThreat(s);
 const kinds=new Set(["concurrence","concession","investissement","production","marché public","conformité"]);
 const announcements=actors.flatMap(r=>{
  const d=scopeOf(r), local=d.scope==="local", notes=(r.news??[]).filter(x=>kinds.has(x.kind)&&x.at<=s.t&&s.t-x.at<=10*288);
  return notes.map(x=>{
   const activeSector=x.kind==="concurrence"&&s.hostile?.i===r.i&&x===notes[0]&&threat?.at>s.t&&Number.isInteger(s.hostile.z)?s.hostile.z:null;
   const z=local?(Number.isInteger(x.z)?x.z:activeSector??(["investissement","production"].includes(x.kind)?d.focus:null)):null;
   return {i:r.i,name:r.name,scope:d.scope,country:local?country:d.country,kind:x.kind,at:x.at,text:x.text,
    ...(z==null?{}:{point:{z,name:GRID.zoneAt(s,z).name}})};
  });
 }).sort((a,b)=>b.at-a.at||a.i-b.i);
 return {operators:actors.length,projects:actors.filter(r=>r.projectAt>s.t).length,announcements,
  counts:{local:{operators:actors.filter(r=>scopeOf(r).scope==="local").length,projects:actors.filter(r=>scopeOf(r).scope==="local"&&r.projectAt>s.t).length},
   france:{operators:actors.filter(r=>(scopeOf(r).scope==="local"?country:scopeOf(r).country)==="France").length,projects:actors.filter(r=>(scopeOf(r).scope==="local"?country:scopeOf(r).country)==="France"&&r.projectAt>s.t).length}},
  threat:threat&&!threat.defended&&threat.at>s.t?threat:null};
}
function companyBenchmark(s,p,game){
 const plants=s.plants.filter(a=>a.readyAt<=s.t), production=plants.filter(a=>a.k!=="battery"), connected=production.filter(a=>GRID.wired(a,s.t)&&s.linked.includes(a.z)&&!GRID.needsHighLine(s,a));
 const sum=(list,field)=>list.reduce((total,a)=>total+(GRID.assetSpec(a)[field]??0),0);
 const mix={};for(const a of production){const spec=GRID.assetSpec(a);mix[a.k]=(mix[a.k]??0)+spec.cap;}
 const batteries=plants.filter(a=>a.k==="battery"), projects=s.projects.filter(q=>!["done","refused","cancelled"].includes(q.stage));
 const profiles={
  solar:["Producteur renouvelable", "Le solaire pèse sur l’offre surtout aux heures lumineuses.","Surveille le calendrier de ses extensions et ses réserves de stockage annoncées."],
  wind:["Producteur éolien", "La production varie avec le vent dans sa zone.","Surveille les renforts éoliens annoncés et leur calendrier."],
  hydro:["Producteur hydraulique", "Le débit des cours d’eau influe sur le parc.","Surveille les concessions et les engagements de fourniture publiés."],
  gas:["Producteur thermique", "Le coût du gaz et du CO₂ pèse sur sa compétitivité.","Surveille l’approvisionnement, les annonces thermiques et la capitalisation."]
 };
 const upcoming=(s.rivals??[]).filter(r=>!r.acquired);
 const feed=upcoming.flatMap(r=>{
  const project=GRID.rivalAnnouncement(s,r),notes=r.news??[];
  const fallback=project?.announcedAt!=null&&!notes.some(n=>n.kind==="investissement"&&n.at===project.announcedAt)?
   [{at:project.announcedAt,kind:"investissement",text:project.name+" · "+project.mw+" MW annoncés."}]:[];
  return [...notes,...fallback].map(x=>({...x,name:r.name,i:r.i,scope:GRID.rivalDefs[r.i].scope}));
 }).sort((a,b)=>b.at-a.at).slice(0,28);
 const rivals=s.rule==="solo"?[]:s.rivals.filter(r=>!r.acquired).map(r=>{
  const def=GRID.rivalDefs[r.i], places=def.scope==="local"?rivalRegionalFootprint(s,r):[], q=GRID.quote(s,r,p.w), base=places[0];
  const [profile,advantage,watch]=profiles[r.gen]??["Opérateur intégré","Activité diversifiée.","Surveille les dernières annonces publiques."];
  const report=GRID.publicRivalReport(r), days=r.financialOpening?.days??0;
  const nextAt=(Math.floor((s.t+96)/288)+Math.max(1,7-days))*288-96;
  return {i:r.i,name:r.name,mix:def.mix,scope:def.scope,country:def.country,city:def.city??base?.place,listing:def.listing,ticker:def.ticker,
   profile,advantage,watch,stock:q.stock,change:q.change,lastAt:r.lastAt??null,won:r.won,
   capacity:r.cap,projects:r.projectAt>s.t?1:0,projectAt:r.projectAt>s.t?r.projectAt:null,project:GRID.rivalAnnouncement(s,r),financials:{...report,nextAt},
   delivered:r.lastProjectAt>0?{at:r.deliveredAt??r.lastProjectAt,mw:r.lastProjectMW??null}:null,
   concessions:def.scope==="local"?places.filter(z=>z.ownership==="concession").length:null,capitalization:q.worth,stake:q.owned,
   last:r.last,place:base?.place??def.city,z:base?.z??null};
 });
 return {at:s.t,rivals,feed:s.rule==="solo"?[]:feed,integrity:GRID.integrityView(s),self:{name:"Ton groupe · "+game.listing.ticker,capacity:sum(production,"cap"),connectedCapacity:sum(connected,"cap"),output:p.output,
  storageMW:sum(batteries,"power"),storageMWh:sum(batteries,"cap"),charge:p.charge,
  assets:plants.length,projects:projects.length,financingBlocked:projects.filter(q=>q.stage==="blocked").length,
  place:GRID.zoneAt(s,0).name,concessions:s.owned.filter(z=>z>0).length,network:s.linked.filter(z=>z>0).length,
  miningLots:s.mining.fleet.filter(l=>l.end==null||l.end>s.t).length,hashrate:null,
  generationMix:Object.entries(mix).map(([k,capacity])=>({k,capacity})),capitalization:null,netValue:game.worth,cash:game.cash,debt:s.debt,last:null}};
}
function miningPowerAlerts(s,p){
 if(!s.hq)return [];
 const lots=new Map(s.mining.fleet.map(l=>[l.id,l]));
 return p.fleetRows.flatMap(r=>{
  const l=lots.get(r.id), d=r.autonomy;
  if(!l?.started||l.paused||r.mw>1e-8||r.state!=="En veille : groupe déjà sollicité"||d?.groupID==null)return [];
  const same=p.fleetRows.filter(x=>x.id!==r.id&&x.autonomy?.groupID===d.groupID&&x.mw>1e-8);
  const losing=same.map(x=>({lot:x.id,mw:x.mw,lossHour:x.runningCostPerHour-x.valuePerHour})).filter(x=>x.lossHour>.005)
   .sort((a,b)=>b.lossHour-a.lossHour||b.mw-a.mw||a.lot-b.lot)[0];
  const group=s.fuelInfrastructure?.find(a=>a.id===d.groupID), q=GRID.gasExtensionQuote?.(s,group);
  const margin=Number.isFinite(d.netMargin)?d.netMargin:null;
  const guide=losing?{kind:"reduce-loss",...losing}:
   margin==null||margin<=0?{kind:"no-build",lot:r.id,margin}:
   group?.extension?{kind:"pending",target:group.extension.target,until:group.extension.until}:
   q?{kind:"extension",target:q.target,cost:q.cost,hours:q.hours,margin}:
   {kind:"compare-source",lot:r.id};
  return [{id:r.id,zone:r.site,sector:GRID.zoneAt(s,r.site).name,group:d.groupID,fuel:l.source==="diesel"||l.source==="oil"?"oil":"gas",needMW:r.nominalMW,availableMW:d.groupCap,guide}];
 });
}
function companyPriorities(s,p,powerAlerts){
 const result=[], at=s.t;
 const push=(key,kind,label,rank,extra={})=>result.push({key,kind,label,rank,...extra});
 if(p.shortage>.05)push("shortage","shortage","Demande non servie",0,{amount:p.shortage});
 if(s.cash<0)push("cash","cash","Trésorerie négative",0,{amount:-s.cash});
 const threat=GRID.publicThreat(s);
 if(threat?.at>at&&!threat.defended)push("threat","threat",threat.title,threat.at-at<=144?1:3,{until:threat.at,name:threat.name,amount:threat.risk});
 if(s.mission?.at>at)push("tender","tender",s.mission.name??"Marché public signé",s.mission.at-at<=144?1:3,{until:s.mission.at});
 const ins=GRID.publicInspections(s);
 for(const x of ins.restart)push("inspection-"+x.id,"inspection",x.name+" #"+x.id,2,{id:x.id,note:x.blocker??"",ready:x.canStart});
 for(const x of ins.upcoming.filter(q=>q.warning))push("inspection-soon-"+x.id,"inspection-soon",x.name+" #"+x.id,3,{id:x.id,until:x.at});
 for(const q of s.projects??[])if(["blocked","approved"].includes(q.stage)){
  push("project-"+q.seq,"project",GRID.assetSpec(q).name,4,{id:q.seq,stage:q.stage});
 }
 for(const a of powerAlerts??[])push("saturation-"+a.id,"saturation","Lot "+a.id+" · groupe saturé",4,{id:a.id});
 const lots=new Map(s.mining.fleet.map(l=>[l.id,l]));
 for(const r of p.fleetRows){
  const loss=r.runningCostPerHour+(r.opportunityHour??0)-r.valuePerHour;
  if(r.mw>1e-8&&loss>=20&&lots.get(r.id)?.plan==="growth")push("mine-"+r.id,"mine","Lot "+r.id+" · production à perte",5,{id:r.id,amount:loss});
 }
 return result.sort((a,b)=>a.rank-b.rank||(a.until??Infinity)-(b.until??Infinity)||a.key.localeCompare(b.key)).map(({rank,...rest})=>({...rest,urgency:rank<=1?"urgent":rank<=3?"action":"review"}));
}
const commandBarAssetIssues=new Set(["inspection","repair","no-sector","high-line","no-wire","worn","fuel-works","fuel-link","fuel-depot","fuel-empty","inspection-restart","incident","line-limit"]);
function commandBarView(s,p,runway,credit){
 const index=[], label=(x,fallback)=>typeof x==="string"&&x.trim()?x.trim().slice(0,140):fallback;
 const add=(kind,id,name,detail,view,part=null)=>index.push({kind,id,label:name,detail,view,part});
 const place=z=>GRID.zoneAt(s,z)?.name??"Secteur non précisé";
 for(const a of s.plants.slice(-32).reverse()){
  const location=place(a.z), name=GRID.assetSpec(a).name;
  const out=p.powers[a.id]??0;
  const state=a.k==="battery"?"Stockage":out===0?"0 MW":out.toFixed(2)+" MW";
  add("asset",a.id,name+" #"+a.id,location+" · "+state,"plant");
 }
 const mineStates=new Map(p.fleetRows.map(x=>[x.id,x.state]));
 for(const l of s.mining.fleet.slice(-32).reverse()){
  const site=l.host==="territorialsite"?territoryLotPlace(s,l):l.host==="madridsite"?"Site détenu · Madrid":l.host==="local"?place(l.site??0):MINE_BOOK.hosts[l.host]?.label??"Hébergeur";
  add("lot",l.id,"Lot "+l.id+" · "+(MINE_BOOK.machines[l.machine]?.label??"Mineurs"),site+(mineStates.has(l.id)?" · "+mineStates.get(l.id):""),"mining","room");
 }
 const projectStages={finance:"Financement",blocked:"Financement bloqué",approved:"Autorisation accordée",build:"En chantier",done:"Livré",refused:"Refusé",cancelled:"Annulé"};
 for(const q of s.projects.slice(-32).reverse()){
  add("project",q.seq,"Dossier #"+q.seq+" · "+GRID.assetSpec(q).name,place(q.z)+(projectStages[q.stage]?" · "+projectStages[q.stage]:""),"projects","files");
 }
 for(const l of (s.termLoans??[]).filter(l=>l.balance>1e-8).slice(-12).reverse()){
  add("loan",l.id,"Prêt #"+l.id+" · "+label(l.lenderName,"Établissement prêteur"),l.lateSince!=null?"Échéance impayée":"Échéancier du groupe","market","credit");
 }
 if(s.mission?.at>s.t)add("contract",s.mission.id??"public",label(s.mission.name,"Marché public signé"),place(s.mission.z),"tenders");
 if(s.contract?.at>s.t)add("contract","supply",label(s.contract.name,"Contrat de fourniture"),"Contrat en cours","powerdesk");
 const fuels={depot:"Dépôt de gaz naturel",oilDepot:"Dépôt de fioul",h2Depot:"Dépôt d’hydrogène"};
 for(const d of (s.fuelInfrastructure??[]).filter(d=>Object.hasOwn(fuels,d.key)).slice(-12).reverse()){
  add("depot",d.id,fuels[d.key]+" #"+d.id,place(d.z),"fuels","depot");
 }
 const next=runway.nextCharge;
 return {cash:s.cash,reserved:runway.reserved,credit:credit.available,due7:runway.horizons[0].charges,
  nextDue:next?{at:next.at,amount:next.amount,label:next.label,kind:next.part,...(next.id==null?{}:{id:next.id})}:null,
  alerts:{parc:s.plants.filter(a=>commandBarAssetIssues.has(p.plantNotes[a.id]?.key)).length},index};
}
function viewState(s,p,v,speed){
 const game={rule:s.rule,hq:s.hq,business:s.business,level:GRID.levelOf(s).label,reading:p.w.loadRegion,listing:GRID.playerListing(s),tutorial:GRID.tutorialState(s),worth:GRID.groupValue(s),cash:s.cash,rep:s.rep,t:s.t,carbon:s.generated?Math.round(s.em*1000/s.generated):0,cover:s.demand?100*s.sold/s.demand:100,speed,...summary(p),incident:!!s.incident};
 game.miningPowerAlerts=miningPowerAlerts(s,p);
 game.energyCrisis=GRID.crisisView(s,p);
 game.nordhavnAccord=GRID.accordNDHView(s);
 if(["rivals","carbon","cryptomarket","xchmarket","offshore","upstream","connections","ops","map","arena","mining","market"].includes(v))game.marketOrderScope=marketScope(s);
 game.safety=s.safeFlag??null;game.clockPolicy=s.clockPolicy??"protect";game.clockNotice=s.clockNotice&&s.t-s.clockNotice.at<288?s.clockNotice:null;game.shift=s.shift?{until:s.shift.until,hours:s.shift.hours??12}:null;game.shiftPreference=shiftHours(s);game.checkpointAt=s.manualSavedAt??null;game.releve=s.releve??null;
 const projectsPending=s.projects.filter(q=>["approved","blocked"].includes(q.stage)).length, wirePending=s.plants.filter(p=>p.readyAt<=s.t&&(!GRID.wired(p,s.t)||p.wireAt!==undefined&&!p.on)).length;
 const cityPending=s.mining.buildings.filter(b=>["question","approved","hearing"].includes(b.stage)||b.sideDeal?.state==="offer").length;
 game.inbox={projects:projectsPending,wire:wirePending,city:cityPending,bank:s.bankAudit||s.bankEvent||s.shadow?.stage==="offer"?1:0};
 const ui={};
 if(["ops","plant","projects","mining","market"].includes(v)){
  const u4=GRID.mutationView(s,p);
  ui.compute7={...u4.compute7,scope:marketScope(s)};ui.mix7={...u4.mix7,scope:marketScope(s)};
  game.marketOrderScope=marketScope(s);
 }
 if(["ops","plant","fuels","projects"].includes(v)){
  const more=GRID.lot7InfraView(s,p);
  ui.greenH2={...more.greenH2,scope:marketScope(s)};ui.nuclearAdvanced={...more.nuclearAdvanced,scope:marketScope(s)};
  game.marketOrderScope=marketScope(s);
 }
 if(["offshore","map","ops","connections"].includes(v))ui.offshore=lot4OffshoreProjection(s,p);
 if(["upstream","fuels","ops"].includes(v))ui.upstream=GRID.lot4UpstreamView(s);
 if(v==="arena"||v==="ops")ui.ppa=GRID.ppaProjection(s,p);
 if(["map","rivals","arena","offshore"].includes(v))ui.competition=GRID.competitionView(s,p);
 if(["ops","mining","arena","marketref","powerdesk","rivals"].includes(v))ui.energyCrisis=GRID.crisisView(s,p,v==="ops"||v==="mining",true);
 if(["map","connections","ops"].includes(v)&&s.hq!==null)ui.privateLinks=GRID.privateLinkView(s,p);
 if(["mining","xchmarket"].includes(v))ui.xchMarket=xchCampaignProjection(s,z=>GRID.zoneAt(s,z).name);
 if(["plant","market","mining"].includes(v))ui.agentMood=GRID.publicStaff(s,v);
 const audit=advisoryView(v);
 if(audit)game.consult={key:audit,fee:GRID.consultingPrice(s,audit),title:AUDIT_BOOK[audit].label};
 const siteStats=()=>GRID.publicHubs().map(h=>{const x=GRID.weather(s.t,s.archiveOffset,h.id);return {...h,localDemand:GRID.zoneAt({hq:h.id},0).d*x.peak,referencePrice:x.archive?x.price:null,atlasWeather:{wind:x.loc?.[0]?.wind??x.wind,solar:x.loc?.[0]?.ghi??x.ghi},enemyCount:h.id===s.hq?s.rivals.filter(r=>!r.acquired&&GRID.rivalDefs[r.i].scope==="local").length:null};});
 if(s.hq===null)return{game,ui:{hubs:siteStats(),levels:GRID.publicLevels(),banks:GRID.startBanks(),capital:GRID.startCapital,weather:GRID.startWeather}};
 const runway=GRID.cashRunway(s,p,true), creditDecision=GRID.creditDecision(s,v==="market");
 const agenda=GRID.campaignAgenda(s,runway.events), activeAgenda=agenda.filter(x=>x.notify&&!x.seen);
 game.agenda={unread:activeAgenda.length,first:activeAgenda[0]??null};
 if(v==="agenda")ui.agenda=agenda;
 if(v==="fuels")ui.fuelAgenda=agenda.filter(x=>x.target.kind==="fuel");
 game.commandBar=commandBarView(s,p,runway,creditDecision);
 const nextVital=agenda.filter(x=>x.at>=s.t&&x.at<=s.t+30*288&&
   (x.kind==="travaux"||x.kind==="reseau"&&x.target.kind==="line"||x.target.kind==="loan"||x.target.kind==="rescue"&&!!x.target.ref))
  .sort((a,b)=>a.at-b.at||a.key.localeCompare(b.key))[0];
 const unservedPriorityPowerMW=p.client.critical.unserved+p.client.domestic.unserved;
 game.vitals={cashEUR:s.cash*1000,operatingEURPerHour:p.net*1000/GRID.STEP,
  injectedPowerMW:Math.max(0,p.output-(p.privateLinks??[]).reduce((n,l)=>n+(l.sentMW??0),0)),
  demandPowerMW:p.demand,unservedPriorityPowerMW,spotEURPerMWh:p.powerPrice,energyCrisis:!!p.crisis.active,
  competition:Math.abs(p.aiPriceDelta)>1e-6,nextEvent:nextVital?{label:nextVital.title,tick:nextVital.at}:null,
  criticalCount:activeAgenda.filter(x=>["urgent","late"].includes(x.priority)).length+
    Number(unservedPriorityPowerMW>.005)+Number(!!p.crisis.active)+Number(!!s.incident)};
 game.post={creditBlock:GRID.atlasCreditAccess(s)||creditDecision.status?.reason||null,plants:s.plants.length,online:s.plants.filter(a=>a.on&&(p.powers[a.id]??0)>0).length,linked:s.linked.length,lines:s.links.length,
  projects:s.projects.filter(d=>!["done","refused","cancelled"].includes(d.stage)).length,works:s.projects.filter(d=>d.stage==="build").length,
  rivals:s.rule==="solo"?0:s.rivals.filter(r=>!r.acquired).length,listed:Object.values(s.stakes??{}).filter(v=>v>0).length,heat:Object.keys(s.prospectDeals??{}).length,
  lots:s.mining.fleet.length,miningActive:p.fleetRows.filter(x=>x.state==="En production").length,publicContracts:s.mission?1:0,
  late:agenda.filter(x=>x.priority==="late").length,due24:agenda.filter(x=>x.at>s.t&&x.at<=s.t+288).length};

 const status=z=>s.linked.includes(z)?"Raccordé":s.links.some(x=>x.z===z)?"Travaux":s.owned.includes(z)?"À raccorder":s.bid?.z===z?"Offre déposée":s.holds[z]?"Concession IA":"Aux enchères";
 if(v==="operator")ui.operator={version:BUILD_VERSION.slice(0,8),manual:s.manualSavedAt??null,plants:s.plants.length,links:s.linked.length,
  projects:s.projects.filter(d=>!["done","refused","cancelled"].includes(d.stage)).length,lots:s.mining.fleet.length,
  alerts:game.commandBar.alerts.parc,heat:Object.values(s.prospectDeals??{}).filter(d=>Number.isFinite(d.heatWork?.onlineAt)).length};
 if(v==="overview")ui.overview={priorities:companyPriorities(s,p,game.miningPowerAlerts),site:GRID.zoneAt(s,0).name,debt:s.debt,net:p.net/GRID.STEP,operating:s.plants.filter(a=>a.on&&a.readyAt<=s.t&&GRID.wired(a,s.t)&&s.linked.includes(a.z)).length,openProjects:s.projects.filter(q=>!["done","refused","cancelled"].includes(q.stage)).length};
 if(["ops","fuels","carbon","cryptomarket","mining"].includes(v)){
  const keep={ops:[0,1,2],fuels:[0,3],carbon:[0,4],mining:[0,5,6],cryptomarket:[0,7]}[v];
  ui.tickReadings=(s.uiTickHistory??[]).slice(-24).filter(Array.isArray).map(row=>keep.map(i=>row[i]??null));
 }
 if(v==="map"||v==="ops"||v==="overview")ui.telemetry=s.history.slice(-36).map(({t,dem,prod,price})=>({t,dem,prod,price}));
 if(v==="map"||v==="arena"||v==="mining")ui.concessions=GRID.concessionDesk(s);
 if(v==="map"||v==="mining")ui.madrid=GRID.madridView(s,p);
 if(v==="map"){
  ui.hubs=siteStats();ui.supplyHome=s.supplyHome;
  ui.territorialPresence=Object.values(s.territorialSites??{}).map(d=>GRID.territoryView(s,d.hub,d.z)).filter(Boolean).map(({hub,z,place,stage,lot})=>({hub,z,place,stage,lot}));
  ui.zones=GRID.zoneList(s).map((q,z)=>{
   const assets=s.plants.filter(a=>a.z===z);
   return {z,name:q.name,geo:q.geo,d:q.d,owned:s.owned.includes(z),terrain:GRID.buildQuote(s,"wind",z).terrain,windLogistics:GRID.buildQuote(s,"wind",z).transport,referencePrice:p.w.price,enemyCount:0,localDemand:p.zoneDemand[z].projected,wx:p.zoneDemand[z].wx,temperature:p.zoneDemand[z].temp,plantCount:assets.length,buildCount:assets.filter(a=>a.readyAt>s.t).length,output:assets.reduce((acc,a)=>acc+(p.powers[a.id]??0),0),fee:z?q.fee:0,status:status(z),linked:s.linked.includes(z),auction:s.holds[z]?{name:s.rivals[s.holds[z].i].name,at:s.holds[z].at}:null,link:s.links.find(x=>x.z===z)?.at??null,bid:s.bid?.z===z?s.bid.at:null,cost:GRID.linkCost(z,s),weather:p.w.loc?.[z]?{n:p.w.loc[z].n,wind:p.w.loc[z].wind,ghi:p.w.loc[z].ghi,gust:p.w.loc[z].gust,rain:p.w.loc[z].precipitation,flow:p.w.loc[z].flow}:null};});
  ui.routes=GRID.publicLineRoutes(s);
  ui.mapAssets=s.plants.map(a=>({id:a.id,k:a.k,z:a.z,title:GRID.assetSpec(a).name,out:p.powers[a.id]??0,ready:a.readyAt>s.t?"build":a.inspection?.until>s.t?"inspection":a.repairUntil>s.t?"repair":a.wireAt!=null&&a.wireAt>s.t?"wiring":!GRID.wired(a,s.t)||!s.linked.includes(a.z)||GRID.needsHighLine(s,a)?"unwired":a.on?"on":"off"}));
  // Farm identifiers are in their own namespace; consumers must use kind + id.
  for(const farm of p.chia?.rows??[])ui.mapAssets.push({id:farm.id,kind:"chia",k:"chia",z:farm.site,title:"Ferme Chia #"+farm.id,
   out:0,loadMW:farm.kw/1000,ready:farm.reason==="delivery"?"build":farm.reason==="disconnected"?"unwired":farm.kw>0?"on":"off",reason:farm.reason});
  ui.zones.forEach(z=>{
   z.study=Object.fromEntries(["wind","solar","hydro","gas","oil","battery"].map(k=>[k,GRID.buildQuote(s,k,z.z)]));
  });
  ui.storageLines=p.storageLines;ui.storageMode=p.storageMode;
  ui.atlasCompetition=atlasCompetition(s,ui.hubs.find(h=>h.id===s.hq)?.country);
  ui.atlasInvest={
   structures:GRID.europeanCompanyOptions(),prospects:Object.values(s.prospectDeals??{}).slice(0,24).map(d=>GRID.prospectView(s,d.site)).filter(Boolean),financing:{available:GRID.atlasCreditAccess(s)?0:creditDecision.available,reason:GRID.atlasCreditAccess(s)||creditDecision.status?.reason||null},
   territories:ui.hubs.filter(h=>h.id!==s.hq).flatMap(h=>[0,1,2,3].map(z=>GRID.territoryView(s,h.id,z)).filter(Boolean).map(x=>({hub:x.hub,z:x.z,place:x.place,stage:x.stage,price:x.order?.price??null,hours:x.order?.hours??null,reason:x.order?.reason??null}))),
   rivals:s.rule==="solo"?[]:s.rivals.filter(r=>!r.acquired&&GRID.rivalDefs[r.i].scope!=="world").map(r=>{
    const d=GRID.rivalDefs[r.i],quote=GRID.quote(s,r,p.w);
    return {i:r.i,hub:d.scope==="local"?s.hq:d.hub,name:r.name,country:d.country,gen:d.gen,mix:d.mix,worth:quote.worth,report:(()=>{const f=GRID.publicRivalReport(r);return {revenue:f.revenue,baseline:f.baseline};})(),owned:quote.owned,floor:quote.floor,block:quote.block,reason:GRID.atlasDealAccess(s,r)||null,european:GRID.europeanDealView(s,r)};
   })
  };
  ui.competitors=s.rule==="solo"?[]:s.rivals.filter(r=>!r.acquired&&GRID.rivalDefs[r.i].scope==="local").flatMap(r=>rivalRegionalFootprint(s,r));
  ui.zones.forEach(z=>{z.enemyCount=new Set(ui.competitors.filter(r=>r.z===z.z).map(r=>r.i)).size;});
  ui.mineSites=s.mining.fleet.filter(l=>l.host==="local"&&(l.end==null||l.end>s.t)).map(l=>({id:l.id,z:l.site??0,asset:mineTicker(l.asset),state:p.fleetRows.find(r=>r.id===l.id)?.state}));ui.home=ui.hubs.find(x=>x.id===s.hq);ui.history=s.history.slice(-48).map(h=>({t:h.t,c:h.c}));
  Object.assign(ui,{imported:p.imported,spot:p.spot,curtailed:p.curtailed,charge:s.charge,mining:p.mineMW,h2:p.h2MW,loadReference:p.w.loadReference,loadRegion:p.w.loadRegion});
 }
 if(v==="plant"||v==="ops")ui.inspections=GRID.publicInspections(s);
 if(v==="ops")Object.assign(ui,{sectorTransport:p.sectorTransport.map(q=>({...q,place:GRID.zoneAt(s,q.z).name})),plantEvent:p.plantEvent,client:p.client,originalDemand:p.originalDemand,flexOn:s.flex,flexUsed:s.flexTicks*5,flexCapacity:GRID.FLEX_MAX_TICKS*5,flexRate:GRID.FLEX_RATE,flexCost:p.flexCost/GRID.STEP,flexEnergy:s.flexEnergy,criticalEnergy:s.unservedCritical,incident:s.incident??null,available:p.exchange,normal:s.exchange,repairCost:GRID.INTERVENTION,threat:GRID.publicThreat(s),threatResult:s.hostileResult&&s.t-s.hostileResult.at<=576?s.hostileResult:null,exerciseAt:s.lastIncident+288});
 if(v==="ops"){
  const units=s.plants.filter(a=>a.k==="ccgt");
  ui.ccgtDispatch=units.length?{gasEURPerMWhThermal:p.prices.gas,turbineEURPerMWh:p.marginal,remaining:Math.max(0,units.length-12),units:units.slice(0,12).map(a=>({
   id:a.id,place:GRID.zoneAt(s,a.z).name,outputMW:p.powers[a.id]??0,
   costEURPerMWh:p.assets[a.id].marginal,available:p.assets[a.id].marginal!==null&&GRID.publicFuelFeed(s,a)?.ready===true
  }))}:null;
 }
 if(v==="guide")ui.lessons=GRID.guideCatalog();
 if(v==="connections"){
  ui.heatNetworks=Object.values(s.prospectDeals??{}).filter(d=>d.heatWork).map(d=>GRID.prospectView(s,d.site)).filter(Boolean);
  ui.routes=GRID.publicLineRoutes(s);
  ui.lineOrders=(s.lineOrders??[]).slice(0,20).map(d=>publicPricedOrder(d,s.t));
  ui.sectors=GRID.zoneList(s).map((a,z)=>{
   const linked=s.linked.includes(z), project=s.links.find(l=>l.z===z), direct=z>0?GRID.lineQuoteSector(s,z,[],"standard"):null, voltage=linked&&z>0?s.gridRoutes?.[z]?.voltage??"standard":null;
   return {z,name:a.name,geo:a.geo,directPossible:z===0||direct?.valid,directPrice:direct?.valid?direct.cost:null,fee:z?a.fee:null,bidAt:s.bid?.z===z?s.bid.at:null,otherBid:!!s.bid&&s.bid.z!==z,holdAt:s.holds[z]?.at??null,owned:s.owned.includes(z),linked,at:project?.at??null,
    voltage,upgradeAt:project?.upgrade?project.at:null,cost:GRID.linkCost(z,s),mw:z&&linked?GRID.lineCapacity(s,z):null};
  });
  ui.assets=s.plants.map(a=>({id:a.id,name:GRID.assetSpec(a).name,z:a.z,place:GRID.zoneAt(s,a.z).name,readyAt:a.readyAt,wireAt:a.wireAt??null,wired:GRID.wired(a,s.t)&&s.linked.includes(a.z)&&!GRID.needsHighLine(s,a),needsHighVoltage:GRID.needsHighLine(s,a),needsWire:a.wireAt===null,wireCost:GRID.wireCost(a),on:a.on,k:a.k,turnkey:GRID.turnkeyQuote(s,a)}));
  ui.sectorTransport=p.sectorTransport.map(q=>({...q,place:GRID.zoneAt(s,q.z).name}));
  ui.charging=p.charged;ui.discharging=p.discharged;ui.storageLines=p.storageLines.map(l=>({...l,place:GRID.zoneAt(s,l.z).name}));
 }
 if(v==="plant"){
  ui.spotProtection=p.spotProtection;
  ui.nuclearCampaign=GRID.publicNuclearCampaign(s,p);
  const labels=new Map(s.plants.map(a=>[a.id,GRID.assetSpec(a).name+" #"+a.id+" · "+GRID.zoneAt(s,a.z).name]));
  ui.liveAssets=p.assets;
  ui.liveHistory=(s.assetHistory??[]).map(({t,assets,storage,grid})=>({t,assets,storage,grid}));
  ui.liveGrid={spotMW:p.imported-p.fixedMW,coveredMW:p.fixedMW,spotPrice:p.importPrice,gasMarginal:p.marginal,spotOn:s.marketOn||p.marketOn};
  ui.batteries=p.batteries.map(b=>({...b,sources:b.sources.map(r=>({...r,label:r.groupId?"Groupe gaz nº "+r.groupId:r.id?labels.get(r.id):r.id===0?"Import au comptant":"Surplus disponible du réseau"}))}));
  ui.storageArbitrage=s.storageArbitrage===true;
  ui.storageFlow={networkMW:p.batteries.reduce((n,b)=>n+b.toDemandMW,0),surplusMW:p.batteries.reduce((n,b)=>n+b.toSurplusMW,0),groupSaleMW:p.spot,spotPrice:p.powerPrice,curtailedMW:p.curtailed};
  ui.chargeSources=s.plants.filter(a=>GRID.storageSupplier(a.k)).map(a=>({id:a.id,z:a.z,label:labels.get(a.id)}));
  ui.plantEvent=p.plantEvent;
  ui.owned=s.owned.map(z=>({z,name:GRID.zoneAt(s,z).name}));
  ui.plants=s.plants.map(a=>({id:a.id,k:a.k,name:GRID.assetSpec(a).name,z:GRID.zoneAt(s,a.z).name,readyAt:a.readyAt,repairUntil:a.repairUntil,wear:a.wear,on:a.on,retire:GRID.plantDisposal(a),maintenance:GRID.plantMaintenance(a),inspection:GRID.inspectionView(a,s.t),linked:s.linked.includes(a.z),wireAt:a.wireAt??null,wired:GRID.wired(a,s.t)&&!GRID.needsHighLine(s,a),needsHighVoltage:GRID.needsHighLine(s,a),needsWire:a.wireAt===null,wireCost:GRID.wireCost(a),output:p.powers[a.id]??0,diagnosis:p.plantNotes[a.id],feed:GRID.publicFuelFeed(s,a),cap:GRID.assetSpec(a).cap,power:GRID.assetSpec(a).power??null}));
  ui.catalog=GRID.catalogue().map(a=>({k:a.k,model:a.model,name:a.name,cost:a.cost,cap:a.cap,power:a.power??null,days:a.days,hint:a.hint,site:a.site??null,detail:a.detail??"",chemistry:a.chemistry??null,rte:a.k==="battery"?a.rte??.9:null,
   quotes:Object.fromEntries(s.owned.map(z=>{const q=GRID.buildQuote(s,a.k,z,a.model);return [z,{...q,deposit:Math.min(1500,Math.round(.06*q.cost)),nordhavn:GRID.nordhavnProjectOffer(s,a.k,q),aids:GRID.projectAidOffer(s,a.k,z,q.cost)}];}))}));ui.projectCredit=creditDecision.available;Object.assign(ui,{strategy:s.strategy,charge:p.batteries.reduce((sum,b)=>sum+b.stored,0),capacity:p.capacity,storageMode:p.storageMode,storageLines:p.storageLines.map(l=>({...l,place:GRID.zoneAt(s,l.z).name})),charging:p.charged,discharging:p.discharged});
 }
 if(v==="market"||v==="powerdesk"){
  if(v==="powerdesk"){
   ui.hedgeReceipts=(s.hedgeOrders??[]).filter(d=>d.status==="completed").slice(0,6).map(d=>publicPricedOrder(d,s.t));
   ui.supplyReceipts=(s.supplyOrders??[]).filter(d=>d.status==="completed").slice(0,6).map(d=>publicPricedOrder(d,s.t));
  }
  Object.assign(ui,GRID.bankingView(s,v==="market"),{closing:s.closing??[],imported:p.imported,spot:p.spot,marginal:p.marginal,importPrice:p.importPrice,exchange:s.exchange,difficulty:s.difficulty,credit:creditDecision,loanRate:GRID.levelOf(s).rate,grantUsed:s.grantsWon>0,funding:s.funding??null,fundingAgain:s.fundingSeenAt+288,exchangeReady:s.exchangeReady,marketOn:p.marketOn,debt:s.debt,fixedMW:p.fixedMW,hedge:s.hedge??null,offer:GRID.fixedOffer(),limit:GRID.localLimit(s),net:p.net/GRID.STEP,gross:p.gross/GRID.STEP,fuel:p.fuel/GRID.STEP,fine:p.fine/GRID.STEP,contract:s.contract?{name:s.contract.name,at:s.contract.at,target:s.contract.target,reward:s.contract.reward,served:s.contract.served,need:s.contract.need,cover:s.contract.need?100*s.contract.served/s.contract.need:null}:null});
 }
 if(v==="market"){
  ui.hrTax=GRID.hrTaxView(s);
  const wallet=mineLedgerView(s,p.w);
  ui.patrimony=GRID.patrimonyView(s,p,wallet);
  ui.cashLedger=ledgerCashProjection(s.bankLedger,s.cash,runway,{heldCryptoK:wallet.unpriced?null:wallet.value});

  ui.competitionThreat=GRID.publicThreat(s);
  ui.termDebtDesk=GRID.debtDesk(s,p);
  ui.refinance=GRID.refinanceDesk(s,p);ui.multiCredit=GRID.multiCreditView(s,p);ui.cashRunway={...runway,events:runway.events.slice(0,18)};ui.restructuring=GRID.publicRestructuring(s,p,runway);
  const order={blocked:0,finance:1};
  const projects=GRID.publicProjects(s).projects.filter(q=>q.capital).sort((a,b)=>(order[a.stage]??3)-(order[b.stage]??3)||b.seq-a.seq).slice(0,4);
  const tenders=GRID.publicTenders(s,p);
  ui.cryptoCollateral=GRID.cryptoCollateralView(s,p.w);
  const cryptoMax=ui.cryptoCollateral.blocker?0:Math.max(0,...ui.cryptoCollateral.options.map(x=>x.max??0));
  const cryptoSample=cryptoMax>0?GRID.cryptoCollateralQuote(s,Object.keys(MINE_BOOK.assets).find(k=>mineTicker(k)===ui.cryptoCollateral.options.find(x=>x.max===cryptoMax)?.ticker),Math.min(cryptoMax,500),p.w):null;
  ui.multiCredit.guarantees={
   cash:{terms:creditDecision.terms,reserves:creditDecision.reserves,max:creditDecision.room,
     available:s.difficulty==="realistic",label:"Apport et réserve de trésorerie, pas de nantissement.",offer:creditDecision.termBank.offer},
   physical:{available:!!ui.restructuring?.offers?.some(x=>x.kind==="secured"),label:"Actif en garantie uniquement dans un prêt de sauvetage, hors comparatif."},
   crypto:{max:cryptoMax,term:ui.cryptoCollateral.term,tickers:ui.cryptoCollateral.options.filter(x=>x.share>0).map(x=>x.ticker),
    rate:Math.round((GRID.levelOf(s).rate+.012)*1e6)/1e6, reason:ui.cryptoCollateral.blocker,
    quoted:cryptoSample?.ok?{amount:cryptoSample.amount,payment:cryptoSample.payment}:null}};

  ui.financeGuide={projects:projects.map(q=>({seq:q.seq,name:q.name,gap:q.capital.gap,aidPending:q.capital.creditPending,aid:(q.aidOptions??[]).filter(a=>a.eligible).map(({key,label,program,amount})=>({key,label,program,amount}))})),
   missions:tenders.offers.slice().sort((a,b)=>a.bond-b.bond).slice(0,3).map(({name,bond,award,hours})=>({name,bond,award,hours})),missionActive:!!tenders.active};
 }
 if(v==="powerdesk")Object.assign(ui,{supplyOffers:GRID.supplyOffers(),contractRegister:s.contractRegister??[],exchangeNow:p.exchange});
 if(v==="archive"){
  Object.assign(ui,{zones:GRID.zoneList(s).map((x,z)=>({z,name:x.name,localDemand:p.zoneDemand[z].projected})),loc:p.w.loc,regional:p.w.regional,loadReference:p.w.loadReference,loadRegion:p.w.loadRegion,bzn:p.w.bzn,regionalWeather:p.w.regionWeather,gap:p.w.filledGrid,scenarios:GRID.scenarioDefs.map(([key,name])=>({key,name})),look:[1,3,6,12].map(h=>{const w=GRID.weather(s.t+h*12,s.archiveOffset,s.hq);return{h,price:w.price,n:w.n};})});
 }
 if(v==="mining"){
  const m=s.mining,mine=p.mine;
  Object.assign(ui,{mode:m.mode,legacyName:MINE_BOOK.assets.BTC.label,legacyTicker:mineTicker("BTC"),autosell:m.autosell,wallet:m.wallet,earned:m.totalBTC,energy:m.totalMWh,fiat:m.totalFiat,racks:m.racks.map(r=>r.at),ready:mine.ready,capex:GRID.miningUnit.capex,active:p.legacyMW,imported:p.legacyImport,hashrate:mine.perMW?mine.perTH*p.legacyMW/mine.perMW/1000:0,margin:mine.margin,pue:mine.pue,btcEUR:p.w.btcEUR,network:p.w.networkTH});
  const publicList=(book,project)=>Object.entries(book).map(([id,x])=>({id,...project(x)}));
  ui.workshop={powerContracts:GRID.minePowerDesk(s,p),chia:chiaView(s,p.importPrice,p.chia,z=>GRID.zoneAt(s,z).name),hardwareOrders:(s.hardwareOrders??[]).slice(0,16).map(d=>publicPricedOrder(d,s.t)),networks:mineNetworkPublic(p.w),stockMarket:mineStockMarket(s),gasInfra:GRID.gasInfraView(s,p),portfolio:mineLedgerView(s,p.w),bankSweep:GRID.cryptoSweepOn(s),bankCustody:Object.fromEntries(Object.keys(MINE_BOOK.assets).map(k=>[mineTicker(k),GRID.cryptoBankReserved(s,k)])),
   pledged:Object.fromEntries(Object.keys(MINE_BOOK.assets).map(k=>[mineTicker(k),GRID.cryptoPledged(s,k)])),
   assets:publicList(MINE_BOOK.assets,x=>x).map(a=>({...a,id:a.ticker,price:mineReprice(a.id,p.w)[0]??null,balance:m.sideWallet[a.id]??0})),
   machines:publicList(MINE_BOOK.machines,x=>({label:x.label,vendor:x.vendor??"Fabricant indépendant",category:x.category??"Matériel",algo:x.algo,cost:x.cost,n:x.n,spec:x.spec,kw:x.kw,lead:x.lead??0,plus:x.plus,minus:x.minus})).map(x=>({...x,architecture:x.algo==="RandomX"?"CPU":"ASIC",cooling:mineMachineCooling(x.id),overclockCooling:mineOverclockCooling(x.id)})),
   hosts:publicList(MINE_BOOK.hosts,x=>({label:x.label,place:x.place??null,rate:x.rate,pue:x.pue,install:x.install,down:x.down,risk:x.risk,lead:x.lead,min:x.min??1,max:x.max??null,minDays:x.minDays??0})).map(h=>({...h,cooling:mineHostCooling(h.id)})).filter(h=>!MINE_BOOK.hosts[h.id].internal),
   madrid:ui.madrid,terms:publicList(MINE_BOOK.terms,x=>x),plans:publicList(MINE_BOOK.plans,x=>x),cooling:publicList(MINE_BOOK.cooling,x=>({label:x.label,desc:x.desc,factor:x.factor,fit:x.fit,lead:x.lead})),profiles:publicList(MINE_BOOK.profiles,x=>({label:x.label,desc:x.desc})),power:publicList(MINE_BOOK.power,x=>({label:x.label,risk:x.risk,fee:x.fee})),sites:s.owned.map(z=>({id:String(z),label:GRID.zoneAt(s,z).name,linked:s.linked.includes(z),temp:p.w.loc?.[z]?.temp??p.w.temp})),fuel:{gas:s.fuels.gas,oil:s.fuels.oil},
   rivalMiningOffers:(s.rivals??[]).filter(r=>!r.acquired&&r.i<3).map(r=>{
    const host=["budget","boreal","sla"][r.i];
    return {provider:GRID.rivalDefs[r.i].name,host,note:"Offre de courtage publiée : contrat aux conditions de l’hébergeur, sans accès à ses comptes."};
   }),
   bridgeChoices:GRID.bridgeChoices(),savedPlans:(m.rackPlans??[]).map(x=>({...x,asset:mineTicker(x.asset)})),spot:p.powerPrice,spotBuy:p.importPrice,
   fleet:m.fleet.map(lot=>({observedFinance:lot.observedFinance??null,telemetry:lot.telemetry??[],territoryRate:lot.host==="territorialsite"?s.territorialSites?.[lot.territory]?.terms?.rate??null:null,floor:mineFloorView(s,lot),profileOptions:mineProfileOptions(s,lot),bridge:GRID.mineBridgeState(s,lot),maintenance:GRID.mineServiceQuotes(s,lot),building:lot.building,term:lot.term??"medium",reserve:lot.host==="local"?minePowerReserve(lot,MINE_BOOK.buildings[m.buildings.find(b=>b.id===lot.building)?.kind]):null,asset:mineTicker(lot.asset),machine:lot.machine,rigs:lot.rigs??MINE_BOOK.machines[lot.machine].n,profile:lot.profile??"normal",cooling:lot.cooling??"air",host:lot.host,deal:lot.deal,plan:lot.plan,settle:lot.settle,days:lot.days,cost:lot.cost,started:!!lot.started,at:lot.at,review:lot.review,end:lot.end,paused:lot.paused,source:lot.source??"grid",wireAt:lot.wireAt??null,needsWire:lot.wireAt===null,territory:lot.host==="territorialsite"?lot.territory:null,siteLabel:lot.host==="territorialsite"?territoryLotPlace(s,lot):lot.host==="local"?GRID.zoneAt(s,lot.site??0).name:lot.host==="madridsite"?ui.madrid?.sites?.find(s=>s.id===(lot.madridSite??"main"))?.label??"Madrid":null,resale:lot.deal==="buy"?mineResale(lot,s.t):null,...p.fleetRows.find(r=>r.id===lot.id)})),
   history:(m.fleetJournal??[]).slice(0,60),
   homeMW:p.mineMW-p.legacyMW, remoteMW:p.fleetRemote, isolatedMW:p.fleetIsolated, imports:p.mineImport-p.legacyImport, burn:p.fleetCosts/GRID.STEP, sold:m.fleetFiat, energy:m.fleetEnergy,
   research:mineResearchView(s),compute:{...gpuView(s,p),orders:(s.gpuOrders??[]).slice(0,20).map(d=>gpuPublicOrder(d,s.t))},
   propertyRegions:GRID.publicWarehouseMarkets(s,p),
   buildingBook:publicList(MINE_BOOK.buildings,b=>({label:b.label,cap:b.cap,buy:b.buy,rent:b.rent,work:b.work,days:b.days,fee:b.fee,review:b.review,desc:b.desc})),
   buildings:m.buildings.map(b=>{
    const spec=GRID.warehouseContractSpec(b),used=warehouseUse(s,b.id),inUse=m.fleet.some(l=>l.building===b.id);
    return {id:b.id,kind:b.kind,z:b.z,stage:b.stage,deal:b.deal,at:b.at,end:b.end,used,label:spec.label,place:GRID.zoneAt(s,b.z).name,cap:spec.cap,work:spec.work,rent:spec.rent,chat:b.chat??[],
      court:b.stage==="hearing"?{accept:Math.round(b.sideDeal.penalty*.78),contest:95}:null,
      opaque:b.sideDeal?.state==="offer"?{fee:b.sideDeal.fee,crypto:b.sideDeal.crypto,canCrypto:Math.max(0,(m.sideWallet.BTC??0)-GRID.cryptoPledged(s,"BTC"))+m.wallet>=b.sideDeal.crypto}:null,
      question:b.stage==="question"?CITY_QUESTIONS[b.question].answers.map((a,id)=>({id,label:a.label,fee:a.fee})):null,
      canExit:!inUse&&(b.stage==="refused"||b.stage==="ready"&&(b.deal==="buy"||b.end<=s.t)),canRenew:b.stage==="ready"&&b.deal==="rent"&&b.end-s.t<=288*30};
   }),
   vault:m.vaultRef, options:["NOVA","MISTRAL","ONYX"]
  };
 }
 if(v==="cryptomarket"){
  const historyHour=p.w.hourSample??0,desk=GRID.cryptoDesk(s);
  ui.venues=GRID.cryptoVenueBook(s);ui.venue=desk.id;ui.fiscalHQ=GRID.cryptoFiscalProfile(s);ui.fee=GRID.cryptoExecution(1,desk,50).fee;
  ui.assets=Object.entries(MINE_BOOK.assets).map(([id,a])=>{
   const [price]=mineReprice(id,p.w), points=[];
   for(let d=8;d>=0;d--){if(historyHour<24*d)continue;const old=GRID.weather(s.t-d*288,s.archiveOffset,s.hq);const [value]=mineReprice(id,old);if(value>0)points.push(value);}
   const balance=s.mining.sideWallet[id]??0,print=price>0?GRID.cryptoExecution(price,desk,50):null,
    pledged=GRID.cryptoPledged(s,id),free=Math.max(0,balance-pledged),saleCount=price>0?Math.min(free,desk.lot*1000/price):0;
   return {ticker:a.ticker,label:a.label,algo:a.algo,price,previous:points.at(-2)??null,points,balance,pledged,free,legacyBalance:id==="BTC"?s.mining.wallet:0,
    tickets:[...([10,50,200].map(n=>GRID.cryptoTradeQuote(s,id,p.w,"buy",n))),...([25,50,100].map(n=>GRID.cryptoTradeQuote(s,id,p.w,"sell",n)))].filter(Boolean),
    bid:print?.sell??null,ask:print?.buy??null,saleCount,saleNet:saleCount*GRID.cryptoExecution(price??0,desk,saleCount*(price??0)/1000).sell/1000};
  });
 }
 if(v==="advisory"){ui.consulting=GRID.consultingView(s);ui.offers=Object.entries(AUDIT_BOOK).map(([key,o])=>({key,label:o.label,fee:GRID.consultingPrice(s,key)}));}
 if(["arena","fuels","carbon","overview"].includes(v))ui.geo=p.w.geo??null;
 if(v==="arena"){
  ui.forwards=GRID.forwardPublic(s,p);
  ui.benchmark=companyBenchmark(s,p,game);
  const sample=p.w.hourSample??0, zones=[["FR","aix"],["BE","bruxelles"],["DE-LU","berlin"],["ES","madrid"]];
  ui.markets=zones.map(([id,hq])=>{
   const current=GRID.marketWeather(s,s.t,hq);
   const price=id===p.w.bzn?p.powerPrice:current.price+(current.geo?.power??0);
   const history=Array.from({length:13},(_,i)=>12-i).filter(h=>h<=sample).map(h=>{const q=GRID.marketWeather(s,s.t-h*12,hq);return h===0?price:q.price+(q.geo?.power??0);});
   return {id,price,before:history.at(-2)??null,history,home:id===p.w.bzn};
  });
  ui.opponents=s.rivals.filter(r=>!r.acquired&&GRID.rivalDefs[r.i].scope==="local").map(r=>({name:r.name,last:r.last}));
  ui.interchange=p.exchange;ui.importPrice=p.importPrice;
 }
 if(v==="rivals"){ui.groupMarket=GRID.groupMarketView(s,game.worth);ui.issuer=GRID.cryptoIssuerHealth(s,game.worth);ui.europeanStructures=GRID.europeanCompanyOptions();ui.rivals=s.rivals.map(r=>({i:r.i,name:r.name,mix:GRID.rivalDefs[r.i].mix,cap:r.cap,won:r.won,last:r.last,projectAt:r.projectAt,lastBid:r.lastBid,acquired:!!r.acquired,european:GRID.europeanDealView(s,r),subsidiary:s.subsidiaries?.find(x=>x.i===r.i)??null,...GRID.quote(s,r,p.w)}));ui.deal=s.deal??null;ui.subs=s.subsidiaries;ui.canMerge=s.linked.length>=2&&s.rep>=72;}
 if(v==="fuels"){ui.constructionMaterials=GRID.constructionMaterialMarket(s);ui.gasInfra=GRID.gasInfraView(s,p);ui.gasInfra.marketReceipts=(s.gasMarketOrders??[]).filter(d=>d.status==="completed").slice(0,24).map(d=>publicPricedOrder(d,s.t));ui.energyCashTrace=GRID.energyCashTrace(s,p);}
 if(v==="fuels"||v==="carbon")Object.assign(ui,{inventory:s.fuels,limits:GRID.depot,prices:p.prices,carbon:s.carbon,directHourly:p.direct/GRID.STEP,allowanceHourly:p.carbonCost/GRID.STEP,market:p.w.bzn,spot:p.powerPrice,referenceSpot:p.w.price,spotBuy:p.importPrice,h2Telemetry:s.industrialTelemetry?.h2??[],h2MW:p.h2MW,h2Import:p.h2Import,h2Ready:p.h2Ready,h2Issue:p.h2Issue,h2Sites:s.owned.map(z=>({z,label:GRID.zoneAt(s,z).name,linked:s.linked.includes(z)})),h2Units:s.fuels.h2Plants.map((h,i)=>{
  const legacy=typeof h==="number", node=legacy?{at:h,wireAt:0,on:true}:h, z=node.z??0, feed=GRID.publicFuelFeed(s,node,"h2",z);
  return {id:i+1,at:node.at,wireAt:node.wireAt,on:node.on,legacy,z,place:GRID.zoneAt(s,z).name,depotAt:feed.at,depotReady:feed.ready,
   depotAvailable:feed.depotAvailable,depotID:feed.depotID,depotIssue:feed.issue,canConnectDepot:feed.canConnect,feedCost:feed.fee,feedHours:feed.hours};
 }),h2Margin:p.h2MarketValue-p.importPrice,h2Made:p.h2Made});
 if(v==="tenders")Object.assign(ui,GRID.publicTenders(s,p),{nuclearCampaign:GRID.publicNuclearCampaign(s,p)}); if(v==="projects"){
  const board=GRID.publicProjects(s);
  ui.projectAidDesk=GRID.projectAidDesk(s);
  ui.aidCalendar=Object.entries(GRID.projectAidOffer(s,"hydro",0)).map(([key,{label,program,open,closesAt,reopensAt}])=>({key,label,program,open,closesAt,reopensAt}));
  ui.projectOpportunities=board.opportunities;
  ui.projectCredit=creditDecision.available;
  ui.owned=s.owned.map(z=>({z,name:GRID.zoneAt(s,z).name}));
  ui.catalog=GRID.catalogue().filter(a=>board.opportunities.some(o=>o.status==="open"&&o.k===a.k&&o.model===a.model)).map(a=>({
   k:a.k,model:a.model,name:a.name,cost:a.cost,cap:a.cap,power:a.power??null,days:a.days,hint:a.hint,site:a.site??null,detail:a.detail??"",chemistry:a.chemistry??null,rte:a.k==="battery"?a.rte??.9:null,
   quotes:Object.fromEntries(board.opportunities.filter(o=>o.status==="open"&&o.k===a.k&&o.model===a.model).map(o=>{const q=GRID.buildQuote(s,a.k,o.z,a.model);return [o.z,{...q,deposit:o.deposit,aids:GRID.projectAidOffer(s,a.k,o.z,q.cost)}];}))
  }));
  ui.projects=board.projects.map(q=>({...q,measuredMW:q.connection?(p.powers[q.connection.id]??0):null,battery:q.k==="battery"&&q.connection?p.batteries.find(b=>b.id===q.connection.id)??null:null}));
  ui.offers=board.offers;ui.fleetTicker=board.fleetTicker;ui.orivoltTotal=board.orivoltTotal;
  ui.mineProjects=s.mining.fleet.map(l=>({id:l.id,delivered:l.at<=s.t,machine:MINE_BOOK.machines[l.machine].label,place:l.host==="territorialsite"?territoryLotPlace(s,l):l.host==="local"?GRID.zoneAt(s,l.site??0).name:l.host==="madridsite"?"Site détenu · Madrid":MINE_BOOK.hosts[l.host].label,state:p.fleetRows.find(r=>r.id===l.id)?.state??"—"}));
 }
 if(v==="log"){ui.log=s.log.map(l=>({...l,msg:mineLogText(l.msg)}));ui.goals=GRID.goals.map(([title,,desc,reward])=>({title,desc,reward,done:s.done.includes(title)}));}
 return {game,ui};
}
function validateLineInput(input){
 if(!Number.isInteger(input.z)||input.z<1||input.z>3||!["standard","high"].includes(input.voltage)||!Array.isArray(input.points)||input.points.length>6)return null;
 const points=input.points.filter(p=>p&&typeof p==="object"&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180);
 return points.length===input.points.length?{z:input.z,voltage:input.voltage,points:points.map(({lat,lon})=>({lat,lon}))}:null;
}
function territoryLotPlace(s,lot){
 const d=s.territorialSites?.[lot.territory],view=d&&GRID.territoryView(s,d.hub,d.z);
 return view?.place??"Site détenu hors siège";
}
function minePowerRequest(input){
 if(!input||!Number.isSafeInteger(input.z)||input.z<0||input.z>3||!["commune","region"].includes(input.authority)||!["manual","auto"].includes(input.mode)||!Number.isSafeInteger(input.kw)||input.kw<1||input.kw>20000)return null;
 return {z:input.z,authority:input.authority,mode:input.mode,kw:input.kw};
}
const minePowerToken=x=>typeof x==="string"&&x.length<=100&&/^mp:\d+:[0-3]:(commune|region):(manual|auto):\d+:\d+$/.test(x);
// Receipts share the same compare-and-swap as the cash and positions. Never
// evict a reference into an executable one; reject new orders if full.
const marketOrderRef=id=>typeof id==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
const marketCryptoType=type=>type==="cryptoBuy"||type==="cryptoSell";
const crisisOperation=type=>type==="crisisStart"||type==="crisisApply";
const externalCredit=type=>type==="externalCreditSign";
const directMarketType=type=>externalCredit(type)||crisisOperation(type)||type==="competitionAccept"||lot4InfraOp(type)||type==="xchSell"||marketCryptoType(type)||["block","blockSell","carbonBuy","carbonSell"].includes(type);
const marketTarget=action=>action.type==="privateLinkBuild"?action.sourceKey+">"+action.targetKey:lot4OffshoreOp(action.type)?action.site:action.type==="upstreamBuild"?action.formation+":"+action.z:marketCryptoType(action.type)||externalCredit(action.type)?action.k:action.id??null;
function lot4Request(input){
 if(!input||!lot4InfraOp(input.type))return null;
 const {type,site,foundation,units,step,z,formation,id,on}=input;
 if(type==="privateLinkBuild"){const {sourceKey,targetKey,capacityMW}=input;return PRIVATE_LINKS.validPair(sourceKey,targetKey,capacityMW)?{type,sourceKey,targetKey,capacityMW}:null;}
 if(lot4OffshoreOp(type)){
  if(typeof site!=="string"||!Object.hasOwn(offshoreSites,site))return null;
  if(type==="offshoreApply")return ["fixed","floating"].includes(foundation)&&Number.isSafeInteger(units)&&units>0&&units<=offshoreSites[site].maxUnits?{type,site,foundation,units}:null;
  return offshoreSteps.slice(1).includes(step)?{type,site,step}:null;
 }
 if(type==="upstreamBuild")return ["gas","oil"].includes(formation)&&Number.isSafeInteger(z)&&z>=0&&z<=3?{type,formation,z}:null;
 return Number.isSafeInteger(id)&&id>0&&id<2e9&&typeof on==="boolean"?{type,id,on}:null;
}
const marketCryptoTicket=action=>crisisOperation(action.type)?[action.k,action.quote]:action.type==="competitionAccept"?[action.quote]:lot4InfraOp(action.type)?[action.quote??null,action.foundation??null,action.units??null,action.step??null,action.on??null,...(action.type==="privateLinkBuild"?[action.capacityMW]:[])]:action.type==="xchSell"?[action.quote,action.xchAtoms,action.limitPriceCents]:[action.quote,action.amount??action.percent];
const marketHasTicket=type=>externalCredit(type)||crisisOperation(type)||type==="competitionAccept"||lot4InfraOp(type)||type==="xchSell"||marketCryptoType(type);
const xchInput=input=>input&&Number.isSafeInteger(input.id)&&input.id>0&&input.id<2e9&&
 xchValidAtoms(input.xchAtoms,1)&&xchSafeInt(input.limitPriceCents??0,0,100000000)?{id:input.id,xchAtoms:input.xchAtoms,limitPriceCents:input.limitPriceCents??0}:null;
const debtOrder=type=>type==="debtConfirm";
const debtPublicReceipt=r=>{if(!r)return null;const {intent,...safe}=r;return safe;};
const ppaOrder=type=>type==="ppaSign"||type==="ppaEnd";
const ppaPublicReceipt=receipt=>receipt?Object.fromEntries(Object.entries(receipt).filter(([k])=>k!=="intent")):null;
const marketOrderLimit=1500;
const marketScope=s=>s.marketOrderEpoch??"legacy";
const marketOrderBook=s=>s.marketOrderReceipts??{};
const marketOrderPublic=(id,r)=>({id,type:r.type,...(r.target===null?{}:{target:r.target}),status:r.rejected?"refused":"completed",at:r.at,
 amountCents:r.amountCents,quantity:r.quantity,...(externalCredit(r.type)&&r.credit?{credit:r.credit}:{}),...(r.type==="xchSell"&&Number.isSafeInteger(r.grossCents)?{grossCents:r.grossCents,feeCents:r.feeCents}:{}),unit:(externalCredit(r.type)||crisisOperation(r.type)||lot4InfraOp(r.type)||r.type==="competitionAccept")?"opération":r.type==="xchSell"?"XCH":marketCryptoType(r.type)?mineTicker(r.target):r.target===null?"quotas":"actions",message:r.message});
const marketPosition=(s,action)=>externalCredit(action.type)||crisisOperation(action.type)||lot4InfraOp(action.type)||action.type==="competitionAccept"?0:action.type==="xchSell"?(xchAtomsFromBalance(xchCampaignFarm(s,action.id)?.xch??0)??0):marketCryptoType(action.type)?s.mining?.sideWallet?.[action.k]??0:action.id===undefined?s.carbon.bank:(s.stakes?.[action.id]??0)*10000;
function allowedAction(input){
 const k=typeof input.k==="string"&&input.k.length<20?input.k:"", z=Number.isInteger(input.z)&&input.z>=0&&input.z<=3?input.z:-1, id=Number.isInteger(input.id)&&input.id>=1&&input.id<2000000000?input.id:-1;
 const rivalIndex=Number.isInteger(input.id)&&input.id>=0?input.id:-1;
 switch(input.type){
  case "agendaSeen":return typeof input.key==="string"&&/^[a-z0-9:_-]{4,110}$/i.test(input.key)?{type:input.type,key:input.key}:null;
  case "prospectTalk":case "prospectIntent":case "prospectStudy":case "heatWork":{
   const p=prospectIdentity(input);
   if(!p||!Number.isSafeInteger(input.turn)||input.turn<0||input.turn>1000)return null;
   if(input.type==="prospectTalk"&&!["premium","balanced","volume","operator"].includes(input.choice))return null;
   if(input.type==="prospectStudy"&&(!Number.isSafeInteger(input.cost)||input.cost<1||input.cost>40))return null;
   if(input.type==="heatWork"&&(!heatWorkOrder.includes(input.step)||!Number.isSafeInteger(input.cost)||input.cost<0||input.cost>10000))return null;
   return {...p,type:input.type,turn:input.turn,choice:input.choice,cost:input.cost,step:input.step};
  }
  case "euroTalk":return rivalIndex>=0&&rivalIndex<GRID.rivalDefs.length&&["majority","full"].includes(k)&&Number.isSafeInteger(input.amount)&&input.amount>=1&&input.amount<=500000?{type:input.type,k,id:rivalIndex,amount:input.amount}:null;
  case "euroCompany":return rivalIndex>=0&&rivalIndex<GRID.rivalDefs.length&&typeof input.name==="string"&&input.name.length>=3&&input.name.length<=54&&["fr","es","be","de"].includes(input.country)&&["standard","integration","reinvest"].includes(input.regime)&&["company","holding","spv"].includes(input.form)&&Number.isSafeInteger(input.cost)?{type:input.type,id:rivalIndex,name:input.name,country:input.country,regime:input.regime,form:input.form,cost:input.cost,disclose:input.disclose===true}:null;
  case "euroBoostRenew":return typeof input.quote==="string"&&/^\d{1,12}$/.test(input.quote)?{type:input.type,quote:input.quote}:null;
  case "euroSign":return rivalIndex>=0&&rivalIndex<GRID.rivalDefs.length&&typeof input.quote==="string"&&/^eu-\d{1,12}-\d{1,2}-\d{1,12}$/.test(input.quote)&&(input.funding===undefined||typeof input.funding==="string"&&/^n?[1-9]\d{0,10}$/.test(input.funding))?{type:input.type,id:rivalIndex,quote:input.quote,funding:input.funding}:null;
  case "territoryStep":return z>=0&&typeof input.hub==="string"&&Object.hasOwn(regionBook,input.hub)&&["file","permit","build","connect","order"].includes(k)&&typeof input.quote==="string"&&/^ts-[a-z]+-[0-3]-[a-z]+(?:-\d{1,12}){4}$/.test(input.quote)?{type:input.type,hub:input.hub,z,k,quote:input.quote}:null;
  case "madridVentBuild":return ["main","relief"].includes(input.site)&&/^[a-z]{3,20}$/.test(k)&&typeof input.quote==="string"&&/^mv-(main|relief)-[a-z]{3,20}-\d{1,12}-\d{1,12}-\d{1,8}$/.test(input.quote)?{type:input.type,k,site:input.site,quote:input.quote}:null;
  case "madridCustomOrder":return typeof input.machine==="string"&&Object.hasOwn(MINE_BOOK.machines,input.machine)&&mineId(input.asset)&&Number.isSafeInteger(input.rigs)&&input.rigs>0&&input.rigs<=500&&["main","relief"].includes(input.site??"main")&&["air","water","immersion"].includes(input.cooling??"air")&&typeof input.quote==="string"&&input.quote.length<=100?{type:input.type,machine:input.machine,asset:mineId(input.asset),rigs:input.rigs,site:input.site??"main",cooling:input.cooling??"air",quote:input.quote}:null;
  case "madridPowerUp":case "madridSolar":case "madridTitle":case "madridStep":case "madridOrder":{
   const keys={madridTitle:["public","rival"],madridStep:["permit","build","connect"],madridOrder:["sha","rx","sc","sha165"],madridSolar:["file","build","start"],madridPowerUp:["apply","local","network","build","start","accept","open"]}[input.type];
   return keys.includes(k)&&typeof input.quote==="string"&&/^m[rlmsu]-[a-z0-9]+-\d{1,12}-\d{1,8}$/.test(input.quote)?{type:input.type,k,quote:input.quote}:null;
  }
  case "concessionCapital":case "concessionBuy":{
   const local=input.type==="concessionBuy";
   return rivalIndex>=0&&rivalIndex<GRID.rivalDefs.length&&(!local||z>0)&&typeof input.quote==="string"&&/^c[ps](?:-\d{1,12}){3,4}$/.test(input.quote)?{type:input.type,id:rivalIndex,...(local?{z}:{}),quote:input.quote}:null;
  }
  case "auditFix":return id>=1&&/^[A-Za-z][A-Za-z0-9]{1,18}$/.test(k)&&typeof input.token==="string"&&/^[a-zA-Z0-9.]{8,120}$/.test(input.token)?{type:input.type,id,k,token:input.token}:null;
  case "integrityMandate":{
   const bytes=new DataView(rnd(8).buffer);
   return {type:input.type,roll:bytes.getUint32(0)/4294967296,auditRoll:bytes.getUint32(4)/4294967296};}
  case "rivalReport":return rivalIndex>=0&&rivalIndex<GRID.rivalDefs.length&&/^sig-\d{1,9}-\d{1,2}$/.test(k)?{type:input.type,id:rivalIndex,k,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  case "consult":return Object.hasOwn(AUDIT_BOOK,k)&&z>=0?{type:input.type,k,z}:null;
  case "build":{
   const aid=input.aid??[],finance=input.finance??"cash",model=input.model??"",opportunity=input.opportunity??null;
   const {quote,requestRef}=input;
   if(typeof quote!=="string"||!/^mat:[a-z]+:\d{1,2}:[a-z]+:[a-z0-9_]+:\d{1,10}:\d{1,6}:\d{1,6}$/.test(quote)||typeof requestRef!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(requestRef))return null;
   if(opportunity!==null&&(typeof opportunity!=="string"||!/^proj-\d{1,9}-[0-3]$/.test(opportunity)))return null;
   return typeof model==="string"&&GRID.validModel(k,model)&&z>=0&&Array.isArray(aid)&&aid.length<=GRID.publicAidKeys().length&&aid.every(k=>GRID.publicAidKeys().includes(k))&&new Set(aid).size===aid.length&&(["cash","credit"].includes(finance)||finance==="nordhavn"&&k==="nuclear"&&Number.isSafeInteger(input.nordhavnApport)&&input.nordhavnApport>=0)?{type:input.type,k,z,model,aid,finance,quote,requestRef,...(finance==="nordhavn"?{nordhavnApport:input.nordhavnApport}:{}),...(opportunity?{opportunity}:{})}:null;}
  case "capitalRestore":case "capitalMandate":return {type:input.type};
  case "capitalQuote":return ["small","step","majority","balance"].includes(k)?{type:input.type,k}:null;
  case "capitalSign":return typeof input.quote==="string"&&/^capital-\d{1,12}-\d{1,12}$/.test(input.quote)?{type:input.type,quote:input.quote}:null;
  case "rescueRequest":case "rescueWithdraw":return {type:input.type};
  case "rescueAccept":return typeof input.quote==="string"&&/^(public|equity|secured)(?::-?\d{1,15}){7}$/.test(input.quote)?{type:input.type,quote:input.quote}:null;
  case "rescueSupervise":return id>=1&&typeof input.quote==="string"&&input.quote.length<=1200&&/^etat:(pacte|tutelle|reprise):[0-9:.\-]+$/.test(input.quote)?{type:input.type,id,quote:input.quote}:null;
  case "rescueRestart":return id>=1?{type:input.type,id}:null;
  case "projectCancel":return id>=1&&typeof input.quote==="string"&&/^(finance|blocked|permit|approved|build)(?:\.\d{1,12}){5}$/.test(input.quote)?{type:input.type,id,quote:input.quote}:null;
  case "projectAidPriority":return id>=1&&GRID.publicAidKeys().includes(k)&&Number.isInteger(input.amount)&&input.amount>=15&&input.amount<=120?{type:input.type,id,k,amount:input.amount}:null;
  case "projectAidRequest":return id>=1&&GRID.publicAidKeys().includes(k)?{type:input.type,id,k}:null;
  case "projectCreditDraw":return id>=1&&Number.isInteger(input.amount)&&input.amount>=100&&input.amount<=10000?{type:input.type,id,amount:input.amount}:null;
  case "bid":return z>0&&Number.isInteger(input.amount)&&input.amount>=0&&input.amount<=99999?{type:input.type,z,amount:input.amount}:null;
  case "link":return z>0?{type:input.type,z}:null;
  case "repair":return id>=1&&(input.k===undefined||["local","certified","maker"].includes(k))?{type:input.type,id,k}:null;
  case "staffCompliment":return ["plant","mining","market"].includes(k)?{type:input.type,k}:null;
  case "staffRecruit":{
   const profile=input.profile===undefined?"agent":input.profile;
   return ["plant","mining","market"].includes(k)&&["novice","agent","expert"].includes(profile)?{type:input.type,k,profile,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  }
  case "plantIntegrity":return id>=1?{type:input.type,id,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296,auditRoll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  case "lineBuild":{const q=validateLineInput(input);return q?{type:input.type,...q}:null;}
  case "inspectionAuto":return ["on","off"].includes(k)?{type:input.type,k}:null;
  case "inspectionRestartReady":return {type:input.type};
  case "plantSell":{
   if(id<1)return null;
   if(input.stopBattery!==undefined){
    if(input.stopBattery!==true||!Number.isFinite(input.storedMWh)||input.storedMWh<0||!Number.isFinite(input.resaleK)||input.resaleK<0)return null;
    return {type:input.type,id,stopBattery:true,storedMWh:input.storedMWh,resaleK:input.resaleK};
   }
   if(input.storedMWh===undefined)return {type:input.type,id};
   if(typeof input.storedMWh!=="number"||!Number.isFinite(input.storedMWh)||input.storedMWh<0)return null;
   return {type:input.type,id,storedMWh:input.storedMWh};
  }
  case "inspectionRestart":case "turnkey":case "wirePlant":case "toggle":case "plantOnline":case "plantOffline":case "plantRetire":return id>=1?{type:input.type,id}:null;
  case "archive":return GRID.forScenario(k)!=null?{type:input.type,k}:null;
  case "contract":return ["regulier","pointe"].includes(k)?{type:input.type,k}:null;
  case "tenderRoute":return ["rival","public","mandate"].includes(k)&&typeof input.quote==="string"&&input.quote.length<=130?{type:input.type,k,quote:input.quote}:null;
  case "sourceTender":case "cancelTender":return{type:input.type};
  case "fleetRdStart":case "fleetRdTest":case "fleetRdRetry":case "fleetRdOptimize":case "fleetRdInstall":case "fleetRdClose":{
   const type=input.type, paid=type!=="fleetRdClose";
   if(id<1||paid&&(typeof input.quote!=="string"||input.quote.length>150)||type==="fleetRdStart"&&!["efficiency","cooling"].includes(k)||type==="fleetRdTest"&&!["standard","stress"].includes(k)||type==="fleetRdOptimize"&&input.k!=null&&!["prudent","standard","ambitious"].includes(k)&&!Object.hasOwn(MINE_RD_SERVICES,k)&&!/^t(?!000$)[0-3]{3}$/.test(k))return null;
   return {type,id,k:k||undefined,quote:input.quote};
  }
  case "hrTaxAudit":return typeof input.site==="string"&&/^[a-z][a-z0-9:-]{1,61}$/.test(input.site)&&typeof input.quote==="string"&&/^[a-zA-Z0-9:-]{1,140}$/.test(input.quote)?{type:input.type,site:input.site,quote:input.quote}:null;
  case "hrVatFile":return Number.isSafeInteger(input.id)&&input.id>=0&&typeof input.site==="string"&&/^[a-z][a-z0-9:-]{1,61}$/.test(input.site)?{type:input.type,site:input.site,id:input.id}:null;
  case "hrDeparture":return id>=1&&typeof input.quote==="string"&&/^notice:[1-9][0-9]{0,8}:[0-9]{1,14}:[0-9]{1,14}$/.test(input.quote)?{type:input.type,id,quote:input.quote}:null;
  case "hrHire":return ["operator","technician","finance"].includes(k)&&typeof input.site==="string"&&/^[a-z][a-z0-9:-]{1,61}$/.test(input.site)&&typeof input.quote==="string"&&/^[a-zA-Z0-9:-]{1,140}$/.test(input.quote)?{type:input.type,k,site:input.site,quote:input.quote}:null;
  case "fleetMoveGroup":return id>=1&&Number.isInteger(input.group)&&input.group>=1&&input.group<=6&&[input.from,input.cell].every(x=>Number.isInteger(x)&&x>=1&&x<=12)?{type:input.type,id,group:input.group,from:input.from,cell:input.cell}:null;
  case "cryptoSweep":return ["on","off"].includes(k)?{type:input.type,k}:null;
  case "gpuRack":return gpuRackQuote(k,input.count,input.deal)?{type:input.type,k,count:input.count,deal:input.deal}:null;
  case "gpuCommission":return id>=1?{type:input.type,id}:null;
  case "gpuPower":return id>=1&&["off","surplus","market"].includes(k)?{type:input.type,id,k}:null;

  case "fleetAllocate":{
   const {pool,solo,poolProfile,soloProfile}=input;
   const supplied=poolProfile!=null||soloProfile!=null,coins=input.poolAsset!=null||input.soloAsset!=null;
   const poolAsset=mineId(input.poolAsset),soloAsset=mineId(input.soloAsset);
   if(coins&&(!poolAsset||!soloAsset))return null;
   if(supplied&&[poolProfile,soloProfile].some(k=>typeof k!=="string"||!Object.hasOwn(MINE_BOOK.profiles,k)))return null;
   return id>=1&&[pool,solo].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=500)&&pool+solo<=500?{type:input.type,id,pool,solo,...(supplied?{poolProfile,soloProfile}:{}),...(coins?{poolAsset,soloAsset}:{}),terms:input.terms==="es-05"?"es-05":null,...(solo?{seed:Array.from(new Uint32Array(rnd(16).buffer))}:{})}:null;
  }
  case "fleetRewardMode":return id>=1&&["solo","pool"].includes(k)?{type:input.type,id,k,terms:input.terms==="es-05"?"es-05":null,...(k==="solo"?{seed:Array.from(new Uint32Array(rnd(16).buffer))}:{})}:null;
  case "fleetMarketRd":return id>=1&&["purchase","license"].includes(k)&&typeof input.quote==="string"&&/^mrd-\d+-\d+-(purchase|license)-\d+-\d+$/.test(input.quote)?{type:input.type,id,k,quote:input.quote}:null;
  case "fleetMaintenance":return id>=1&&["local","vendor","new","refurbished","transfer","switch"].includes(k)&&typeof input.quote==="string"&&/^svc-\d+-[a-z]+-\d+-\d+-\d+$/.test(input.quote)?{type:input.type,id,k,quote:input.quote}:null;
  case "fleetResize":return id>=1&&Number.isInteger(input.rigs)&&input.rigs>=1&&input.rigs<=500&&typeof input.quote==="string"&&input.quote.length<=160?{type:input.type,id,rigs:input.rigs,quote:input.quote}:null;
  case "fleetOrder":{if(["madridsite","territorialsite"].includes(input.host))return null;const quote=mineQuote({...input,asset:mineId(input.asset),supplyChain:true});if(!quote)return null;
   const {asset,machine,host,term,plan,deal,settle,site,source,building,rigs,cooling,profile}=quote;const slot=input.slot??null;if(slot!==null&&(host!=="local"||!Number.isInteger(slot)||slot<1||slot>GRID.ROOM_SLOTS))return null;
   const offer=input.offer??null;
   if(offer!==null&&(typeof offer!=="string"||!/^stock-\d{1,9}-[0-8]-[a-z0-9]{1,14}$/.test(offer)))return null;
   return {type:input.type,asset,machine,host,term,plan,deal,settle,site,source,building,rigs,cooling,profile,slot,offer,supplyChain:quote.supplyChain};}
  case "warehouseFile":return z>=0&&Object.hasOwn(MINE_BOOK.buildings,k)&&["buy","rent"].includes(input.deal)&&typeof input.quote==="string"&&input.quote.length<=160?{type:input.type,k,z,deal:input.deal,quote:input.quote,question:rnd(1)[0]%CITY_QUESTIONS.length}:null;
  case "warehouseCourt":return id>=1&&["accept","contest"].includes(k)?{type:input.type,id,k,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  case "warehouseIntegrity":return id>=1&&["decline","report","cash","crypto"].includes(k)?{type:input.type,id,k,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  case "warehouseReply":return id>=1&&Number.isInteger(input.choice)&&input.choice>=0&&input.choice<3?{type:input.type,id,choice:input.choice,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  case "warehouseWork":case "warehouseRenew":case "warehouseExit":return id>=1?{type:input.type,id}:null;
  case "fleetBatch":{const ids=input.ids,building=input.building;
   const good=x=>Number.isInteger(x)&&x>=1&&x<2000000000;
   return good(building)&&Array.isArray(ids)&&ids.length>=1&&ids.length<=GRID.ROOM_SLOTS&&ids.every(good)&&new Set(ids).size===ids.length&&["start","stop"].includes(k)?{type:input.type,k,building,ids:[...ids]}:null;}
  case "fleetHostedAuto":
  case "fleetAuto":return id>=1&&["on","off"].includes(k)?{type:input.type,id,k}:null;
  case "fleetBridge":return id>=1&&["short","mid","day","off"].includes(k)?{type:input.type,id,k}:null;
  case "chiaOrder":{
   const hardware=input.hardware===undefined?undefined:chiaHardware(input.hardware);
   return Object.hasOwn(CHIA_EQUIPMENT,k)&&(input.site===undefined||Number.isSafeInteger(input.site)&&input.site>=0&&input.site<=3)&&(input.settle===undefined||["sell","store"].includes(input.settle))&&hardware!==null?{type:input.type,k,site:input.site??0,...(input.settle==="store"?{settle:"store"}:{}),...(hardware?{hardware}:{})}:null;
  }
  case "minePowerSign":{const q=minePowerRequest(input);return q&&minePowerToken(input.quote)?{type:input.type,...q,quote:input.quote}:null;}
  case "minePowerCancel":return z>=0&&minePowerToken(input.quote)?{type:input.type,z,quote:input.quote}:null;
  case "chiaPlotService":return id>0&&typeof input.quote==="string"&&/^xp:\d+:\d+:\d+:\d+:\d+$/.test(input.quote)&&input.quote.length<80?{type:input.type,id,quote:input.quote}:null;
  case "crisisStart":case "crisisApply":return marketOrderRef(input.requestRef)&&
    (input.type==="crisisStart"?["moderate","reference","severe"]:["sleep","storage","market"]).includes(k)&&
    typeof input.quote==="string"&&/^ec1:(?:start:[0-9]{1,12}|(?:sleep|battery|fuel|private|market):[0-9]{1,12}:[a-f0-9]{8})$/.test(input.quote)?{type:input.type,k,quote:input.quote,requestRef:input.requestRef}:null;
  case "debtConfirm":{
   const terms=GRID.debtInput(input);
   return terms&&marketOrderRef(input.requestRef)&&typeof input.quote==="string"&&/^db1:[a-z:0-9-]{1,280}$/.test(input.quote)?{type:input.type,...terms,quote:input.quote,requestRef:input.requestRef}:null;}
  case "ppaSign":{
   const terms=GRID.ppaInput(input);
   return terms&&marketOrderRef(input.requestRef)&&typeof input.quote==="string"&&input.quote.length<100&&/^pp1:[0-9]+:[0-3]:(industrial|datacenter):[0-9]+:[0-9]+:[0-9]+:[0-9]+$/.test(input.quote)?
    {type:input.type,...terms,quote:input.quote,requestRef:input.requestRef}:null;
  }
  case "ppaEnd":return id>=1&&marketOrderRef(input.requestRef)&&typeof input.quote==="string"&&input.quote.length<100&&/^pe1(?::[0-9]+){4}$/.test(input.quote)?
   {type:input.type,id,quote:input.quote,requestRef:input.requestRef}:null;
  case "competitionAccept":return Number.isSafeInteger(input.id)&&input.id>0&&input.id<2e9&&marketOrderRef(input.requestRef)&&typeof input.quote==="string"&&input.quote.length<140&&/^ci1(?::[a-z0-9-]+){6}$/.test(input.quote)?{type:input.type,id:input.id,quote:input.quote,requestRef:input.requestRef}:null;
  case "privateLinkBuild":case "offshoreApply":case "offshoreAdvance":case "upstreamBuild":case "upstreamActivate":{
   const q=lot4Request(input);
   return q&&marketOrderRef(input.requestRef)&&(q.type==="upstreamActivate"||typeof input.quote==="string"&&input.quote.length<=180&&/^[a-z0-9:-]+$/.test(input.quote))?
    {...q,requestRef:input.requestRef,...(q.type==="upstreamActivate"?{}:{quote:input.quote})}:null;}
  case "xchSell":{const order=xchInput(input);return order&&marketOrderRef(input.requestRef)&&typeof input.quote==="string"&&input.quote.length<=160&&/^xch1(?::[0-9]+){7}$/.test(input.quote)?{type:input.type,...order,quote:input.quote,requestRef:input.requestRef}:null;}
  case "xchSchedule":{const order=xchInput(input);return input.mode==="off"&&id>0?{type:input.type,id,mode:"off"}:input.mode==="daily"&&order?{type:input.type,...order,mode:"daily"}:null;}
  case "chiaControl":return ["pause","resume"].includes(k)&&(input.id===undefined||id>0)?{type:input.type,k,id:input.id??1}:null;
  case "fleetSoloCadence":return id>=1&&["classic","adapted"].includes(k)?{type:input.type,id,k}:null;
  case "fleetPool":return id>=1&&Object.hasOwn(MINE_POOL_TERMS,k)?{type:input.type,id,k}:null;
  case "fleetProfile":return id>=1&&Object.hasOwn(MINE_BOOK.profiles,k)?{type:input.type,id,k}:null;
  case "fleetPlan":return id>=1&&Object.hasOwn(MINE_BOOK.plans,k)?{type:input.type,id,k}:null;
  case "fleetSavePlan":case "fleetDropPlan":case "fleetWire":case "fleetPause":case "fleetExit":case "fleetSettle":return id>=1?{type:input.type,id}:null;
  case "cryptoVenue":return ["atlantic","liberty","aurora"].includes(k)?{type:input.type,k}:null;
  case "cryptoSell":case "cryptoBuy":{
   const buy=input.type==="cryptoBuy",selection=buy?input.amount:input.percent,quote=input.quote;
   if(!mineId(k)||!(buy?[10,50,200]:[25,50,100]).includes(selection)||
    typeof quote!=="string"||!quote.startsWith("ct:")||quote.length>180||!marketOrderRef(input.requestRef))return null;
   return {type:input.type,k:mineId(k),...(buy?{amount:selection}:{percent:selection}),quote,requestRef:input.requestRef};
  }
  case "fleetSell":return mineId(k)?{type:input.type,k:mineId(k)}:null;
  case "fleetSeed":return ["NOVA","MISTRAL","ONYX"].includes(k)?{type:input.type,ref:"SIM-"+k+"-"+hex(rnd(6)).toUpperCase()}:null;
  case "mineMode":return ["surplus","market","off"].includes(k)?{type:input.type,k}:null;
  case "opa":return rivalIndex>=0&&rivalIndex<=2&&Number.isInteger(input.amount)&&input.amount>=1000&&input.amount<=500000?{type:input.type,id:rivalIndex,amount:input.amount}:null;
  case "fusion":return rivalIndex>=0&&rivalIndex<=2?{type:input.type,id:rivalIndex}:null;
  case "block":case "blockSell":return rivalIndex>=0&&rivalIndex<GRID.rivalDefs.length&&marketOrderRef(input.requestRef)?{type:input.type,id:rivalIndex,requestRef:input.requestRef}:null;
  case "carbonBuy":case "carbonSell":return marketOrderRef(input.requestRef)?{type:input.type,requestRef:input.requestRef}:null;
  case "shadowReply":return ["accept","decline","report"].includes(k)?{type:input.type,k,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  case "bankEvidence":return id>=1&&id<=4?{type:input.type,id:id-1}:null;
  case "externalCreditSign":return marketOrderRef(input.requestRef)&&Object.hasOwn(BANKS,k)&&Number.isInteger(input.amount)&&input.amount>=500&&input.amount<=18000&&typeof input.quote==="string"&&/^multi-[a-z]+-[a-z]+(?:-\d{1,14}){5}$/.test(input.quote)?{type:input.type,k,amount:input.amount,quote:input.quote,requestRef:input.requestRef}:null;
  case "bankRefinance":return ["meridienne","neon","sillon","boreal","rhenane","oriel","selene"].includes(k)&&[120,180,240].includes(input.term)&&typeof input.quote==="string"&&/^refi-[a-z]+-[a-z]+(?:-\d{1,14}){5}$/.test(input.quote)?{type:input.type,k,term:input.term,quote:input.quote}:null;
  case "hqContract":return Object.hasOwn(HQ_OPTIONS,k)&&(input.mode===undefined||["now","deferred"].includes(input.mode))?{type:input.type,k,mode:input.mode??"now"}:null;
  case "hqPayBill":return {type:input.type};
  case "bankSelect":return Object.hasOwn(BANKS,k)?{type:input.type,k}:null;
  case "bankReply":return ["accept","decline"].includes(k)?{type:input.type,k}:null;
  case "projectExpress":return Number.isInteger(input.id)&&input.id!==0&&Math.abs(input.id)<2000000000&&["cash","crypto","broker"].includes(k)?{type:input.type,id:input.id,k,roll:new DataView(rnd(4).buffer).getUint32(0)/4294967296}:null;
  case "projectPermitDocument":return id>=1&&["desserte","impact"].includes(k)?{type:input.type,id,k}:null;
  case "h2Build":return input.z==null?{type:input.type,z:0}:z>=0?{type:input.type,z}:null;
  case "projectStart":case "h2Wire":case "h2Toggle":case "projectResume":case "tender":return id>=1?{type:input.type,id}:null;
  case "storageSource":return id>=1&&Number.isInteger(input.source)&&input.source>=0&&input.source<2000000000&&["surplus","market"].includes(k)?{type:input.type,id,source:input.source,k}:null;
  case "dispatchPolicy":return ["automatic","local","reserves"].includes(k)&&(input.spotCeil===null||Number.isInteger(input.spotCeil)&&input.spotCeil>=0&&input.spotCeil<=3000)?{type:input.type,k,spotCeil:input.spotCeil}:null;
  case "batteryPower":return id>=1&&["25","50","75","100"].includes(k)?{type:input.type,id,k}:null;
  case "batteryMode":return id>=1&&["inherit","stop","charge","discharge","auto","emergency"].includes(k)?{type:input.type,id,k}:null;
  case "nuclearCampaign":{
   if(k==="cancel")return typeof input.quote==="string"&&/^vdn:[a-z]+(?::\d{1,12}){5}$/.test(input.quote)?{type:input.type,k,quote:input.quote}:null;
   return ["file","priority","permit","standard","accelerated","delay","expedite","resume","inspect","commission"].includes(k)?{type:input.type,k}:null;
  }
  case "storageMode":return ["stop","charge","discharge","auto","emergency"].includes(k)?{type:input.type,k}:null;
  case "h2Mode":return ["off","surplus","market"].includes(k)?{type:input.type,k}:null;
  case "gasBuild":case "gasRent":return z>=0&&["depot","oilDepot","h2Depot","group","oilGroup"].includes(k)?{type:input.type,k,z}:null;
  case "gasSurplusWire":return id>=1?{type:input.type,id}:null;
  case "gasSurplusPolicy":{
   const battery=input.battery??0,threshold=input.threshold??0;
   return id>=1&&["off","sell","store","auto"].includes(k)&&Number.isSafeInteger(battery)&&battery>=0&&battery<2000000000&&Number.isInteger(threshold)&&threshold>=0&&threshold<=5000?{type:input.type,id,k,battery:battery||null,threshold}:null;
  }
  case "gasExtend":return id>=1&&[1,2].includes(input.tier)?{type:input.type,id,tier:input.tier}:null;
  case "gasToggle":return id>=1&&["depot","oilDepot","h2Depot","group","oilGroup"].includes(k)?{type:input.type,k,id}:null;
  case "gasFeed":case "gasRenew":case "gasPlantFeed":case "gasH2Feed":case "gasAdopt":return id>=1?{type:input.type,id}:null;
  case "gasFill":case "gasSell":{
   const amount=input.amount,maxCost=input.maxCost;
   return id>=1&&GRID.fuelOrderQuantity(amount)&&(input.type==="gasSell"||["market","stock"].includes(k))&&(maxCost===undefined||Number.isFinite(maxCost)&&maxCost>=0&&maxCost<=500000)?{type:input.type,id,k,amount,maxCost}:null;}
  case "fuelBuy":case "fuelSell":return ["gas","oil","h2"].includes(k)?{type:input.type,k}:null;
  case "applyLoan":{
   const {amount,term,use,docs,equity=0,reserve=0}=input;
   return Number.isInteger(amount)&&amount>=500&&amount<=15000&&[24,36,60,84,120].includes(term)&&Number.isInteger(equity)&&equity>=0&&equity<=15000&&[0,500,1500,3000].includes(reserve)&&["asset","working","mining","investment"].includes(use)&&Array.isArray(docs)&&docs.length===2&&new Set(docs).size===2&&docs.every(x=>["accounts","budget","cash","site"].includes(x))?{type:input.type,amount,term,use,docs,equity,reserve}:null;
  }
  case "cryptoCollateralSign":return mineId(k)&&Number.isInteger(input.amount)&&input.amount>=1&&input.amount<=2000&&typeof input.quote==="string"&&input.quote.length<=120?{type:input.type,k:mineId(k),amount:input.amount,quote:input.quote}:null;
  case "cryptoCollateralRepay":return id>=1&&Number.isFinite(input.max)&&input.max>0&&input.max<=2300?{type:input.type,id,max:input.max}:null;
  case "termAccept":return id>=1?{type:input.type,id}:null;
  case "loan":return input.amount==null?{type:input.type}:Number.isInteger(input.amount)&&input.amount>=100&&input.amount<=10000?{type:input.type,amount:input.amount}:null;
  case "repay":return input.amount==null?{type:input.type}:Number.isSafeInteger(input.amount)&&input.amount>=1?{type:input.type,amount:input.amount}:null;
  case "offshoreOpen":case "hqBuild":case "hqMove":case "defend":case "carbonAuto":case "supplyHome":case "grant":case "deliverTender":case "flex":case "exercise":case "intervene":case "hedge":case "strategy":case "market":case "upgrade":case "mineBuild":case "mineAuto":case "mineSell":return{type:input.type};
  default:return null;
 }
}
const gpuOrderId=x=>typeof x==="string"&&/^gq-[0-9a-f]{32}$/.test(x);
function gpuOrderTerms(s,rackId,offerId){
 const rack=gpuStock(s).find(x=>x.id===rackId),offer=gpuOfferList(s).find(x=>x.id===offerId);
 const reason=gpuEligibility(s,rack,offer);if(reason)return {reason};
 // Only business terms that change the accepted deal; a neutral clock step is not a new quote.
 const contract=[rack.id,rack.model,rack.count,rack.end,rack.mode,offer.id,offer.volume,offer.rate,offer.total,offer.penalty,offer.hours,offer.expires];
 return {rack,offer,key:JSON.stringify(contract)};
}
function gpuPublicOrder(d,t){
 const status=d.status==="issued"&&t>=d.expires?"expired":d.status;
 const message=status==="expired"?"Offre expirée, aucun contrat signé.":d.message??null;
 return {id:d.id,rack:d.rack,offer:d.offer,client:d.client,task:d.task,total:d.total,penalty:d.penalty,volume:d.volume,hours:d.hours,
  expires:d.expires,status,message,contract:d.contract??null,continuity:d.continuity??null};
}
function gpuRecordOrder(c,input){
 const state=c.s, rows=state.gpuOrders??[];
 if(input.op==="gpuIssue"){
  const terms=gpuOrderTerms(state,input.id,input.offer);
  if(terms.reason)return {status:"refused",message:terms.reason};
  const {offer,rack,key}=terms, reused=rows.find(d=>d.status==="issued"&&d.expires>state.t&&d.key===key);
  const continuity=gpuContinuity(state,rack,offer,GRID.preview(state).compute?.supply);
  if(reused){
   if(JSON.stringify(reused.continuity)!==JSON.stringify(continuity)){reused.continuity=continuity;c.changed=true;}
   return gpuPublicOrder(reused,state.t);
  }
  if(rows.filter(d=>d.status==="issued"&&d.expires>state.t).length>=48)
   return {status:"refused",message:"Trop de devis ouverts pour ce cycle. Reprends un devis existant."};
  const draft={id:"gq-"+hex(rnd(16)),rack:rack.id,offer:offer.id,key,client:offer.client,task:offer.task,
   total:offer.total,penalty:offer.penalty,volume:offer.volume,hours:offer.hours,expires:offer.expires,status:"issued",
   continuity};
  const active=rows.filter(d=>d.status==="issued"&&d.expires>state.t), former=rows.filter(d=>!active.includes(d)).slice(0,256);
  state.gpuOrders=[draft,...active,...former];c.changed=true;
  return gpuPublicOrder(draft,state.t);
 }
 const draft=rows.find(d=>d.id===input.id);
 if(!draft)return {status:"missing",message:"Ce devis n’est plus disponible. Aucun nouvel ordre n’a été envoyé."};
 const recorded=gpuPublicOrder(draft,state.t);
 if(recorded.status!=="issued")return recorded;
 let terms=gpuOrderTerms(state,draft.rack,draft.offer);
 const finish=(status,message)=>{draft.status=status;draft.message=message;c.changed=true;return gpuPublicOrder(draft,state.t);};
 if(terms.reason||terms.key!==draft.key)return finish("refused",terms.reason??"Les conditions de la baie ont changé. Examine un nouveau devis.");
 const risk=gpuContinuity(state,terms.rack,terms.offer,GRID.preview(state).compute?.supply);
 if(risk?.level==="blocked"){
  draft.continuity=risk;
  return finish("refused","Signature bloquée : réseau insuffisant au relevé et sur la période observée. Aucun contrat signé.");
 }
 const acknowledged=draft.continuity?.level==="high"&&draft.continuity.reason===risk?.reason&&input.acceptPowerRisk===true;
 if(risk?.level==="high"&&!acknowledged)
  return finish("refused","Le risque électrique doit être accepté sur un devis à jour. Aucun contrat signé.");
 const [next,msg]=GRID.act(state,{type:"gpuAccept",id:draft.rack,offer:draft.offer,acceptPowerRisk:acknowledged});
 if(next===state)return finish("refused",msg);
 const job=gpuJobs(next).find(x=>x.id===(state.compute?.seq??1)&&x.offer===draft.offer&&x.rack===draft.rack);
 if(!job||job.status!=="running"||job.total!==draft.total||job.penalty!==draft.penalty||next.cash!==state.cash)
  throw Error("Contrat GPU sans identifiant de reçu.");
 job.ref=draft.id;
 const receipt=next.gpuOrders.find(d=>d.id===draft.id);
 Object.assign(receipt,{status:"signed",message:msg,contract:job.id,signedAt:next.t});
 c.s=next;c.changed=true;
 return gpuPublicOrder(receipt,next.t);
}
async function gpuReadOrder(db,id){
 if(!gpuOrderId(id))return failure("Référence de devis invalide.",400);
 const row=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
 if(!row)return failure("Partie non initialisée.",409);
 const s=JSON.parse(row.game), draft=s.gpuOrders?.find(d=>d.id===id);
 const order=draft?gpuPublicOrder(draft,s.t):{status:"missing",message:"Reçu indisponible. Aucun nouvel ordre n’a été envoyé."};
 if(order.status!=="signed")return json({ok:true,order});
 const job=gpuJobs(s).find(j=>j.id===draft.contract&&j.offer===draft.offer&&j.rack===draft.rack&&j.ref===draft.id);
 const settlement=gpuSettlementMatch(draft,draft.settlement)?draft.settlement:
  job?.status==="running"?{status:"running",due:job.due,progress:job.progress,volume:job.volume}:{status:"unavailable"};
 return json({ok:true,order,settlement});
}
const hardwareOrderId=x=>typeof x==="string"&&/^hw-[0-9a-f]{32}$/.test(x);
const lineOrderId=x=>typeof x==="string"&&/^ln-[0-9a-f]{32}$/.test(x);
const gasMarketOrderId=x=>typeof x==="string"&&/^gm-[0-9a-f]{32}$/.test(x);
const pricedFuelDepots={depot:"gas",oilDepot:"oil",h2Depot:"h2"};
const pricedFuelUnits={gas:"MWh PCI",oil:"barils",h2:"kg"};
const pricedFuelNames={gas:"Gaz naturel",oil:"Fioul",h2:"Hydrogène"};
const isPricedFuelDepot=d=>!!d&&Object.hasOwn(pricedFuelDepots,d.key);
function gasExtendTerms(s,a){
 const x=s.fuelInfrastructure?.find(x=>x.id===a.id),q=GRID.gasExtensionQuote(s,x);
 if(!q||a.tier!==q.tier)return null;
 const group=x.key==="group",current=group?x.power:x.capacity;
 return {family:"gas-extend",assetId:x.id,z:x.z,model:GRID.zoneAt(s,x.z).name,supply:group?"Groupe autonome au gaz":"Dépôt gaz naturel",deal:"extend",fuel:"gas",
  unit:group?"MW électriques":"MWh PCI",cost:q.cost,totalCents:toMoneyCents(q.cost),current,target:q.target,
  tier:q.tier,renewCost:q.renewCost,at:s.t+q.hours*12,hours:q.hours,quantity:1,
  key:JSON.stringify([x.id,x.z,x.key,x.kind,x.leaseEnd??null,q.tier,q.target,q.cost,q.hours,q.renewCost,current])};
}
function gasRenewTerms(s,a){
 const d=s.fuelInfrastructure?.find(x=>x.id===a.id&&isPricedFuelDepot(x));
 const q=GRID.gasRenewQuote(s,d);
 if(!q)return null;
 const fuel=pricedFuelDepots[d.key];
 return {family:"gas-renew",assetId:d.id,z:d.z,model:GRID.zoneAt(s,d.z).name,supply:pricedFuelNames[fuel],deal:"renew",fuel,unit:pricedFuelUnits[fuel],
  cost:q.cost,totalCents:toMoneyCents(q.cost),previousEnd:q.previousEnd,at:q.nextEnd,tier:q.tier,hours:30*24,quantity:1,
  key:JSON.stringify([d.id,d.z,d.key,q.previousEnd,q.tier,q.cost])};
}
function gasSaleTerms(s,a){
 const d=s.fuelInfrastructure?.find(x=>x.id===a.id&&isPricedFuelDepot(x)&&x.capacity);
 if(!GRID.fuelChainReady(d,s.t)||d.stock<a.amount)return null;
 const q=GRID.gasSalePrice(s,d,a.amount);
 if(!q||q.total<=0)return null;
 const freightCents=toMoneyCents(q.freight),proceedsCents=toMoneyCents(q.commodity);
 if(freightCents===null||freightCents<=0||proceedsCents===null||proceedsCents<=freightCents)return null;
 return {family:"gas-sale",assetId:d.id,z:d.z,model:GRID.zoneAt(s,d.z).name,supply:pricedFuelNames[q.key],deal:"sell",fuel:q.key,unit:pricedFuelUnits[q.key],
  cost:freightCents/100000,totalCents:freightCents,freightCents,proceedsCents,netCents:proceedsCents-freightCents,hours:q.hours,quantity:a.amount,
  key:JSON.stringify([...(q.key==="gas"?[]:[q.key]),d.id,d.z,a.amount,freightCents,proceedsCents,q.hours])};
}
function gasMarketTerms(s,a){
 const d=s.fuelInfrastructure?.find(x=>x.id===a.id&&isPricedFuelDepot(x)&&x.capacity);
 if(!GRID.fuelChainReady(d,s.t))return null;
 const reserved=(d.incoming??[]).reduce((n,j)=>n+j.amount,0);
 if(d.stock+reserved+a.amount>d.capacity+1e-8)return null;
 const stock=a.k==="stock",fuel=pricedFuelDepots[d.key];
 if(stock&&s.fuels[fuel]<a.amount)return null;
 const q=GRID.gasMarketPrice(s,d,a.amount,stock?"stock":"market");
 if(!q)return null;
 const totalCents=toMoneyCents(q.total);
 if(totalCents===null||totalCents<=0)return null;
 const freightCents=toMoneyCents(q.freight),commodityCents=totalCents-freightCents;
 return {family:stock?"gas-stock":"gas-market",assetId:d.id,z:d.z,model:GRID.zoneAt(s,d.z).name,supply:pricedFuelNames[q.key],deal:"buy",fuel:q.key,unit:pricedFuelUnits[q.key],
  cost:totalCents/100000,totalCents,freightCents,commodityCents,freight:q.freight,commodity:q.commodity,hours:q.hours,quantity:a.amount,
  key:JSON.stringify([...(stock?["stock"]:[]),...(q.key==="gas"?[]:[q.key]),d.id,d.z,a.amount,q.total,q.freight,q.commodity,q.hours])};
}
const hedgeOrderId=x=>typeof x==="string"&&/^hg-[0-9a-f]{32}$/.test(x);
const supplyOrderId=x=>typeof x==="string"&&/^sc-[0-9a-f]{32}$/.test(x);
function pricedOrderTerms(s,a){
 if(a.type==="contract"){
  const q=GRID.supplyOffers().find(row=>row.key===a.k);
  if(!q||s.contract)return null;
  return {family:"supply",cost:0,hours:q.ticks/12,ticks:q.ticks,target:q.target,reward:q.reward,
   quantity:1,deal:"supply",model:q.name,supply:"Contrat de fourniture",
   key:JSON.stringify([q.key,q.target,q.reward,q.ticks])};
 }
 if(a.type==="hedge"){
  if(s.hedge)return null;
  const {mw,rate,fee,ticks}=GRID.fixedOffer();
  return {family:"hedge",cost:fee,hours:ticks/12,ticks,mw,rate,quantity:1,deal:"hedge",model:"Plafond sur les imports",supply:"Marché électrique",
   key:JSON.stringify([mw,rate,fee,ticks])};
 }
 if(a.type==="gasFill")return gasMarketTerms(s,a);
 if(a.type==="gasSell")return gasSaleTerms(s,a);
 if(a.type==="gasRenew")return gasRenewTerms(s,a);
 if(a.type==="gasExtend")return gasExtendTerms(s,a);
 if(a.type==="wirePlant"){
  const q=GRID.wirePlantQuote(s,a.id);
  if(!q)return null;
  const {assetId,model,z,cost,ticks}=q;
  return {family:"cable",assetId,z,model,cost,ticks,hours:ticks/12,quantity:1,deal:"build",supply:GRID.zoneAt(s,z).name,
   key:JSON.stringify([a,s.hq,z,cost,ticks,model])};
 }
 if(a.type==="turnkey"){
  const p=s.plants.find(x=>x.id===a.id),q=GRID.turnkeyQuote(s,p);
  if(!q)return null;
  const {manual,total,at,needsSector}=q, z=p.z;
  const scheduledAt=s.links.find(x=>x.z===z)?.at??null;
  const linked=s.linked.includes(z),model=GRID.assetSpec(p).name;
  return {family:"turnkey",assetId:p.id,z,model,cost:total,manual,at,needsSector,scheduledAt,
   hours:(at-s.t)/12,quantity:1,deal:"turnkey",supply:GRID.zoneAt(s,z).name,
   key:JSON.stringify([p.id,s.hq,z,model,manual,total,needsSector,linked,scheduledAt])};
 }
 if(a.type==="lineBuild"){
  const q=GRID.lineQuoteSector(s,a.z,a.points,a.voltage);
  if(!q?.valid)return null;
  const {cost,ticks,voltage,z,lineCost,stationCost,upgrade,capacityMW,distanceKm}=q;
  return {family:"line",cost,hours:ticks/12,quantity:1,deal:"build",model:GRID.zoneAt(s,z).name,supply:"Réseau intersectoriel",z,voltage,lineCost,stationCost,upgrade,capacityMW,distanceKm,ticks,
   key:JSON.stringify([a,cost,ticks,upgrade,capacityMW])};
 }

 if(a.type==="chiaOrder"){
  const q=chiaOffer(s,a.k,a.site??0,a.hardware);
  if(!q)return null;
  const tax={ht:q.ht,vat:q.vat,ttc:q.ttc,country:q.country,rate:q.vatRate};
  return {family:"chia",cost:q.ttc/1000,hours:q.readyHours||q.plots*q.plotHours,quantity:1,deal:"buy",model:q.tb+" To · Farming Chia",supply:GRID.zoneAt(s,q.site).name,site:q.site,capacityTB:q.tb,tax,settle:a.settle==="store"?"store":"sell",
   ...(q.hardware?{hardware:q.hardware,plotKW:q.plotKW,farmKW:q.kw}:{}),
   key:JSON.stringify(["chia",q.key,q.site,q.tb,tax,...(a.settle==="store"?["store"]:[]),...(a.hardware?[a.hardware]:[])])};
 }
 const gpu=a.type==="gpuRack",q=gpu?gpuRackQuote(a.k,a.count,a.deal):mineOrderQuote(s,a);
 if(!q||!Number.isFinite(q.cost)||q.cost<=0)return null;
 const {cost}=q, hours=gpu?q.hours:q.delay/12, quantity=gpu?q.count:q.rigs;
 const model=(gpu?GPU_BOOK[q.model]:MINE_BOOK.machines[q.machine]).label;
 const supply=gpu?"Au siège du groupe":MINE_BOOK.hosts[q.host].label;
 return {family:gpu?"gpu":"asic",cost,hours,quantity,deal:q.deal,model,supply,key:JSON.stringify([a,cost,hours,quantity])};
}
function publicPricedOrder(d,t){
 const status=d.status==="issued"&&d.expires<=t?"expired":d.status;
 const {id,family,cost,hours,quantity,deal,model,supply,expires,assetId,at,message,capacityTB,tax,site}=d;
 return {id,family,cost,hours,quantity,deal,model,supply,expires,...(tax?{tax,capacityTB,...(Number.isSafeInteger(site)?{site}:{}),...(family==="chia"?{settle:d.settle??"sell",...(d.hardware?{hardware:d.hardware,plotKW:d.plotKW,farmKW:d.farmKW}:{})}:{})}:{}),...(["gpu","asic","chia"].includes(family)&&Number.isSafeInteger(d.chargedAt)?{chargedAt:d.chargedAt}:{}),...(family==="supply"?{target:d.target,reward:d.reward,ticks:d.ticks}:{}),...(family==="hedge"?{mw:d.mw,rate:d.rate,ticks:d.ticks,...(Number.isSafeInteger(d.chargedAt)?{chargedAt:d.chargedAt}:{})}:{}),...(family==="gas-extend"?{z:d.z,fuel:d.fuel,unit:d.unit,totalCents:d.totalCents,current:d.current,target:d.target,tier:d.tier,renewCost:d.renewCost,...(Number.isSafeInteger(d.chargedAt)?{chargedAt:d.chargedAt}:{})}:{}),...(family==="gas-renew"?{z:d.z,fuel:d.fuel,unit:d.unit,totalCents:d.totalCents,previousEnd:d.previousEnd,tier:d.tier,...(Number.isSafeInteger(d.chargedAt)?{chargedAt:d.chargedAt}:{})}:{}),...(family==="gas-sale"?{z:d.z,fuel:d.fuel??"gas",unit:d.unit,totalCents:d.totalCents,freightCents:d.freightCents,proceedsCents:d.proceedsCents,netCents:d.netCents}:{}),...(["gas-market","gas-stock"].includes(family)?{z:d.z,fuel:d.fuel??"gas",unit:d.unit,totalCents:d.totalCents,freightCents:d.freightCents,commodityCents:d.commodityCents,...(Number.isSafeInteger(d.chargedAt)?{chargedAt:d.chargedAt}:{})}:{}),...(family==="turnkey"?{z:d.z,manual:d.manual,needsSector:d.needsSector,sectorAt:d.sectorAt??d.scheduledAt??null}:{}),...(family==="cable"?{z:d.z,ticks:d.ticks}:{}),...(family==="line"?{z:d.z,voltage:d.voltage,lineCost:d.lineCost,stationCost:d.stationCost,upgrade:d.upgrade,capacityMW:d.capacityMW,distanceKm:d.distanceKm,ticks:d.ticks}:{}),assetId:assetId??null,at:at??null,status,message:status==="expired"?"Devis expiré. Aucun achat ni location enregistré.":message??null};
}
function recordPricedOrder(c,input,purchase,isLine=false){
 const gas=isLine==="gas-market",hedge=isLine==="hedge",supply=isLine==="supply",store=supply?"supplyOrders":hedge?"hedgeOrders":gas?"gasMarketOrders":isLine?"lineOrders":"hardwareOrders",s=c.s,rows=s[store]??[];
 if(input.op==="hardwareIssue"||input.op==="lineIssue"||input.op==="cableIssue"||input.op==="turnkeyIssue"||input.op==="gasMarketIssue"||input.op==="gasStockIssue"||input.op==="gasRenewIssue"||input.op==="gasExtendIssue"||input.op==="gasSaleIssue"||input.op==="hedgeIssue"||input.op==="supplyIssue"){
  const terms=pricedOrderTerms(s,purchase);
  if(isLine&&!gas&&!hedge&&!supply&&(!terms||terms.cost!==input.expectedCost))return {status:"refused",message:"Ce devis réseau a changé ou n’est plus disponible. Rouvre le dossier et vérifie le nouveau montant ; aucun débit."};
  if(supply&&!terms)return {status:"refused",message:"Un contrat de fourniture est déjà en cours. Aucun nouvel engagement."};
  if(hedge&&(!terms||s.cash<terms.cost))return {status:"refused",message:"Couverture déjà active ou trésorerie insuffisante. Aucun débit."};
  if(!terms||gas&&s.cash<terms.cost)return {status:"refused",message:gas?"Dépôt, place disponible, prix ou trésorerie insuffisants. Aucun débit.":"Ce matériel ou cette offre n’est plus disponible."};
  const active=rows.filter(d=>d.status==="issued"&&d.expires>s.t);
  const known=active.find(d=>d.key===terms.key);
  if(known)return publicPricedOrder(known,s.t);
  if(active.length>=24)return {status:"refused",message:"Trop de devis ouverts. Retrouve un devis dans le suivi ou attends son expiration."};
  const draft={...terms,id:(supply?"sc-":hedge?"hg-":gas?"gm-":isLine?"ln-":"hw-")+hex(rnd(16)),purchase,status:"issued",expires:s.t+288};
  s[store]=[draft,...active,...rows.filter(d=>!active.includes(d)).slice(0,128)];c.changed=true;
  return publicPricedOrder(draft,s.t);
 }
 const draft=rows.find(d=>d.id===input.id);
 if(!draft)return {status:"missing",message:"Référence indisponible. Aucun nouvel engagement envoyé ; vérifie le parc et le relevé."};
 const prior=publicPricedOrder(draft,s.t);
 if(prior.status!=="issued")return prior;
 function finish(message){draft.status="refused";draft.message=message;c.changed=true;return publicPricedOrder(draft,s.t);}
 const terms=pricedOrderTerms(s,draft.purchase);
 if(!terms||terms.key!==draft.key)return finish("Le prix ou le délai a changé. Aucun débit ; examine un nouveau devis.");
 const sequence=terms.family==="gpu"?(s.compute?.seq??1):s.mining.fleetID;
 const networkOrder=["cable","line","turnkey"].includes(terms.family);
 const action=terms.family==="gas-sale"?{...draft.purchase,freightRef:draft.id}:
  networkOrder?{...draft.purchase,lineDebitRef:draft.id}:
  ["gas-market","gas-stock"].includes(terms.family)?{...draft.purchase,deliveryDebitRef:draft.id}:
  ["gas-renew","gas-extend"].includes(terms.family)?{...draft.purchase,leaseDebitRef:draft.id}:
  !isLine&&["gpu","asic","chia"].includes(terms.family)?{...draft.purchase,hardwareDebitRef:draft.id}:
  hedge?{...draft.purchase,hedgeDebitRef:draft.id}:draft.purchase;
 const [next,msg]=GRID.act(s,action);
 if(next===s)return finish(msg);
 if(networkOrder){
  const posted=next.bankLedger?.rows?.at(-1);
  if(!posted||posted.id!==(s.bankLedger?.next??0)+1||posted.ref!==draft.id||posted.at!==next.t||posted.amount>=0||
     toMoneyCents(posted.amount)!==-toMoneyCents(draft.cost))throw Error("Débit de raccordement non réconcilié.");
 }
 if(supply){
  const at=next.t+terms.ticks,contract=next.contract;
  if(contract?.at!==at||contract.name!==terms.model||contract.target!==terms.target||contract.reward!==terms.reward||
     contract.need!==0||contract.served!==0||s.cash!==next.cash)throw Error("Contrat de fourniture non réconcilié.");
  contract.ref=draft.id;
  const receipt=next[store].find(d=>d.id===draft.id);
  Object.assign(receipt,{status:"completed",at,message:mineLogText(msg)});
  c.s=next;c.changed=true;
  return publicPricedOrder(receipt,next.t);
 }
 if(hedge){
  const at=next.t+terms.ticks,posted=next.bankLedger?.rows?.at(-1);
  if(next.hedge?.at!==at||next.hedge.mw!==terms.mw||next.hedge.rate!==terms.rate||
     !posted||posted.id!==(s.bankLedger?.next??0)+1||posted.ref!==draft.id||posted.at!==next.t||toMoneyCents(posted.amount)!==-toMoneyCents(draft.cost)||
     !pricedDebitMatches(s.cash,next.cash,draft.cost))throw Error("Couverture des imports non réconciliée.");
  next.hedge.ref=draft.id;
  const receipt=next[store].find(d=>d.id===draft.id);
  Object.assign(receipt,{status:"completed",at,chargedAt:posted.at,message:mineLogText(msg)});
  c.s=next;c.changed=true;
  return publicPricedOrder(receipt,next.t);
 }
 const leaseDebit=()=>{
  const posted=next.bankLedger?.rows?.at(-1);
  if(!posted||posted.id!==(s.bankLedger?.next??0)+1||posted.ref!==draft.id||posted.at!==next.t||toMoneyCents(posted.amount)!==-terms.totalCents)
   throw Error("Débit de bail ou d’extension non réconcilié.");
  return posted;
 };
 if(terms.family==="gas-extend"){
  const before=s.fuelInfrastructure.find(x=>x.id===terms.assetId),after=next.fuelInfrastructure.find(x=>x.id===terms.assetId);
  const extension={tier:terms.tier,until:terms.at,target:terms.target};
  if(!after||JSON.stringify(after)!==JSON.stringify({...before,extension})||
     !pricedDebitMatches(s.cash,next.cash,draft.cost))throw Error("Extension non réconciliée.");
  const receipt=next[store].find(d=>d.id===draft.id);
  after.extension.ref=receipt.id;
  Object.assign(receipt,{status:"completed",at:extension.until,chargedAt:leaseDebit().at,message:mineLogText(msg)});
  c.s=next;c.changed=true;
  return publicPricedOrder(receipt,next.t);
 }
 if(terms.family==="gas-renew"){
  const before=s.fuelInfrastructure.find(x=>x.id===terms.assetId), after=next.fuelInfrastructure.find(x=>x.id===terms.assetId);
  if(!after||after.leaseEnd!==terms.at||JSON.stringify(after)!==JSON.stringify({...before,leaseEnd:terms.at})||
     JSON.stringify(next.fuels)!==JSON.stringify(s.fuels)||!pricedDebitMatches(s.cash,next.cash,draft.cost))throw Error("Renouvellement de dépôt non réconcilié.");
  const receipt=next[store].find(d=>d.id===draft.id);
  Object.assign(receipt,{status:"completed",at:after.leaseEnd,chargedAt:leaseDebit().at,message:mineLogText(msg)});
  c.s=next;c.changed=true;
  return publicPricedOrder(receipt,next.t);
 }
 if(terms.family==="gas-sale"){
  const before=s.fuelInfrastructure.find(x=>x.id===terms.assetId),after=next.fuelInfrastructure.find(x=>x.id===terms.assetId);
  const old=s.fuelDispatches??[],jobs=next.fuelDispatches,j=jobs?.[old.length],at=next.t+terms.hours*12;
  const posted=next.bankLedger?.rows?.at(-1);
  if(!after||after.stock!==before.stock-terms.quantity||jobs?.length!==old.length+1||j?.key!==terms.fuel||
     j.amount!==terms.quantity||j.at!==at||toMoneyCents(j.proceeds)!==terms.proceedsCents||
     posted?.ref!==draft.id||posted.at!==next.t||toMoneyCents(posted.amount)!==-terms.freightCents||
     !old.every((x,i)=>JSON.stringify(x)===JSON.stringify(jobs[i]))||
     !pricedDebitMatches(s.cash,next.cash,terms.cost))throw Error("Vente de gaz non réconciliée.");
  const receipt=next[store].find(d=>d.id===draft.id);
  Object.assign(j,{ref:receipt.id,depotId:after.id,z:after.z,depotKey:after.key});
  Object.assign(receipt,{status:"completed",at,message:mineLogText(msg)});
  c.s=next;c.changed=true;
  return publicPricedOrder(receipt,next.t);
 }
 if(gas){
  const before=s.fuelInfrastructure.find(x=>x.id===terms.assetId), after=next.fuelInfrastructure.find(x=>x.id===terms.assetId);
  const priorJobs=before.incoming??[], jobs=after?.incoming, added=jobs?.[priorJobs.length], at=next.t+terms.hours*12;
  const expectedCustody=s.fuels[terms.fuel]-(terms.family==="gas-stock"?terms.quantity:0);
  const posted=next.bankLedger?.rows?.at(-1);
  if(!after||after.stock!==before.stock||next.fuels[terms.fuel]!==expectedCustody||jobs?.length!==priorJobs.length+1||added?.amount!==terms.quantity||added.at!==at||
     added.commodity!==terms.commodity||added.freight!==terms.freight||!priorJobs.every((j,i)=>JSON.stringify(j)===JSON.stringify(jobs[i]))||
     !posted||posted.id!==(s.bankLedger?.next??0)+1||posted.ref!==draft.id||posted.at!==next.t||toMoneyCents(posted.amount)!==-terms.totalCents||
     !pricedDebitMatches(s.cash,next.cash,terms.cost))throw Error("Livraison de combustible non réconciliée.");
  const receipt=next[store].find(d=>d.id===draft.id);
  added.ref=receipt.id;
  Object.assign(receipt,{status:"completed",at,chargedAt:posted.at,message:mineLogText(msg)});
  c.s=next;c.changed=true;
  return publicPricedOrder(receipt,next.t);
 }
 if(terms.family==="turnkey"){
  const old=s.plants.find(p=>p.id===terms.assetId),asset=next.plants.find(p=>p.id===terms.assetId&&p.z===terms.z);
  const added=terms.needsSector?{z:terms.z,at:next.t+288}:null;
  const linkCount=s.links.length+(added?1:0);
  if(!asset||asset.wireAt!==terms.at||asset.on!==old.on||next.links.length!==linkCount||
     !s.links.every((x,i)=>JSON.stringify(x)===JSON.stringify(next.links[i]))||
     added&&(next.links.at(-1)?.z!==added.z||next.links.at(-1)?.at!==added.at)||
     !pricedDebitMatches(s.cash,next.cash,draft.cost))throw Error("Forfait clé en main non réconcilié.");
  const receipt=next[store].find(d=>d.id===draft.id);
  Object.assign(receipt,{status:"completed",at:asset.wireAt,sectorAt:added?.at??terms.scheduledAt,message:mineLogText(msg)});
  c.s=next;c.changed=true;
  return publicPricedOrder(receipt,next.t);
 }
 const cable=terms.family==="cable"?next.plants.find(x=>x.id===terms.assetId&&x.z===terms.z&&x.wireAt===next.t+terms.ticks):null;
 const item=terms.family==="cable"?(cable?{id:cable.id,at:cable.wireAt}:null):isLine?next.links.find(x=>x.z===terms.z&&x.at===next.t+terms.ticks):terms.family==="chia"?(()=>{const before=chiaFarms(s),after=chiaFarms(next),item=after.at(-1);return after.length===before.length+1&&before.every((x,i)=>JSON.stringify(x)===JSON.stringify(after[i]))&&item?.site===terms.site&&item.key===draft.purchase.k?{id:item.id,at:next.t}:null;})():(terms.family==="gpu"?next.compute.racks:next.mining.fleet).find(x=>x.id===sequence);
 if(!item||!pricedDebitMatches(s.cash,next.cash,draft.cost))throw Error("Commande de matériel non réconciliée.");
 const receipt=next[store].find(d=>d.id===draft.id);
 let payment={};
 if(!isLine){
  const posted=next.bankLedger?.rows?.at(-1);
  if(!posted||posted.id!==(s.bankLedger?.next??0)+1||posted.ref!==draft.id||posted.at!==next.t||toMoneyCents(posted.amount)!==-toMoneyCents(draft.cost))
   throw Error("Débit de matériel non réconcilié.");
  payment={chargedAt:posted.at};
 }
 Object.assign(receipt,{status:"completed",assetId:terms.family==="line"?item.z:item.id,at:item.at,...payment,message:mineLogText(msg)});
 c.s=next;c.changed=true;
 return publicPricedOrder(receipt,next.t);
}
function supplySettlement(s,order){
 const record=(s.contractRegister??[]).find(x=>x.kind==="supply"&&x.ref===order.id);
 const reward=toMoneyCents(order.reward), paid=toMoneyCents(record?.paid);
 if(record&&Number.isSafeInteger(record.at)&&Number.isSafeInteger(order.at)&&record.at>=order.at&&
    Number.isFinite(record.cover)&&reward!==null&&reward>0&&(paid===0||paid===reward))
  return {status:paid===0?"missed":"paid",source:"register",at:record.at,cover:record.cover,paidCents:paid};
 const credit=(s.bankLedger?.rows??[]).find(r=>supplyPaymentCents(r,order)!==null);
 if(credit)return {status:"paid",source:"ledger",at:credit.at,cover:null,paidCents:supplyPaymentCents(credit,order)};
 if(s.contract?.ref===order.id)return {status:"pending",at:s.contract.at};
 return {status:"unavailable"};
}
async function readPricedOrder(db,id,isLine=false){
 const gas=isLine==="gas-market",hedge=isLine==="hedge",supply=isLine==="supply";
 if(!(supply?supplyOrderId(id):hedge?hedgeOrderId(id):gas?gasMarketOrderId(id):isLine?lineOrderId(id):hardwareOrderId(id)))return failure("Référence de matériel invalide.",400);
 const row=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
 if(!row)return failure("Partie non initialisée.",409);
 const s=JSON.parse(row.game), draft=s[supply?"supplyOrders":hedge?"hedgeOrders":gas?"gasMarketOrders":isLine?"lineOrders":"hardwareOrders"]?.find(d=>d.id===id);
 const order=draft?publicPricedOrder(draft,s.t):{status:"missing",message:"Reçu indisponible. Vérifie le parc et le relevé ; aucune commande envoyée."};
 if(hedge&&order.family==="hedge"&&order.status==="completed"){
  const asOf=Number.isSafeInteger(s.t)?s.t:null;
  const status=asOf===null||!Number.isSafeInteger(order.at)?"unknown":asOf>=order.at?"ended":
   s.hedge?.ref===order.id&&s.hedge.at===order.at&&s.hedge.mw===order.mw&&s.hedge.rate===order.rate?"active":"unknown";
  return json({ok:true,order,coverage:{status,asOf}});
 }
 return json({ok:true,order,...(gas?GRID.gasOrderFulfillment(s,order):{}),...(supply&&order.family==="supply"&&order.status==="completed"?{settlement:supplySettlement(s,order)}:{})});
}
const validCalibrationCeiling=x=>x===null||Number.isSafeInteger(x)&&x>=0&&x<=3000;
const calibrationOps=new Set(["diagnosticRead","spotSimulate","spotApply"]);
async function calibrationPlay(db,input,now){
 const op=input.op, writing=op==="spotApply", diagnosis=op==="diagnosticRead";
 if(diagnosis?!["ops","plant","market"].includes(input.view):input.view!=="plant")
  return failure("Ouvre le poste correspondant dans Conduite ou Banque.",400);
 if(writing&&(!validCalibrationCeiling(input.ceiling)||!marketOrderRef(input.requestRef)||
    !Number.isSafeInteger(input.guard?.revision)||!Number.isSafeInteger(input.guard?.tick)||typeof input.guard?.scope!=="string"||input.guard.scope.length>64))
  return failure("Référence ou plafond de calibrage invalide.",400);
 if(!diagnosis&&!writing&&(!Array.isArray(input.candidates)||input.candidates.length<1||input.candidates.length>4||
    input.candidates.some(x=>!validCalibrationCeiling(x))||new Set(input.candidates).size!==input.candidates.length))
  return failure("Choisis de 1 à 4 plafonds distincts entre 0 et 3 000 €/MWh, ou un plafond désactivé.",400);
 const row=await dbp(db,"SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").first();
 if(!row)return failure("Partie non initialisée.",409);
 const s=JSON.parse(row.game);
 if(s.hq===null)return failure("Choisis d’abord ton siège.",409);
 // Read and projection operate on the last persisted tick, not on a clock read that may advance it.
 if(diagnosis){
  const snapshot=GRID.enrich(s);
  return json({ok:true,diagnostic:GRID.diagnosticView(snapshot,GRID.preview(snapshot)),at:snapshot.t});
 }
 const guard={revision:row.rev,tick:s.t,scope:marketScope(s)};
 if(!writing){
  const projection=simulateSpotThresholds(GRID,s,{candidates:input.candidates,ticks:12});
  return projection.ok?json({ok:true,projection,guard}):failure(projection.reason,400);
 }
 if(input.guard.scope!==guard.scope)return failure("La campagne a changé. Aucune consigne appliquée.",409);
 const book=s.spotCalibrationReceipts??{}, prior=book[input.requestRef];
 if(prior){
  if(prior.ceiling!==input.ceiling||prior.guard.revision!==input.guard.revision||prior.guard.tick!==input.guard.tick)
   return failure("Référence déjà utilisée pour un autre calibrage.",409);
  return json({ok:true,receipt:prior});
 }
 if(input.guard.revision!==guard.revision||input.guard.tick!==guard.tick)
  return failure("L’état de la campagne a changé. Relance la projection avant d’appliquer le plafond.",409);
 if(Object.keys(book).length>=1024)return failure("Registre des reçus de calibrage plein. Aucune consigne appliquée.",409);
 const c=clockStep(row,GRID.enrich(s),now);
 if(c.pending>0||c.s.t!==guard.tick||c.changed)
  return failure("L’horloge a avancé depuis le relevé. Mets en pause ou recalcule la projection.",409);
 const projection=simulateSpotThresholds(GRID,c.s,{candidates:[input.ceiling],ticks:12}), result=projection.alternatives?.[0];
 if(!result?.publicProtected)return failure(projection.reason??"Desserte publique dégradée dans la projection. Aucune consigne appliquée.",409);
 let next=c.s;
 if(projection.currentCeiling!==input.ceiling){
  const [updated,message]=GRID.act(c.s,{type:"dispatchPolicy",k:projection.profile,spotCeil:input.ceiling});
  if(updated===c.s)return failure(message,409);
  next=updated;
 }
 const receipt={id:input.requestRef,guard,at:next.t,ceiling:input.ceiling,profile:projection.profile,
  publicProtected:true,cashDeltaCents:result.cashDeltaCents,unchanged:projection.currentCeiling===input.ceiling};
 (next.spotCalibrationReceipts??={})[input.requestRef]=receipt;
 const saved=await dbp(db,"UPDATE mw_player SET game=?,rev=rev+1 WHERE id=1 AND rev=? RETURNING rev",JSON.stringify(next),row.rev).first();
 if(!saved){
  const latest=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
  const state=latest?JSON.parse(latest.game):null, replay=state?.spotCalibrationReceipts?.[input.requestRef];
  if(state&&marketScope(state)===guard.scope&&replay&&replay.ceiling===input.ceiling&&
     replay.guard.revision===guard.revision&&replay.guard.tick===guard.tick)return json({ok:true,receipt:replay});
  return failure("Un autre ordre a changé la campagne. Relance la projection avant d’appliquer le plafond.",409);
 }
 return json({ok:true,receipt});
}
const forwardOps=new Set(["forwardsRead","forwardQuote","forwardOpen","forwardCloseQuote","forwardClose"]);
async function forwardsPlay(db,input,now){
 const op=input.op, subscription=op==="forwardOpen",writing=subscription||op==="forwardClose",buy=subscription||op==="forwardQuote";
 const refuse=(error,definitive=true,status=409)=>json({ok:false,error,definitive},status);
 if(input.view!=="arena")return refuse("Ouvre Marchés → Couverture / Marché à terme.",true,400);
 if(buy&&!FORWARDS.normalize(input.quote).ok)return refuse(FORWARDS.normalize(input.quote).reason,true,400);
 if(!buy&&op!=="forwardsRead"&&!marketOrderRef(input.id))return refuse("Référence de position invalide.",true,400);
 if(writing&&(!marketOrderRef(input.requestRef)||typeof input.token!=="string"||!input.token.startsWith("fw:")||
   input.token.length>220||typeof input.scope!=="string"||input.scope.length>64))return refuse("Ordre à terme incomplet.",true,400);
 const row=await dbp(db,"SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").first();
 if(!row)return refuse("Partie non initialisée.");
 const s=GRID.enrich(JSON.parse(row.game)),scope=marketScope(s);
 if(s.hq===null)return refuse("Choisis d’abord ton siège.");
 if(writing&&input.scope!==scope)return refuse("La campagne a changé. Aucun ordre à terme rejoué.");
 const p=GRID.preview(s), ctx=GRID.forwardMarketContext(s,p);
 if(op==="forwardsRead")return json({ok:true,forwards:GRID.forwardPublic(s,p),scope});
 if(!writing){
  const quote=buy?FORWARDS.quote(s,ctx,input.quote):FORWARDS.closeQuote(s,ctx,input.id);
  return quote.ok?json({ok:true,quote,scope}):refuse(quote.reason);
 }
 const prior=s.forwards?.receipts.find(r=>r.requestId===input.requestRef);
 // A durable replay returns its original receipt before evaluating quote freshness.
 if(prior){
  const result=GRID.forwardAction(s,p,op,input);
  if(!result.ok)return refuse(result.reason);
  const {replayed,...receipt}=result;
  return json({ok:true,receipt,forwards:GRID.forwardPublic(s,p),scope});
 }
 const c=clockStep(row,s,now);
 if(c.pending>0||c.s.t!==ctx.tick||c.changed)return refuse("L’horloge a avancé depuis le relevé. Mets en pause ou recalcule le devis.");
 const result=GRID.forwardAction(s,p,op,input);
 if(!result.ok)return refuse(result.reason);
 const saved=await dbp(db,"UPDATE mw_player SET game=?,rev=rev+1 WHERE id=1 AND rev=? RETURNING rev",JSON.stringify(s),row.rev).first();
 if(!saved){
  const retry=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
  const latest=retry?GRID.enrich(JSON.parse(retry.game)):null;
  if(latest&&marketScope(latest)===scope&&latest.forwards?.receipts.some(x=>x.requestId===input.requestRef)){
   const p2=GRID.preview(latest), ret=GRID.forwardAction(latest,p2,op,input);
   if(!ret.ok)return refuse(ret.reason);
   const {replayed,...receipt}=ret;
   return json({ok:true,receipt,forwards:GRID.forwardPublic(latest,p2),scope});
  }
  return refuse("Réseau occupé. Vérifie ton reçu avec la même référence.",false);
 }
 return json({ok:true,receipt:result,forwards:GRID.forwardPublic(s,p),scope});
}
async function infraPlay(db,input,now){
 const refusal=(error,status=409,definitive=true)=>json({ok:false,error,definitive},status);
 const quote=LOT7_INFRA.input(input.quote), writing=input.op==="infraOrder";
 if(!["ops","plant","fuels","projects"].includes(input.view)||!quote||
   writing&&(!marketOrderRef(input.requestRef)||typeof input.token!=="string"||input.token.length>1024||typeof input.scope!=="string"))
  return refusal("Dossier ou référence de consigne invalide.",400);
 if(["nuclearReload","nuclearPolicy","nuclearService"].includes(quote.kind)){
  if(input.view!=="plant"&&input.view!=="ops")return refusal("Ouvre le pupitre nucléaire dans Conduite.",400);
 }
 const row=await dbp(db,"SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").first();
 if(!row)return refusal("Partie non initialisée.");
 const s=GRID.enrich(JSON.parse(row.game)),scope=marketScope(s);
 if(s.hq===null)return refusal("Choisis d’abord ton siège.");
 if(!writing){
  const terms=LOT7_INFRA.quote(s,quote,GRID.lot7InfraContext(s));
  return terms.ok?json({ok:true,quote:terms,scope}):refusal(terms.reason);
 }
 if(input.scope!==scope)return refusal("La campagne a changé. Aucun ordre rejoué.");
 const resultFor=state=>LOT7_INFRA.action(state,quote,input.token,input.requestRef,GRID.lot7InfraContext(state));
 const publicResult=result=>{
  if(!result.ok)return refusal(result.reason);
  const {intent,...receipt}=result.receipt;
  return json({ok:true,receipt,scope});
 };
 if(s.lot7Infra?.receipts.some(x=>x.id===input.requestRef))return publicResult(resultFor(s));
 const t=s.t,c=clockStep(row,s,now);
 if(c.pending>0||c.s.t!==t||c.changed)return refusal("L’horloge a avancé, recalcule le devis sur le relevé suivant.");
 const result=resultFor(s);
 if(!result.ok)return publicResult(result);
 const saved=await dbp(db,"UPDATE mw_player SET game=?,rev=rev+1 WHERE id=1 AND rev=? RETURNING rev",JSON.stringify(s),row.rev).first();
 if(saved)return publicResult(result);
 const latest=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
 const state=latest?GRID.enrich(JSON.parse(latest.game)):null;
 if(state&&marketScope(state)===scope&&state.lot7Infra?.receipts.some(x=>x.id===input.requestRef))return publicResult(resultFor(state));
 return refusal("Réseau occupé. Réessaie avec la même référence.",409,false);
}
const mutationOps=new Set(["mix7Quote","mix7Order","compute7Quote","compute7Order"]);
async function mutationPlay(db,input,now){
 const isCompute=input.op.startsWith("compute"),writing=input.op.endsWith("Order");
 const refusal=(error,status=409,definitive=true)=>json({ok:false,error,definitive},status);
 const q=isCompute?input.quote:MUTATION7.input(input.quote);
 if(!(isCompute?["mining","ops"]:["projects","plant","ops","market"]).includes(input.view)||!q||typeof q!=="object"||
    writing&&(!marketOrderRef(input.requestRef)||typeof input.token!=="string"||input.token.length>2500||typeof input.scope!=="string"))
  return refusal("Contexte ou ordre du Lot 7 invalide.",400);
 const row=await dbp(db,"SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").first();
 if(!row)return refusal("Partie non initialisée.");
 const s=GRID.enrich(JSON.parse(row.game)), scope=marketScope(s), intent=JSON.stringify([isCompute,q]), prev=()=>s.mutation7Receipts?.find(r=>r.id===input.requestRef);
 if(s.hq===null)return refusal("Choisis d’abord ton siège.");
 if(writing&&scope!==input.scope)return refusal("La campagne a changé. Aucun ordre rejoué.");
 if(writing&&prev()){const r=prev();return r.intent===intent?json({ok:true,scope,receipt:r.receipt}):refusal("Référence déjà utilisée pour une autre opération.");}
 const p=GRID.preview(s), c=isCompute?GRID.compute7Context(s,p.w):GRID.mutationContext(s);
 let terms=isCompute?COMPUTE7.quote(s,c,q):MUTATION7.quote(s,q,c);
 if(!terms.ok)return refusal(terms.reason);
 if(isCompute)terms={...terms,token:"c7:"+s.t+":"+JSON.stringify(terms),message:q.kind==="upgrade"?"Mise à niveau fictive post-quantique.":"Contrat de calcul et couplage énergétique."};
 if(!writing)return json({ok:true,scope,quote:terms});
 if(terms.token!==input.token)return refusal("Le devis a changé. Recalcule le montant et le couplage.");
 if((s.mutation7Receipts?.length??0)>=1024)return refusal("Registre des reçus plein ; aucun ordre envoyé.");
 const before=s.t, step=clockStep(row,s,now);
 if(step.pending>0||step.s.t!==before||step.changed)return refusal("L’horloge a avancé. Mets en pause ou recalcule le devis.");
 const result=isCompute?COMPUTE7.act(s,c,q,input.requestRef,(amount,meta)=>GRID.mutationContext(s).post(amount,"Calcul C4 · modernisation post-quantique")):
   MUTATION7.apply(s,q,terms,c);
 if(!result.ok)return refusal(result.reason);
 const receipt={...result,id:input.requestRef,kind:q.kind,at:s.t,message:result.message??terms.message};
 (s.mutation7Receipts??=[]).push({id:input.requestRef,intent,receipt});
 const saved=await dbp(db,"UPDATE mw_player SET game=?,rev=rev+1 WHERE id=1 AND rev=? RETURNING rev",JSON.stringify(s),row.rev).first();
 if(saved)return json({ok:true,scope,receipt});
 const latest=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
 const x=latest?JSON.parse(latest.game):null,recovered=x?.mutation7Receipts?.find(r=>r.id===input.requestRef);
 if(x&&marketScope(x)===scope&&recovered?.intent===intent)return json({ok:true,scope,receipt:recovered.receipt});
 return refusal("Écriture concurrente. Vérifie le reçu avec la même référence.",409,false);
}
async function play(db,input,now){
 if(mutationOps.has(input.op))return mutationPlay(db,input,now);
 if(input.op==="infraQuote"||input.op==="infraOrder")return infraPlay(db,input,now);
 if(calibrationOps.has(input.op))return calibrationPlay(db,input,now);
 if(forwardOps.has(input.op))return forwardsPlay(db,input,now);
 const v=VIEW.has(input.view)?input.view:"map";
 const requested=input.op;
 if(!["read","presence","speed","clockPolicy","action","hq","tutorial","guideNext","guideReplay","shift","releve","checkpoint","madridCustomQuote","xchQuote","ppaQuote","lot4Quote","privateLinkQuote","minePowerQuote","fleetResizeQuote","fleetQuote","fleetReadiness","creditQuote","debtQuote","cryptoCollateralQuote","lineQuote","gpuIssue","gpuConfirm","hardwareIssue","hardwareConfirm","lineIssue","cableIssue","turnkeyIssue","lineConfirm","gasMarketIssue","gasStockIssue","gasRenewIssue","gasExtendIssue","gasSaleIssue","gasMarketConfirm","hedgeIssue","hedgeConfirm","supplyIssue","supplyConfirm"].includes(requested))return failure("Action inconnue.",400);
 const issuingSupply=requested==="supplyIssue",supplyOp=issuingSupply||requested==="supplyConfirm";
 if(supplyOp&&(v!=="powerdesk"||(issuingSupply?!["regulier","pointe"].includes(input.k):!supplyOrderId(input.id))))return failure("Référence de fourniture invalide.",400);
 const issuingHedge=requested==="hedgeIssue",hedgeOp=issuingHedge||requested==="hedgeConfirm";
 if(hedgeOp&&(v!=="powerdesk"||!issuingHedge&&!hedgeOrderId(input.id)))return failure("Référence de couverture invalide.",400);
 const issuingSale=requested==="gasSaleIssue",issuingRenew=requested==="gasRenewIssue",issuingExtend=requested==="gasExtendIssue",issuingStock=requested==="gasStockIssue",issuingGas=requested==="gasMarketIssue"||issuingSale||issuingStock||issuingRenew||issuingExtend,gasOp=issuingGas||requested==="gasMarketConfirm";
 if(gasOp&&(v!=="fuels"||(issuingGas?(!Number.isSafeInteger(input.id)||input.id<1||(issuingExtend?![1,2].includes(input.tier):!issuingRenew&&!GRID.fuelOrderQuantity(input.amount))):!gasMarketOrderId(input.id))))return failure("Référence ou volume d’achat de gaz invalide.",400);
 const issuingLine=requested==="lineIssue",issuingCable=requested==="cableIssue",issuingTurnkey=requested==="turnkeyIssue";
 const lineOrderOp=issuingLine||issuingCable||issuingTurnkey||requested==="lineConfirm", route=issuingLine?validateLineInput(input.route??{}):null;
 const invalidExpected=!Number.isSafeInteger(input.expectedCost)||input.expectedCost<=0;
 if(lineOrderOp&&(v!=="connections"||(issuingLine?(!route||invalidExpected):(issuingCable||issuingTurnkey)?(!Number.isSafeInteger(input.id)||input.id<1||invalidExpected):!lineOrderId(input.id))))return failure("Référence ou devis de liaison invalide.",400);
 const gpuOrderOp=requested==="gpuIssue"||requested==="gpuConfirm";
 const hardwareOp=requested==="hardwareIssue"||requested==="hardwareConfirm";
 const purchase=requested==="hardwareIssue"&&["gpuRack","fleetOrder","chiaOrder"].includes(input.purchase?.type)?allowedAction(input.purchase):null;
 if(hardwareOp&&(v!=="mining"||(requested==="hardwareIssue"?!purchase:!hardwareOrderId(input.id))))return failure("Devis matériel invalide.",400);
 if(gpuOrderOp&&(v!=="mining"||(requested==="gpuIssue"?(!Number.isSafeInteger(input.id)||input.id<1||!Number.isSafeInteger(input.offer)||input.offer<1):!gpuOrderId(input.id))))return failure("Devis GPU invalide.",400);
 if(requested==="presence"&&typeof input.background!=="boolean")return failure("État de présence invalide.",400);
 if(requested==="shift"&&(typeof input.enabled!=="boolean"||input.hours!==undefined&&!SHIFT_LENGTHS.includes(input.hours)))return failure("Consigne de veille invalide.",400);
 if(requested==="clockPolicy"&&!["protect","notify"].includes(input.policy))return failure("Réaction aux alertes inconnue.",400);
 if(requested==="speed"&&![0,1,4,16].includes(input.speed))return failure("Vitesse invalide.",400);
 const action=requested==="action"?allowedAction(input.action??{}):null;
 if(requested==="action"&&!action)return failure("Commande invalide.",400);
 const protectedMarket=directMarketType(action?.type);
 const q4=requested==="lot4Quote"?lot4Request(input.quote):null;
 const lot4Route=type=>type==="privateLinkBuild"?"connections":lot4OffshoreOp(type)?"offshore":"upstream";
 const privateRequest=requested==="privateLinkQuote"?lot4Request({...input.quote,type:"privateLinkBuild"}):null;
 if(requested==="privateLinkQuote"&&(!privateRequest||v!=="connections"))return failure("Paramètres de liaison privée invalides.",400);
 if(requested==="lot4Quote"&&(!q4||q4.type==="privateLinkBuild"||v!==lot4Route(q4.type)))return failure("Paramètres de devis du chantier invalides.",400);
 if(externalCredit(action?.type)&&v!=="market")return failure("Confirme le prêt depuis Banque.",400);
 if(crisisOperation(action?.type)&&!["ops","mining"].includes(v))return failure("Confirme l’arbitrage dans Conduite ou Minage.",400);
 if(debtOrder(action?.type)&&v!=="market")return failure("Ouvre Banque → Prêts & lignes.",400);
 const debtRequest=requested==="debtQuote"&&v==="market"?GRID.debtInput(input.quote):null;
 if(requested==="debtQuote"&&!debtRequest)return failure("Devis de dette invalide.",400);
 if(ppaOrder(action?.type)&&v!=="arena")return failure("Confirme le contrat dans Marchés → PPA industriels.",400);
 const ppaRequest=requested==="ppaQuote"&&v==="arena"?GRID.ppaInput(input.quote):null;
 if(requested==="ppaQuote"&&!ppaRequest)return failure("Paramètres de devis PPA invalides.",400);
 if(action?.type==="competitionAccept"&&v!=="rivals")return failure("Confirme l’offre dans Marchés.",400);
 if(lot4InfraOp(action?.type)&&v!==lot4Route(action.type))return failure("Ouvre le chantier concerné pour confirmer.",400);
 const xchRequest=requested==="xchQuote"&&v==="xchmarket"?xchInput(input.quote):null;
 if(requested==="xchQuote"&&!xchRequest||["xchSell","xchSchedule"].includes(action?.type)&&v!=="xchmarket")return failure("Ouvre le marché XCH et vérifie la quantité.",400);
 if(action?.type==="contract")return failure("Actualise le registre : la signature exige une référence. Aucun engagement.",409);
 if(action?.type==="hedge")return failure("Actualise le registre : la couverture exige un devis avec reçu. Aucun débit.",409);
 if(["lineBuild","wirePlant","turnkey"].includes(action?.type))return failure("Confirme la référence du devis de liaison. Aucun débit effectué.",409);
 if(action&&["gpuRack","fleetOrder","chiaOrder"].includes(action.type))return failure("Actualise le jeu : l’achat ou la location exige maintenant un devis avec reçu. Aucun débit effectué.",409);
 const madridCustom=requested==="madridCustomQuote"&&v==="mining"?allowedAction({...input.quote,type:"madridCustomOrder",quote:"probe"}):null;
 if(requested==="madridCustomQuote"&&!madridCustom)return failure("Configuration de Madrid invalide.",400);
 const minePower=requested==="minePowerQuote"&&v==="mining"?minePowerRequest(input.quote):null;
 if(requested==="minePowerQuote"&&!minePower)return failure("Devis de capacité invalide.",400);
 if(["minePowerSign","minePowerCancel"].includes(action?.type)&&v!=="mining")return failure("Ouvre le poste minage.",400);
 const resizeRequest=requested==="fleetResizeQuote"?input.resize:null;
 if(requested==="fleetResizeQuote"&&(v!=="mining"||!resizeRequest||!Number.isSafeInteger(resizeRequest.id)||resizeRequest.id<1||!Number.isInteger(resizeRequest.rigs)||resizeRequest.rigs<1||resizeRequest.rigs>500))return failure("Quantité ou projet invalide.",400);
 const maxFleet=requested==="fleetQuote"&&input.maximum===true;
 const quoteHost=maxFleet&&input.quote&&Object.hasOwn(MINE_BOOK.hosts,input.quote.host)?MINE_BOOK.hosts[input.quote.host]:null;
 const quoteRequest=requested==="fleetQuote"&&input.quote&&typeof input.quote==="object"?allowedAction({...input.quote,...(maxFleet?{rigs:Math.max(1,quoteHost?.min??1),slot:null}:{}),type:"fleetOrder"}):null;
 const readiness=requested==="fleetReadiness"&&v==="mining"&&input.quote&&typeof input.quote==="object"?allowedAction({...input.quote,type:"fleetOrder"}):null;
 if(requested==="fleetReadiness"&&(!readiness||readiness.host!=="local"))return failure("Vérifie la configuration du lot local.",400);
 const lineRequest=requested==="lineQuote"&&input.route&&typeof input.route==="object"?validateLineInput(input.route):null;
 if(requested==="lineQuote"&&!lineRequest)return failure("Tracé de ligne invalide.",400);
 const collateralRequest=requested==="cryptoCollateralQuote"&&v==="market"?input.quote:null;
 if(requested==="cryptoCollateralQuote"&&(!collateralRequest||!mineId(collateralRequest.k)||!Number.isInteger(collateralRequest.amount)||collateralRequest.amount<1||collateralRequest.amount>2000))return failure("Actif ou montant de garantie invalide.",400);
 const creditRequest=requested==="creditQuote"?allowedAction({...input.quote,type:"applyLoan"}):null;
 if(requested==="creditQuote"&&!creditRequest)return failure("Renseigne le montant, la durée, l’affectation et deux pièces.",400);
 if(requested==="fleetQuote"&&!quoteRequest)return failure("Configuration du devis invalide.",400);
 for(let i=0;i<5;i++){
  const row=await dbp(db,"SELECT game,rev,speed,clock_at,lease_until FROM mw_player WHERE id=1").first();
  if(!row)return failure("Partie non initialisée.",409);
  const parsed=JSON.parse(row.game);
  const savedDebt=debtOrder(action?.type)?GRID.debtReceipt(parsed,action.requestRef):null;
  if(debtOrder(action?.type)){
   if(input.action.scope!==undefined&&input.action.scope!==marketScope(parsed))return failure("La campagne a changé. Aucune opération de dette n’a été rejouée.",409);
   if(savedDebt&&savedDebt.intent!==GRID.debtIntent(action))return failure("Référence déjà utilisée pour une autre opération de dette.",409);
  }
  const savedPPA=ppaOrder(action?.type)?GRID.ppaReceipt(parsed,action.requestRef):null;
  if(ppaOrder(action?.type)){
   if(input.action.scope!==undefined&&input.action.scope!==marketScope(parsed))return failure("La campagne a changé. Aucun PPA n’a été rejoué.",409);
   if(savedPPA&&savedPPA.intent!==GRID.ppaIntent(action))return failure("Référence déjà utilisée pour un autre ordre PPA.",409);
  }
  const savedMarket=protectedMarket?marketOrderBook(parsed)[action.requestRef]:null;
  if(protectedMarket){
   if(input.action.scope!==undefined&&input.action.scope!==marketScope(parsed))return failure("La campagne a changé. Cet ordre ne sera pas rejoué.",409);
   if(savedMarket&&(savedMarket.type!==action.type||savedMarket.target!==marketTarget(action)||marketHasTicket(action.type)&&JSON.stringify(savedMarket.ticket)!==JSON.stringify(marketCryptoTicket(action))))return failure("Référence déjà utilisée pour un autre ordre.",409);
   if(!savedMarket&&Object.keys(marketOrderBook(parsed)).length>=marketOrderLimit)return failure("Registre des ordres plein. Aucune nouvelle opération n’a été exécutée.",409);
  }
  const c=clockStep(row,GRID.enrich(parsed),now);
  const waiting=c.pending>0&&requested!=="read"&&requested!=="presence",op=waiting?"read":requested;
  let msg=waiting?"Le poste rattrape les dernières minutes de simulation. Réessaie après le rattrapage.":"",rejected=waiting;
  if(c.s.hq===null&&op!=="read"&&op!=="presence"&&op!=="hq")return failure("Choisis d’abord ton siège et ton niveau.",409);
  if(op==="hq"){const n=GRID.configure(c.s,input.hub,input.level,input.business,{capital:input.capital,property:input.property,bank:input.bank,scenario:input.scenario,guide:input.guide,worldSeed:input.worldSeed});if(!n)return failure("Choix invalide ou siège déjà établi.",400);c.s=n;c.changed=true;msg="Siège ouvert. Ton exploitation est prête.";}
  if(op==="tutorial"){c.s.tutorial=input.enabled===true?"on":"off";if(!input.enabled){c.s.guideReplay=null;c.s.guideReplayAll=false;}c.changed=true;}
  if(op==="guideReplay"){
   const max=GRID.guideCatalog().length,step=input.step;
   if(!Number.isInteger(step)||step<0||step>max)return failure("Étape inconnue.",400);
   c.s.guideReplay=step||1;c.s.guideReplayAll=step===0;c.changed=true;msg=step?"Étape du guide ouverte.":"Relecture complète du guide ouverte.";
  }
  if(c.s.rule!=="rivals"){c.s.rule="rivals";c.changed=true;}
  if(op==="guideNext"){const t=GRID.tutorialState(c.s);if(t){
   if(t.replay){c.s.guideReplay=c.s.guideReplayAll&&t.step<t.total?t.step+1:null;if(!c.s.guideReplay)c.s.guideReplayAll=false;}
   else c.s.guideStep=t.step;c.changed=true;
  }}
  if(op==="action"&&action?.type==="gasExtend")return failure("Actualise le jeu : cette extension exige un devis et un reçu.",409);
  if(op==="action"&&["gasSell","gasFill","gasRenew"].includes(action?.type)&&c.s.fuelInfrastructure?.some(d=>d.id===action.id&&isPricedFuelDepot(d)))
   return failure("Actualise le jeu : cette opération de combustible exige un devis et un reçu. Aucun débit effectué.",409);
  let marketReceipt=savedMarket?marketOrderPublic(action.requestRef,savedMarket):null;
  if(savedMarket){msg=savedMarket.message;rejected=savedMarket.rejected;}
  if(savedDebt){msg=savedDebt.message;rejected=false;}
  if(savedPPA){msg=savedPPA.message;rejected=false;}
  if(op==="action"&&action&&!savedMarket&&!savedPPA&&!savedDebt){
   const marketCash=protectedMarket?c.s.cash:null;
   const position=protectedMarket?marketPosition(c.s,action):null;
   const [n,note]=GRID.act(c.s,action);msg=note;
   if(n!==c.s){
    c.s=n;c.changed=true;
    if(action.type==="rescueRequest"||action.type==="rescueWithdraw"){
     if(c.s.shift)finishShift(c.s);
     c.speed=0;c.lease=0;c.at=now;
     c.s.autoContinue=false;delete c.s.backgroundLease;
    }
   }else rejected=true;
   if(protectedMarket){
    const xchFill=action.type==="xchSell"&&!rejected?c.s.mining.xchSales?.find(q=>q.ref===action.requestRef):null;
    const loan=externalCredit(action.type)&&!rejected?c.s.termLoans.find(l=>l.signRef===action.requestRef):null;
    const receipt={type:action.type,...(loan?{credit:{loanId:loan.id,lender:loan.lenderName,principalCents:Math.round(loan.amount*100000),
      feeCents:Math.round(loan.fee*100000),paymentCents:Math.round(loan.payment*100000),due:loan.due,term:loan.term,rate:loan.rate}}:{}),...(xchFill?{grossCents:xchFill.grossCents,feeCents:xchFill.feeCents}:{}),target:marketTarget(action),...(marketHasTicket(action.type)?{ticket:marketCryptoTicket(action)}:{}),rejected,at:c.s.t,
     amountCents:Math.round((c.s.cash-marketCash)*100000),quantity:(marketPosition(c.s,action)-position)/(action.type==="xchSell"?XCH_ATOMS_PER_XCH:1),message:note};
    (c.s.marketOrderReceipts??={})[action.requestRef]=receipt;
    c.changed=true;
    marketReceipt=marketOrderPublic(action.requestRef,receipt);
   }
  }
  const hardwareOrder=hardwareOp?(waiting?{status:"pending",message:msg}:recordPricedOrder(c,input,purchase)):null;
  const lineOrder=lineOrderOp?(waiting?{status:"pending",message:msg}:recordPricedOrder(c,input,route?{type:"lineBuild",...route}:(issuingCable||issuingTurnkey)?{type:issuingTurnkey?"turnkey":"wirePlant",id:input.id}:null,true)):null;
  const supplyOrder=supplyOp?(waiting?{status:"pending",message:msg}:recordPricedOrder(c,input,issuingSupply?{type:"contract",k:input.k}:null,"supply")):null;
  const hedgeOrder=hedgeOp?(waiting?{status:"pending",message:msg}:recordPricedOrder(c,input,issuingHedge?{type:"hedge"}:null,"hedge")):null;
  const gasOrder=gasOp?(waiting?{status:"pending",message:msg}:recordPricedOrder(c,input,issuingGas?(issuingExtend?{type:"gasExtend",id:input.id,tier:input.tier}:issuingRenew?{type:"gasRenew",id:input.id}:issuingSale?{type:"gasSell",id:input.id,amount:input.amount,settleSaleCents:true}:{type:"gasFill",k:issuingStock?"stock":"market",id:input.id,amount:input.amount,settleMarketCents:true}):null,"gas-market")):null;
  const gpuOrder=gpuOrderOp?(waiting?{status:"pending",message:msg}:gpuRecordOrder(c,input)):null;
  if(op==="checkpoint"){c.s.manualSavedAt=now;c.changed=true;msg="Point de reprise enregistré sur le serveur.";}
  if(op==="releve"){c.s.releve=null;c.changed=true;}
  if(c.s.insolvency?.phase==="hearing"&&(op==="shift"&&input.enabled||op==="speed"&&input.speed>0))return failure("Audience ouverte : choisis la suite dans Banque.",409);
  const resuming=op==="speed"&&input.speed>0&&!c.speed&&!c.s.shift||op==="shift"&&input.enabled&&!c.s.shift;
  const threat=resuming?GRID.publicThreat(c.s):null;
  const gate=threat&&!threat.defended&&threat.at>c.s.t?threat:null;
  const key=gate?[gate.at,gate.cost,gate.risk,op,op==="speed"?input.speed:input.hours??shiftHours(c.s)].join(":"):null;
  const resumeReview=gate&&input.competitionAck!==key
   ?{key,name:gate.name,title:gate.title,at:gate.at,cost:gate.cost,risk:gate.risk}:null;
  const staleResume=resuming&&typeof input.competitionAck==="string"&&!gate;
  if(resumeReview||staleResume){
   rejected=true;
   if(staleResume)msg="Cette offensive n’est plus en attente. Relance la commande depuis l’état actuel.";
  }
  if(op==="shift"&&!resumeReview&&!staleResume){
   if(input.enabled){
    c.s.safeFlag=null;c.s.autoContinue=true;(c.s.learned??={}).shift=true;
    if(!c.s.shift){
     if(input.hours!==undefined)c.s.nextShiftHours=input.hours;
     c.s.shift=startShift(c.s,now,shiftHours(c.s));c.s.releve=null;c.changed=true;
    }
    c.speed=0;c.at=now;c.lease=0;delete c.s.backgroundLease;c.changed=true;msg="Veille activée pour "+(c.s.shift.hours??12)+" h au maximum.";
   }else if(c.s.shift){finishShift(c.s);c.s.autoContinue=false;c.changed=true;msg="Veille arrêtée. Rapport de relève disponible.";}
  }
  if(op==="clockPolicy"){
   c.s.clockPolicy=input.policy;c.changed=true;
   if(input.policy==="notify"&&c.s.safeFlag){c.s.clockNotice={...c.s.safeFlag,at:c.s.t};c.s.safeFlag=null;}
   msg=input.policy==="notify"?"Les alertes critiques ne mettent plus la partie active en pause. La veille conserve sa protection.":"Les alertes critiques peuvent mettre la partie en pause.";
  }
  if(op==="speed"&&!resumeReview&&!staleResume){if(c.s.shift)finishShift(c.s);c.s.autoContinue=input.speed>0;if(input.speed)c.s.safeFlag=null;c.speed=input.speed;c.at=now;c.lease=input.speed?now+LIVE:0;delete c.s.backgroundLease;c.changed=true;}
  if(op==="presence"&&c.speed&&!c.s.safeFlag&&!c.s.shift&&c.lease>now){
   if(input.background){c.s.backgroundLease=true;c.lease=Math.max(c.lease,now+BACKGROUND_LIVE);}
   else{delete c.s.backgroundLease;c.lease=now+LIVE;}
   c.changed=true;
  }
  if(op==="read"&&c.speed&&!c.s.backgroundLease&&c.lease<now+LIVE-2300&&c.lease>now){c.lease=now+LIVE;c.changed=true;}
  if(c.changed){
   const ok=await dbp(db,"UPDATE mw_player SET game=?,rev=rev+1,speed=?,clock_at=?,lease_until=? WHERE id=1 AND rev=? RETURNING rev",JSON.stringify(c.s),c.speed,c.at,c.lease,row.rev).first();
   if(!ok)continue;
  }
  if(gpuOrderOp)return json({ok:true,order:gpuOrder});
  if(hardwareOp)return json({ok:true,order:hardwareOrder});
  if(lineOrderOp)return json({ok:true,order:lineOrder});
  if(supplyOp)return json({ok:true,order:supplyOrder});
 if(hedgeOp)return json({ok:true,order:hedgeOrder});
  if(gasOp)return json({ok:true,order:gasOrder,...GRID.gasOrderFulfillment(c.s,gasOrder)});
  if(op==="presence")return json({ok:true,speed:c.speed,pending:c.pending,shift:!!c.s.shift,safety:!!c.s.safeFlag});
  const projection=GRID.preview(c.s);
  if(readiness)return json({ok:true,plan:GRID.miningReadiness(c.s,projection,readiness),at:c.s.t});
  const out=viewState(c.s,projection,v,c.speed);
  if(collateralRequest)out.ui.cryptoCollateralQuote=GRID.cryptoCollateralQuote(c.s,mineId(collateralRequest.k),collateralRequest.amount,projection.w);
  if(creditRequest)out.ui.creditQuote=GRID.creditQuote(c.s,creditRequest);
  if(madridCustom&&!waiting)out.ui.madridCustomQuote=GRID.madridCustomQuote(c.s,madridCustom);
  if(q4&&!waiting)out.ui.lot4Quote=lot4InfraQuote(c.s,q4);
  if(privateRequest&&!waiting)out.ui.privateLinkQuote=GRID.privateLinkQuote(c.s,privateRequest);
  if(debtRequest&&!waiting)out.ui.debtQuote=GRID.debtQuote(c.s,debtRequest,projection);
  if(ppaRequest&&!waiting)out.ui.ppaQuote=GRID.ppaQuote(c.s,ppaRequest);
  if(xchRequest&&!waiting)out.ui.xchQuote=xchCampaignQuote(c.s,xchRequest.id,xchRequest.xchAtoms,xchRequest.limitPriceCents);
  if(minePower&&!waiting)out.ui.minePowerQuote=GRID.minePowerQuote(c.s,minePower,projection);
  if(resizeRequest&&!waiting)out.ui.fleetResizeQuote=GRID.fleetResizeQuote(c.s,resizeRequest.id,resizeRequest.rigs);
  if(quoteRequest){if(maxFleet)out.ui.miningMax=GRID.fleetOrderMaximum(c.s,quoteRequest);else out.ui.miningQuote=GRID.fleetComparison(c.s,projection,quoteRequest);}
  if(lineRequest){
   const q=GRID.lineQuoteSector(c.s,lineRequest.z,lineRequest.points,lineRequest.voltage);
   if(q)out.ui.lineQuote={...q,segments:q.legs,distance:q.distanceKm,limit:q.maxLegKm,duration:q.ticks};
  }
  if(v==="log")out.ui.audit=(await dbp(db,"SELECT at,kind FROM mw_audit WHERE at>=? ORDER BY id DESC LIMIT 60",now-30*86400000).all()).results.map(x=>({at:x.at,event:EVENTS[x.kind]??"Action de sécurité"}));
  return json({ok:true,...out,msg:mineLogText(msg),rejected,view:v,...(resumeReview?{resumeReview}:{}),...(marketReceipt?{marketReceipt}:{}),
   ...(debtOrder(action?.type)?{debtReceipt:debtPublicReceipt(GRID.debtReceipt(c.s,action.requestRef)),debtDeferred:waiting}:{}),
   ...(ppaOrder(action?.type)?{ppaReceipt:ppaPublicReceipt(GRID.ppaReceipt(c.s,action.requestRef)),ppaDeferred:waiting}:{})});
 }
 return failure("Réseau occupé. Réessaie.",409);
}
const AIX_WEB_LIMIT=18;
const AIX_WEB_MODELS=new Set(["solar","wind","gas","oil","hydro","nuclear","battery"]);
async function readAixPark(req,env,now){
 if(req.method!=="GET")return json({ok:false,error:"Visite en lecture seule."},405,{Allow:"GET"});
 const signal=req.headers.get("Sec-Fetch-Site"),origin=req.headers.get("Origin");
 if(signal==="cross-site"||(origin&&origin!==new URL(req.url).origin))return failure("Origine refusée.",403);
 if(!env.DB||!/^[a-f0-9]{64}$/.test(env.MEGAWATT_AUTH_KEY??""))return failure("Poste sécurisé indisponible.",503);
 if(!await session(req,env.DB,now))return failure("Ouvre d’abord ta campagne dans le jeu.",401);
 // Deliberately bypass the normal campaign reader: no clockStep, writes,
 // lease refresh, audit entries, or server-side action handler on this route.
 const row=await dbp(env.DB,"SELECT game,rev FROM mw_player WHERE id=1").first();
 if(!row)return failure("Partie non initialisée.",409);
 let saved;
 try{saved=JSON.parse(row.game);}catch{return failure("Sauvegarde illisible.",422);}
 if(!saved||!Array.isArray(saved.plants)||!Number.isSafeInteger(saved.t))return failure("Sauvegarde incompatible.",422);
 if(!saved.hq)return failure("Choisis d’abord ton siège dans le jeu.",409);
 const s=GRID.enrich(saved),zones=GRID.zoneList(s);
 const inCoverage=a=>{
  const geo=zones[a.z]?.geo;
  return geo&&geo[0]>=5.025&&geo[0]<=5.955&&geo[1]>=43.075&&geo[1]<=43.935;
 };
 const candidates=s.plants.filter(a=>Number.isSafeInteger(a.id)&&a.id>0&&inCoverage(a));
 const display=candidates.filter(a=>AIX_WEB_MODELS.has(a.k)).sort((a,b)=>a.id-b.id);
 const p=GRID.preview(s);
 const group=new Map();
 const sites=display.slice(0,AIX_WEB_LIMIT).map(a=>{
  const z=zones[a.z], [lon,lat]=z.geo, index=group.get(a.z)??0;
  group.set(a.z,index+1);
  const storage=a.k==="battery"?p.batteries.find(b=>b.id===a.id):null;
  const status=a.readyAt>s.t?"build":a.inspection?.until>s.t?"inspection":a.repairUntil>s.t?"repair":
   !GRID.wired(a,s.t)||!s.linked.includes(a.z)||GRID.needsHighLine(s,a)?"unwired":a.on?"on":"off";
  return {id:a.id,kind:a.k,label:GRID.assetSpec(a).name,zone:z.name,lon,lat,slot:index,status,
   mw:a.k==="battery"?null:p.powers[a.id]??0,
   directEURh:Number.isFinite(p.assets[a.id]?.costHour)?p.assets[a.id].costHour:null,
   storedMWh:Number.isFinite(storage?.stored)?storage.stored:null,
   chargingMW:Number.isFinite(storage?.charging)?storage.charging:null,
   dischargingMW:Number.isFinite(storage?.discharging)?storage.discharging:null};
 });
 return json({ok:true,version:1,revision:row.rev,tick:s.t,clock:{day:p.w.day,hour:p.w.hourInt,minute:p.w.minute},
  sites,outside:s.plants.length-candidates.length,unsupported:candidates.length-display.length,
  more:Math.max(0,display.length-sites.length)});
}

export default {async fetch(req,env){
 try{
  const path=new URL(req.url).pathname, now=Date.now();
  if(req.method==="GET"&&path.startsWith("/assets/cast/")&&/\.(avif|webp)$/.test(path)){
   const key=path.slice(13,-5);
   if(Object.hasOwn(CAST_IMAGES,key))return response(Uint8Array.from(atob(CAST_IMAGES[key]),c=>c.charCodeAt(0)),"image/avif",200,{"Cache-Control":"private, max-age=86400"});
  }
  if(req.method==="GET"&&path.startsWith("/assets/ign/")){
   const key=path.slice(12,-5);
   if(path.endsWith(".webp")&&Object.hasOwn(IGN_IMAGES,key))return new Response(Uint8Array.from(atob(IGN_IMAGES[key]),c=>c.charCodeAt(0)),{headers:{"Content-Type":"image/webp","Cache-Control":"public, max-age=86400","X-Content-Type-Options":"nosniff"}});
  }
  if(req.method==="GET"&&path==="/"){
   const dest=req.headers.get("sec-fetch-dest");
   if(dest==="iframe"||dest==="frame"){
    // Only an inert invitation to open a top-level document may be framed.
    const headers={...BASE,"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com"};
    delete headers["X-Frame-Options"];
    return new Response(FRAME_ENTRY,{headers});
   }
   return response(HTML,"text/html; charset=utf-8");
  }
  if(req.method==="GET"&&path==="/assets/style.css")return response(CSS,"text/css; charset=utf-8");
  if(req.method==="GET"&&path.startsWith("/assets/installations/")&&path.endsWith(".webp")){
   const key=path.slice("/assets/installations/".length,-5);
   if(Object.hasOwn(INSTALLATION_IMAGES,key))return response(Uint8Array.from(atob(INSTALLATION_IMAGES[key]),c=>c.charCodeAt(0)),"image/webp",200,{"Cache-Control":"private, max-age=604800"});
  }
  if(req.method==="GET"&&path==="/assets/europe.webp")return response(Uint8Array.from(atob(EURO_RELIEF),c=>c.charCodeAt(0)),"image/webp",200,{"Cache-Control":"private, max-age=604800"});
  if(req.method==="GET"&&path==="/assets/relief.webp")return response(Uint8Array.from(atob(RELIEF),c=>c.charCodeAt(0)),"image/webp",200,{"Cache-Control":"private, max-age=604800"});
  if(req.method==="GET"&&path==="/assets/qrcode.js")return response(QRCODE,"text/javascript; charset=utf-8");
  if(req.method==="GET"&&path==="/assets/maplibre.js")return response(MAPLIBRE_JS,"text/javascript; charset=utf-8");
  if(req.method==="GET"&&path==="/assets/maplibre-worker.js")return response(MAPLIBRE_WORKER,"text/javascript; charset=utf-8");
  if(req.method==="GET"&&path==="/assets/maplibre.css")return response(MAPLIBRE_CSS,"text/css; charset=utf-8");
  if(req.method==="GET"&&path==="/assets/client.js")return response(CLIENT,"text/javascript; charset=utf-8");
  if(path==="/scenario/nucleaire"||path==="/assets/nuclear-trial.mjs"){
   const trialHeaders={"Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
   if(req.method!=="GET")return response("Méthode refusée.","text/plain; charset=utf-8",405,{...trialHeaders,Allow:"GET"});
   return path==="/scenario/nucleaire"
    ?response(NUCLEAR_TRIAL_HTML,"text/html; charset=utf-8",200,trialHeaders)
    :response(NUCLEAR_TRIAL_JS,"text/javascript; charset=utf-8",200,trialHeaders);
  }
  if(path==="/api/aix-parc")return await readAixPark(req,env,now);
  if(path==="/banc/secteur-aix"||path==="/assets/secteur-aix.mjs"||path==="/assets/secteur-aix-live.mjs"||path==="/assets/secteur-aix-ortho.webp"){
   const headers={"Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
   if(req.method!=="GET")return response("Méthode refusée.","text/plain; charset=utf-8",405,{...headers,Allow:"GET"});
   if(path==="/banc/secteur-aix"){
    if(new URL(req.url).searchParams.get("vue")==="campagne"){
     return response(AIX_HTML.replace('<html lang="fr">','<html lang="fr" data-aix-mode="campagne">')
      .replace('/assets/secteur-aix.mjs','/assets/secteur-aix-live.mjs'),"text/html; charset=utf-8",200,
      {"Content-Security-Policy":headers["Content-Security-Policy"].replace("connect-src 'none'","connect-src 'self'")});
    }
    return response(AIX_HTML,"text/html; charset=utf-8",200,headers);
   }
   if(path.endsWith("-live.mjs"))return response(AIX_LIVE_JS,"text/javascript; charset=utf-8",200,headers);
   if(path.endsWith(".webp"))return response(Uint8Array.from(atob(AIX_ORTHO),c=>c.charCodeAt(0)),"image/webp",200,{"Cache-Control":"private, max-age=3600"});
   return response(AIX_JS,"text/javascript; charset=utf-8",200,headers);
  }
  if(path==="/banc/relief"||path==="/assets/banc-relief.mjs"){
   const headers={"Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"};
   if(req.method!=="GET")return response("Méthode refusée.","text/plain; charset=utf-8",405,{...headers,Allow:"GET"});
   return path==="/banc/relief"?response(WEB_RELIEF_HTML,"text/html; charset=utf-8",200,headers):response(WEB_RELIEF_JS,"text/javascript; charset=utf-8",200,headers);
  }
  if(req.method==="GET"&&path==="/api/version")return json({version:BUILD_VERSION});
  if(!path.startsWith("/api/"))return failure("Page introuvable.",404);
  if(!env.DB||!/^[a-f0-9]{64}$/.test(env.MEGAWATT_AUTH_KEY??""))return failure("Poste sécurisé indisponible.",503);
  const db=env.DB;
  if(path==="/api/status"&&req.method==="GET"){
   const [has,valid]=await Promise.all([dbp(db,"SELECT id FROM mw_player WHERE id=1").first(),session(req,db,now)]);
   return json({ok:true,setup:!has,authenticated:!!valid});
  }
  if(req.method!=="POST"||req.headers.get("Origin")!==new URL(req.url).origin||!(/^application\/json(?:;|$)/i.test(req.headers.get("Content-Type")??"")))return failure("Requête refusée.",403);
  const input=await body(req);if(!input)return failure("Requête invalide.",400);
  if(path==="/api/setup"||path==="/api/login"){
   const current=await dbp(db,"SELECT pin_salt,pin_hash,totp_enc,last_totp FROM mw_player WHERE id=1").first();
   if(path==="/api/setup"&&current)return failure("Accès déjà configuré.",409);
   if(path==="/api/login"&&!current)return failure("Accès à configurer.",409);
   const pin=passwordText(input.pin), code=typeof input.code==="string"?input.code:"";
   if([...pin].length<8||!/^\d{6}$/.test(code))return failure("Vérifie le mot de passe et le code à 6 chiffres.",400);
   if(path==="/api/setup"&&!newPasswordOk(pin))return failure(passwordHint,400);
   if(!await budget(db,"auth",now,15*60*1000,7))return failure("Trop d’essais. Attends avant de réessayer.",429);
   if(path==="/api/setup"){
    const seed=typeof input.seed==="string"?input.seed:"";
    if(!/^[A-Z2-7]{32}$/.test(seed)||new Set(seed).size<12)return failure("Utilise la nouvelle clé affichée.",400);
    const step=await totpMatch(seed,code,now);if(step<0)return failure("Code d’authentificateur non reconnu.",401);
    const salt=hex(rnd(16)), [hash, encrypted]=await Promise.all([pinHash(env,pin,salt),crypt(env,seed)]);
    const made=await dbp(db,"INSERT INTO mw_player(id,pin_salt,pin_hash,totp_enc,last_totp,game,clock_at) VALUES(1,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING id",salt,hash,encrypted,step,JSON.stringify(GRID.campaign()),now).first();
    if(!made)return failure("Accès déjà configuré.",409);
    await audit(db,"setup",now);return await openSession(db,now,encrypted,hash);
   }
   const hash=await pinHash(env,pin,current.pin_salt);
   if(!eq(hash,current.pin_hash)){await audit(db,"reject",now);return failure("Codes incorrects ou expirés.",401);}
   const seed=await crypt(env,current.totp_enc,true);
   const step=await totpMatch(seed,code,now);
   const ok=step>=0&&await dbp(db,"UPDATE mw_player SET last_totp=? WHERE id=1 AND last_totp<? AND totp_enc=? AND pin_hash=? RETURNING id",step,step,current.totp_enc,current.pin_hash).first();
   if(!ok){await audit(db,"reject",now);return failure("Codes incorrects, expirés ou déjà utilisés.",401);}
   await audit(db,"login",now);return await openSession(db,now,current.totp_enc,current.pin_hash);
  }
  const sig=await session(req,db,now);
  if(!sig)return failure("Session expirée. Reconnecte-toi.",401);
  if(path==="/api/admin/export"){
   // Only the owner-private production origin and an existing authenticated game session.
   if(new URL(req.url).origin!=="https://mistral-grid.vdesaboulin.chatgpt.site")return failure("Export indisponible.",404);
   const row=await dbp(db,"SELECT game,rev,speed FROM mw_player WHERE id=1").first();
   if(!row||typeof row.game!=="string")return failure("Aucune sauvegarde enregistrée.",404);
   let game;
   try{game=JSON.parse(row.game);}catch{return failure("Sauvegarde illisible.",422);}
   if(!game||!Number.isSafeInteger(game.t)||!Number.isFinite(game.cash)||!Array.isArray(game.plants)||!game.mining)return failure("Sauvegarde incompatible.",422);
   return json({format:"volt-campaign-copy/v2",encoding:"utf-8",revision:row.rev,version:BUILD_VERSION,savedSpeed:row.speed,
    bytes:enc.encode(row.game).byteLength,sha256:await digest(row.game),gameJson:row.game},200,
    {"Content-Disposition":'attachment; filename="Volt-Dominion-copie-sauvegarde.json"'});
  }
  if(path==="/api/campaign/archive"){
   if(!Number.isSafeInteger(input.id)||input.id<1)return failure("Archive invalide.",400);
   const row=await dbp(db,"SELECT game,rev FROM mw_player WHERE id=1").first();
   const archive=row&&JSON.parse(row.game).rescueArchives?.find(x=>x.id===input.id);
   if(!archive)return failure("Campagne archivée introuvable.",404);
   const gameJson=JSON.stringify(archive.game);
   return json({format:"volt-campaign-copy/v2",encoding:"utf-8",revision:row.rev,version:BUILD_VERSION,savedSpeed:0,
    bytes:enc.encode(gameJson).byteLength,sha256:await digest(gameJson),gameJson},200,
    {"Content-Disposition":'attachment; filename="Volt-Dominion-ancienne-campagne.json"'});
  }
  if(path==="/api/market-observation")return readMarketObservation(db,input,now);
  if(path==="/api/observation")return readObservation(db,input,now);
  if(path==="/api/debt/status"){
   if(!marketOrderRef(input.id))return failure("Référence de dette invalide.",400);
   const row=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
   if(!row)return failure("Partie non initialisée.",409);
   const state=JSON.parse(row.game);
   if(input.scope!==undefined&&input.scope!==marketScope(state))return failure("La campagne a changé. Aucune opération de dette n’a été rejouée.",409);
   return json({ok:true,debtReceipt:debtPublicReceipt(GRID.debtReceipt(state,input.id))});
  }
  if(path==="/api/ppa/status"){
   if(!marketOrderRef(input.id))return failure("Référence PPA invalide.",400);
   const row=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
   if(!row)return failure("Partie non initialisée.",409);
   const state=JSON.parse(row.game);
   if(input.scope!==undefined&&input.scope!==marketScope(state))return failure("La campagne a changé. Aucun ordre PPA n’a été rejoué.",409);
   return json({ok:true,ppaReceipt:ppaPublicReceipt(GRID.ppaReceipt(state,input.id))});
  }
  if(path==="/api/market-order/status"){
   if(!marketOrderRef(input.id))return failure("Référence de marché invalide.",400);
   const row=await dbp(db,"SELECT game FROM mw_player WHERE id=1").first();
   if(!row)return failure("Partie non initialisée.",409);
   const state=JSON.parse(row.game);
   if(input.scope!==undefined&&input.scope!==marketScope(state))return failure("La campagne a changé. Aucun ordre n’a été rejoué.",409);
   const prior=marketOrderBook(state)[input.id];
   return json({ok:true,marketReceipt:prior?marketOrderPublic(input.id,prior):null});
  }
  if(path==="/api/gpu/status")return gpuReadOrder(db,input.id);
  if(path==="/api/hardware/status")return readPricedOrder(db,input.id);
  if(path==="/api/line/status")return readPricedOrder(db,input.id,true);
  if(path==="/api/supply/status")return readPricedOrder(db,input.id,"supply");
  if(path==="/api/hedge/status")return readPricedOrder(db,input.id,"hedge");
  if(path==="/api/gas-market/status")return readPricedOrder(db,input.id,"gas-market");
  if(path==="/api/play")return play(db,input,now);
  if(path==="/api/logout"){
   await dbp(db,"DELETE FROM mw_session WHERE sig=?",sig).run();
   await audit(db,"logout",now);return json({ok:true},200,{"Set-Cookie":cookie("",0)});
  }
  if(path==="/api/rotate"){
   const {code,newCode,seed}=input;const pin=passwordText(input.pin);
   if([...pin].length<8||typeof code!=="string"||!/^\d{6}$/.test(code)||typeof newCode!=="string"||!/^\d{6}$/.test(newCode)||typeof seed!=="string"||!/^[A-Z2-7]{32}$/.test(seed)||new Set(seed).size<12)return failure("Vérifie les champs.",400);
   if(!await budget(db,"auth",now,15*60*1000,7))return failure("Trop d’essais. Attends avant de réessayer.",429);
   const current=await dbp(db,"SELECT pin_salt,pin_hash,totp_enc FROM mw_player WHERE id=1").first();
   const hashed=await pinHash(env,pin,current.pin_salt);
   if(!eq(hashed,current.pin_hash))return failure("Mot de passe ou code actuel incorrect.",401);
   const oldSeed=await crypt(env,current.totp_enc,true);
   if(eq(oldSeed,seed))return failure("Génère une nouvelle clé.",400);
   const [oldStep,newStep]=await Promise.all([totpMatch(oldSeed,code,now),totpMatch(seed,newCode,now)]);
   if(oldStep<0||newStep<0)return failure("L’un des deux codes est incorrect ou expiré.",401);
   const encrypted=await crypt(env,seed);
   const done=await dbp(db,"UPDATE mw_player SET totp_enc=?,last_totp=? WHERE id=1 AND totp_enc=? AND last_totp<? AND pin_hash=? RETURNING id",encrypted,newStep,current.totp_enc,oldStep,current.pin_hash).first();
   if(!done)return failure("Attends le prochain code actuel ou reconnecte-toi après un renouvellement.",401);
   await dbp(db,"DELETE FROM mw_session").run();
   await audit(db,"rotation",now);
   return await openSession(db,now,encrypted,current.pin_hash);
  }
  if(path==="/api/password"){
   const currentPass=passwordText(input.pin), nextPass=passwordText(input.nextPass), code=input.code;
   if([...currentPass].length<8||typeof code!=="string"||!/^\d{6}$/.test(code))return failure("Vérifie le mot de passe actuel et le code.",400);
   if(!newPasswordOk(nextPass))return failure(passwordHint,400);
   if(eq(currentPass,nextPass))return failure("Choisis un mot de passe différent.",400);
   if(!await budget(db,"auth",now,15*60*1000,7))return failure("Trop d’essais. Attends avant de réessayer.",429);
   const current=await dbp(db,"SELECT pin_salt,pin_hash,totp_enc FROM mw_player WHERE id=1").first();
   const oldHash=await pinHash(env,currentPass,current.pin_salt);
   if(!eq(oldHash,current.pin_hash))return failure("Mot de passe ou code incorrect.",401);
   const step=await totpMatch(await crypt(env,current.totp_enc,true),code,now);
   if(step<0)return failure("Code incorrect ou expiré.",401);
   const salt=hex(rnd(16)), hash=await pinHash(env,nextPass,salt);
   const result=await dbp(db,"UPDATE mw_player SET pin_salt=?,pin_hash=?,last_totp=? WHERE id=1 AND last_totp<? AND totp_enc=? AND pin_hash=? RETURNING id",salt,hash,step,step,current.totp_enc,current.pin_hash).first();
   if(!result)return failure("Attends un nouveau code puis réessaie.",401);
   await dbp(db,"DELETE FROM mw_session").run();
   await audit(db,"password",now);
   return await openSession(db,now,current.totp_enc,hash);
  }
  if(path==="/api/reset"){
   const mode=input.mode==="souple"?"souple":"normal";
   if(input.confirm!=="EFFACER"||typeof input.code!=="string"||!/^\d{6}$/.test(input.code))return failure("Confirmation et nouveau code obligatoires.",400);
   if(!await budget(db,"auth",now,15*60*1000,7))return failure("Trop d’essais. Attends avant de réessayer.",429);
   const row=await dbp(db,"SELECT totp_enc FROM mw_player WHERE id=1").first();
   const step=await totpMatch(await crypt(env,row.totp_enc,true),input.code,now);
   if(step<0)return failure("Code incorrect ou expiré.",401);
   const s=GRID.campaign(mode,"rivals");s.marketOrderEpoch=crypto.randomUUID();eventLog(s,"Nouvelle exploitation créée après une remise à zéro.");
   const ok=await dbp(db,"UPDATE mw_player SET last_totp=?,game=?,speed=0,clock_at=?,lease_until=0,rev=rev+1 WHERE id=1 AND last_totp<? AND totp_enc=? RETURNING id",step,JSON.stringify(s),now,step,row.totp_enc).first();
   if(!ok)return failure("Code déjà utilisé. Attends le suivant.",401);
   await audit(db,"reset",now);return json({ok:true});
  }
  return failure("Page introuvable.",404);
 }catch{return failure("Poste temporairement indisponible.",503);}
}};
