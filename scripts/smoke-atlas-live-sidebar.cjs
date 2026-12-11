"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("web/atlas/europe.js","utf8");
const ctx=vm.createContext({window:{addEventListener(){}},document:{addEventListener(){}},EURO_DATA:{bounds:[-25,30,45,75],towns:[]}});
const patch=vm.runInContext(source+"\n;euroPatchSidebar",ctx);
function node(id,version,owner){
 return {id,version,isEqualNode:n=>id===n.id&&version===n.version,
 replaceWith(newNode){owner[owner.indexOf(this)]=newNode;},
 remove(){owner.splice(owner.indexOf(this),1);}};
}
const children=[], preserved=node("competition",1,children);
children.push(preserved,node("telemetry",1,children),node("removed",1,children));
const fresh=[node("competition",1,children),node("telemetry",2,children)];
patch({children,append:n=>children.push(n)},{children:fresh});
assert.strictEqual(children[0],preserved,"un bouton identique reste dans le DOM pendant un rafraîchissement");
assert.equal(children[1].version,2);
assert.equal(children.length,2);
const changed=node("competition",2,children);
patch({children,append:n=>children.push(n)},{children:[changed,children[1],node("new",1,children)]});
assert.strictEqual(children[0],changed);
assert.equal(children[2].id,"new");
console.log("PASS : volet Atlas actualisé sans remplacer les boutons inchangés.");
