const {chromium}=require(process.env.VOLT_PLAYWRIGHT_MODULE??'playwright');
const {spawn}=require('node:child_process'),assert=require('node:assert/strict'),path=require('node:path');
const targets=[["market","statement"],["connections",null],["map","local"],["mining","fleet"]];
const baseline=process.env.VOLT_LOT3_BASELINE, candidate=process.env.VOLT_QA_CHECKOUT??path.join(__dirname,"../..");
const shell=process.env.VOLT_BENCH_SHELL??"os";
assert.ok(["os","legacy"].includes(shell),"Shell attendu : os ou legacy");
const repeats=Number(process.env.VOLT_BENCH_REPEATS??3);
assert.ok(Number.isSafeInteger(repeats)&&repeats>0&&repeats<=10,"Répétitions : 1 à 10");
const median=a=>{const s=a.slice().sort((x,y)=>x-y),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2;};
async function measure(browser,repo){
 const child=spawn(process.execPath,[path.join(__dirname,"ui-lot3-preview.mjs")],{env:{...process.env,PORT:"0",VOLT_QA_CHECKOUT:repo},stdio:["ignore","pipe","inherit"]});
 let page;
 try{
  const port=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("Banc indisponible")),20000);
   child.once("error",error=>{clearTimeout(timer);reject(error);});
   child.once("exit",code=>{clearTimeout(timer);reject(Error("Banc arrêté "+code));});
   let text="";
   child.stdout.on("data",b=>{text+=b;const m=text.match(/FIXTURE_PORT=(\d+)/);if(m){clearTimeout(timer);resolve(m[1]);}});
  });
  page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1,reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(shell=>localStorage.setItem("volt-ui-shell-v1",shell),shell);
  await page.goto("http://127.0.0.1:"+port+"/#poste-ops");
  await page.waitForFunction(()=>typeof snapshot!=="undefined"&&snapshot?.view==="ops"&&document.querySelector("#viewpanel")?.children.length);
  const out=await page.evaluate(async ({targets,shell})=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms)),run=[];
   const qa=async name=>{const r=await fetch("/__qa/"+name,{method:"POST"});if(!r.ok)throw Error(name+" "+r.status);return r.json();};
   if((document.documentElement.dataset.uiShell==="os")!==(shell==="os"))throw Error("Mode du shell inattendu");
   if(shell==="legacy"&&(!document.querySelector('#nav [data-a="workspace-pole"]')||!document.querySelector('#vd-work-toolbar [data-a="command-menu"]')))throw Error("Navigation de repli absente");
   if(shell==="os"&&!document.querySelector("#viewpanel")?.dataset.uiApp)throw Error("Application du shell absente");
   await qa("scenario?case=surplus-charge");
   for(let i=0;i<24;i++)await qa("step");
   for(const [view,part] of targets){
    part?pcGoPart(view,part):pcGo(view);
    await read(true);
    const ready=()=>snapshot?.view===view&&snapshot.game.t===72&&(!part||pcPart(view)===part)&&document.querySelector("#viewpanel")?.children.length;
    for(let i=0;i<500&&!ready();i++)await wait(12);
    if(!ready())throw Error("Vue indisponible au tick 72 : "+view+"/"+part);
    const frozen=snapshot,times=[];
    for(let i=0;i<60;i++){
     const a=performance.now();paintView(frozen,true);
     if(i>=10)times.push(performance.now()-a);
     if(i%5===0)await wait(12);
    }
    const ordered=times.slice().sort((a,b)=>a-b),quantile=p=>ordered[Math.ceil(p*ordered.length)-1];
    run.push({view,part,route:location.hash,tick:frozen.game.t,count:times.length,p50:quantile(.50),p95:quantile(.95),max:ordered.at(-1),samplesMs:times});
   }
   const status=await fetch("/__qa/status");if(!status.ok)throw Error("Statut indisponible");
   return {build:document.querySelector('meta[name="volt-version"]').content,stats:run,mutations:(await status.json()).mutations};
  },{targets,shell});
  assert.deepEqual(errors,[],"Nouvelle erreur navigateur : "+repo);
  assert.equal(out.mutations,0,"Le benchmark ne doit pas écrire dans la partie");
  return out;
 }finally{await page?.close();child.kill();}
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.VOLT_CHROMIUM||undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
 const result={baseline:[],candidate:[]};
 try{
  for(let i=0;i<repeats;i++){
   const passes=baseline?(i%2?[["candidate",candidate],["baseline",baseline]]:[["baseline",baseline],["candidate",candidate]]):[["candidate",candidate]];
   for(const [name,repo] of passes){const out=await measure(browser,repo);result[name].push(out);console.log(JSON.stringify({type:"run",name,repo,shell,iteration:i+1,...out}));}
  }
  const values=r=>r.length?Object.fromEntries(targets.map(([v])=>[v,median(r.map(x=>x.stats.find(s=>s.view===v).p95))])):null;
  console.log(JSON.stringify({type:"summary",shell,unit:"ms",definition:"Médiane des p95 JS synchrones ; 50 peintures mesurées par vue ; hors réseau, pixels GPU et latence Internet.",baseline:values(result.baseline),candidate:values(result.candidate)}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
