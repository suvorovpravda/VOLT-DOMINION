const { strict: assert }=require("node:assert");
const fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const client=read("web/client.js"), tpl=read("web/index.html");
const source=client.slice(client.indexOf("function voltNotificationsPlace"),client.indexOf("let voltUpdatePending"));
const dialogSource=client.slice(client.indexOf("let voltDialogSession"),client.indexOf("function openRotate"));
const close=client.slice(client.indexOf('$("modal").addEventListener("close"'),client.indexOf("function openPassword"));
const notifications=tpl.match(/<div id="volt-notifications"[\s\S]*?<dialog id="modal"><\/dialog>/)[0];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/tmp/chromium",headless:true,args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu"]});
 try{
  for(const size of [{width:1440,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport:size});
   const closeDriver='let rotateSeed=null, hubScreen="game", tab="market", pcDirectory=null;function pcPart(){return "statement";}';
   await page.setContent('<style>'+read("web/style.css")+
    ' #proof-dock{position:fixed;bottom:8px;left:25%;width:50%;height:64px;background:#234}'+
    ' #os-window-bar{position:fixed;left:32px;top:56px;width:72px;height:25px}'+
    '</style><button id="os-window-bar" aria-label="Commandes de fenêtre">···</button><div id="proof-dock">Dock</div>'+notifications+
    '<script>const $=id=>document.getElementById(id);'+source+closeDriver+dialogSource+close+'</script>');
   await page.locator("#os-window-bar").focus();
   await page.evaluate(()=>toast("Alerte de campagne · production insuffisante"));
   assert.equal(await page.evaluate(()=>document.activeElement.id),"os-window-bar","Une alerte ne prend pas le focus.");
   await page.evaluate(()=>{
    modal('<h2>Reçu d’ordre</h2><p>Référence de test · 10 000 €</p><button type="button" onclick="document.getElementById(\'modal\').close()">Fermer le reçu</button>');
    toast("Ordre enregistré · 10 000 €");
   });
   const status=page.locator("#toast [role=status]");
   assert.deepEqual(await status.allTextContents(),["Ordre enregistré · 10 000 €","Alerte de campagne · production insuffisante"]);
   const proof=await page.evaluate(()=>{
    const host=$("volt-notifications"),dock=$("proof-dock").getBoundingClientRect(),title=$("os-window-bar").getBoundingClientRect();
    const r=host.getBoundingClientRect(), style=getComputedStyle(host);
    const intersects=(l,q)=>l.left<q.right&&l.right>q.left&&l.top<q.bottom&&l.bottom>q.top;
    return {y:r.top,right:innerWidth-r.right,z:style.zIndex,dockCollision:intersects(r,dock),titleCollision:intersects(r,title),insideDialog:host.parentNode===$("modal"),readable:r.width>200};
   });
   assert.deepEqual(proof,{y:48,right:16,z:"9500",dockCollision:false,titleCollision:false,insideDialog:true,readable:true});
   await page.locator("#toast .volt-toast-dismiss").first().click();
   assert.equal(await status.count(),1);
   assert.equal(await page.getByRole("heading",{name:"Reçu d’ordre"}).count(),1);
   await page.getByRole("button",{name:"Fermer le reçu"}).click();
   await page.waitForFunction(()=>document.getElementById("volt-notifications").parentNode===document.body);
   await page.getByRole("button",{name:"Fermer la notification"}).click();
   assert.equal(await status.count(),0);
   console.log(JSON.stringify({viewport:size,...proof,dismissedWithReceipt:true,focusMaintained:true}));
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
