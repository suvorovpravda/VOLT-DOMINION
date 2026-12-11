"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync("web/atlas/spotify-panel.js","utf8");
const ui=vm.runInNewContext(source+"\n;({spotifySharedLink,VOLT_SPOTIFY_DEFAULT,VOLT_SPOTIFY_ALLOW})",{URL});
const id="37i9dQZF1DWZeKCadgRdKQ";
const canonical="https://open.spotify.com/playlist/"+id;
for(const link of [canonical,canonical+"?si=private-tracking#ignored","spotify:playlist:"+id,"https://open.spotify.com/intl-fr/embed/playlist/"+id,"https://open.spotify.com/user/spotify/playlist/"+id]){
 const x=ui.spotifySharedLink(link);
 assert.equal(x?.embed,"https://open.spotify.com/embed/playlist/"+id);
 assert.equal(x?.web,canonical);
}
for(const bad of ["https://open.spotify.com.evil.test/playlist/"+id,"https://open.spotify.com@evil.test/playlist/"+id,
 "javascript:alert(1)","https://open.spotify.com/playlist/"+id+"/extra","https://open.spotify.com:403/playlist/"+id,"spotify:playlist:short","https://spotify.link/abc"]){
 assert.equal(ui.spotifySharedLink(bad),null);
}
assert.equal(ui.VOLT_SPOTIFY_DEFAULT,canonical);
assert.match(ui.VOLT_SPOTIFY_ALLOW,/autoplay; .*encrypted-media/);
assert.doesNotMatch(source,/localStorage|sessionStorage|window\.open|accounts\.spotify\.com/);
assert.match(source,/if\(!panel\.querySelector\("\.vd-radio-frame iframe"\)\)loadPlayer/);
console.log("PASS : chargement intégré, liens et URI normalisés, permissions officielles et aucune session stockée.");
