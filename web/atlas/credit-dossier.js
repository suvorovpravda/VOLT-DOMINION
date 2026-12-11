function openCreditDossier(mode,use,purpose){
 const u=snapshot?.ui,c=u?.credit;
 if(!c||c.status?.reason||c.termBank?.arrears)return;
 if(mode==="draw"){
  if(c.available<100)return;
  modal(`<p class=label>TRÉSORERIE / FACILITÉ AUTORISÉE</p><h2>Tirage de crédit</h2><p>Le montant est versé sur ton compte et ajouté immédiatement à ta dette. Taux annuel : ${unit(u.loanRate*100,"%")}.</p><form id=credit-draw><label for=credit-draw-amount>Montant à mobiliser (k€)</label><div class=volt-field-max><input id=credit-draw-amount name=amount type=number min=100 max="${c.available}" step=1 placeholder="Ex. 500" required>${voltMaxButton("credit-draw-amount","draw")}</div>${row("Tranche disponible",money(c.available))}<p>Intérêts du prochain mois pour ce tirage : <strong id="draw-monthly-interest">saisis un montant</strong> (hors remboursement de capital).</p><p data-credit-output role=status></p><div class=group><button class="btn primary" type=submit>Confirmer le tirage</button>${button("close","Annuler",'type="button"',"ghost")}</div></form>`);
  return;
 }
 if(c.room<500)return;
 const options=(items)=>Object.entries(items).map(([k,n])=>`<option value="${e(k)}" ${k===use?"selected":""}>${e(n)}</option>`).join("");
 modal(`<p class=label>AGENCE ENTREPRISES / COMITÉ DE CRÉDIT</p><h2>${purpose==="investment"?"Crédit d’investissement à long terme":"Monter un dossier de financement"}</h2><p>Définis ton besoin et joins les deux pièces utiles au comité. Aucun document réel n’est demandé. Étude en 48 h simulées ; frais de 40 k€, même en cas de refus.</p>
 <form id=credit-file><div class=group><div><label for=credit-file-amount>Montant demandé (k€)</label><div class=volt-field-max><input id=credit-file-amount name=amount type=number min=500 max="${Math.min(15000,c.room)}" step=1 value="${Math.min(5000,c.room)}" required>${voltMaxButton("credit-file-amount","credit-request")}</div></div><label>Durée demandée<select name=term>${c.terms.map(n=>`<option value="${n}" ${n===60?"selected":""}>${n} mois</option>`).join("")}</select></label></div>
 <div class=group><div><label for=credit-file-equity>Apport du groupe (k€)</label><div class=volt-field-max><input id=credit-file-equity type=number name=equity min=0 max=15000 step=1 value=0 required>${voltMaxButton("credit-file-equity","credit-equity")}</div></div><label>Réserve de trésorerie annoncée<select name=reserve>${(c.reserves??[0]).map(n=>`<option value="${n}">${n?money(n):"Aucune réserve"}</option>`).join("")}</select></label></div><p class=muted>Un apport ou une réserve crédible peut améliorer le dossier. La banque les vérifie au dépôt et à la décision. Ils ne sont ni débités ni bloqués.</p>
 <label>Affectation<select name=use>${options(c.uses)}</select></label>
 <fieldset><legend>Choisis exactement deux pièces internes</legend>${Object.entries(c.docs).map(([k,n])=>`<label><input type=checkbox name=doc value="${e(k)}"> ${e(n)}</label>`).join("")}</fieldset>
 <div data-credit-output role=status></div><div class=group><button class="btn" type=submit name=quote>Étudier le dossier</button><button class="btn primary" type=submit name=send>Déposer · 40 k€</button>${button("close","Annuler",'type="button"',"ghost")}</div></form>`);
}
async function handleCreditSubmit(ev){
 const form=ev.target;
 if(form.id!=="credit-file"&&form.id!=="credit-draw")return;
 ev.preventDefault();
 if(form.dataset.busy)return;
 const data=new FormData(form),amount=Number(data.get("amount")),report=form.querySelector("[data-credit-output]");
 const action=form.id==="credit-draw"?{type:"loan",amount}:{type:"applyLoan",amount,term:Number(data.get("term")),use:data.get("use"),docs:data.getAll("doc"),equity:Number(data.get("equity")||0),reserve:Number(data.get("reserve")||0)};
 if(action.type==="applyLoan"&&action.docs.length!==2){report.textContent="Sélectionne exactement deux justificatifs.";return;}
 form.dataset.busy="1";
 try{
  if(ev.submitter?.name!=="send"&&form.id==="credit-file"){
   const x=await api("/api/play",{op:"creditQuote",quote:action,view:tab}),q=x?.ui?.creditQuote;
   if(!x?.ok||x.rejected||!q){report.textContent=x?.msg||x?.error||"Étude indisponible.";return;}
   report.innerHTML=`<div class=card>${(q.use==="investment"&&Number.isFinite(q.payment)?row("Mensualité du prêt après signature",unit(q.payment,"k€",3))+row("Service mensuel total évalué par la banque",money(q.monthly)):row("Mensualité simulée · aucun prélèvement automatique",money(q.monthly)))}${row("Intérêts théoriques sur le nouveau montant",money(q.interestCost))}${row("Apport / coût du projet",unit(q.equityShare*100,"%",1))}${row("Liquidités vérifiées (apport, réserve, frais)",money(q.bankroll)+(q.funded?" · disponibles":" · insuffisantes"))}${row("Flux mensuel retenu",money(q.supported))}${row("Couverture de la dette (DSCR indicatif)",q.ratio==null?"—":unit(q.ratio,"×",2))}${row("Couverture avec flux positif en baisse de 25 %",q.stress==null?"—":unit(q.stress,"×",2))}${q.frozen?"<p><strong>Les nouveaux financements sont suspendus.</strong></p>":""}<p>${q.match?"Les justificatifs couvrent l’affectation annoncée.":"Les deux pièces ne suffisent pas à documenter cette affectation."} Un ratio sous 1 signifie que le flux retenu ne couvre pas les échéances.</p><p class=muted>${q.basis==="history"?"La médiane des derniers relevés":"Le flux instantané"} est extrapolé${q.basis==="history"?"e":""} sur 30 jours avant intérêts, avec une décote de 35 % si le flux est positif. ${q.use==="investment"?"En cas d’accord et de signature, le nouveau prêt est amorti tous les 30 jours simulés. Les anciennes dettes ne changent pas.":"La banque peut refuser ; la durée sert à étudier le dossier. Les intérêts courent, mais le capital ne baisse qu’après un remboursement manuel."}</p></div>`;return;
  }
  const x=await command({op:"action",action});
  if(x?.ok&&!x.rejected&&$("modal").contains(form))$("modal").close();
  else report.textContent=x?.msg||x?.error||"La banque n’a pas confirmé la demande.";
 }catch{report.textContent="Impossible de joindre le service de crédit.";}
 finally{delete form.dataset.busy;}
}
document.addEventListener("click",ev=>{const d=ev.target.closest("[data-credit-mode]")?.dataset;if(d)openCreditDossier(d.creditMode,d.creditUse,d.creditPurpose);});
document.addEventListener("submit",handleCreditSubmit);
document.addEventListener("change",ev=>{
 const form=ev.target.closest("#credit-file"), out=form?.querySelector("[data-credit-output]");
 if(out?.textContent)out.textContent="Le dossier a changé. Relance l’étude pour actualiser les chiffres.";
});

function refreshDrawInterest(input){
 const out=$("draw-monthly-interest"), rate=snapshot?.ui?.loanRate, amount=input.valueAsNumber;
 if(!out)return;
 out.textContent=Number.isFinite(amount)&&amount>=Number(input.min)&&amount<=Number(input.max)&&Number.isFinite(rate)?money(amount*rate/12):"saisis un montant";
}
document.addEventListener("input",ev=>{
 if(ev.target?.id==="credit-draw-amount")refreshDrawInterest(ev.target);
});
