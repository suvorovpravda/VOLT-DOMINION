/* The optional radio mounts in the persistent shell, not in a polling game view. */
const VOLT_SPOTIFY_DEFAULT="https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ";
const VOLT_SPOTIFY_ALLOW="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
function spotifySharedLink(raw) {
 if(typeof raw!=="string"||raw.length>1024)return null;
 const input=raw.trim();
 function result(type,id){
  const path=type.toLowerCase()+"/"+id;
  return {web:"https://open.spotify.com/"+path,embed:"https://open.spotify.com/embed/"+path};
 }
 const uri=input.match(/^spotify:(playlist|album|track):([A-Za-z0-9]{22})$/i);
 if(uri)return result(uri[1],uri[2]);
 try{
  const url=new URL(input);
  if(url.origin!=="https://open.spotify.com"||url.username||url.password)return null;
  const item=url.pathname.match(/^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(playlist|album|track)\/([A-Za-z0-9]{22})\/?$/i);
  if(item)return result(item[1],item[2]);
  const old=url.pathname.match(/^\/user\/[^/]+\/playlist\/([A-Za-z0-9]{22})\/?$/i);
  return old?result("playlist",old[1]):null;
 }catch{return null;}
}
let spotifyLastLauncher=null;
function spotifySetExpanded(panel,show,restoreFocus=false){
 panel.hidden=!show;
 document.querySelectorAll("[data-spotify-open]").forEach(x=>x.setAttribute("aria-expanded",String(show)));
 if(restoreFocus&&spotifyLastLauncher?.isConnected)spotifyLastLauncher.focus();
}
function closeSpotifyPanel(restoreFocus=false) {
 const panel=document.getElementById("vd-spotify");
 if (!panel) return;
 const focusWasInside=panel.contains(document.activeElement);
 panel.querySelector(".vd-radio-frame").replaceChildren();
 panel.querySelector(".vd-radio-form").reset();
 panel.querySelector(".vd-radio-message").textContent="";
 panel.querySelector(".vd-radio-current").hidden=true;
 panel.querySelector(".vd-radio-current a").removeAttribute("href");
 spotifySetExpanded(panel,false,restoreFocus&&focusWasInside);
}
function mountSpotifyPanel(host=document.getElementById("main")) {
 if (!host||document.getElementById("vd-spotify")) return;
 const panel=document.createElement("section");
 panel.id="vd-spotify";
 panel.className="vd-radio";
 panel.hidden=true;
 panel.setAttribute("aria-labelledby","vd-radio-title");
 panel.innerHTML=`<div class="vd-radio-head"><div><p class="vd-radio-overline">POSTE DE CONTRÔLE · AUDIO</p><h2 id="vd-radio-title">Lecteur Spotify</h2></div><div class="vd-radio-tools"><button class="btn ghost" type="button" data-radio-minimize>Réduire</button><button class="btn ghost" type="button" data-radio-close>Arrêter et fermer</button></div></div>
 <p>Écoute un contenu Spotify sans quitter le jeu. La bibliothèque de ton compte n’est pas importée et le jeu ne lit pas ta session Spotify.</p>
 <div class="vd-radio-frame"></div>
 <p class="vd-radio-message" role="status" aria-live="polite"></p>
 <form class="vd-radio-form"><label for="vd-radio-link">Ta musique · lien de partage Spotify</label><div class="vd-radio-input"><input id="vd-radio-link" name="spotify-link" type="text" maxlength="1024" placeholder="https://open.spotify.com/playlist/…" autocomplete="off" spellcheck="false" required><button class="btn" type="submit">Charger dans le jeu</button></div>
 <p class="vd-radio-note">Dans Spotify, choisis <strong>Partager → Copier le lien</strong> d’un titre, d’un album ou d’une playlist partageable. Colle-le ici, puis lance la lecture dans le lecteur. Aucun lien ni identifiant n’est enregistré par Volt Dominion.</p></form>
 <div class="vd-radio-current" hidden><a href="" target="_blank" rel="noopener noreferrer">Écouter dans Spotify (autre onglet) <span aria-hidden="true">↗</span></a></div>
 <p class="vd-radio-note">Si Spotify ne propose qu’un extrait ou ne lit pas le titre ici, utilise le lien de secours pour écouter dans Spotify. Se connecter dans l’autre onglet ne relie pas le compte au jeu.</p>`;
 function loadPlayer(result,isDefault=false){
  const frame=document.createElement("iframe");
  frame.title=isDefault?"Spotify · playlist Deep Focus":"Spotify · lecteur intégré";
  frame.referrerPolicy="no-referrer";
  frame.setAttribute("allow",VOLT_SPOTIFY_ALLOW);
  frame.src=result.embed;
  panel.querySelector(".vd-radio-frame").replaceChildren(frame);
  const current=panel.querySelector(".vd-radio-current");
  current.querySelector("a").href=result.web;
  current.hidden=false;
  panel.querySelector(".vd-radio-message").textContent=isDefault?"Playlist de départ : Deep Focus. Pour changer de musique, colle ton lien ci-dessous.":"Contenu envoyé au lecteur intégré. Clique sur Lecture dans le cadre Spotify.";
 }
 host.append(panel);
 document.addEventListener("click",ev=>{
  const launcher=ev.target.closest?.("[data-spotify-open]");
  if(launcher&&!host.hidden) {
   spotifyLastLauncher=launcher;
   if(!panel.hidden){spotifySetExpanded(panel,false);return;}
   spotifySetExpanded(panel,true);
   if(!panel.querySelector(".vd-radio-frame iframe"))loadPlayer(spotifySharedLink(VOLT_SPOTIFY_DEFAULT),true);
   panel.querySelector("[data-radio-minimize]").focus();
  }
  if(ev.target.closest?.("#vd-spotify [data-radio-minimize]"))spotifySetExpanded(panel,false,true);
  if(ev.target.closest?.("#vd-spotify [data-radio-close]"))closeSpotifyPanel(true);
 });
 panel.addEventListener("keydown",ev=>{if(ev.key==="Escape"){ev.preventDefault();spotifySetExpanded(panel,false,true);}});
 panel.querySelector(".vd-radio-form").addEventListener("submit",ev=>{
  ev.preventDefault();
  const input=panel.querySelector("input");
  const result=spotifySharedLink(input.value);
  const message=panel.querySelector(".vd-radio-message");
  if(!result){
   message.textContent="Colle le lien complet open.spotify.com ou un URI spotify: d’un titre, d’un album ou d’une playlist. Pour un lien court, copie le lien complet depuis la page du contenu.";
   input.focus();return;
  }
  loadPlayer(result);
 });
}
