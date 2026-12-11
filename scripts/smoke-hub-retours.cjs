const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const assert = require("node:assert/strict");
const path = require("node:path");

const src = [ "project-dossier.js", "hub-retours.js" ].map(name=>readFileSync(path.join(__dirname,"../web/atlas",name),"utf8")).join("\n");
const { hubRefView, hubPause, hubJournal, hubArchive, agencyAdviser, bankAgency, set } = runInNewContext(src + `
({ hubRefView, hubPause, hubJournal, hubArchive, agencyAdviser, bankAgency,
set(screen, lesson = 0, mode = "operations", filter = "") {hubScreen=screen;hubGuide=lesson;journalMode=mode;journalFilter=filter;} })
`, {
  e: x => String(x ?? "").replaceAll("<", "&lt;"),
  row: (label, value) => label + value,
  button: (action, label, attrs = "") => '<button data-a="' + action + '" ' + attrs + '>' + label + '</button>',
  money: x => x + " €",
  time: () => "J1 · 00 h 00",
  when: () => "9 décembre",
  unit: (n, u) => n == null ? "—" : n + " " + u,
  card: (title, body) => title + body,
  zone: 0,
  lastSpeed: 4,
  wikiView: () => "WIKI",
  sourcesView: () => "SOURCES",
});
const campaign = {hq: "aix", clock: {}, speed: 0, cash: 12000, checkpointAt: 1};
assert.match(hubRefView({game:{hq:null}}), /data-a="hub-config"/);
assert.doesNotMatch(hubRefView({game:{hq:null}}), /data-a="hub-load"/);
assert.match(hubRefView({game:campaign}), /Dernier point manuel9 décembre/);
assert.match(hubPause(campaign), /data-k="4">Reprendre/);
assert.match(hubPause({...campaign, speed:4}), /data-k="0">Mettre/);
assert.match(hubPause(campaign), /Sauvegarder maintenant/);
set("guide", 4);
assert.match(hubRefView({game:campaign}), /data-id="5">Rejouer ce module/);
assert.match(hubRefView({game:campaign}), /data-id="0">Rejouer tout/);
assert.doesNotMatch(hubRefView({game:{hq:null}}), /Rejouer ce module/);
set("wiki");
assert.match(hubRefView({game:campaign}), /WIKI/);
set("home", 0, "building", "PERMIS");
const journal = hubJournal(campaign,{log:[{t:0,msg:"Permis délivré"},{t:1,msg:"Cours de marché"},{t:2,msg:"Chantier ouvert"}]});
assert.match(journal, /J1 · 08:00/);
assert.match(journal, /Permis délivré/);
assert.doesNotMatch(journal, /Cours de marché|Chantier ouvert/);
assert.match(hubArchive({...campaign, archiveDate:"2025-02-03"}, {zones:[{name:"Aix", z:0}],loc:[{wind:8}]}), /Vent à 100 m8 m\/s/);
assert.match(agencyAdviser("carbon"), /Viola/);
assert.notEqual(bankAgency("meridienne"),bankAgency("neon"));
assert.notEqual(bankAgency("neon"),bankAgency("sillon"));
console.log("hub-retours: accueil, pause, relecture, journaux, archives et conseillers OK");
