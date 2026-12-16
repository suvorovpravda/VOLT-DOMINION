// Aperçu local du client Volt Dominion : Worker bundlé + D1 en mémoire.
// Usage : node preview-server.mjs [port]  →  http://localhost:8787
// Outil de développement jetable : ne touche ni la production ni la sauvegarde réelle.
// Reproduit le shim D1 des harnais e2e (ui-lot3-preview.mjs) mais l'expose en HTTP
// pour qu'un navigateur puisse charger le vrai client.
import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {createHmac} from "node:crypto";

const here = new URL("../../", import.meta.url);            // VD-CI-PROPRE/
const port = Number(process.argv[2] || 8787);
const origin = `http://localhost:${port}`;

// 1. Worker bundlé (export par défaut = fetch handler).
const worker = (await import(new URL("dist/server/index.js", here).href)).default;

// 2. D1 en mémoire, schéma J1.
const db = new DatabaseSync(":memory:");
db.exec(readFileSync(new URL("drizzle/0000_player.sql", here), "utf8"));
const DB = {
 prepare(sql){return {bind(...args){const s=db.prepare(sql);return {
  first:async()=>s.get(...args)??null,
  run:async()=>s.run(...args),
  all:async()=>({results:s.all(...args)})
 }}}},
 async batch(q){db.exec("BEGIN");try{const r=[];for(const x of q)r.push(await x.run());db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}}
};
const env={DB,MEGAWATT_AUTH_KEY:"1234567890abcdef".repeat(4)};

// 3. Amorçage d'un joueur (réplique exacte du harnais e2e) puis session + partie.
const seed="GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
const digest=createHmac("sha1","12345678901234567890").update(counter).digest();
const code=String((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).padStart(6,"0");
const invoke=async(route,body,cookie)=>worker.fetch(new Request(origin+route,{
 method:"POST",headers:{Origin:origin,"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},
 body:JSON.stringify(body)}),env);
const setup=await invoke("/api/setup",{pin:"PreviewPin!42Plan",code,seed});
if(setup.status!==200)throw new Error("setup refusé : "+setup.status);
let cookie=setup.headers.get("set-cookie").split(";")[0];
console.log("session :",cookie);
const play=await invoke("/api/play",{op:"hq",view:"overview",hub:"aix",level:"easy",business:"producer",guide:false},cookie);
console.log("partie hq :",play.status);

// 4. Pont HTTP Node ↔ Worker. La session d'amorçage est injectée sur toute
//    requête sans cookie : le navigateur est donc déjà connecté.
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,origin);
  const headers=new Headers();
  for(const [k,v] of Object.entries(req.headers)){if(v==null)continue;headers.set(k,Array.isArray(v)?v.join(", "):v);}
  if(!headers.get("cookie"))headers.set("cookie",cookie);
  let body;
  if(!["GET","HEAD"].includes(req.method)){const chunks=[];for await(const c of req)chunks.push(c);body=Buffer.concat(chunks);}
  const request=new Request(url,{method:req.method,headers,...(body?{body,duplex:"half"}:{})});
  const response=await worker.fetch(request,env);
  const out={};response.headers.forEach((v,k)=>{out[k]=v;});
  res.writeHead(response.status,out);
  res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){
  console.error(e);
  res.writeHead(500,{"Content-Type":"text/plain; charset=utf-8"});
  res.end("Aperçu en erreur : "+e.message);
 }
});
server.listen(port,()=>console.log("Aperçu Volt Dominion :",origin));