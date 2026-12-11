const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=p=>fs.readFileSync(p,"utf8");
const market=read("web/atlas/mining-market.js");
const ui=read("web/atlas/compute-network.js");
const ctx={hardwareOrderPanel:()=>"",e:String,unit:(n,u,d=2)=>new Intl.NumberFormat("fr-FR",{maximumFractionDigits:d}).format(n)+" "+u,
 row:(k,v)=>'<div>'+k+': '+v+'</div>',button:(kind,title,attrs)=>'<button data-a="'+kind+'" '+attrs+'>'+title+'</button>'};
const render=vm.runInNewContext(ui+"\n"+market+"\nmineMarket",ctx);
const html=render({t:0},{chia:{farms:[],offers:[{key:"one",tb:1,plots:9,ttc:118.8,ht:99,vat:19.8,country:"FR",vatRate:20,cpu:"CPU",ram:"RAM",temp:"SSD",plotHours:6}],sites:[{z:0,name:"Pays d’Aix",linked:true},{z:1,name:"Berre",linked:false}]}});
assert.match(html,/data-mine-market-jump="chia"/,"Rubrique Matériel Chia absente du marché");
assert.match(html,/id="mm-chia-heading"/);
assert.match(html,/118,8 € TTC/);
assert.match(html,/data-a="chia-order"[^>]*data-k="one"[^>]*data-z="0"/);
assert.match(html,/data-a="chia-order"[^>]*data-k="one"[^>]*data-z="1"[^>]*>[^<]*non raccordé/);
assert.match(html,/data-a="mine-tab"[^>]*data-k="chia"/);
assert.match(html,/data-a="mine-tab"[^>]*data-k="wallet"/);
assert.doesNotMatch(html,/Confirmer l’achat/,"Le marché ne doit pas valider l’achat à lui seul");
console.log("PASS : Chia accessible depuis Marché, prix TTC et deux sites, devis et retour vers Fermes/Portefeuille.");
