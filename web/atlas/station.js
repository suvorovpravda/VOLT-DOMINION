// Role-play is deterministic, local to the tab, and deliberately limited to the published view.
const stationWardrobe={
 samira:["Cuivre Polaire","Satin anthracite et finitions cuivre"],
 sonia:["Maison Sienne","Satin espresso et broderies bronze"],
 maia:["Nacre Magnétique","Satin ivoire et bordures bleu nuit"],
 nora:["Ronce de Soie","Satin grenat et finitions or"],
 viola:["Argile Verte","Satin vert profond et tulle nacré"],
 ines:["Tissage de Lune","Satin bleu ardoise et galons clairs"],
 berenice:["Rive Nacrée","Tulle bleu d’eau et broderies champagne"],
 lin:["Atelier Opaline","Satin mauve et bordures bronze"],
 jade:["Verte Nuit","Satin émeraude et galons cuivre"],
 nadia:["Givre Violet","Satin noir aux finitions améthyste"],
 astrid:["Sable Solaire","Satin bronze et galons chocolat"],

 renarde:["Aurore Filigrane","Corbeille en dentelle florale bleu pétrole, culotte assortie et fin porte-jarretelles"],
 louve:["Maison Nivelle","Corbeille en satin bleu glacier, culotte bordée de dentelle et bas gris perle"],
 panthere:["Vesperelle","Parure améthyste en tulle brodé et satin, fins anneaux argentés"],
 fennec:["Maison Bellambre","Corbeille grenat doublée, dentelle champagne et porte-jarretelles assorti"],
 martre:["Orée Minuit","Corbeille vert forêt, dentelle florale et jarretelles en élastique olive"],
 leoparde:["Rubis Atelier","Parure framboise en satin, bretelles graphite et bas fumés"],
 biche:["Lierre & Soie","Demi-bonnets en satin crème, broderie olive et porte-jarretelles coordonné"],
 civette:["Onde Nacrée","Plongeant bleu bleuet, bordures lavande et bas fumés"],
 lynx:["Terracotta Nocturne","Satin cuivre, broderie bleu nuit et porte-jarretelles fin"],
 hermine:["Jade de Nuit","Corbeille marine, broderies émeraude et fine bande de satin"],
 zibeline:["Satin d’Ambre","Demi-bonnets en satin noir, dentelle bronze et jarretelles ambre"],
 chacale:["Méridienne Velours","Satin rosé, bords bleu nuit et ensemble de bas assorti"]
};
const stationRebelWardrobe={
 renarde:["Obsidienne Rouge","Plongeant noir doublé, dentelle grenat, bretelles rouges et bas noirs","#ed7474"],
 louve:["Écarlate Boréale","Satin cobalt, fines bretelles écarlates et bord de bas lie-de-vin","#9f98ff"],
 panthere:["Rouge Vesper","Corbeille carmin, anneaux or rose et bas bordeaux","#f277a5"],
 fennec:["Minuit Pourpre","Plongeant aubergine et noir, élastique satiné et bas à bord pourpre","#d88ef5"],
 martre:["Jade Foudroyant","Parure noire, bretelles jade et bas graphite","#7ee7c1"],
 leoparde:["Braise Noire","Dentelle vermillon sur doublure noire, bas à bord rouge","#ff8c81"],
 biche:["Cerise de Bronze","Satin cerise noire, anneaux bronze et bas foncés à bord rubis","#e99187"],
 civette:["Néon Carmin","Satin indigo, fines bretelles rouge à lèvres et régleurs argentés","#b6a0fa"],
 lynx:["Cendre Ardente","Parure obsidienne, coutures cuivre et bas anthracite","#ff916d"],
 hermine:["Rose Infernale","Rose vif, tulle violet en bordure et bas à bord lilas","#fb9cec"],
 zibeline:["Nuit d’Ambre","Satin noir, dentelle ambre et bord festonné","#f1b57d"],
 chacale:["Or de Minuit","Plongeant rubis à fines bretelles dorées, culotte et bas charbon","#edad9a"]
};
const stationArtPath=(key,mode)=>`/assets/cast/${key}${mode==="rebel"?"-rebel":""}.avif?v=coupe-1`;
function stationHeroArt(key,mode){
 const src=stationArtPath(key,mode);
 return `<div class=cast-stage aria-hidden=true><i></i><img alt="" src="${src}" decoding=async></div>`;
}
const stationVisualLabels={glam:"En poste",rebel:"Mode rebelle",sulk:"En retrait"};
const stationAnimations={
 answer:[{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],
 arrival:[{opacity:.72,transform:"translateY(7px)"},{opacity:1,transform:"translateY(0)"}],
 outfit:[{opacity:.62},{opacity:1}],
 mood:[{opacity:.56,transform:"translateY(3px)"},{opacity:1,transform:"translateY(0)"}],
 open:[{opacity:.7,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}]
};
const stationMotionJobs=new WeakMap();
function stationMotion(node,kind){
 if(!node?.animate||!Object.hasOwn(stationAnimations,kind)||document.documentElement?.dataset.voltMotion==="reduced"||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 stationMotionJobs.get(node)?.cancel();
 stationMotionJobs.set(node,node.animate(stationAnimations[kind],{duration:kind==="arrival"?260:185,easing:"ease-out"}));
}
function stationRefreshOutfit(node,key,state){
 if(!node||!Object.hasOwn(stationWardrobe,key))return;
 const mode=state==="rebel"&&stationRebelWardrobe[key]?"rebel":"glam", art=node.querySelector(".station-portrait > .cast-stage img");
 const src=stationArtPath(key,mode), info=mode==="rebel"?stationRebelWardrobe[key]:stationWardrobe[key];
 if(art&&art.getAttribute("src")!==src){art.src=src;stationMotion(art,"outfit");}
 const title=node.querySelector(".station-fashion-name"),label=node.querySelector(".station-fashion-label");
 if(title&&title.textContent!==info[0])title.textContent=info[0];
 const collection=mode==="rebel"?"COLLECTION REBELLE":"COLLECTION PRIVÉE";
 if(label&&label.textContent!==collection)label.textContent=collection;
 node.style.setProperty("--ward-accent",mode==="rebel"?info[2]:castBook[key][2]);
}
const stationIntentLabels={brief:"Qu’est-ce qui se passe ?",next:"Par quoi commencer ?",mood:"Quelle est ton humeur ?",progress:"Quel est ton niveau ?",risk:"Qu’est-ce que je risque ?",cost:"Combien ça coûte ?",outfit:"Tu portes quoi ?",finance_options:"Comment financer mon projet ?",finance_reason:"Pourquoi ma tranche est à zéro ?",finance_tender:"Un appel d’offres peut-il m’aider ?",finance_aid:"Quelles aides puis-je demander ?",finance_file:"Puis-je demander un nouveau prêt ?",finance_compare:"Puis-je faire jouer les banques ?",finance_debt:"Est-ce utile de rembourser ?",finance_work:"Quel dossier bloque ?"};
const casualPrompts=["brief","next","risk","cost","mood","progress"];
function stationProposedQuestions(view){
 const focused={market:["finance_options","finance_reason","finance_tender","finance_aid","finance_file","finance_compare","finance_debt"],projects:["finance_work","finance_options","finance_aid","finance_tender"]};
 return [...(focused[view]??[]),...casualPrompts];
}
const stationThreads=new Map(), stationFold=new Set();
function stationFor(view,u={}){
 let v=adviserRoster[view];
 if(view==="market")v=[u.bankActive==="neon"?"civette":u.bankActive==="sillon"?"biche":"fennec","Conseillère de ton agence","Le crédit finance le projet, pas une marge qui n’existe pas."];
 if(!v)return null;
 const relation=u.agentMood,generation=relation?.generation??0;
 if(generation>0&&["plant","market","mining"].includes(view)){
  const alternate={plant:["renarde","chacale","lynx"],market:["civette","biche","fennec"],mining:["lynx","hermine","leoparde"]}[view];
  const character=alternate[(generation-1)%alternate.length];
  v=[character,v[1],v[2]];
 }
 const [portrait,role,hint]=v,[name,species,accent]=castBook[portrait],[brand,set]=stationWardrobe[portrait];
 return {view,key:view+":"+portrait+(relation?.state==="quit"?":vacant":""),portrait,role,hint,name,species,accent,brand,set};
}
const stationClean=x=>String(x??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
function stationTopic(x,view){
 const q=stationClean(x);
 if(view==="market"||view==="projects"){
  if(/appel\w* (?:d *)?offre\w*|marche\w* public|missions?/.test(q))return "finance_tender";
  if(/chang\w* (?:de )?banque|faire jouer|concurrence.*banque|compar\w*.*banque/.test(q))return "finance_compare";
  if(/tranche.*(?:0|zero|bloque|indisponible)|plafond|pourquoi.*(?:credit|pret|tirage)/.test(q))return "finance_reason";
  if(/subvention|aides? (?:de |publi|puis|pour)|(?:demande|eligib).*aides?/.test(q))return "finance_aid";
  if(/rembours|desendett|reduire.*dette/.test(q))return "finance_debt";
  if(/demand\w*.*(?:nouveau pret|nouveau credit)|monter.*dossier bancair|justificat.*credit|quel document.*pret/.test(q))return "finance_file";
  if(view==="market"&&/financ|plus de credit|(?:projet|porjet).*credit/.test(q))return "finance_options";
  if(view==="projects"&&/quel dossier|dossier.*bloqu/.test(q)&&!/\d/.test(q))return "finance_work";
 }
 if(/\b(quoi|comment) (tu )?(portes|habillee)|tenue|lingerie|marque|satin|corset/.test(q))return "outfit";
 if(/\bhumeur\b|\bboude[rs]?\b|\btu te sens\b|\btu vas bien\b|\ben forme\b|\bca va\b/.test(q))return "mood";
 if(/\bniveau\b|\bprogression\b|\bexperience\b|\bconfiance\b/.test(q))return "progress";
 if((view==="projects"&&/bloqu|financement|reprise|projet|cout du chantier/.test(q)||view==="market"&&/impay|arrier|offre.*sign|decaisse|liquidit|gel|suspend/.test(q))&&!/risqu|danger/.test(q))return "next";
 if(view==="fuels"&&/depot|lou[er]|location|livraison|fret/.test(q))return "next";
 if(/risqu|refus|danger|amende|fraud|perte|sanction|panne|coupur/.test(q))return "risk";
 if(/cout|prix|combien|marge|rendement|factur|frais|solde|budget|renta|tarif|interet/.test(q))return "cost";
 if(/^(bonjour|salut|coucou|bonsoir|merci)\b/.test(q)&&q.split(" ").length<=3)return "hello";
 if(/comment|commence|ensuite|conseil|etape|raccord|constru|installer|demarrer|ouvrir|calcul|quoi faire|que dois je faire|qu est ce que je (dois|peux) faire|par quoi|que faire|prochaine action|tuto|suivant|aide/.test(q))return "next";
 if(/bilan|situation|que se passe|etat|resume|actualite|aujourd hui|ca va|combien de temps|controle/.test(q))return "brief";
 if(({map:/altitude|meteo|vent|pluie|solaire|soleil|offshore|gisement|terrain|carte/,ops:/demande|production|stockage|veille/,projects:/permis|dossier|delai|chantier/,plant:/turbine|eolienne|usure|maintenance|reparer/,mining:/asic|minage|miner|machine|refroidiss|liquide|hangar|lot/,market:/tresorerie|dette|credit|banque|pret/,carbon:/quota|emission|carbone|co2/,cryptomarket:/bitcon|crypto|cours|vente|plateforme/,rivals:/action|opa|titre|societe|participation/,fuels:/gaz|fuel|fioul|petrole|stock|energie/,tenders:/mission|offre|marche/,arena:/zone|interconnexion|europe/,powerdesk:/contrat|couverture|livraison/})[view]?.test(q))return "brief";
 return "unknown";
}
const stationLink=(v,label)=>({v,label});
function stationAtlasNext(g,u,z){
 const t=stationData(g,u,z).site;
 const scope=typeof mapscope==="undefined"?"europe":mapscope;
 if(g.safety?.tab==="ops")return ["Commence par l’alerte réseau dans Conduite avant de lancer un chantier.",stationLink("ops","Ouvrir Conduite")];
 if(scope!=="local")return ["Ouvre Mes secteurs. Sélectionne un site, puis compare le vent, l’accès au chantier et le raccordement.",{action:"eu-local",label:"Ouvrir Mes secteurs"}];
 if(!t)return ["Choisis un repère sur la carte pour ouvrir le dossier de ce secteur.",null];
 if(t.link)return ["Le raccordement de "+t.name+" est déjà lancé. Consulte sa date dans le dossier du secteur.",{action:"station-sector-focus",id:t.z,label:"Voir le secteur"}];
 if(!t.owned&&!t.linked)return ["À "+t.name+", il te faut d’abord la concession. Vérifie si une offre est ouverte et compare son coût à celui du raccordement.",{action:"station-sector-focus",id:t.z,label:"Voir la concession"}];
 if(!t.linked)return ["La concession de "+t.name+" est acquise. Compare le devis de raccordement de "+stationMoney(t.cost)+" au budget de ton projet.",{action:"station-sector-focus",id:t.z,label:"Voir le raccordement"}];
 return [t.name+" est déjà raccordé. Compare l’éolien et le solaire dans l’étude d’implantation avant de déposer ton projet.",{action:"station-sector-focus",id:t.z,label:"Voir l’étude d’implantation"}];
}
function stationMood(view,x){
 const g=x?.game??{},m=x?.ui?.agentMood;
 if(m?.state==="quit")return "J’ai quitté le poste. L’assistance reprendra quand tu auras recruté une remplaçante.";
 if(m?.state==="sulk")return "Je boude : "+(m.detail||"je ne veux pas relancer une combine pour l’instant.");
 if(m?.state==="rebel")return "Je suis en mode rebelle. "+(m.detail||"J’attends le résultat de notre démarche.");
 if(g.safety?.tab===view||g.incident&&(view==="map"||view==="ops"))return "Je suis sur le qui-vive : il y a une alerte réseau.";
 if(m?.temper==="rebel"&&(m.trust??0)<3)return "Je suis d’attaque, mais je ne te fais pas encore complètement confiance.";
 return view==="map"?"Je suis de bonne humeur. On peut prendre le temps de comparer les sites.":"Je suis de bonne humeur et prête à t’aider.";
}
function stationAnswer(view,question,x,z){
 const topics=[...new Set(stationClean(question).split(/\bet\b/).map(part=>stationTopic(part,view)).filter(t=>t!=="unknown"))].slice(0,2);
 // Don't mistake a greeting joined to a question for a second practical intent.
 const useful=topics.filter(t=>t!=="hello"), chosen=useful.length?useful:topics;
 if(chosen.length<2)return stationReply(view,chosen[0]??"unknown",x,z,question);
 const replies=chosen.map(t=>stationReply(view,t,x,z,question));
 const links=stationUniqueLinks(replies.flatMap(r=>r.links??(r.link?[r.link]:[])));
 return {text:replies.map(r=>r.text).join(replies.some(r=>r.links?.length)?"\n\n":" "),link:links[0]??null,links};
}
const stationUniqueLinks=links=>[...new Map(links.filter(Boolean).map(l=>[[l.action,l.v,l.id,l.k,l.label].join(":"),l])).values()].slice(0,5);
function stationLinksBar(reply){
 const links=reply?.links?.length?reply.links:reply?.link?[reply.link]:[];
 return links.length?'<div class="station-response-actions" aria-label="Options proposées">'+links.map(stationReplyButton).join("")+'</div>':"";
}
function stationReplyButton(link){
 if(!link)return "";
 const allowed=["eu-local","station-work","station-sector-focus","station-project-focus","project-finance-budget","project-finance-review","project-credit-open","project-bank-open","bank-tab","term-review","term-schedule","station-fuel-focus","station-finance-draft"];
 const action=allowed.includes(link.action)?link.action:"view";
 const id=Number.isSafeInteger(link.id)?`data-id="${link.id}"`:"";
 const k=["credit","compliance","inbox","providers","statement","property","collateral"].includes(link.k)?`data-k="${link.k}"`:"";
 return button(action,e(link.label),action==="view"?`data-v="${e(link.v)}"`:`${id} ${k}`,"ghost");
}

const stationUnit=(n,u,d=1)=>Number.isFinite(n)?unit(n,u,d):"non renseigné";
const stationMoney=n=>Number.isFinite(n)?money(n):"non renseigné";
const stationData=(g,u,z)=>{
 const site=u.zones?.find(x=>x.z===z)??u.zones?.[0], projects=u.projects??[], plants=u.plants??[], permits=projects.filter(p=>p.stage==="approved"), cuts=plants.filter(p=>p.inspection);
 const shares=u.rivals?.filter(r=>!r.acquired)??[],workshop=u.workshop,assets=Array.isArray(workshop?.fleet)?workshop.fleet:[], bid=u.offers?.length??0;
 return {site,projects,plants,permits,cuts,shares,assets,bid};
};
const stationExact=n=>Number.isFinite(n)?unit(Math.ceil(n*1000-1e-7),"€",0):"non renseigné";
const stationTime=t=>Number.isInteger(t)&&typeof caseMoment==="function"?caseMoment(t):"au prochain relevé";
function stationPickProject(u,question=""){
 const projects=u.projects??[], q=stationClean(question);
 const id=q.match(/\b(?:dossier|projet|n) (\d+)\b/)?.[1];
 if(id)return projects.find(p=>p.seq===Number(id))??null;
 const named=projects.filter(p=>{const name=stationClean(p.name);return name.length>=6&&q.includes(name);});
 if(named.length)return named.at(-1);
 const prioritized=["blocked","approved","finance","permit","build"];
 return prioritized.map(k=>projects.filter(p=>p.stage===k).at(-1)).find(Boolean)??projects.at(-1);
}
function stationProjectAdvice(g,u,question="",topic="next"){
 const p=stationPickProject(u,question);
 if(!p)return {text:(u.projects?.length?"Je ne trouve pas ce dossier dans le registre.":"Pas de dossier à instruire. Compare d’abord les installations sur ton territoire ; ouvrir le financement ne débite rien."),link:u.projects?.length?{action:"station-work",label:"Revenir au registre"}:stationLink("plant","Comparer les installations"),urgent:false};
 const c=p.capital, label=(p.name??"Dossier")+" (#"+p.seq+")";
 const identify=(action,label)=>({action,label,id:p.seq});
 const out=(text,link,urgent=false)=>({text:label+" : "+text,link,urgent});
 const budget=identify("project-finance-budget","Voir le budget exact");
 const bank=identify("project-bank-open","Ouvrir Banque → Financements");
 const focus=identify("station-project-focus","Aller à ce dossier");
 const paused=g.speed===0&&!g.shift?" L’horloge est en pause.":"";
 if(topic==="risk"&&p.stage==="permit"){
  return out(Number.isFinite(p.permitRisk)?"Le risque de refus du permis est de "+stationUnit(p.permitRisk,"%",1)+" actuellement. Une pièce complémentaire peut le réduire, mais ne garantit rien.":"Le dossier est en instruction. Un créneau ne change pas la décision de fond.",focus);
 }
 if(c?.status==="aid-pending")return out("les aides ne sont pas encore confirmées. Décision attendue "+stationTime(c.aidPendingAt)+". Les "+stationExact(c.needed)+" restant à réserver n’intègrent que les aides déjà accordées."+paused,budget);
 const draw=c?.creditAvailable>=100&&!p.credit, gap=Math.max(0,c?.gap??0);
 const hold=c?.bankHold?.label?c.bankHold.label:c?.bankHold?"Le crédit est suspendu.":"";
 const pending=c?.bankRequest?" Demande bancaire en cours"+(c.bankDecisionAt>g.t?", réponse prévue "+stationTime(c.bankDecisionAt):"")+" ; ce n’est pas un encaissement.":"";
 if(c?.status==="cash-gap"||c?.status==="credit-confirmation"){
  const needs=(gap>0?"il manque "+stationExact(gap)+" sur la trésorerie. ":"Le crédit a été choisi, mais rien n’a été emprunté. ");
  if(draw){
   const remainder=gap-c.creditAvailable;
   return out(needs+"Tu peux examiner un tirage affecté jusqu’à "+stationExact(c.creditAvailable)+
    (remainder>0?". Même au maximum, il manquerait "+stationExact(remainder)+".":". Aucun tirage tant que tu ne confirmes pas."),identify("project-credit-open","Examiner le tirage affecté"),true);
  }
  if(hold||pending||c.status==="credit-confirmation")return out(needs+(hold?hold+" ":"Aucun tirage affectable n’est disponible.")+pending,bank,true);
  const eligible=(p.aidOptions??[]).filter(a=>a.eligible&&Number.isFinite(a.amount)).sort((a,b)=>b.amount-a.amount)[0];
  return out(needs+(eligible?"Tu peux examiner une aide via "+(eligible.label??({municipal:"la mairie",intercommunal:"l’intercommunalité",department:"le département",region:"la région",state:"l’État"})[eligible.key]??"ce guichet")+" jusqu’à "+stationExact(eligible.amount)+", sans garantie.":"Il n’y a pas de tirage affectable ni d’aide disponible sur ce dossier pour l’instant."),eligible?focus:bank,true);
 }
 if(c?.status==="ready")return out(c.needed>0?"Tu as assez de trésorerie pour réserver "+stationExact(c.needed)+". Vérifie le solde qui restera avant de confirmer.":"Le budget est couvert. Tu peux revoir la reprise, sans nouveau débit.",identify("project-finance-review","Examiner la reprise"),true);
 if(c?.status==="preparing")return out("montage financier en cours ; reste à réserver : "+stationExact(c.needed)+". "+(p.at>g.t?"Contrôle à "+stationTime(p.at)+".":"Le dossier attend le prochain calcul.")+paused,budget);
 if(p.stage==="approved")return out("le permis est accordé. Vérifie le délai de chantier et les fonds engagés avant de décider du lancement.",focus,true);
 if(p.stage==="permit"||p.stage==="build")return out((p.stage==="permit"?"permis en instruction":"chantier en cours")+(p.at>g.t?", échéance "+stationTime(p.at):"")+"."+paused,focus);
 if(p.stage==="done"&&p.connection){
  if(p.connection.on)return out("ouvrage en exploitation ; la télémétrie indique la production réelle.",stationLink("plant","Voir les installations"));
  return out(p.connection.needsHighVoltage?"ouvrage livré, mais la haute tension est requise. Étudie le tracé ou le renforcement du secteur.":"ouvrage livré, mais arrêté. Vérifie le raccordement et la mise en service.",stationLink(p.connection.needsHighVoltage?"connections":"plant",p.connection.needsHighVoltage?"Préparer la haute tension":"Voir les installations"));
 }
 return out(p.detail??"consulte le dernier état du dossier.",focus);
}
function stationFinanceChoices(view,g,u,topic,question){
 const c=u.credit??{},term=c.termBank??{},summary=u.financeGuide??{}, q=stationClean(question);
 const loans=term.loans??[],pending=u.funding,offer=term.offer,minimum=100;
 const available=Number.isFinite(c.available)?c.available:null;
 const lien=stationLink("market","Ouvrir Banque → Financements");
 const bank=view==="market"?{action:"bank-tab",k:"credit",label:"Voir Financements"}:lien;
 const providers=view==="market"?{action:"bank-tab",k:"providers",label:"Comparer les banques"}:stationLink("market","Ouvrir la Banque");
 const projectLink=stationLink("projects","Ouvrir les dossiers de projet");
 const missionLink=stationLink("tenders","Voir les appels d’offres");
 const p=view==="projects"?stationPickProject(u,question):stationPickProject({projects:summary.projects??[]},question);
 const aid=p?.aid??p?.aidOptions?.filter(a=>a.eligible)??[];
 const gap=p?.gap??p?.capital?.gap, aidValue=[...aid].sort((a,b)=>b.amount-a.amount)[0];
 const focus=p&&view==="projects"?{action:"station-project-focus",id:p.seq,label:"Voir ce dossier"}:projectLink;
 const afterHelp=aidValue?("Sur "+p.name+", je vois une aide possible jusqu’à "+stationExact(aidValue.amount)+" ("+(aidValue.label??({municipal:"mairie",intercommunal:"intercommunalité",department:"département",region:"région",state:"État"})[aidValue.key]??"guichet public")+"). Rien n’est garanti."):
  p?.aidPending?"Une réponse à une demande d’aide est attendue. Ne compte pas la somme avant l’accord.":"Ouvre le dossier pour comparer les aides de la commune, des collectivités et de l’État.";
 const out=(text,links)=>{const xs=stationUniqueLinks(links);return {text,link:xs[0]??null,links:xs};};
 const fileReady=view==="market"&&u.difficulty==="realistic"&&!pending&&!offer&&!term.arrears&&!c.status?.reason&&(c.room??0)>=500&&g.t>=(u.fundingAgain??0)&&g.cash>=40;
 const draft=fileReady?{action:"station-finance-draft",label:"Ouvrir l’étude sans frais"}:null;
 const bankWhy=term.arrears?"Une échéance est impayée : la banque bloque les nouveaux tirages jusqu’au règlement.":
  c.status?.reason?"La ligne est suspendue : "+(c.status.label??"consulte l’avis du service des risques."):
  Number.isFinite(u.debt)&&Number.isFinite(u.limit)&&u.debt>=u.limit?
    (u.difficulty==="realistic"&&u.limit===0&&u.debt===0?"Aucune ligne de crédit ne t’a encore été accordée.":"Ta dette de "+stationMoney(u.debt)+" atteint ou dépasse le plafond de "+stationMoney(u.limit)+"."):
  available!==null&&available<minimum?"La ligne ne laisse pas assez de marge pour un tirage de 100 k€, le minimum.":"Je n’ai pas assez d’informations ici pour confirmer la cause du blocage.";
 const restriction=available===0?bankWhy:available!==null&&available>=minimum?"Tu peux mobiliser au plus "+stationMoney(available)+" au relevé actuel, pas davantage d’un coup.":bankWhy;
 if(topic==="finance_work")return out(stationProjectAdvice(g,u,question).text,[focus,bank,missionLink]);
 if(topic==="finance_tender"){
  const m=summary.missions?.[0];
  const opportunities=summary.missionActive?"Un marché est déjà en cours ; termine-le ou consulte ses conditions avant d’en prendre un autre.":
   m?"Exemple ouvert : « "+m.name+" », caution de "+stationMoney(m.bond)+" et jusqu’à "+stationMoney(m.award)+" si tu remplis le contrat. Ce n’est pas une marge : retire les achats, le transport et les autres coûts.":
   "Dans Missions, vérifie le volume, la caution, le délai et le prix avant de signer. Tu encaisses seulement si tu remplis le contrat.";
  return out("Un appel d’offres public ne relève pas ton plafond. Il peut rapporter plus tard, mais il immobilise une caution maintenant. "+opportunities+
   "\n\nSi tu veux plutôt mettre les banques en concurrence, compare leurs offres : ce n’est pas un appel d’offres public. "+(Number.isFinite(u.debt)&&u.debt>0?"Le transfert exige d’abord de solder les dettes.":""),[missionLink,focus,providers,bank]);
 }
 if(topic==="finance_compare")return out("Comparer les banques peut te montrer un meilleur taux ou un autre plafond. "+
  (Number.isFinite(u.debt)&&u.debt>0?"Mais tu ne peux pas changer de banque avec "+stationMoney(u.debt)+" de dette : le transfert exige de la solder. Ne rembourse pas à l’aveugle juste pour changer d’agence.":"Vérifie aussi les demandes en cours et les frais de transfert.")+" La comparaison ne débloque pas de liquidités.",[providers,bank,focus]);
 if(topic==="finance_aid")return out(afterHelp+(gap>0?" Écart de trésorerie du dossier : "+stationExact(gap)+".":"")+" Une aide accordée réduit le budget du projet ; elle ne verse pas de liquidités libres.",[focus,bank,missionLink]);
 if(topic==="finance_debt")return out(restriction+" Rembourser du capital peut libérer de la place sur une ligne non suspendue, mais consomme la même trésorerie tout de suite. Ce n’est pas de l’argent neuf. Compare d’abord la réserve d’exploitation et ton échéancier.",[bank,focus,missionLink]);
 if(topic==="finance_file"){
  const why=draft?"Tu peux faire l’étude du dossier sans frais, avec deux justificatifs cohérents. Le dépôt coûte 40 k€, la réponse prend 48 h simulées et peut être négative.":
   pending?"Un dossier est déjà en instruction. Sa réponse ne vaut pas encaissement.":
   offer?"Une offre attend déjà une décision. Examiner l’offre ne signe ni ne verse le prêt.":
   u.difficulty&&u.difficulty!=="realistic"?"Le dépôt d’une nouvelle étude bancaire est réservé au mode réaliste. Dans ta partie, il faut travailler avec le plafond existant ou réduire le besoin du projet.":
   term.arrears||c.status?.reason?bankWhy:"La banque ne peut pas étudier un nouveau dossier immédiatement : vérifie le délai, le plafond restant ou les frais.";
  return out(why,[draft,offer?.canAccept?{action:"term-review",id:offer.id,label:"Examiner l’offre"}:bank,focus,missionLink]);
 }
 const name=p?.name?("Pour « "+p.name+" », "+(gap>0?"il manque "+stationExact(gap)+" à ce relevé. ":"ouvre le budget avant d’engager les travaux. ")):"";
 const cash=Number.isFinite(g.cash)?" Trésorerie : "+stationMoney(g.cash)+".":"";
 const drawNote=available!=null&&available>=minimum?(gap>available?" Même au tirage maximal, il manquerait "+stationExact(gap-available)+".":" Un tirage est à examiner dans Financements ; il augmente la dette."):
   draft?" Une nouvelle étude bancaire est accessible sans frais tant que tu ne déposes pas.":pending?" Une demande est déjà en cours ; ne compte pas sur les fonds avant décision.":offer?" Tu as une offre à examiner ; elle ne vaut pas versement.":" Ne compte pas sur un tirage indisponible.";
 if(topic==="finance_reason"||topic==="finance_options")return out(
  restriction+cash+" "+name+"\n\n1. Vérifie le budget et les aides. "+afterHelp+
  "\n2. Compare un modèle moins cher ou diffère le chantier pour garder de la trésorerie. "+
  drawNote+
  "\n3. Regarde les missions si tu peux tenir le contrat sans trop immobiliser de fonds : elles ne financent pas directement le chantier.",
  [focus,stationLink("plant","Comparer des modèles moins chers"),draft??bank,missionLink]);
 return null;
}
// Recommendations use the play snapshot only. No button below submits an order.
const stationBankSection=()=>typeof vdBankTab==="undefined"?null:vdBankTab;
function stationBankContextAdvice(g,u,section){
 const link=(k,label)=>({action:"bank-tab",k,label});
 const back=label=>({action:"station-work",label});
 const out=(text,link,urgent=false)=>({text,link,urgent});
 const q=u.cashRunway, seven=q?.horizons?.find(h=>h.days===7), thirty=q?.horizons?.find(h=>h.days===30);
 const c=u.credit??{}, term=c.termBank??{}, property=u.propertyPending, bill=u.propertyBill;
 const labels={overview:"Voir le relevé",statement:"Revenir au relevé",property:"Revenir au foncier",collateral:"Voir les garanties",providers:"Revenir au comparatif"};
 if(section==="property"){
  if(bill?.overdue)return out("Régularise d’abord le solde immobilier impayé de "+stationMoney(bill.total)+". Le compte doit pouvoir absorber le prélèvement.",back(labels.property),true);
  const old=(u.propertyHeld??[]).map(x=>x.rent).filter(n=>Number.isFinite(n)&&n>=0), total=old.reduce((a,b)=>a+b,0);
  if(old.length&&total>0)return out("Avant de changer de siège, ajoute "+stationMoney(total)+" / 30 jours simulés au budget : ces anciens biens restent à ta charge.",back(labels.property));
  if(property?.stage==="ready")return out("Le nouveau siège est prêt. Compare ses charges au siège en service avant de confirmer l’emménagement.",back(labels.property));
  if(property?.stage==="approved")return out("Le permis est accordé. Vérifie le coût des travaux et les prochaines échéances avant de lancer le chantier.",back(labels.property));
  return out("Compare le paiement initial, les travaux et les charges à 30 jours avant d’ouvrir un nouveau dossier immobilier.",back(labels.property));
 }
 if(section==="collateral"){
  const desk=u.cryptoCollateral, active=desk?.activeLoans?.reduce((top,l)=>(l.shortfall??0)>(top?.shortfall??-1)?l:top,null)??desk?.active;
  if(active){
   if(active.shortfall>0)return out("La garantie "+(active.ticker??"active")+" manque de "+stationMoney(active.shortfall)+" de couverture au cours actuel. Contrôle les échéances et le coût du solde ; la valeur peut encore baisser.",link("credit","Voir les échéances"),true);
   if(active.covered==null)return out("Couverture actuelle non vérifiable : attends une cotation avant de te fonder sur cette garantie.",back(labels.collateral));
   return out("Des unités sont déjà bloquées. Compare leur couverture à l’encours restant et vérifie les échéances avant de décider de solder.",link("credit","Voir les échéances"));
  }
  if(desk?.blocker)return out(desk.blocker,link("credit","Vérifier le financement"),true);
  const top=(desk?.options??[]).filter(o=>Number.isFinite(o.max)&&o.max>=1).sort((a,b)=>b.max-a.max)[0];
  return out(top?"La banque affiche jusqu’à "+stationMoney(top.max)+" sur "+top.label+" au cours actuel. Ce plafond n’est pas un montant prudent : simule moins, puis contrôle l’échéance et l’effet d’une baisse du cours.":"Aucun plafond vérifié n’est mobilisable ici. Ne compte pas cette garantie dans ton budget.",back(labels.collateral));
 }
 if(section==="credit"||section==="providers"){
  if(term.arrears||term.offer||c.status?.reason||u.funding||u.bankAudit)return null;
  const loans=(term.loans??[]).filter(l=>l.balance>0&&Number.isFinite(l.next?.interest)).sort((a,b)=>b.next.interest-a.next.interest);
  if(section==="credit"&&loans.length){
   const l=loans[0];
   return out("Regarde d’abord le prêt nº "+l.id+" : "+stationMoney(l.next.interest)+" d’intérêts au prochain prélèvement"+(loans.length>1?", c’est le plus élevé des prêts affichés":"")+". Vérifie le coût restant dans l’échéancier ; le rachat proposé ici vise l’ancienne ligne, pas ce prêt.",{action:"term-schedule",id:l.id,label:"Examiner l’échéancier"});
  }
  const d=u.refinance;
  if(d?.amount>=100){
   return out(d.offers?.some(o=>o.ok)?"Compare les offres sur l’ancienne ligne : frais de signature, intérêts sur toute la durée et trésorerie après la première mensualité. Une mensualité inclut du capital ; ne la compare pas aux seuls intérêts actuels.":(d.block||"Aucune offre n’est admissible à ce relevé. Inspecte les conditions avant de faire un budget sur ce refinancement."),section==="providers"?back(labels.providers):link("providers","Comparer les banques"),!!d.block);
  }
  return out(section==="providers"?"Compare les frais de transfert et les conditions du nouveau compte. Les prêts à échéances ne sont pas repris par un simple changement de banque.":"Vérifie le calendrier de remboursement avant de mobiliser la ligne : le tirage augmente la dette.",section==="providers"?back(labels.providers):link("statement","Vérifier les échéances"));
 }
 if(section==="overview"||section==="statement"){
  if(section==="overview"&&(term.arrears||term.offer||c.status?.reason||u.funding||u.bankAudit))return null;
  const mark=section==="statement"?back(labels.statement):link("statement",labels.overview);
  if(thirty?.low<0)return out("Le point bas prudent atteint "+stationMoney(thirty.low)+(thirty.lowAt!=null?" à "+stationTime(thirty.lowAt):" à J+30")+". Garde de la trésorerie et diffère les nouveaux engagements non urgents.",mark,true);
  const next=(q?.events??[]).find(x=>x.amount>0);
  if(next)return out("Réserve "+stationMoney(next.amount)+" pour « "+next.label+" »"+(next.at!=null?" à "+stationTime(next.at):"")+". Les créances datées ne sont pas encore encaissées.",mark);
  if(seven?.charges>0)return out("Garde "+stationMoney(seven.charges)+" pour les engagements des sept prochains jours. Vérifie leurs dates dans le relevé.",mark);
  return out("Avant un nouveau paiement, compare le point bas prudent à J+30 avec ta caisse libre. Ne compte ni une créance non encaissée ni le plafond de crédit comme de l’argent disponible.",mark);
 }
 return null;
}
function stationBankAdvice(g,u,topic="next"){
 const section=stationBankSection();
 if(topic==="next"||topic==="brief"){
  const context=stationBankContextAdvice(g,u,section);
  if(context)return topic==="next"?context:{text:context.text,link:null};
 }
 const bank={action:"bank-tab",k:"credit",label:"Voir Financements"};
 const compliance={action:"bank-tab",k:"compliance",label:"Voir les justificatifs"};
 const c=u.credit??{},term=c.termBank??{},o=term.offer;
 const position="Trésorerie : "+stationMoney(g.cash)+". Dette : "+stationMoney(u.debt)+". Tranche disponible : "+stationMoney(c.available)+".";
 const out=(text,link=bank,urgent=false)=>({text,link,urgent});
 if(term.arrears){
  const late=(term.loans??[]).filter(l=>l.lateSince!=null).sort((a,b)=>a.lateSince-b.lateSince)[0], amount=late?.next?.total;
  const gap=Number.isFinite(g.cash)&&Number.isFinite(amount)?Math.max(0,amount-g.cash):null;
  return out("Une échéance est impayée"+(Number.isFinite(amount)?" : "+stationExact(amount):"")+". "+(gap>0?"Il manque "+stationExact(gap)+" en trésorerie pour ce prélèvement. ":gap===0?"La trésorerie couvre cette échéance au relevé actuel. ":"")+"Pas de nouveau financement tant que l’impayé subsiste.",bank,true);
 }
 if(c.status?.reason)return out("Nouveaux financements suspendus. "+(c.status.label??"Consulte le service des risques.")+" "+position,bank,true);
 if(o){
  const text="Offre de "+stationMoney(o.amount)+" à signer, mensualité de "+stationMoney(o.payment)+", valable jusqu’à "+stationTime(o.expires)+". Les fonds ne sont pas encaissés avant la signature.";
  return out(text+(o.canAccept?"":" La signature est actuellement indisponible : vérifie la réserve et la situation du compte."),
   o.canAccept?{action:"term-review",id:o.id,label:"Examiner l’offre"}:bank,true);
 }
 if(u.funding)return out((u.funding.kind==="grant"?"Aide en instruction":"Dossier de crédit en instruction")+(u.funding.at>g.t?" jusqu’à "+stationTime(u.funding.at):"")+". Une demande n’alimente pas la trésorerie. "+position,bank);
 if(u.bankAudit&&topic!=="cost")return out("La banque attend des justificatifs. Vérifie les pièces demandées avant de déposer une nouvelle demande.",compliance,true);
 if(topic==="risk")return out("Un dossier peut être refusé et ses frais ne sont pas remboursés. Une offre non signée ne constitue ni une dette ni de l’argent disponible.");
 if(topic==="cost")return out("Taux de la ligne : "+stationUnit(Number.isFinite(u.loanRate)?u.loanRate*100:null,"%",2)+" annuel. La tranche disponible est "+stationMoney(c.available)+".");
 if(c.available===0&&topic==="next")return stationFinanceChoices("market",g,u,"finance_options","");
 return out(position+" La tranche disponible n’est pas un fonds sur ton compte.");
}
function stationFuelAdvice(g,u,z,question=""){
 const infra=u.gasInfra, picked=typeof gasTerritory==="undefined"?null:gasTerritory, sites=infra?.sites??[];
 const words=stationClean(question);
 const site=sites.find(s=>stationClean(s.label).length>=4&&words.includes(stationClean(s.label)))??sites.find(s=>s.z===picked)??sites.find(s=>s.z===z)??sites[0];
 if(!site)return {text:"Vérifie le stock réellement livré avant de mettre en route une centrale ou une ferme autonome.",link:stationLink("carbon","Voir les quotas")};
 const fuel=/hydrogene|\bh2\b/.test(words)?"h2":/fioul|petrole|diesel/.test(words)?"oil":/gaz/.test(words)?"gas":typeof gasFocus!=="undefined"?gasFocus:"gas";
 const k={gas:"depot",oil:"oilDepot",h2:"h2Depot"}[fuel],d=site[k],design=infra.design?.[k];
 const link={action:"station-fuel-focus",label:"Comparer les dépôts et livraisons"};
 if(!d&&design&&Number.isFinite(design.rent)){
  return {text:site.label+" : construire coûte "+stationMoney(design.cost)+", louer coûte "+stationMoney(design.rent)+" par période de 30 jours simulés. Louer limite la sortie de trésorerie initiale. Si tu laisses le bail expirer, le stock est conservé mais immobilisé.",link};
 }
 if(d?.expired)return {text:site.label+" : le bail est expiré. Le stock est toujours là mais aucune livraison ou sortie n’est possible avant renouvellement.",link,urgent:true};
 if(d)return {text:site.label+" : le dépôt "+(d.at>g.t?"est encore en préparation":d.on?"est en service":"est à l’arrêt")+". La garde du marché et les commandes en route ne sont pas du combustible disponible pour ton groupe.",link};
 return {text:site.label+" : aucun dépôt de cette filière. Compare le coût d’installation et la capacité avant de commander.",link};
}
function stationTopics(view,g,u,z,question=""){
 const {site,projects,plants,permits,cuts,shares,assets,bid}=stationData(g,u,z);
 const l=stationLink;
 const regional=typeof mapscope!=="undefined"&&mapscope!=="local", hubs=u.hubs?.filter(h=>typeof mapscope==="undefined"||mapscope!=="france"||h.country==="France")??[], hub=regional?(hubs.find(h=>h.id===(euroInspect??g.hq))??hubs[0]):null;
 const net=stationUnit(g.shortage,"MW",1), treasury=stationMoney(g.cash);
 switch(view){
 case "map":return {
  brief:hub?hub.name+" · Vent moyen du rejeu : "+stationUnit(hub.climate?.wind,"m/s")+" ; ensoleillement moyen : "+stationUnit(hub.climate?.sun,"kWh/m²/j")+". Ouvre Mes secteurs pour chiffrer tes chantiers.":site?"Sur "+site.name+", le vent simulé est à "+stationUnit(site.weather?.wind,"m/s")+" et l’ensoleillement à "+stationUnit(site.weather?.ghi,"W/m²",0)+". Le secteur est "+(site.linked?"raccordé.":"à raccorder ou à acquérir."):"Choisis d’abord un repère sur la carte. Tu pourras comparer les secteurs avant de déposer un projet.",
  next:stationAtlasNext(g,u,z),
  risk:"Les mesures réelles prises au point décrivent le terrain, pas les conditions garanties en campagne. Un bon vent ne rattrape pas toujours un accès cher ni une ligne saturée. L’éolien en mer exige un secteur littoral et un raccordement haute tension.",
  cost:hub?"Les devis détaillés concernent les concessions, dans Mes secteurs. Cette vue compare les implantations.":site?(site.linked?"Le secteur est déjà raccordé. Le raccordement propre à l’installation reste une étape distincte.":"Raccorder "+site.name+" coûte "+stationMoney(site.cost)+", hors achat de la concession et chantier."):"Il faut un secteur sélectionné pour chiffrer une liaison."};
 case "ops":return {
  brief:"On produit "+stationUnit(g.output,"MW")+" pour une demande de "+stationUnit(g.demand,"MW")+". "+(g.incident?"L’interconnexion est sous incident.":"Déficit non servi : "+net+"."),
  next:[g.incident?"Regarde la capacité restante et lis l’avis d’intervention avant de dépenser.":"Compare puissance et demande. Si le manque dure, le simple stockage ne suffira pas.",l("map","Ouvrir le réseau")],
  risk:"La batterie se vide et une décharge réserve une partie de la ligne. Un arrêt d’exploitation ne suspend ni les engagements ni les frais.",
  cost:"Le prix d’électricité appliqué est de "+stationUnit(g.price,"€/MWh",2)+". Les achats incluent des frais, distincts du prix de référence."};
 case "projects":{
  const advice=stationProjectAdvice(g,u,question), risk=stationProjectAdvice(g,u,question,"risk");
  return {brief:[advice.text,advice.link],next:[advice.text,advice.link],risk:[risk.text,risk.link],cost:[advice.text,advice.link]};
 }
 case "plant":return {
  brief:cuts.length?cuts.length+" ouvrage(s) sous contrôle, donc sans production. L’arrêt et les frais sont visibles dans leur fiche.":plants.length?plants.length+" ouvrage(s) au parc. Les fiches séparent chantier, raccordement, exploitation, contrôle et maintenance.":"Ton parc est vide. Choisis une concession avant d’engager un chantier.",
  next:["Un chantier livré ne s’allume pas tout seul. Commande le raccordement, attends sa fin et démarre l’ouvrage.",l("projects","Voir les dossiers")],
  risk:"Une réparation arrête la production. L’atelier local laisse plus d’usure que le constructeur. Une faveur sous contrôle peut engendrer une amende différée.",
  cost:"Ouvre Comparer les devis sur l’ouvrage : le prix et l’usure restante dépendent de son état. Compare aussi la durée de production que tu sacrifies."};
 case "mining":return {
  brief:assets.length?"Le registre contient "+assets.length+" lot(s). Vérifie à la fois la puissance, la disponibilité et la période d’engagement.":"Pas de lot au registre. Compare un devis avec et sans hébergement avant de signer.",
  next:["En propre : hangar, avis municipal, travaux, machines, raccordement, démarrage. En colocation, lis d’abord le tarif et les garanties.",l("map","Comparer les secteurs")],
  risk:"La crypto baisse parfois pendant que l’électricité reste chère. Le refroidissement change la puissance à la prise ; lis le PUE et les limites du hangar.",
  cost:"Le devis sépare matériel, installation, refroidissement et charges en fonctionnement. Compare la marge à ton coût électrique, pas au seul prix de la machine."};
 case "market":return Object.fromEntries(["brief","next","risk","cost"].map(topic=>{
  const advice=stationBankAdvice(g,u,topic);return [topic,[advice.text,advice.link]];
 }));
 case "rivals":return {
  brief:shares.length?shares.length+" valeur(s) indépendante(s) négociable(s). Le cours change avec la partie ; on achète une participation, pas un contrôle immédiat.":"Aucune valeur indépendante n’est à négocier.",
  next:["Ouvre un titre, compare le prix de revient, le gain latent et le net de cession avant toute opération.",l("marketref","Voir les repères réels")],
  risk:"L’écart de cours peut s’inverser et la cession coûte du courtage. Une OPA et une fusion ont leurs propres conditions.",
  cost:"Les tickets affichent le montant total du bloc et ses frais. Regarde le net de cession et pas seulement la hausse du dernier cours."};
 case "cryptomarket":return {
  brief:"Compare la paire, le coût d’achat, le net de vente et la disponibilité du règlement. Le portefeuille reste celui de ta partie.",
  next:["Choisis d’abord une place selon ses frais et limites, puis un actif. Compare l’aller-retour avant de passer ton ordre.",l("marketref","Voir les références crypto")],
  risk:"La profondeur disponible et la clôture du règlement peuvent gêner une vente. Référence de jeu et prix au guichet diffèrent.",
  cost:"Le carnet donne achat et vente. La commission seule ne représente pas l’écart complet."};
 case "carbon":return {
  brief:"Solde de quotas : "+stationUnit(u.carbon?.bank,"t",0)+". Émissions directes au rythme actuel : "+stationUnit(u.directHourly,"t/h",2)+".",
  next:["Compare le solde aux émissions prévues avant la restitution. Un groupe autonome de minage brûlant du combustible est aussi concerné.",l("fuels","Voir le coût des combustibles")],
  risk:"Un manque à la clôture peut créer une pénalité, sans effacer le déficit de quotas.",
  cost:"Le cours de référence de la campagne est de "+stationUnit(u.prices?.co2,"€/t",2)+". L’ordre d’achat et celui de vente ne sont pas au même net."};
 case "fuels":{
  const advice=stationFuelAdvice(g,u,z,question);
  return {
  brief:"Référence électricité : "+stationUnit(u.referenceSpot,"€/MWh",2)+". Ton prix d’achat rendu réseau est "+stationUnit(u.spotBuy,"€/MWh",2)+".",
  next:[advice.text,advice.link],
  risk:"Un contrat de combustible ne garantit pas un prix de vente de l’électricité. Rendement, transport et quotas peuvent rogner la marge.",
  cost:"Ajoute au combustible le coût du CO₂, puis ramène ce total au MWh électrique effectivement produit."};
 }
 case "arena":return {
  brief:(u.markets?.length??0)+" zone(s) à l’écran. Capacité d’import disponible : "+stationUnit(u.interchange,"MW",1)+".",
  next:["Compare le cours et l’écart avec ta zone, puis regarde s’il reste une capacité d’interconnexion.",l("powerdesk","Voir les contrats")],
  risk:"Un écart de prix ne se transforme pas automatiquement en arbitrage si ton groupe n’a pas accès à la zone.",
  cost:"Ton achat, frais inclus, vaut "+stationUnit(u.importPrice,"€/MWh",2)+". Compare ce montant au marché avant de décider."};
 case "powerdesk":return {
  brief:u.contract?"Contrat en cours : "+u.contract.name+". Vérifie la couverture avant d’ajouter un autre engagement.":"Vérifie le volume que tu peux tenir, y compris sous météo défavorable.",
  next:["Distingue le contrat de fourniture et la couverture d’achat : l’un t’engage à livrer, l’autre protège une partie du prix.",l("arena","Voir les prix par zone")],
  risk:"Une couverture ne crée ni volume, ni capacité de réseau. Une livraison insuffisante peut te faire perdre la prime.",
  cost:"Le prix d’import actuel est de "+stationUnit(u.importPrice,"€/MWh",2)+". Compare-le au prix fixe et à la puissance couverte."};
 case "tenders":return {
  brief:"Les appels d’offres ont des échéances. Lis le volume, le prix d’achat éventuel et la prime avant de candidater.",
  next:["Ouvre une proposition et lis d’abord ce que tu devras réellement livrer. Compare avec tes stocks ou un fournisseur.",l("fuels","Vérifier les stocks")],
  risk:"Le bénéfice théorique ne compte pas si tu ne peux pas fournir le volume dans les délais.",
  cost:"Prime moins coût de fourniture, transport et capacité immobilisée : c’est ce résultat que tu dois comparer."};
 case "advisory":return {
  brief:"Tu peux comparer "+bid+" type(s) d’audit. Aucun rapport ne passe la commande ou ne garantit le résultat.",
  next:["Choisis une décision coûteuse ou difficile à inverser. Demande un audit seulement si la réponse pourrait te faire changer d’avis.",l("market","Vérifier la trésorerie")],
  risk:"Multiplier les audits renchérit les honoraires. Le rapport ne voit pas les futurs résultats du moteur.",
  cost:"Les honoraires sont affichés avant chaque mandat. Garde une réserve pour l’exploitation plutôt que d’auditer chaque petit achat."};
 case "log":case "archive":case "sources":case "wiki":case "guide":case "marketref":return {
  brief:({log:(u.log?.length??0)+" ligne(s) d’exploitation récentes. Cherche l’événement juste avant l’effet.",archive:"Ce registre est daté. Il sert à comparer des conditions historiques, pas à prévoir demain.",sources:"Les séries, licences et hypothèses sont listées ici.",wiki:"Utilise le wiki pour retrouver une règle sans changer les réglages de partie.",guide:"Les leçons sont rejouables. Tu gardes tes décisions et la même campagne.",marketref:"Ces publications externes sont en lecture seule. Elles ne servent pas à exécuter tes ordres de jeu."})[view],
  next:["Cherche un terme, vérifie la date, puis ouvre l’écran qui te permet d’agir.",l(view==="wiki"?"ops":"wiki",view==="wiki"?"Revenir à la conduite":"Ouvrir le wiki")],
  risk:"Un relevé manquant ne veut pas dire zéro. N’en déduis pas une certitude sur la situation actuelle.",
  cost:"Consulter cet écran n’ajoute aucun frais au grand livre. Les commandes payantes passent par leur propre guichet."};
 default:return {};
 }
}
function stationReply(view,topic,x,z,question=""){
 const g=x?.game??{},u=x?.ui??{},a=stationFor(view,u);
 if(!a)return {text:"Aucun poste en ligne.",link:null};
 if((view==="market"||view==="projects")&&topic.startsWith("finance_")){
  const advice=stationFinanceChoices(view,g,u,topic,question);if(advice)return advice;
 }
 if(view==="market"&&topic==="next"&&!stationBankSection()&&u.credit?.available===0&&!u.credit?.termBank?.arrears&&!u.credit?.termBank?.offer&&!u.credit?.status?.reason&&!u.funding&&!u.bankAudit)
  return stationFinanceChoices(view,g,u,"finance_options",question);
 const options=stationTopics(view,g,u,z,question), look=u.agentMood?.state==="rebel"?stationRebelWardrobe[a.portrait]:stationWardrobe[a.portrait];
 const m=u.agentMood, progress=m?`Je suis niveau ${m.level??2}, ${(m.levelLabel??"autonome").toLowerCase()}. ${m.nextAt!=null?`Il me faut ${Math.max(0,m.nextAt-(m.progress??0))} bon(s) résultat(s) en procédure régulière pour passer au niveau suivant.`:"J’ai atteint mon dernier palier."} ${m.capacityHint??""}`.trim():"Mon poste n’a pas de niveau de recrutement. Je peux quand même t’aider à lire les données.";
 const response=topic==="progress"?progress:topic==="mood"?stationMood(view,x):topic==="outfit"?("Je porte la collection "+look[0]+" : "+look[1]+"."):topic==="hello"?("Bonjour. "+a.name+", "+a.role.toLowerCase()+". On regarde quoi ensemble ?"):topic==="unknown"?"Je ne reconnais pas cette question. Essaie un sujet de mon poste ou choisis une des questions proposées.":options[topic]??a.hint;
 return {text:Array.isArray(response)?response[0]:response,link:Array.isArray(response)?response[1]:null};
}
function stationAppend(view,question,x,z,topic){
 const a=stationFor(view,x?.ui);if(!a)return;
 question=String(question??"").trim().slice(0,220);if(!question)return;
 const history=stationThreads.get(a.key)??[];
 const reply=topic&&Object.hasOwn(stationIntentLabels,topic)?stationReply(view,topic,x,z):stationAnswer(view,question,x,z);
 history.push({question,...reply});stationThreads.set(a.key,history.slice(-6));
}
function stationReset(){stationThreads.clear();stationFold.clear();castLast=null;stationLookKey=null;stationLookMode="glam";stationLookDetail=false;}
const stationLookKeys=Object.keys(stationWardrobe);
let stationLookKey=null,stationLookMode="glam",stationLookDetail=false;
function stationLookbook(key,mode="glam",detail=false){
 const i=stationLookKeys.indexOf(key);if(i<0)return "";
 if(!stationRebelWardrobe[key])mode="glam";
 const [name,species,base]=castBook[key], [brand,set,rebelAccent]=(mode==="rebel"?stationRebelWardrobe:stationWardrobe)[key], accent=rebelAccent??base;
 const toggle=stationRebelWardrobe[key]?`<div class=group aria-label="Type de collection">${button("station-look-mode","Glamour",`data-k="glam" aria-pressed="${mode!=="rebel"}"`,mode!=="rebel"?"primary":"ghost")}${button("station-look-mode","Rebelle",`data-k="rebel" aria-pressed="${mode==="rebel"}"`,mode==="rebel"?"primary":"ghost")}</div>`:"";
 const index=(i+1).toString().padStart(2,"0");
 return `<div class=station-look data-look-mode="${mode==="rebel"?"rebel":"glam"}" data-look-detail="${detail}" style="--adviser:${accent}">
  <div class=station-look-art><span aria-hidden=true>${index}</span>${stationHeroArt(key,mode)}<small class=station-look-shot>${detail?"Détail de la parure":"Silhouette en pied"}</small></div>
  <section class=station-look-copy><p class=label>LES COLLECTIONS · ${index} / ${stationLookKeys.length}</p><h2>${e(brand)}</h2>
   <p class=station-look-model>Porté par ${e(name)} · ${e(species)}</p><p>${e(set)}.</p>${toggle}<div class=group>${button("station-look-detail",detail?"Revenir à la silhouette":"Zoom sur la parure",`aria-pressed="${detail}"`,"ghost")}</div>
   <label for=station-collection>Choisir une assistante</label><select id=station-collection>${stationLookKeys.map(k=>`<option value="${k}"${k===key?" selected":""}>${e(castBook[k][0])} · ${e((mode==="rebel"&&stationRebelWardrobe[k]?stationRebelWardrobe:stationWardrobe)[k][0])}</option>`).join("")}</select>
   <div class=group>${button("station-collection","Précédente",'data-k="prev"',"ghost")}${button("station-collection","Suivante",'data-k="next"',"ghost")}</div>
   ${button("close","Retour au poste","","primary")}
  </section></div>`;
}
function stationOpenLook(key,focus,mode=stationLookMode){
 if(!Object.hasOwn(stationWardrobe,key))return;
 stationLookKey=key;stationLookMode=mode==="rebel"&&stationRebelWardrobe[key]?"rebel":"glam";modal(stationLookbook(key,stationLookMode,stationLookDetail));
 stationMotion(document.querySelector("#modal .station-look-art .cast-stage"),"outfit");
 if(focus==="detail")document.querySelector("#modal [data-a=station-look-detail]")?.focus();
 else if(focus==="select")document.getElementById("station-collection")?.focus();
 else if(focus==="rebelle-mode")document.querySelector("#modal [data-a=station-look-mode][aria-pressed=true]")?.focus();
 else if(focus)document.querySelector(`#modal [data-a="station-collection"][data-k="${focus}"]`)?.focus();
}
document.addEventListener("change",ev=>{
 if(ev.target.id==="station-collection")stationOpenLook(ev.target.value,"select");
});
function stationRelation(view,x){
 const m=x?.ui?.agentMood;if(!m)return "";
 const level=m.level??2;
 const profile=m.temper==="rebel"?(m.trust>=3?"Rebelle · confiance gagnée":"Rebelle · à apprivoiser"):"En poste";
 return `<div class=station-grade><span class=station-temper>Niveau ${level} · ${e(m.levelLabel??m.profileLabel??"Confirmée")}</span><span class=station-temper>${profile} · confiance ${m.trust}/3</span>${m.nextAt!=null?`<meter min=0 max="${m.nextAt}" value="${m.progress??0}" aria-label="Progression vers le niveau suivant"></meter><small>Prochain niveau : ${e(m.nextLevelLabel)} · ${m.progress??0}/${m.nextAt}</small>`:""}${m.capacityHint?`<small>${e(m.capacityHint)}</small>`:""}</div>`+
 (m.state==="sulk"?`<p><strong>« Je boude. Pas d’autre combine pour l’instant. »</strong><br>${e(m.detail)}</p>${button("station-compliment","Lui faire un compliment","","ghost")}`:
 m.state==="rebel"?`<p><strong>MODE REBELLE</strong><br>${e(m.detail)}</p>`:
 m.detail?`<p>${e(m.detail)}</p>`:"");
}
function stationProfiles(m){
 return Array.isArray(m?.profiles)&&m.profiles.length?m.profiles:[{key:"agent",label:"Confirmée",fee:m.recruitFee,startingLevel:2,tolerance:m.tolerance,rebelChance:m.rebelChance,note:"Profil standard."}];
}
function stationRecruitMarkup(m,cash){
 return `<section class=station-recruitment><p class=label>RELÈVE / BUREAU DU PERSONNEL</p><h2>Choisir une remplaçante</h2><p>Compare le niveau de départ, le coût et le nombre d’erreurs tolérées. Le tempérament est révélé après le recrutement. Un profil rebelle tolère un incident de moins au départ.</p><div class=station-candidates>${stationProfiles(m).map(p=>`<article data-profile="${e(p.key)}"><p class=label>NIVEAU ${p.startingLevel}</p><h3>${e(p.label)}</h3><p>${e(p.note)}</p><dl><div><dt>Frais à l’embauche</dt><dd>${money(p.fee)}</dd></div><div><dt>Tolérance de base</dt><dd>${p.tolerance}</dd></div><div><dt>Risque de tempérament rebelle</dt><dd>${Math.round(p.rebelChance*100)} %</dd></div></dl>${button("station-recruit-select","Choisir "+e(p.label.toLowerCase()),`data-k="${e(p.key)}" ${cash<p.fee?"disabled":""}`,p.key==="agent"?"primary":"ghost")}</article>`).join("")}</div>${button("close","Annuler","","ghost")}</section>`;
}
const stationRecruitMin=m=>Math.min(...stationProfiles(m).map(p=>p.fee));
const stationRecruitHelp=(cash,min)=>cash<min
 ? "Trésorerie insuffisante : "+money(min)+" minimum, "+money(cash)+" disponibles."
 : "Compare les profils, leurs tarifs et le risque de tempérament rebelle avant de signer.";
function stationVacancy(a,x){
 const m=x.ui.agentMood,cash=x.game.cash,min=stationRecruitMin(m);
 return `<aside class=station-vacancy data-station="${a.key}" aria-label="Poste vacant"><div><p class=label>RELÈVE / POSTE VACANT</p><h2>${e(a.name)} a démissionné.</h2><p>${e(m.detail)} Les conseils et l’aide aux opérations clandestines sont suspendus. Les commandes normales restent disponibles.</p></div><div>${button("station-recruit","Comparer les profils",`aria-describedby="station-recruit-help" ${cash<min?"disabled":""}`,"primary")}<p id=station-recruit-help class=meta>${e(stationRecruitHelp(cash,min))}</p></div></aside>`;
}
function stationPriority(view,x,z){
 const g=x?.game??{},u=x?.ui??{}, d=stationData(g,u,z);
 if(g.safety?.tab&&g.safety.tab!==view&&(view==="map"||view==="ops"))return ["Urgence : consulte le poste concerné.",g.safety.tab,true];
 switch(view){
 case "map":return [typeof mapscope!=="undefined"&&mapscope==="local"?"Chiffre l’accès et la liaison avant de construire.":"Passe aux secteurs pour étudier un site.","map",false];
 case "ops":return [g.incident?"Traite la baisse de capacité de l’interconnexion.":g.shortage>.05?"Vérifie les clients non desservis et la réserve réseau.":"Compare la réserve disponible à la prochaine pointe.","ops",Boolean(g.incident||g.shortage>.05)];
 case "plant":return [d.cuts.length?"Lis l’avis de contrôle avant de redémarrer.":d.plants.some(p=>p.needsWire&&p.readyAt<=g.t)?"Un chantier livré attend son raccordement.":"Vérifie l’usure et les ouvrages à l’arrêt.","plant",Boolean(d.cuts.length)];
 case "projects":return [d.permits.length?"Permis prêt : à toi de lancer le chantier.":d.projects.some(p=>p.stage==="blocked")?"Financement bloqué : compare ta trésorerie au solde à mobiliser.":"Ouvre la phase active d’un dossier.",d.projects.some(p=>p.stage==="blocked")&&!d.permits.length?"market":"projects",Boolean(d.permits.length||d.projects.some(p=>p.stage==="blocked"))];
 case "mining":return [d.assets.length?"Passe en revue les lots et la puissance appelée.":"Chiffre un lot avant de commander.","mining",false];
 case "market":return [u.bankAudit?"Un contrôle demande tes justificatifs.":u.funding?"Regarde le délai et le montant de ton dossier.":"Vérifie la tranche disponible ou prépare le dossier de crédit.","market",Boolean(u.bankAudit)];
 case "carbon":return [(u.carbon?.bank??0)<0?"Déficit de quotas : compare le coût de régularisation.":"Compare le stock de quotas aux émissions attendues.","carbon",(u.carbon?.bank??0)<0];
 case "rivals":return [u.deal?"Une opération sur le capital est en instruction.":"Compare le dernier cours au prix de revient de ton bloc.","rivals",Boolean(u.deal)];
 case "powerdesk":return [u.contract?"Vérifie le taux de livraison avant l’échéance.":"Vérifie ta capacité de livraison avant de garantir un prix.","powerdesk",false];
 case "tenders":return ["Calcule la marge nette avant de répondre à un appel d’offres.","tenders",false];
 case "arena":return ["Compare le prix de ta zone et les capacités d’échange.","arena",false];
 case "fuels":return ["Vérifie tes stocks avant d’engager une production thermique.","fuels",false];
 case "cryptomarket":return ["Compare le prix d’achat et le net de cession sur la même place.","cryptomarket",false];
 case "advisory":return ["Réserve l’audit aux décisions que le rapport peut encore changer.","advisory",false];
 default:return ["Consulte les repères du poste avant de décider.",view,false];
 }
}
function stationPriorityMarkup(view,x,z){
 if(view==="map"){
  const [text,link]=stationAtlasNext(x?.game??{},x?.ui??{},z);
  return '<p class="station-priority-text"><span>PROCHAINE ÉTAPE</span> '+e(text)+'</p>'+stationReplyButton(link);
 }
 if(["projects","market","fuels"].includes(view)){
  const g=x?.game??{},u=x?.ui??{};
  const a=view==="projects"?stationProjectAdvice(g,u):view==="market"?stationBankAdvice(g,u):stationFuelAdvice(g,u,z);
  return `<p class="station-priority-text${a.urgent?" priority-warn":""}"><span>${a.urgent?"À TRAITER":"PRIORITÉ DU POSTE"}</span> ${e(a.text)}</p>${stationReplyButton(a.link)}`;
 }
 const [msg,route,urgent]=stationPriority(view,x,z);
 const scope=typeof mapscope==="undefined"?null:mapscope;
 const next=view==="map"&&route==="map"&&scope!=="local"?button("eu-local","Mes secteurs","","ghost"):
   route!==view?button("view","Ouvrir le poste",`data-v="${e(route)}"`,"ghost"):button("station-work","Voir dans ce poste","","ghost");
 return `<p class="station-priority-text${urgent?" priority-warn":""}"><span>${urgent?"À TRAITER":"PRIORITÉ DU POSTE"}</span> ${e(msg)}</p>${next}`;
}
let stationPending=null;
function stationReviewData(action,x){
 const g=x?.game??{},u=x?.ui??{},p=u.projects?.find(q=>q.seq===action.id), sector=u.zones?.find(q=>q.z===action.z);
 switch(action.type){
 case "build":{
  const q=u.catalog?.find(a=>a.k===action.k),budget=q?.quotes?.[action.z]?.cost??q?.cost;
  return ["Déposer le projet",q?.name??"Installation",Number.isFinite(budget)?`Budget chantier : ${money(budget)} ; acompte estimé : ${money(Math.min(1500,Math.round(.06*budget)))}.`:"Le coût dépend du secteur et de la filière.","Le dépôt ne lance pas les travaux. Il reste le financement, le permis et le raccordement."];
 }
 case "projectStart":return ["Lancer le chantier",p?.name??"Projet","Un ordre de service engage les travaux.","L’installation ne produira qu’après livraison, raccordement et démarrage."];
 case "projectExpress":{
  const q=p?.expressOffer,k=action.k;
  return ["Confirmer le créneau",p?.name??"Dossier",q?(k==="crypto"?"Débit de "+unit(q.crypto,u.fleetTicker??"Bitcon",4):"Coût : "+money(k==="broker"?q.broker:q.fee)):"Vérifie la disponibilité du créneau.",k==="broker"?"L’intermédiaire peut échouer. Ses honoraires restent dus.":"Le créneau raccourcit une étape, sans garantir le permis."];
 }
 case "link":return ["Commander le raccordement",sector?.name??"Secteur",sector?"Coût affiché : "+money(sector.cost):"La liaison mobilise un budget de travaux.","Un secteur raccordé n’allume pas automatiquement ses installations."];
 case "fleetOrder":return ["Commander le lot","Atelier de minage","Compare le matériel, le refroidissement et le coût du courant dans ton devis.","Le rendement n’est pas garanti. En propre, il faudra aménager, raccorder et démarrer."];
 case "tender":{
  const offer=u.offers?.find(o=>o.id===action.id);
  return ["Signer et immobiliser la caution",offer?.name??"Marché public",
   offer?"Caution : "+money(offer.bond)+" · règlement si livré : "+money(offer.award)+".":"Vérifie le volume et l’échéance de livraison.",
   offer?.priority?"Lot réservé à ton groupe avant la remise en concurrence. Un échec ou un abandon retire le mandat.":"Une prime ne couvre pas forcément le coût du fournisseur ni ton manque de capacité."];
 }
 case "contract":return ["Signer le contrat","Fourniture d’électricité","Compare la demande à la puissance que tu peux garantir.","En cas de livraison insuffisante, tu peux perdre la prime."];
 case "block":{
  const a=u.rivals?.find(r=>r.i===action.id);
  return ["Acheter la participation",a?.name??"Titre coté",a?"Montant du bloc, frais inclus : "+money(a.block):"Vérifie le ticket complet frais inclus.","Un bloc donne une participation, pas le contrôle. Le cours peut baisser."];
 }
 case "cryptoBuy":return ["Confirmer l’achat crypto",u.assets?.find(r=>r.ticker===action.k)?.label??"Actif numérique","Budget de l’ordre : "+money(action.amount)+".","La cotation de référence n’est pas ton prix d’exécution."];
 case "warehouseIntegrity":if(!["cash","crypto"].includes(action.k))return null;
  return ["Confier le mandat","Intermédiation clandestine","Le versement et les frais annoncés sont à risque.","Permis incertain. Un contrôle peut entraîner une amende et une perte de réputation."];
 case "shadowReply":if(action.k!=="accept")return null;
  return ["Confier le mandat","Intermédiation clandestine",u.shadow?"Mise à risque : "+money(u.shadow.stake)+".":"Toute la mise peut être perdue.","La contrepartie peut ne rien livrer. La banque peut aussi ouvrir un contrôle."];
 case "carbonBuy":return ["Acheter 500 quotas","Registre carbone",Number.isFinite(u.prices?.co2)?"Référence : "+unit(u.prices.co2,"€/t",2)+".":"Relis le prix du quota à l’écran.","Acheter couvre les émissions ; ça ne baisse pas les émissions de tes installations."];
 default:return null;
 }
}
function stationReview(payload,x,view){
 if(payload?.op!=="action"||!("action" in payload)||document.getElementById("modal")?.open)return false;
 const a=stationFor(view,x?.ui),r=stationReviewData(payload.action,x);
 if(!a||!r||x?.ui?.agentMood?.state==="quit")return false;
 stationPending={payload,view};
 const [go,title,term,risk]=r;
 modal(`<div class=station-review style="--adviser:${a.accent}"><div class=station-review-art>${castArt(a.portrait)}</div><section><p class=label>${e(a.name)} · VALIDATION DU POSTE</p><h2>${e(title)}</h2><p><strong>${e(term)}</strong></p><p>${e(risk)}</p><div class=group>${button("station-approve",e(go),"","primary")}${button("close","Revenir au dossier","","ghost")}</div></section></div>`);
 return true;
}
document.addEventListener("close",ev=>{if(ev.target.id==="modal"&&ev.target.querySelector(".station-review"))stationPending=null;},true);
function stationTranscript(a){
 const list=stationThreads.get(a.key)??[];
 return list.length?list.map(t=>`<li><span class=station-speaker>Toi</span><p>${e(t.question)}</p><span class=station-speaker>${e(a.name)}</span><p>${e(t.text)}</p>${stationLinksBar(t)}</li>`).join(""):`<li><span class=station-speaker>${e(a.name)}</span><p>${e(a.hint)} Écris-moi ou prends une question ci-dessous.</p></li>`;
}
function stationMarkup(view,x,z){
 const a=stationFor(view,x?.ui);if(!a)return "";
 if(x?.ui?.agentMood?.state==="quit")return stationVacancy(a,x);
 const moment=castMoment(view,a.hint,x?.game), brief=stationReply(view,"brief",x,z), folded=!stationFold.has(a.key), rebel=x?.ui?.agentMood?.state==="rebel"&&stationRebelWardrobe[a.portrait], mode=rebel?"rebel":"glam", name=rebel?stationRebelWardrobe[a.portrait][0]:a.brand;
 return `<aside class="station cast-tile" data-station="${a.key}" data-rebel="${x?.ui?.agentMood?.state??"glam"}" data-cast-hint="${e(a.hint)}" data-cast-key="${moment.key}" data-mood="${moment.mood}" style="--adviser:${a.accent}" aria-label="Parler à ${e(a.name)}">
 <div class=station-portrait><span class=station-fashion-label aria-hidden=true>${rebel?"COLLECTION REBELLE":"COLLECTION PRIVÉE"}</span><span class=station-bolt aria-hidden=true>ϟ</span>${stationHeroArt(a.portrait,mode)}<button type=button data-a=station-outfit aria-label="Voir la tenue de ${e(a.name)}"><span><span class=station-fashion-byline>ENSEMBLE SIGNÉ</span><strong class=station-fashion-name>${e(name)}</strong></span><small>Voir la tenue</small></button></div>
 <div class=station-info><header class=station-identity><span class=label>FURY · CONSEIL DU POSTE</span><span class=station-availability>${e(stationVisualLabels[x?.ui?.agentMood?.state]??"En poste")}</span><h2>${e(a.name)}</h2><p class=station-role>${e(a.role)}</p></header>
 <div class=station-priority>${stationPriorityMarkup(view,x,z)}</div>
 ${button("station-fold",folded?"Parler à "+e(a.name):"Masquer le dialogue",`aria-controls="station-exchange" aria-expanded="${!folded}"`,"primary")}
 <details class=station-diagnostics><summary>Contexte du poste</summary><div class=cast-dialogue aria-live=polite>${castDialogue(moment)}</div><p class=station-brief>${e(brief.text)}</p><div class=station-relation>${stationRelation(view,x)}</div></details></div>
 <div id=station-exchange class=station-exchange ${folded?"hidden":""}>
 <div class=station-exchange-head><h3>Parler à ${e(a.name)}</h3><small>Conversation de jeu</small></div>
 <ol class=station-transcript role=log aria-label="Dialogue du poste" aria-live=polite>${stationTranscript(a)}</ol>
 <div class=station-prompts aria-label="Questions proposées">${stationProposedQuestions(view).map(k=>button("station-ask",e(stationIntentLabels[k]),`data-k="${k}"`,"ghost")).join("")}</div>
 <form id=station-form><input aria-label="Écris à ${e(a.name)}" name=question type=text maxlength=220 placeholder="Pose une question sur ce poste…" autocomplete=off required><button type=submit class="btn primary">Envoyer</button></form>
 </div></aside>`;
}
function stationUpdate(view,x,z){
 const panel=document.getElementById("agency-panel");if(!panel)return;
 const a=stationFor(view,x?.ui), existing=panel.querySelector("[data-station]");
 if(!a){panel.replaceChildren();return;}
 if(existing?.dataset.station!==a.key){
  panel.innerHTML=stationMarkup(view,x,z);
  const log=panel.querySelector(".station-transcript");if(log)log.scrollTop=log.scrollHeight;
  stationMotion(panel.querySelector(".station-portrait > .cast-stage"),"arrival");return;
 }
 if(x?.ui?.agentMood?.state==="quit"){
  const button=existing.querySelector("[data-a=station-recruit]"), help=existing.querySelector("#station-recruit-help"), cash=x.game.cash,min=stationRecruitMin(x.ui.agentMood);
  if(button)button.disabled=cash<min;
  const text=stationRecruitHelp(cash,min);
  if(help&&help.textContent!==text)help.textContent=text;
  return;
 }
 const state=x?.ui?.agentMood?.state??"glam";
 if(existing.dataset.rebel!==state){
  existing.dataset.rebel=state;
  const badge=existing.querySelector(".station-availability");
  if(badge){badge.textContent=stationVisualLabels[state]??"En poste";stationMotion(badge,"mood");}
 }
 stationRefreshOutfit(existing,a.portrait,state);
 const relation=existing.querySelector(".station-relation"), rel=stationRelation(view,x);
 if(relation.dataset.last!==rel){relation.innerHTML=rel;relation.dataset.last=rel;}
 const brief=existing.querySelector(".station-brief"), text=stationReply(view,"brief",x,z).text;
 if(brief.textContent!==text)brief.textContent=text;
 const n=existing.querySelector(".station-priority"), fresh=stationPriorityMarkup(view,x,z);
 if(n.dataset.last!==fresh){
  const origin=n.contains(document.activeElement)?document.activeElement?.dataset:null;
  n.innerHTML=fresh;n.dataset.last=fresh;
  if(origin){
   const same=[...n.querySelectorAll("button")].find(el=>["a","id","k","v"].every(key=>el.dataset[key]===origin[key]));
   (same??existing.querySelector('[data-a="station-fold"]'))?.focus({preventScroll:true});
  }
 }
}
function stationRedrawDialogue(view,x){
 const a=stationFor(view,x?.ui), log=document.querySelector("#agency-panel .station-transcript");
 if(!a||!log)return;log.innerHTML=stationTranscript(a);log.scrollTop=log.scrollHeight;
 stationMotion(log.lastElementChild,"answer");
}
function stationCommand(type,b){
 if(!["station-finance-draft","station-project-focus","station-fuel-focus","station-sector-focus","station-outfit","station-collection","station-ask","station-fold","station-open-chat","station-work","station-approve","station-compliment","station-recruit","station-recruit-select","station-recruit-confirm","station-look-mode","station-look-detail"].includes(type))return false;
 const a=stationFor(tab,snapshot?.ui);if(!a)return true;
 if(type==="station-sector-focus"){
  if(tab!=="map"||mapscope!=="local"||String(zone)!==b.dataset.id){toast("Le secteur affiché a changé. Consulte le conseil actualisé.");return true;}
  const target=document.getElementById("atlas-sector-actions-title");
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});}
  return true;
 }
 if(type==="station-fuel-focus"){
  const target=document.getElementById("physical-fuels");if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});}return true;
 }
 if(type==="station-project-focus"){
  const id=Number(b.dataset.id),p=snapshot?.ui?.projects?.find(x=>x.seq===id);
  if(!p||tab!=="projects")return true;
  const stage=p.stage==="blocked"?"finance":p.stage==="refused"?"permit":p.stage;
  if(typeof chooseProjectPhase==="function"){chooseProjectPhase(id,stage);show(snapshot,true);}
  const target=document.querySelector(`#viewpanel [data-dossier-express="${id}"],#viewpanel [data-a="dossier-phase"][data-id="${id}"]`)?.closest(".dossier-tile");
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});}return true;
 }
 if(type==="station-compliment"){void command({op:"action",action:{type:"staffCompliment",k:tab}},true);return true;}
 if(type==="station-recruit"){
  const m=snapshot?.ui.agentMood;if(m?.state!=="quit")return true;
  modal(stationRecruitMarkup(m,snapshot.game.cash));return true;
 }
 if(type==="station-recruit-select"){
  const m=snapshot?.ui.agentMood,d=m&&stationProfiles(m).find(p=>p.key===b.dataset.k);if(!d||m.state!=="quit"||snapshot.game.cash<d.fee)return true;
  modal(`<p class=label>RECRUTEMENT / CONFIRMATION</p><h2>Recruter une ${e(d.label.toLowerCase())}</h2><p>Le poste redémarre au niveau ${d.startingLevel}. Les ${money(d.fee)} sont dus quel que soit le tempérament. Risque de tempérament rebelle : ${Math.round(d.rebelChance*100)} %.</p><div class=group>${button("station-recruit-confirm","Confirmer · "+money(d.fee),`data-k="${e(d.key)}"`,"primary")}${button("station-recruit","Revenir aux profils","","ghost")}${button("close","Annuler","","ghost")}</div>`);return true;
 }
 if(type==="station-recruit-confirm"){
  const m=snapshot?.ui.agentMood,p=m&&stationProfiles(m).find(x=>x.key===b.dataset.k);if(!p||m.state!=="quit")return true;
  document.getElementById("modal")?.close();void command({op:"action",action:{type:"staffRecruit",k:tab,profile:p.key}},true);return true;
 }
 if(type==="station-look-detail"){stationLookDetail=!stationLookDetail;stationOpenLook(stationLookKey,"detail");return true;}
 if(type==="station-look-mode"){
  if(["glam","rebel"].includes(b.dataset.k))stationOpenLook(stationLookKey,"rebelle-mode",b.dataset.k);
  return true;
 }
 if(type==="station-approve"){
  const review=stationPending;stationPending=null;document.getElementById("modal")?.close();
  if(review?.view===tab)void command(review.payload,true);
  return true;
 }
 if(type==="station-work"){
  const vp=document.getElementById("viewpanel"), target=vp?.querySelector("h2,h3")??vp;
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});}
  return true;
 }
 if(type==="station-collection"){
  const key=b.dataset.k;if(key!=="prev"&&key!=="next")return true;
  const i=Math.max(0,stationLookKeys.indexOf(stationLookKey)), off=key==="prev"?-1:1;
  stationOpenLook(stationLookKeys[(i+off+stationLookKeys.length)%stationLookKeys.length],key);return true;
 }
 if(type==="station-finance-draft"){
  const u=snapshot?.ui,g=snapshot?.game,c=u?.credit;
  if(tab==="market"&&u?.difficulty==="realistic"&&!u.funding&&!c?.termBank?.offer&&!c?.termBank?.arrears&&!c?.status?.reason&&(c?.room??0)>=500&&g?.cash>=40&&g?.t>=u.fundingAgain)openCreditDossier("file");
  else toast("Le dossier n’est pas accessible pour l’instant. Consulte Financements.");
  return true;
 }
 if(type==="station-ask"){
  const k=b.dataset.k;if(Object.hasOwn(stationIntentLabels,k)){stationAppend(tab,stationIntentLabels[k],snapshot,zone,k);stationRedrawDialogue(tab,snapshot);}return true;
 }
 if(type==="station-fold"||type==="station-open-chat"){
  const panel=document.getElementById("station-exchange"), unfold=type==="station-open-chat"||!stationFold.has(a.key);
  if(!panel)return true;
  if(unfold)stationFold.add(a.key);else stationFold.delete(a.key);
  const trigger=panel.closest(".station").querySelector("[data-a=station-fold]");
  panel.hidden=!unfold;trigger.setAttribute("aria-expanded",String(unfold));trigger.textContent=unfold?"Masquer le dialogue":"Parler à "+a.name;
  if(unfold){stationMotion(panel,"open");panel.querySelector("input")?.focus({preventScroll:true});}else trigger.focus({preventScroll:true});return true;
 }
 stationLookDetail=false;stationOpenLook(a.portrait,undefined,snapshot?.ui.agentMood?.state==="rebel"?"rebel":"glam");return true;
}
document.addEventListener("submit",ev=>{
 const form=ev.target;if(form.id!=="station-form")return;
 ev.preventDefault();const input=form.elements.question;
 if(snapshot?.ui.agentMood?.state==="sulk"&&/jolie|belle|superbe|magnifique|magnif|bravo|desole|elegante|classe|joli/.test(stationClean(input.value))){
  input.value="";void command({op:"action",action:{type:"staffCompliment",k:tab}},true);return;
 }
 stationAppend(tab,input.value,snapshot,zone);input.value="";stationRedrawDialogue(tab,snapshot);
});
