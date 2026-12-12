// Browser probe loaded only by the isolated QA fixture. Never bundled or served by the Worker.
(async()=>{
 const output=document.createElement("pre");output.id="lot2-qa";output.setAttribute("role","status");
 output.style.cssText="position:fixed;z-index:9999;right:8px;top:96px;pointer-events:none;background:#101b29;color:#fff;padding:8px;max-width:60vw;white-space:pre-wrap";
 document.body.append(output);
 const events=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
 const log=text=>{events.push(text);output.textContent=events.join("\n");};
 const must=(cond,label)=>{if(!cond)throw Error(label);};
 const until=async(fn,label)=>{for(let i=0;i<220;i++){const got=fn();if(got)return got;await wait(25);}throw Error(label);};
 const one=(s)=>document.querySelector(s);
 const info=()=>fetch("/__qa/status").then(x=>x.json());
 try{
  await until(()=>one("#viewpanel")?.dataset.uiTheme==="scada"&&one('[data-a="line-target"]'),"lien historique Raccordements");
  must(document.querySelectorAll(".os-dock").length===1,"dock unique");
  one('[data-a="line-target"]').click();
  (await until(()=>one('[data-a="line-voltage"]'),"choix tension")).click();
  const input=await until(()=>one("#line-lat"),"champ latitude");
  input.value="43.53217";input.dispatchEvent(new Event("input",{bubbles:true}));input.focus({preventScroll:true});
  input.scrollIntoView({block:"center"});await wait(60);
  const y=scrollY, initial=(await info()).t, clock=one(".vd-lot2-toolbar strong").textContent;
  for(let i=1;i<=24;i++){
   const step=await fetch("/__qa/step",{method:"POST"}).then(x=>x.json());
   must(step.t===initial+i,"pas réellement avancé");
   await read();
   await until(()=>snapshot?.game.t===step.t,"relevé de tick reçu");
   must(one("#line-lat")===input&&document.activeElement===input&&input.value==="43.53217","focus / valeur au pas "+i);
   must(Math.abs(scrollY-y)<=1,"scroll au pas "+i);
  }
  must(one(".vd-lot2-toolbar strong").textContent!==clock,"horloge rafraîchie");
  log("PASS DOM Chromium · 24 ticks · identité du champ, focus, saisie 43.53217 et scroll stables.");
  // Spotlight shares the launcher and opens the real historical Bank URL.
  input.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true,bubbles:true,cancelable:true}));
  const query=await until(()=>!one("#os-launch").hidden&&one("#os-search"),"Spotlight Ctrl+K");
  query.value="relevé compte";query.dispatchEvent(new Event("input",{bubbles:true}));
  (await until(()=>one('#os-section-results [data-ui-module="bank.market-statement"]'),"entrée Relevé")).click();
  await until(()=>one('[data-bank-layout="os"]'),"pilote Banque");
  must(location.hash==="#poste-market/statement","fragment historique du relevé");
  const statement=await api("/api/play",{op:"read",view:"market"});
  const readCells=markup=>{
   const doc=new DOMParser().parseFromString(markup,"text/html");
   return [...doc.querySelectorAll(".vd-bank-statement-scroll tbody tr")].filter(tr=>tr.cells.length===5)
    .map(tr=>[...tr.cells].map((td,i)=>i===1?td.firstChild?.textContent:td.textContent));
  };
  const operating=vdStatementDetail;vdStatementDetail=null;
  const osRows=readCells(vdBankStatement(statement.game,statement.ui));
  delete document.documentElement.dataset.uiShell;
  let legacyRows;
  try{legacyRows=readCells(vdBankStatement(statement.game,statement.ui));}
  finally{document.documentElement.dataset.uiShell="os";vdStatementDetail=operating;}
  must(osRows.length>0&&JSON.stringify(osRows)===JSON.stringify(legacyRows),"tableau : dates, libellés et toutes les unités/valeurs identiques");
  must(vdBankPilotReceiptState({})==="Absent · aucun reçu associé","état absent");
  must(vdBankPilotReceiptState({receiptRef:"témoin",amount:-1})==="Paiement non confirmé","état non confirmé");
  must(vdBankPilotReceiptState({receiptRef:"témoin",amount:3}).startsWith("Payé"),"état payé");
  must(vdBankStatement(statement.game,{...statement.ui,bankStatement:{...statement.ui.bankStatement,clipped:true}}).includes("Historique ancien incomplet"),"état ancien");
  log("PASS miroir de "+osRows.length+" lignes Worker : dates, montants, unités et états absent/ancien/payé/non confirmé.");
  const r=statement.ui.bankStatement.rows.find(x=>x.deliveryReceiptRef);
  must(r&&r.amount<0,"écriture réelle Worker");
  const detail=one('[data-a="bank-statement-detail"][data-id="'+r.id+'"]');
  must(detail,"mouvement rendu");
  one("[data-live-details=bank-statement-operations]").open=true;
  const beforeBalance=statement.game.cash;
  detail.click();
  must(document.activeElement?.id==="vd-bank-operation-title","focus dans le détail");
  const expected=vdStatementSigned(r.amount);
  must(one(".vd-lot2-bank-detail").textContent.includes(expected),"parité montant du détail");
  one(".vd-lot2-bank-detail [data-a=bank-delivery-receipt]").click();
  await until(()=>one("#modal").open&&one("#modal").textContent.includes("Réception enregistrée"),"réception réelle du Worker");
  one("#modal [data-a=close]").click();
  await until(()=>document.activeElement?.dataset.a==="bank-delivery-receipt","focus rétabli après reçu");
  one(".vd-lot2-bank-detail [data-close-drawer]").click();
  must(document.activeElement?.dataset.id===String(r.id),"retour au mouvement");
  const afterStatement=await api("/api/play",{op:"read",view:"market"});
  must(afterStatement.game.cash===beforeBalance,"lecture seule Banque");
  log("PASS Relevé/Worker · montant "+expected+" · reçu « Réception enregistrée » · caisse inchangée.");
  // A genuine delayed request from the receipt helper cannot replace Pause.
  pcGoPart("fuels","depot");
  await until(()=>snapshot?.view==="fuels"&&location.hash==="#poste-fuels/depot","lien historique Dépôts");
  const pending=gasResolveReceipt((await info()).order);
  await wait(30);
  document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
  await until(()=>one("#modal").open&&one("#modal").textContent.includes("Menu de campagne"),"Pause ouverte");
  await pending;
  must(one("#modal").textContent.includes("Menu de campagne")&&!one("#modal").textContent.includes("Réception enregistrée"),"reçu obsolète masqué");
  one("#modal [data-a=close]").click();
  // Exercise both sides of the shell toggle while preserving the route.
  one('[data-ui-shell-choice="legacy"]').click();
  must(!document.documentElement.dataset.uiShell&&one('#os-favorites [data-app]'),"repli legacy, vrais favoris historiques");
  must(location.hash==="#poste-fuels/depot","route conservée au repli");
  one('[data-ui-shell-choice="os"]').click();
  must(document.documentElement.dataset.uiShell==="os"&&one('#os-favorites [data-ui-app]'),"nouveau shell restauré");
  must((await info()).mutations===0,"aucune écriture demandée par les interactions");
  log("PASS réponse Dépôts retardée 450 ms · Pause intacte · repli/restauration · 0 demande d’écriture.");
  output.dataset.result="pass";
 }catch(err){log("FAIL "+err.message);output.dataset.result="fail";console.error(err);}
})();
