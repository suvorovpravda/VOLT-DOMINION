const vm=require("node:vm"), fs=require("node:fs"), assert=require("node:assert/strict");
const mock={textContent:"",state:"",setAttribute(k,v){if(k==="aria-pressed")this.state=v}}, attrs=[], errors=[];
const doc={fullscreenElement:null,addEventListener(n,h){attrs.push(n)},querySelectorAll(){return [mock]},documentElement:{requestFullscreen(){doc.fullscreenElement=this;}},exitFullscreen(){doc.fullscreenElement=null;}};
const screen=vm.runInNewContext(fs.readFileSync("web/atlas/display.js","utf8")+"\n;({toggleFullDisplay,fullDisplayLabel})",{document:doc,toast:s=>errors.push(s)});
(async()=>{
 assert.equal(screen.fullDisplayLabel(),"Plein écran");
 await screen.toggleFullDisplay();assert.equal(mock.textContent,"Quitter le plein écran");assert.equal(mock.state,"true");
 await screen.toggleFullDisplay();assert.equal(mock.textContent,"Plein écran");assert.equal(mock.state,"false");
 doc.documentElement.requestFullscreen=()=>Promise.reject(Error("blocked"));
 await screen.toggleFullDisplay();assert.match(errors[0],/F11/);
 assert.ok(attrs.includes("fullscreenchange"));console.log("Plein écran et repli navigateur vérifiés.");
})().catch(err=>{console.error(err);process.exitCode=1;});
