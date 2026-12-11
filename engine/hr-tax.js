/* Simulation only. All amounts use EUR cents, the group's accounting currency.
 * Rates, wages, fiscal deadlines and period lengths are fictional game parameters. */
const HR_TAX=(()=>{
 const day=288, month=30*day;
 const country=(label,vatBp,employerBp,withholdingBp,payrollLag,vatLag,notice,wages,names)=>Object.freeze({
  label,vatBp,employerBp,withholdingBp,payrollLag,vatLag,notice,wages:Object.freeze(wages),names:Object.freeze(names)
 });
 const countries=Object.freeze({
  FR:country("France",2000,3800,2100,10,15,14,{operator:285000,technician:322000,finance:360000},["Maya Laurent","Noé Vidal","Clara Fabre"]),
  ES:country("Espagne",2150,3000,1750,8,18,10,{operator:236000,technician:273000,finance:303000},["Inés Rojas","Hugo Martín","Alba Cruz"]),
  DE:country("Allemagne",1850,2250,2050,12,10,21,{operator:315000,technician:353000,finance:395000},["Lea Adler","Felix Kern","Mira Wolf"]),
  BE:country("Belgique",2100,2800,2250,11,20,17,{operator:305000,technician:337000,finance:371000},["Aya Lambert","Sacha Leclercq","Zoé Maes"]),
  CH:country("Suisse",850,1550,1450,14,22,28,{operator:395000,technician:445000,finance:485000},["Nina Berger","Luca Frei","Léa Rochat"])
 });
 const roles=Object.freeze({operator:"Opérateur de conduite",technician:"Technicien maintenance",finance:"Gestionnaire administratif"});
 // Only transactions explicitly classified by an authoritative posting adapter are taxable.
 const qualified=new Set(["energy","equipment","services"]);
 const validTime=t=>Number.isSafeInteger(t)&&t>=0;
 const validRef=x=>typeof x==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,62}$/.test(x);
 const requireTime=t=>{if(!validTime(t))throw Error("Pas de campagne invalide.");};
 const ratio=(n,num,den)=>Number((BigInt(n)*BigInt(num)+BigInt(Math.floor(den/2)))/BigInt(den));
 const create=()=>({version:1,nextId:1,sites:[],employees:[],invoices:[],liabilities:[],payrollClosed:-1});
 const siteFor=(s,id)=>s.sites.find(x=>x.id===id);
 function establish(s,id,code,t){
  requireTime(t);
  if(!validRef(id)||!Object.hasOwn(countries,code))throw Error("Établissement ou pays inconnu.");
  const old=siteFor(s,id);
  if(old){if(old.country!==code)throw Error("Le pays de cet établissement est déjà fixé.");return old;}
  const site={id,country:code,opened:t};s.sites.push(site);return site;
 }
 function quoteHire(s,site,role,t){
  requireTime(t);const place=siteFor(s,site);
  if(!place||t<place.opened||!Object.hasOwn(roles,role))throw Error("Établissement ou poste invalide.");
  const c=countries[place.country],gross=c.wages[role],employerCharges=ratio(gross,c.employerBp,10000),
   withholding=ratio(gross,c.withholdingBp,10000),id=s.nextId, name=c.names[(id-1)%c.names.length];
  const q={id,site,role,name,country:place.country,period:Math.floor(t/month),gross,withholding,net:gross-withholding,employerCharges,total:gross+employerCharges};
  return {...q,ref:[id,site,role,q.country,q.period,gross,withholding,employerCharges].join(":")};
 }
 function hire(s,requested,t){
  const q=requested?.ref?quoteHire(s,requested.site,requested.role,t):null;
  if(!q||Object.keys(q).some(k=>q[k]!==requested[k]))throw Error("Devis d’embauche invalide ou expiré.");
  if(Math.floor(t/month)<=s.payrollClosed)throw Error("Période de paie déjà clôturée.");
  const employee={...q,hired:t};s.nextId++;s.employees.push(employee);return employee;
 }
 const activeAt=(e,t)=>e.hired<=t&&(e.end==null||e.end>t);
 function quoteDeparture(s,id,t){
  requireTime(t);const e=s.employees.find(x=>x.id===id);
  if(!e||!activeAt(e,t)||e.end!=null)throw Error("Ce contrat ne peut pas recevoir un second préavis.");
  const notice=countries[e.country].notice,start=Math.floor(t/day)*day,end=start+(notice+1)*day;
  return {id,end,notice,ref:"notice:"+e.id+":"+start+":"+end};
 }
 function depart(s,q,t){
  const valid=quoteDeparture(s,q?.id,t);
  if(Object.keys(valid).some(k=>q[k]!==valid[k]))throw Error("Devis de préavis invalide ou expiré.");
  const e=s.employees.find(x=>x.id===q.id);e.end=valid.end;return e;
 }
 function payrollFor(e,period){
  const start=period*month,end=start+month,worked=Math.max(0,Math.min(end,e.end??end)-Math.max(start,e.hired));
  if(!worked)return null;
  const gross=ratio(e.gross,worked,month), withholding=ratio(e.withholding,worked,month),
   employerCharges=ratio(e.employerCharges,worked,month),net=gross-withholding;
  return {gross,withholding,employerCharges,net,total:gross+employerCharges};
 }
 function accruePayroll(s,t){
  requireTime(t);const last=Math.floor(t/month)-1, generated=[];
  if(s.payrollClosed>=last)return generated;
  if(!s.employees.length){s.payrollClosed=last;return generated;}
  const first=Math.min(...s.employees.map(e=>Math.floor(e.hired/month)));
  for(let period=Math.max(s.payrollClosed+1,first);period<=last;period++){
   for(const e of s.employees){
    const payroll=payrollFor(e,period);
    if(!payroll)continue;
    const end=(period+1)*month, label=e.name+" · "+e.country, item={site:e.site,country:e.country,period,employee:e.id,...payroll,settledAt:null};
    generated.push({...item,ref:"salary:"+e.id+":"+period,kind:"salary",due:end,amount:-payroll.net,label:"Salaire net · "+label});
    generated.push({...item,ref:"contribution:"+e.id+":"+period,kind:"contribution",due:end+countries[e.country].payrollLag*day,
     amount:-(payroll.withholding+payroll.employerCharges),label:"Retenues et charges patronales · "+label});
   }
  }
  s.liabilities.push(...generated);s.payrollClosed=last;return generated;
 }
 const vatFor=(code,cents)=>ratio(cents,countries[code].vatBp,10000);
 function recordInvoice(s,q,t){
  requireTime(t);const site=siteFor(s,q?.site), dir=q?.direction;
  if(!site||t<site.opened||!validRef(q.ref)||!["sale","purchase"].includes(dir)||!qualified.has(q.kind)
   ||!Number.isSafeInteger(q.net)||q.net<1||q.net>1e12)throw Error("Facture non qualifiée ou invalide.");
  const period=Math.floor(t/month), existing=s.invoices.find(x=>x.ref===q.ref);
  if(existing){
   if(existing.issued!==t||["site","direction","kind","net"].some(k=>existing[k]!==q[k]))throw Error("Cette référence de facture désigne déjà une autre opération.");
   return existing;
  }
  if(s.liabilities.some(x=>x.ref==="vat:"+q.site+":"+period))throw Error("Période TVA clôturée.");
  const vat=vatFor(site.country,q.net);
  const posted={ref:q.ref,site:q.site,country:site.country,issued:t,period,kind:q.kind,direction:dir,net:q.net,vat,total:q.net+vat};
  s.invoices.push(posted);return posted;
 }
 function vatStatement(s,id,period){
  const site=siteFor(s,id);
  if(!site||!Number.isSafeInteger(period)||period<Math.floor(site.opened/month)||period>=Math.floor(Number.MAX_SAFE_INTEGER/month))throw Error("Établissement ou période invalide.");
  const invoices=s.invoices.filter(x=>x.site===id&&x.period===period);
  const collected=invoices.reduce((n,x)=>n+(x.direction==="sale"?x.vat:0),0),deductible=invoices.reduce((n,x)=>n+(x.direction==="purchase"?x.vat:0),0);
  return {site:id,country:site.country,period,collected,deductible,balance:collected-deductible,count:invoices.length};
 }
 function fileVat(s,id,period,t){
  requireTime(t);const vat=vatStatement(s,id,period),end=(period+1)*month;
  if(t<end)throw Error("La période de TVA n’est pas close.");
  const ref="vat:"+id+":"+period,old=s.liabilities.find(x=>x.ref===ref);
  if(old)return old;
  const bill={...vat,ref,kind:"vat",due:end+countries[vat.country].vatLag*day,
   amount:-vat.balance||0,label:"Déclaration TVA · "+vat.country+" · "+id,settledAt:null,filed:t};
  s.liabilities.push(bill);return bill;
 }
 function pending(s,t){
  requireTime(t);
  return s.liabilities.filter(x=>x.settledAt===null&&x.due<=t).sort((a,b)=>a.due-b.due||a.ref.localeCompare(b.ref));
 }
 function settle(s,t,cents){
  if(!Number.isSafeInteger(cents))throw Error("Trésorerie en centimes invalide.");
  const work=pending(s,t),movements=[];
  for(const x of work){
   if(x.amount<0&&cents+x.amount<0)continue;
   cents+=x.amount;x.settledAt=t;
   if(x.amount)movements.push({ref:x.ref,label:x.label,amount:x.amount});
  }
  return {cash:cents,movements};
 }
 function overview(s,t){
  requireTime(t);
  const period=Math.floor(t/month);
  const active=s.employees.filter(e=>activeAt(e,t));
  return {headcount:active.length,period,sites:s.sites.map(x=>({...x,headcount:active.filter(e=>e.site===x.id).length,
    vat:vatStatement(s,x.id,period),payroll:active.filter(e=>e.site===x.id).reduce((n,e)=>n+e.total,0)})),
   employees:s.employees.slice(-60).map(e=>({...e,active:activeAt(e,t),departure:activeAt(e,t)&&e.end==null?quoteDeparture(s,e.id,t):null})),unsettled:s.liabilities.filter(x=>x.settledAt===null).map(x=>({...x}))};
 }
 return Object.freeze({day,month,countries,roles,create,establish,quoteHire,hire,quoteDeparture,depart,accruePayroll,recordInvoice,vatFor,vatStatement,fileVat,pending,settle,overview});
})();
