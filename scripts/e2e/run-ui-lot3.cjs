const {chromium}=require(process.env.VOLT_PLAYWRIGHT_MODULE??'playwright');
const {spawn}=require('node:child_process'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const child=spawn(process.execPath,[path.join(__dirname,'ui-lot3-preview.mjs')],{env:{...process.env,PORT:"0"},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  const port=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("Banc indisponible")),15000);
   child.once('exit',code=>{clearTimeout(timer);reject(Error("Banc arrêté "+code));});
   child.stdout.on('data',b=>{const m=b.toString().match(/FIXTURE_PORT=(\d+)/);if(m){clearTimeout(timer);resolve(m[1]);}});
  });
  browser=await chromium.launch({headless:true,executablePath:process.env.VOLT_CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',e=>console.error('PAGE',e.message));
  page.on('console',e=>{if(['error','warning'].includes(e.type()))console.error('CONSOLE',e.text());});
  if(process.env.VOLT_DOM_BENCH){
   await page.goto('http://127.0.0.1:'+port+'/#poste-ops');
   await page.waitForFunction(()=>typeof snapshot!=="undefined"&&snapshot?.view==="ops"&&document.querySelector("#viewpanel")?.children.length);
   const stats=await page.evaluate(async()=>{
    const wait=()=>new Promise(r=>setTimeout(r,12)),run=[];
    await fetch("/__qa/scenario?case=surplus-charge",{method:"POST"});
    for(let i=0;i<24;i++)await fetch("/__qa/step",{method:"POST"});
    for(const v of ["ops","connections","mining"]){
     pcGo(v);await read(true);for(let i=0;i<500&&(snapshot?.view!==v||snapshot.game.t!==72);i++)await wait();
     if(snapshot?.view!==v||snapshot.game.t!==72)throw Error("Vue indisponible : "+v);
     const times=[];
     for(let i=0;i<60;i++){const a=performance.now();paintView(snapshot);if(i>=10)times.push(performance.now()-a);if(i%5===0)await wait();}
     times.sort((a,b)=>a-b);
     run.push({view:v,count:times.length,p50:times[24],p95:times[47],max:times.at(-1),tick:snapshot.game.t});
    }
    return run;
   });
   console.log(JSON.stringify({build:await page.locator('meta[name=volt-version]').getAttribute('content'),stats}));
   return;
  }
  await page.goto('http://127.0.0.1:'+port+'/?recette#poste-ops');
  await page.waitForFunction(()=>document.querySelector('#lot3-qa')?.dataset.result,{timeout:120000});
  const result=await page.locator('#lot3-qa').evaluate(el=>({text:el.textContent,result:el.dataset.result}));
  console.log(result.text.trimEnd());
  if(process.env.VOLT_SCADA_SCREENSHOT){
   await page.goto('http://127.0.0.1:'+port+'/#poste-ops');
   await page.waitForSelector('#vd-scada-sector');
   await page.evaluate(async()=>{await fetch('/__qa/scenario?case=surplus-charge',{method:'POST'});await read(true);});
   await page.waitForSelector('[data-scada-tick="48"] [data-scada-zone="1"]');
   await page.locator('#vd-scada-sector').screenshot({path:process.env.VOLT_SCADA_SCREENSHOT});
  }
  assert.equal(result.result,"pass");
 }finally{await browser?.close();child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
