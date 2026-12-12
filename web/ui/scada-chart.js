// Tick/quote chart renderer. Each array contains a server timestamp and values
// already expressed in the units in the labels; no averaging or interpolation in UI.
const vdTickCharts={
 ops:{title:"Conduite · demande et production",period:"Pas de 5 min",groups:[["Puissances",["Demande (MW)","Production (MW)"]]]},
 fuels:{title:"Marché de l’énergie · prix appliqué",period:"Pas de 5 min",groups:[["Électricité",["Cours (€/MWh)"]]]},
 carbon:{title:"Marché CO₂ · prix de référence",period:"Pas de 5 min",groups:[["Quota",["Cours (€/t)"]]]},
 cryptomarket:{title:"Marché crypto · référence Chia",period:"Pas de 5 min",groups:[["XCH",["Référence (€/XCH)"]]]},
 mining:{title:"Minage · données des derniers pas",period:"Pas de 5 min",groups:[["Minage réseau (hors Chia)",["Puissance (MW)"]],["Chia",["Consommation (W)"]]]},
 rivals:{title:"Bourse · cotations du titre sélectionné",period:"Relevés du registre boursier",groups:[["Cours du titre",["Cours (€/action)"]]]}
};
let scadaChartHost=null,scadaChartCtor=null;
function scadaChartStop(){
 const old=scadaChartHost;if(!old)return;scadaChartHost=null;
 if(old.frame)cancelAnimationFrame(old.frame);
 old.observer?.disconnect();
 for(const plot of old.plots)plot.destroy();
 old.deck.remove();
}
function scadaChartLeave(view){
 if(scadaChartHost&&scadaChartHost.view!==view)scadaChartStop();
}
function scadaChartStation(panel,x,v,part){
 const spec=vdTickCharts[v], enabled=spec&&uiVisibleShell()&&x.view===v&&(v!=="fuels"||part==="spot");
 if(!enabled||!panel?.isConnected){scadaChartStop();return;}
 const share=v==="rivals"?x.ui.rivals?.find(r=>r.i===vdEquityFocus)??x.ui.rivals?.[0]:null;
 const rows=(share?(share.prices??[]).map(r=>[r.t,r.px]):x.ui.tickReadings??[]).slice(-24).filter(row=>Number.isSafeInteger(row[0]));
 const usable=rows.filter((r,i)=>i===0||r[0]>rows[i-1][0]);
 const key=v+(share?"/"+share.i:"");
 if(scadaChartHost?.key!==key||scadaChartHost?.deck.parentNode!==panel.parentNode){
  scadaChartStop();
  const deck=document.createElement("section");deck.id="vd-tick-charts";deck.className="vd-scada-chart";
  deck.innerHTML='<h2>'+e(spec.title)+(share?' · '+e(share.name):'')+'</h2><p class=meta>'+e(spec.period)+' · 24 relevés serveur maximum. Aucun ordre ne part de cette vue.</p><div class=vd-tick-canvas aria-hidden=true></div><details><summary>Lire les valeurs source</summary><div class=vd-tick-values></div></details>';
  panel.after(deck);
  scadaChartHost={view:v,key,deck,plots:[],frame:0,last:null,pending:null};
 }
 const state=scadaChartHost,sig=JSON.stringify(usable);
 if(sig===state.last||sig===state.pending)return;
 state.pending=sig;
 if(state.frame)cancelAnimationFrame(state.frame);
 state.frame=requestAnimationFrame(()=>scadaChartPaint(state,spec,usable,sig));
}
function scadaChartPaint(state,spec,rows,sig){
 if(state!==scadaChartHost||!state.deck.isConnected)return;
 state.frame=0;state.pending=null;state.last=sig;
 const labels=spec.groups.flatMap(g=>g[1]),values=state.deck.querySelector(".vd-tick-values"),canvas=state.deck.querySelector(".vd-tick-canvas");
 values.innerHTML=rows.length?'<div class=vd-scada-scroll><table><thead><tr><th scope=col>Heure simulée</th>'+labels.map(l=>'<th scope=col>'+e(l)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr><th scope=row>'+e(caseMoment(r[0]))+'</th>'+labels.map((_,i)=>'<td>'+(Number.isFinite(r[i+1])?f(r[i+1],8):"Non disponible")+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>':'<p>Pas encore de relevé enregistré.</p>';
 if(rows.length<2){
  state.observer?.disconnect();state.observer=null;
  for(const p of state.plots)p.destroy();state.plots=[];canvas.textContent="Deux pas enregistrés sont nécessaires pour tracer une courbe.";return;
 }
 try{
  const Plot=scadaChartCtor??=voltUPlotFactory({language:"fr-FR"});
  if(!state.plots.length)canvas.replaceChildren();
  let index=1;
  for(const [i,[title,group]] of spec.groups.entries()){
   const dataset=[rows.map(r=>r[0]),...group.map((_,j)=>rows.map(r=>Number.isFinite(r[index+j])?r[index+j]:null))];index+=group.length;
   if(state.plots[i]){state.plots[i].setData(dataset);continue;}
   const target=document.createElement("div");canvas.append(target);
   state.plots[i]=new Plot({width:Math.max(180,target.clientWidth),height:164,title,scales:{x:{time:false}},axes:[
    {stroke:"#aebccd",space:132,grid:{stroke:"#65708055"},values:(_p,t)=>t.map(x=>caseMoment(Math.round(x)))},{stroke:"#aebccd",grid:{stroke:"#65708055"}}],
    series:[{label:"Heure simulée",value:(_p,t)=>t==null?"—":caseMoment(t)},...group.map((label,j)=>({label,stroke:j?"#a5efc8":"#a8ccff",width:2}))]},dataset,target);
  }
  if(!state.observer&&typeof ResizeObserver==="function"){
   state.observer=new ResizeObserver(()=>{if(state!==scadaChartHost)return;for(const p of state.plots){const w=Math.max(180,p.root.parentElement.clientWidth);if(p.width!==w)p.setSize({width:w,height:164});}});
   state.observer.observe(canvas);
  }
 }catch{
  state.observer?.disconnect();state.observer=null;
  for(const p of state.plots)p.destroy();state.plots=[];canvas.textContent="Graphique indisponible : les valeurs source restent lisibles ci-dessous.";
 }
}
