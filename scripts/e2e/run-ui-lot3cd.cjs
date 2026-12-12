const {chromium}=require(process.env.VOLT_PLAYWRIGHT_MODULE??"playwright");
const {spawn}=require("node:child_process"),a=require("node:assert/strict"),path=require("node:path");
(async()=>{
 const child=spawn(process.execPath,[path.join(__dirname,"ui-lot3cd-preview.mjs")],{env:{...process.env,PORT:"0"},stdio:["ignore","pipe","inherit"]});
 let browser;
 try{
  const port=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error("Banc indisponible")),90000);
   child.once("exit",c=>{clearTimeout(timer);reject(Error("Banc arrêté "+c));});
   child.stdout.on("data",b=>{const m=b.toString().match(/FIXTURE_PORT=(\d+)/);if(m){clearTimeout(timer);resolve(m[1]);}});
  });
  console.error("Fixture prête");
  browser=await chromium.launch({headless:true,executablePath:process.env.VOLT_CHROMIUM||undefined,args:["--no-sandbox","--disable-dev-shm-usage","--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"]});
  const modes=process.env.VOLT_QA_MODE?.split(",")??["vector","fallback",...(process.env.VOLT_ATLAS_SCREENSHOT?["capture"]:[])];
  for(const mode of modes){
   const context=await browser.newContext({viewport:{width:1440,height:1000}});
   if(mode==="fallback")await context.addInitScript(()=>{
    const raw=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){return /^webgl/.test(kind)?null:raw.call(this,kind,...rest);};
   });
   const page=await context.newPage();
   page.on("pageerror",e=>console.error("PAGE",e.message));page.on("console",m=>{if(m.type()==="error")console.error("CONSOLE",m.text());});
   console.error("Chromium : "+mode);
   await page.goto("http://127.0.0.1:"+port+"/?recette="+mode+"#poste-map/local");
   console.error("Document chargé : "+mode);
   try{await page.waitForFunction(()=>document.querySelector("#lot3cd-qa")?.dataset.result,undefined,{timeout:210000,polling:80});}
   catch(e){console.error(await page.evaluate(()=>document.querySelector("#lot3cd-qa")?.textContent));throw e;}
   const result=await page.locator("#lot3cd-qa").evaluate(el=>({result:el.dataset.result,log:el.textContent}));
   console.log(result.log.trimEnd());a.equal(result.result,"pass",mode);
   if(mode==="capture"){
    if(process.env.VOLT_ATLAS_SCREENSHOT){
     await page.evaluate(()=>document.querySelector(".vd-atlas-vector-deck").scrollIntoView({block:"center",behavior:"instant"}));
     await page.screenshot({path:process.env.VOLT_ATLAS_SCREENSHOT,animations:"disabled",timeout:90000});
    }
    if(process.env.VOLT_CHIA_SCREENSHOT){
     await page.goto("http://127.0.0.1:"+port+"/#poste-mining/chia");
     await page.waitForSelector("#vd-tick-charts canvas");
     await page.evaluate(()=>document.querySelector("#vd-tick-charts").scrollIntoView({block:"center",behavior:"instant"}));
     await page.screenshot({path:process.env.VOLT_CHIA_SCREENSHOT,animations:"disabled",timeout:90000});
    }
   }
   await context.close();
  }
 }finally{await browser?.close();child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
