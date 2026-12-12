// Preferences are browser-local: no change to treasury, campaign clock or save.
const voltPrefsKey="volt-interface-prefs-v1";
const voltPrefsSpec={
 chrome:{attr:"voltChrome",label:"Barre de pilotage",default:"essential",choices:{essential:["Essentielle","Navigation, horloge, vitesse et recherche. Les indicateurs restent dans leurs postes."],full:["Avec indicateurs","Affiche la caisse, le crédit et les échéances en haut du jeu."]}},
 density:{attr:"voltDensity",label:"Densité",default:"comfortable",choices:{comfortable:["Confortable","Plus d’espace entre les cartes."],compact:["Compacte","Davantage de contenu à l’écran."]}},
 outline:{attr:"voltOutline",label:"Sommaire",default:"top",choices:{top:["Dans la page","Sections du poste actuel, au-dessus du contenu."],side:["Panneau à gauche","Sections du poste actuel uniquement, sur écran large."],off:["Masqué","Le contenu reste accessible en faisant défiler."]}},
 dock:{attr:"voltDock",label:"Libellés du Dock",default:"labels",choices:{labels:["Toujours visibles","Le nom du poste apparaît sous son icône."],hover:["Au survol ou au clavier","Noms visibles quand tu pointes une icône ou la sélectionnes au clavier."]}},
 motion:{attr:"voltMotion",label:"Animations",default:"normal",choices:{normal:["Normales","Respecte aussi les préférences du système."],reduced:["Réduites","Pas de survol animé, de balayage ni de transition décorative."]}},
 reminders:{attr:"voltReminders",label:"Rappels",default:"all",choices:{all:["Rappels utiles","Affiche le prochain rappel dans le poste."],urgent:["Urgences et retards","Masque les autres rappels hors de l’Agenda."],agenda:["Agenda seulement","Conserve tous les événements dans l’Agenda sans bandeau."]}}
};
function voltLoadPreferences(){
 const root=document.documentElement;
 let saved;try{saved=JSON.parse(localStorage.getItem(voltPrefsKey)??"{}");}catch{saved={};}
 for(const [name,spec] of Object.entries(voltPrefsSpec)){
  const val=saved?.[name];
  if(root?.dataset)root.dataset[spec.attr]=typeof val==="string"&&Object.hasOwn(spec.choices,val)?val:spec.default;
 }
}
function voltSavePreference(key,val){
 const spec=Object.hasOwn(voltPrefsSpec,key)?voltPrefsSpec[key]:null, root=document.documentElement;
 if(!spec||!Object.hasOwn(spec.choices,val)||!root?.dataset)return false;
 root.dataset[spec.attr]=val;
 const all=Object.fromEntries(Object.entries(voltPrefsSpec).map(([k,v])=>[k,root.dataset[v.attr]??v.default]));
 try{localStorage.setItem(voltPrefsKey,JSON.stringify(all));}catch{}
 return true;
}
function voltAgendaRailAllowed(g){
 const mode=document.documentElement?.dataset?.voltReminders??"all";
 return mode==="all"||mode==="urgent"&&["late","urgent"].includes(g.agenda?.first?.priority);
}
function voltPreferenceRow(id,label,detail,values,selected){
 return '<div class=volt-pref-row><div><label for="pref-'+id+'">'+e(label)+'</label><small id="prefhelp-'+id+'">'+e(detail)+'</small></div>'+
  '<select id="pref-'+id+'" name="'+id+'" aria-describedby="prefhelp-'+id+'">'+Object.entries(values).map(([v,[n]])=>'<option value="'+v+'" '+(v===selected?"selected":"")+'>'+e(n)+'</option>').join("")+'</select></div>';
}
function voltPreferenceControls(key){
 const s=voltPrefsSpec[key], current=document.documentElement?.dataset?.[s.attr]??s.default;
 return voltPreferenceRow("volt-pref-"+key,s.label,s.choices[current]?.[1]??"",s.choices,current);
}
function voltShowMarketBrief(view){
 return ["overview","map","ops","plant","projects","market","fuels","arena","mining","powerdesk","tenders","carbon","rivals","cryptomarket"].includes(view);
}
function voltPreferencesDesk(){
 const modern=document.documentElement?.dataset?.uiShell==="os";
 const mode=document.documentElement?.dataset?.theme??"mac",reading=document.documentElement?.dataset?.reading??"standard";
 const themes=Object.entries(voltThemes).map(([key,[label,detail]])=>`<label class="volt-theme-card appearance-card appearance-${key}"><input name="volt-appearance" type=radio value="${key}" ${key===mode?"checked":""}><span class=volt-theme-preview aria-hidden=true><i></i><i></i><i></i></span><span><strong>${e(label)}</strong><small>${e(detail)}</small></span></label>`).join("");
 const labels=typeof voltReadingLabels!=="undefined"?voltReadingLabels:{standard:["Standard","100 %"],comfort:["Confort","112,5 %"],large:["Grand texte","125 %"]};
 return '<div class=volt-preferences><section class="card volt-pref-sheet"><p class=label>INTERFACE / PRÉFÉRENCES LOCALES</p><h2>Apparence et affichage</h2><p>Ces choix restent dans ce navigateur. Ils ne modifient pas ta partie.</p>'+
  '<div class="group"><button type=button class="btn ghost vd-shell-preference" data-ui-shell-choice="'+(modern?"legacy":"os")+'">'+
  (modern?"Revenir à l’interface précédente":"Activer le nouveau bureau")+'</button></div>'+
  (modern?'<p class=meta>Le bureau garde une navigation unique. Chaque application a sa propre charte.</p>':'<fieldset class="appearance-options volt-theme-picker"><legend>Apparence de l’ancienne interface</legend>'+themes+'</fieldset>')+
  '<div class=volt-pref-rows>'+voltPreferenceRow("volt-reading-mode","Taille du texte","Agrandit le texte des postes et des fenêtres.",labels,reading)+voltPreferenceControls("density")+voltPreferenceControls("motion")+'</div></section>'+
  '<section class="card volt-pref-sheet"><h2>Navigation et rappels</h2><p>Le Dock change de poste ; le sommaire navigue dans le poste ouvert.</p><div class=volt-pref-rows>'+
  voltPreferenceControls("chrome")+voltPreferenceControls("outline")+voltPreferenceControls("dock")+voltPreferenceControls("reminders")+'</div></section>'+
  '<section class="card volt-pref-sheet"><h2>Outils</h2><div class=group>'+button("fullscreen",fullDisplayLabel(),"","ghost")+
  button("help","Raccourcis clavier","","ghost")+'<button class="btn ghost" type=button data-spotify-open aria-controls=vd-spotify>Lecteur Spotify</button>'+
  button("operator-open","Console opérateur","","primary")+'</div></section></div>';
}
voltLoadPreferences();
document.addEventListener("change",ev=>{
 const key=ev.target?.name?.match(/^volt-pref-([a-z]+)$/)?.[1];
 if(!key||!voltSavePreference(key,ev.target.value))return;
 if(typeof snapshot!=="undefined"&&snapshot&&typeof show==="function")show(snapshot);
});
