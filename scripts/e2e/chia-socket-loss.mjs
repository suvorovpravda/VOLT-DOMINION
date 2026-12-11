import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {createInterface} from "node:readline";
const child=spawn(process.execPath,[new URL("./chia-fixture.mjs",import.meta.url).pathname],{
 env:{...process.env,PORT:"0",QA_DROP_CHIA_RESPONSE:"1"},stdio:["ignore","pipe","inherit"]
});
try{
 const readline=createInterface({input:child.stdout});
 const line=await readline[Symbol.asyncIterator]().next();
 const port=Number(line.value?.match(/^FIXTURE_PORT=(\d+)$/)?.[1]);
 assert.ok(port,"La fixture doit écouter sur localhost.");
 const base=`http://127.0.0.1:${port}`;
 const request=(path,body)=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 const read=async(view)=>(await request("/api/play",{op:"read",view})).json();
 const initial=await read("mining");
 const purchase={type:"chiaOrder",k:"one"};
 const q=(await (await request("/api/play",{op:"hardwareIssue",view:"mining",purchase})).json()).order;
 assert.equal(q.status,"issued");
 const confirm={op:"hardwareConfirm",view:"mining",id:q.id};
 await assert.rejects(request("/api/play",confirm),e=>e.cause?.code==="UND_ERR_SOCKET");
 const status=async()=>(await (await request("/api/hardware/status",{id:q.id})).json()).order;
 const receipt=await status();
 assert.equal(receipt.id,q.id);
 assert.equal(receipt.status,"completed");
 const market=await read("market");
 assert.ok(Math.abs((initial.game.cash-market.game.cash)*1000-118.8)<1e-6);
 const retry=(await (await request("/api/play",confirm)).json()).order;
 assert.deepEqual(retry,receipt);
 const repeated=await read("market");
 assert.equal(repeated.game.cash,market.game.cash);
 const movements=repeated.ui.bankStatement.rows.filter(r=>r.label.includes("Matériel de farming Chia"));
 assert.equal(movements.length,1);
 assert.ok(Math.abs(movements[0].amount*1000+118.8)<1e-6);
 console.log("PASS HTTP réel : socket coupée après commit, même reçu après reconnexion et un seul débit de 118,80 €.");
}finally{child.kill();}
