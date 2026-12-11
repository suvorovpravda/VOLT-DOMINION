"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.existsSync("web/atlas/menu-continuity.js")?fs.readFileSync("web/atlas/menu-continuity.js","utf8"):"";
const c=vm.createContext({});vm.runInContext(src,c);
assert.equal(typeof c.voltMenuCapture,"function","Le rendu live doit capturer les volets ouverts et fermés.");
let focused,scroll=0;
const doc={defaultView:{innerHeight:900,scrollBy(_x,y){scroll+=y}},activeElement:null,
 getElementById:id=>id==="viewpanel"?root:null};
const root={id:"viewpanel",querySelectorAll:()=>nodes,closest:()=>null};
const detail=(name,open,top,attrs={})=>{
 const d={id:"",open,parentElement:root,getAttribute:k=>attrs[k]??null,closest:()=>null,querySelector:()=>summary};
 const summary={textContent:name,focus:()=>focused=d,getBoundingClientRect:()=>({top,bottom:top+20}),closest:sel=>sel==="details"?d:summary,isConnected:false};
 return {d,summary};
};
let market=detail("Stockage électrique",true,245,{"data-menu-key":"market:battery"});
let report=detail("3 autre(s) lot(s)",false,300);
let nodes=[market.d,report.d];doc.activeElement=market.summary;
const snap=c.voltMenuCapture(doc);
let other=detail("Récupération de chaleur",false,210,{"data-menu-key":"market:heat"});
market=detail("Stockage électrique",false,270,{"data-menu-key":"market:battery"});
report=detail("5 autre(s) lot(s)",true,335);
nodes=[other.d,market.d,report.d];c.voltMenuRestore(doc,snap);
assert.equal(market.d.open,true);assert.equal(report.d.open,false);
assert.equal(other.d.open,false);assert.equal(focused,market.d);assert.equal(scroll,25);
assert.match(fs.readFileSync("web/client.js","utf8"),/function show\([\s\S]{0,900}voltMenuCapture[\s\S]{0,500}voltMenuRestore/);
assert.match(fs.readFileSync("web/client.js","utf8"),/ev\.code==="Space"[^\n]+contenteditable[^\n]+summary/);
console.log("PASS : état, fermeture manuelle, ancrage de scroll, focus, et touche Espace.");
