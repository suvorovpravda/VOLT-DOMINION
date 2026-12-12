"use strict";
const {readFileSync}=require("node:fs"),assert=require("node:assert/strict");
const css=readFileSync("web/ui/shell.css","utf8").replace(/\/\*[^]*?\*\//g,"");
const scope='html[data-ui-shell="os"]';
for(const m of css.matchAll(/([^{}]+)\{/g)){
 const prelude=m[1].trim();
 if(prelude.startsWith("@media"))continue;
 assert.ok(prelude.split(/,(?![^()]*\))/).every(s=>s.trim().startsWith(scope)), "Style hors drapeau : "+prelude);
}
const color=(s,n)=>s.match(new RegExp("--vd-ui-"+n+":(#[0-9a-f]{6})(?:[;\\s])","i"))?.[1];
const lum=hex=>hex.match(/[0-9a-f]{2}/ig).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((z,v,i)=>z+v*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const defaults=css.match(/html\[data-ui-shell="os"\]\s*\{([^}]+)\}/)[1];
for(const mode of ["home","bank","admin","scada","mining","markets","atlas","agenda","system"]){
 const m=css.match(new RegExp('data-ui-theme="'+mode+'"[^{}]*\\{([^}]+)\\}'));
 assert.ok(m,mode+" manquant");
 for(const token of ["ink","muted","accent"])assert.ok(
  contrast(color(m[1],token)??color(defaults,token),color(m[1],"panel"))>=4.5,mode+" "+token);
}
for(const term of ["prefers-reduced-motion","prefers-reduced-transparency","prefers-contrast","forced-colors","max-width:640px","overscroll-behavior-inline","focus-visible","env(safe-area-inset-bottom,"])assert.ok(css.includes(term),term);
assert.doesNotMatch(css,/@import|url\(/);
console.log("PASS : cascade isolée, neuf chartes, contraste des jetons et replis locaux.");
