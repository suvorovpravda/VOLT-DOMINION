function voltOperatorDesk(g,u){
 const x=u.operator??{},n=g.agenda?.unread??0;
 const link=(label,v,k="")=>button("workspace-target",label,`data-v="${v}" data-k="${k}"`,"ghost");
 const stat=(label,value)=>'<div><dt>'+e(label)+'</dt><dd>'+e(String(value??"—"))+'</dd></div>';
 const clock=g.shift?"Veille active":g.safety?"Arrêt de sécurité":g.speed?"En marche · ×"+g.speed:"En pause";
 const checkpoint=x.manual??g.checkpointAt;
 return '<div class=volt-operator><section class=card><p class=label>PILOTAGE / SESSION PRIVÉE</p><h2>Console opérateur</h2><p>Un poste fixe de la campagne, accessible sans laisser un menu ouvert. Aucune commande automatique à l’ouverture.</p>'+
  '<dl class=volt-operator-metrics>'+stat("Horloge",clock)+stat("Caisse",money(g.cash))+stat("Rappels",n+" rappel"+(n!==1?"s":""))+
  stat("Version",x.version)+stat("Installations",x.plants)+stat("Secteurs raccordés",x.links)+stat("Dossiers ouverts",x.projects)+stat("Lots miniers",x.lots)+'</dl>'+
  '<div class=group>'+button("operator-refresh","Contrôler la connexion",typeof voltOperatorCheckBusy!=="undefined"&&voltOperatorCheckBusy?"disabled":"","primary")+link("Voir les incidents","ops")+link("Ouvrir l’Agenda","agenda")+link("Réglages du jeu","settings")+'</div>'+
  '<p id=volt-operator-check class=meta role=status>'+(typeof voltOperatorCheck!=="undefined"?e(voltOperatorCheck):"")+'</p></section>'+
  '<div class=tiles><section class=card><h3>Réseau et dossiers</h3><p>'+e(String(x.alerts??0))+' alerte(s) installation · '+e(String(x.heat??0))+' réseau(x) de chaleur en service.</p><div class=group>'+
   link("Installations","plant")+link("Raccordements","connections")+link("Dossiers en cours","projects","files")+link("Journal de campagne","log")+'</div></section>'+
  '<section class=card><h3>Sauvegarde</h3><p>Point de reprise : '+(checkpoint?e(when(checkpoint)):"aucun enregistré manuellement")+'. Une copie n’écrase jamais la partie.</p><div class=group>'+
   button("operator-checkpoint","Point de reprise","","primary")+button("owner-export","Télécharger la sauvegarde","","ghost")+link("Archives","archive","records")+'</div></section>'+
  '<section class=card><h3>Accès sécurisé</h3><p>Les réglages de compte restent soumis à l’authentification. Ce poste ne donne pas d’accès serveur ni de droits supplémentaires.</p><div class=group>'+
   button("password","Changer le mot de passe","","ghost")+button("rotate","Renouveler la clé de vérification","","ghost")+'</div></section></div></div>';
}
