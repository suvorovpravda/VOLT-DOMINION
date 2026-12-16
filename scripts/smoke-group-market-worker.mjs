import a from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHmac} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';
import worker from '../dist/server/index.js';
const source=readFileSync(new URL('../dist/server/index.js',import.meta.url),'utf8');
const G=vm.runInNewContext(source.slice(0,source.indexOf('const HTML='))+'\nGRID',{structuredClone});
const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0000_player.sql',import.meta.url),'utf8'));
const DB={prepare(sql){return{bind(...args){const q=db.prepare(sql);return{first:async()=>q.get(...args)??null,run:async()=>q.run(...args),all:async()=>({results:q.all(...args)})};}};},async batch(q){db.exec('BEGIN');try{const z=[];for(const x of q)z.push(await x.run());db.exec('COMMIT');return z;}catch(e){db.exec('ROLLBACK');throw e;}}};
const origin='https://euro-finance.test.invalid',env={DB,MEGAWATT_AUTH_KEY:'1234567890abcdef'.repeat(4)},now=1797400000000;Date.now=()=>now;
let cookie;const request=(path,body)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)}),env);
const time=Buffer.alloc(8);time.writeBigUInt64BE(BigInt(Math.floor(now/30000)));
const h=createHmac('sha1','12345678901234567890').update(time).digest();
const code=String((h.readUInt32BE(h.at(-1)&15)&0x7fffffff)%1000000).padStart(6,'0');
const setup=await request('/api/setup',{pin:'Finance!Test-2026',code,seed:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'});
a.equal(setup.status,200);cookie=setup.headers.get('set-cookie').split(';')[0];

const id=G.rivalDefs.findIndex(x=>x.ticker==="NDH");
const s=G.configure(G.campaign(),'aix','medium');
Object.assign(s,{rule:'rivals',rep:90,linked:[0,1],hqPlace:{key:'freehold',stage:'active'},cash:40000,t:21000});
s.rivals[id].acquired=true;
s.subsidiaries=[{i:id,kind:"euroControl",at:20000,name:s.rivals[id].name,country:"Danemark",share:51,capacity:30,worthAtClose:48000,structure:{name:"Holding de test",form:"holding",tax:17,admin:57,payout:100}}];
const minority=G.rivalDefs.findIndex(x=>x.ticker==="VTZ");
const merged=G.rivalDefs.findIndex(x=>x.ticker==="RVS");
a.ok(minority>=0&&merged>=0);
s.stakes[minority]=15;
s.rivals[merged].acquired=true;
s.subsidiaries.push({i:merged,kind:"fusion",at:20000,name:s.rivals[merged].name});
s.subsidiaries[0].accounts={days:3,retained:200,last:{at:20500,paid:728.6}};
s.nordhavnAccord={id,start:20000,end:45920,settled:0,lastTick:20999,total:0,renewals:[]};
s.nordhavnNuclearProject=9;
s.termLoans=[{id:9,lender:"nordhavn-project",amount:1500,balance:1500,term:180,rate:.05,payment:12,due:45920,paid:0}];
db.prepare('UPDATE mw_player SET game=?,rev=12,speed=0 WHERE id=1').run(JSON.stringify(s));
const state=()=>db.prepare('SELECT game,rev,speed FROM mw_player WHERE id=1').get();
const play=async(body)=>{const res=await request('/api/play',{view:"rivals",...body});return {status:res.status,data:await res.json()};};
const before=state();
const read=await play({op:"read"});
a.equal(read.status,200);a.equal(read.data.ui.groupMarket.filiales[0].fundShare,51);
a.deepEqual(state(),before);
const order={op:"action",action:{type:"block",id,requestRef:"09123456-2345-4567-8899-abcdef012345"}};
const pair=await Promise.all([play(order),play(order)]);
const after=state(),save=JSON.parse(after.game);
a.equal(save.stakes[id],5);a.equal(after.rev,before.rev+1);
const latest=await play({op:"read"});
a.equal(latest.data.ui.groupMarket.filiales[0].share,56);
a.equal(latest.data.ui.groupMarket.filiales[0].float,44);
for(const key of ["nordhavnAccord","nordhavnNuclearProject","termLoans"])a.deepEqual(save[key],JSON.parse(before.game)[key]);
await play(order);a.deepEqual(state(),after);
a.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
console.log("PASS Worker : ouverture sans écriture, ordre concurrent et rejeu sans double débit, accord et prêt Nordhavn inchangés.");
if (process.env.VD_PLAYWRIGHT) {
 const {chromium}=await import(process.env.VD_PLAYWRIGHT);
 const errors=[],orders=[];
 let browser;
 try {
  browser=await chromium.launch({headless:true,...(process.env.VD_CHROMIUM?{executablePath:process.env.VD_CHROMIUM}:{}),args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
  const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:"block"});
  await context.route("**/*",async route=>{
   const req=route.request(), url=new URL(req.url());
   if(url.origin!==origin){await route.abort();return;}
   const headers=new Headers(req.headers());headers.set("Cookie",cookie);
   const body=req.method()==="POST"?req.postData():undefined;
   if(body!=null){
    headers.set("Origin",origin);
    if(url.pathname==="/api/play"&&JSON.parse(body).op==="action")orders.push(body);
   }
   const response=await worker.fetch(new Request(url,{method:req.method(),headers,...(body!=null?{body}:{})}),env);
   await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
  });
  const page=await context.newPage();
  page.on("pageerror",err=>errors.push(String(err)));
  await page.goto(origin+"/#poste-rivals");
  const panel=page.getByRole("region",{name:"Marché du groupe",exact:true});
  await panel.waitFor({timeout:15000});
  const minor=panel.getByRole("row").filter({has:page.getByRole("button",{name:"VTZ",exact:true})});
  a.match(await minor.innerText(),/Participation minoritaire/);
  a.match(await minor.innerText(),/15[\s\u00a0]*%/);
  a.match(await minor.innerText(),/Aucun dividende minoritaire/);
  const integrated=panel.getByRole("row").filter({has:page.getByRole("button",{name:"RVS",exact:true})});
  a.match(await integrated.innerText(),/Résultat intégré au groupe · pas de dividende séparé/);
  const nordhavn=panel.getByRole("row").filter({has:page.getByRole("button",{name:"NDH",exact:true})});
  a.match(await nordhavn.innerText(),/Dernier versement : 728,6[\s\u00a0]*k€/);
  a.match(await panel.innerText(),/Le dernier versement n’est pas un cumul/);
  await panel.getByRole("button",{name:"NDH",exact:true}).click();
  await page.getByRole("button",{name:"Céder un bloc",exact:true}).waitFor({state:"visible"});
  a.match(await panel.innerText(),/56[\s\u00a0]*%/);
  a.match(await panel.innerText(),/44[\s\u00a0]*%/);
  await panel.getByRole("button",{name:"Ouvrir le relevé bancaire",exact:true}).click();
  await page.getByRole("heading",{name:"Relevé du compte",exact:true}).first().waitFor({timeout:10000});
  a.deepEqual(errors,[]);
  a.deepEqual(orders,[]);
  a.deepEqual(state(),after);
  console.log("PASS Chromium : Marché du groupe visible, Nordhavn sélectionnable, cession disponible, aucun mouvement au parcours de lecture.");
 } finally {
  await browser?.close();

 }
}
