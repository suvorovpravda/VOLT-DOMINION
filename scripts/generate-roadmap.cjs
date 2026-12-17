'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'), at=p=>path.join(root,p);
const meta=JSON.parse(fs.readFileSync(at('docs/roadmap.json'),'utf8'));
const ids=new Set();
assert.ok(meta.asOf&&meta.live&&meta.lanes.length);
for(const [heading,id,rows] of meta.lanes){
 assert.ok(heading&&/^[a-z0-9-]+$/.test(id)&&!ids.has(id)&&rows.length,id);ids.add(id);
 for(const row of rows)assert.ok(row.length===4&&row.every(x=>typeof x==='string'&&x&&!/[|\r\n]/.test(x))&&row[3].startsWith('https://github.com/suvorovpravda/VOLT-DOMINION/'),row[0]);
}
const intro=['# Feuille de route · Volt Dominion','','**Bilan de référence : '+meta.asOf+' · Site privé : '+meta.live+'.**','','Le numéro de version affiché en jeu identifie le paquet chargé ; ce bilan ne prouve aucune publication future. Recette locale, PR et mise en ligne sont des preuves différentes.','','[Règles et parcours](docs/SPECIFICATION-PRODUIT.md) · [Avancement et priorités](https://github.com/suvorovpravda/VOLT-DOMINION/issues/50) · [Équilibrage](docs/economie-audit.md) · [Présentation du jeu](README.md)',''];
const rows=meta.lanes.flatMap(([heading,,items])=>['## '+heading,'','| Jalon | État vérifié ou cible | Prochaine preuve | Référence |','| --- | --- | --- | --- |',...items.map(([name,status,detail,link])=>'| '+name+' | '+status+' | '+detail+' | [Dossier]('+link+') |'),'']);
const md=[...intro,...rows,'<!-- Généré depuis docs/roadmap.json : node scripts/generate-roadmap.cjs -->',''].join('\n');
const hubPath='web/atlas/hub-retours.js',hub=fs.readFileSync(at(hubPath),'utf8');
const start='// ROADMAP-GENERATED:BEGIN', end='// ROADMAP-GENERATED:END';
const marker=/\/\/ ROADMAP-GENERATED:BEGIN[\s\S]*?\/\/ ROADMAP-GENERATED:END/g;
assert.equal([...hub.matchAll(marker)].length,1,'bloc généré unique');
const generated=[start,'const vdRoadmapMeta='+JSON.stringify({asOf:meta.asOf,live:meta.live})+';','const vdRoadmap='+JSON.stringify(meta.lanes,null,1)+';',end].join('\n');
const mode=process.argv[2];assert.ok(mode===undefined||mode==='--check');
for(const [file,out] of [['ROADMAP.md',md],[hubPath,hub.replace(marker,()=>generated)]]){
 if(mode==='--check')assert.equal(fs.readFileSync(at(file),'utf8'),out,file+': régénérer depuis docs/roadmap.json');
 else fs.writeFileSync(at(file),out,'utf8');
}
console.log('PASS : une source de suivi, deux projections synchronisées.');
