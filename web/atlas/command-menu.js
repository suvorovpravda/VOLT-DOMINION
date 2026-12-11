let voltCommandPole=null,voltCommandOpener=null;
const voltQuickRoutes=[
 ["⌂","Accueil","Trésorerie et priorités","overview",""],
 ["◫","Agenda","Échéances, travaux et retards","agenda",""],
 ["◎","Atlas","Secteurs et implantations","map","europe"],
 ["▦","Projets","Permis et chantiers","projects","files"],
 ["↯","Raccordements","Lignes, câbles et réseau","connections",""],
 ["◇","Banque","Comptes et financement","market","overview"],
 ["▣","Opérateur","Connexion, sauvegarde et sécurité","operator",""]
];
function voltCommandMenu(view,part,count){
 const active=(v,p)=>view===v&&(!p||part===p);
 const row=([icon,title,hint,v,k])=>'<button type=button class="volt-command-card" data-a=command-route data-v="'+v+'" data-k="'+k+'" '+(active(v,k)?'aria-current="page"':"")+'><span class=volt-command-icon aria-hidden=true>'+(typeof voltAppIcon==='function'?voltAppIcon(v):icon)+'</span><span><strong>'+e(title)+'</strong><small>'+e(hint)+(v==="agenda"&&count?" · "+count+(count===1?" rappel":" rappels"):"")+'</small></span><span aria-hidden=true>›</span></button>';
 const pole=workspacePoles.find(p=>p.id===voltCommandPole)??workspacePoles.find(p=>p.tabs.some(([,_,rows])=>rows.some(x=>x[0]===view&&(!part||x[1]===part))))??workspacePoles[0];
 return '<section class=volt-command-shell aria-labelledby=volt-command-title><header class=volt-command-head><div><p class=label>VOLT DOMINION / NAVIGATION</p><h2 id=volt-command-title>Navigation des postes</h2><p>Retrouve un poste sans quitter ni mettre la partie en pause.</p></div>'+
  button("close","Fermer",'aria-label="Fermer la navigation des postes"',"ghost")+'</header>'+
  '<h3>Accès rapides</h3><div class=volt-command-grid data-volt-nav="quick">'+voltQuickRoutes.map(row).join("")+'</div>'+
  '<h3>Tous les postes</h3><div class=volt-command-groups data-volt-nav="groups" role=group aria-label="Familles de postes">'+
  workspacePoles.map((p,i)=>button("command-pole",p.label,`data-k="${p.id}" aria-pressed="${p===pole}" data-index="${i}"`,p===pole?"primary":"ghost")).join("")+'</div>'+
  '<div class=volt-command-sections>'+pole.tabs.map(([id,label,rows])=>'<section><h4>'+e(label)+'</h4><div class=volt-command-links data-volt-nav="route-'+id+'">'+
   rows.map(([v,k,n])=>button("command-route",e(n),`data-v="${v}" data-k="${k}" ${active(v,k)?'aria-current="page"':""}`,"ghost")).join("")+'</div></section>').join("")+'</div>'+
  '<div class=volt-command-foot data-volt-nav="tools">'+button("command-tool","Recherche",'data-k="search"',"primary")+
  button("command-tool","Paramètres",'data-k="settings"',"ghost")+button("command-tool","Raccourcis clavier",'data-k="help"',"ghost")+
  button("command-tool","Sauvegardes",'data-k="saves"',"ghost")+'</div><p class="meta volt-command-keyhelp">Flèches : parcourir · Entrée : ouvrir · Échap : fermer</p></section>';
}
function voltNavIndex(i,n,key){
 if(n<1)return -1;
 if(key==="Home")return 0;
 if(key==="End")return n-1;
 const step={left:-1,up:-1,right:1,down:1}[key]??0;
 return (i+step+n)%n;
}
function voltCommandKeyboard(ev){
 const key=ev.key.startsWith("Arrow")?ev.key.slice(5).toLowerCase():ev.key;
 if(!["left","right","up","down","Home","End"].includes(key)||ev.altKey||ev.ctrlKey||ev.metaKey)return false;
 const target=ev.target?.closest?.("button"), parent=target?.closest?.("[data-volt-nav]");
 if(!parent)return false;
 const all=[...parent.querySelectorAll("button:not(:disabled)")].filter(el=>el.getClientRects().length);
 const index=all.indexOf(target);if(index<0)return false;
 const chosen=all[voltNavIndex(index,all.length,key)];
 if(!chosen)return false;
 ev.preventDefault();chosen.focus({preventScroll:true});chosen.scrollIntoView({block:"nearest",inline:"nearest"});return true;
}
function voltOpenCommandMenu(opener=null){
 if(!snapshot?.game?.hq||hubScreen!=="game")return;
 const d=$("modal");
 if(!d.open){voltCommandOpener=opener??document.activeElement;voltCommandPole=null;
  d.dataset.voltCommand="yes";
  d.addEventListener("close",()=>{delete d.dataset.voltCommand;
   if(d.getAttribute("aria-labelledby")==="volt-command-title")d.removeAttribute("aria-labelledby");
   if(!d.open&&document.activeElement===document.body)voltCommandOpener?.focus({preventScroll:true});
  },{once:true});
 }
 modal(voltCommandMenu(tab,pcPart(tab),snapshot.game.agenda?.unread??0));
 d.setAttribute("aria-labelledby","volt-command-title");
}
