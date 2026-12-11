extends RefCounted
## Validation atomique : aucune mutation locale sur une trame partielle invalide.
const IDS:=["battery", "gas", "grid", "liaison-batterie", "liaison-solaire", "solar"]
const STATES:=["build","inspection","maintenance","unwired","on","off"]
var run:=""
var mode:="demo"
var seq:=0
var tick:=-1
var exchange:Dictionary={}
const EXCHANGE_FIELDS:=["installedMW","limitMW","importMW","exportMW","shortageMW"]
const BALANCE_FIELDS:=["generationMW","demandMW"]
var nodes:Dictionary={}
var unmodeled:Array=[]
var last_error:=""
var last_full:=false

func verified_int(v:Variant,min_value:int,max_value:int=9007199254740991)->bool:
 if typeof(v)!=TYPE_INT and typeof(v)!=TYPE_FLOAT:return false
 var n:=float(v)
 return is_finite(n) and floorf(n)==n and n>=min_value and n<=max_value

func reject(reason:String)->bool:
 last_error=reason
 return false

func bounded(v:Variant,limit:float)->bool:
 if typeof(v)!=TYPE_INT and typeof(v)!=TYPE_FLOAT:return false
 return is_finite(float(v)) and absf(float(v))<=limit

func record(id:String)->Variant:
 return nodes.get(id)

func is_unmodeled(id:String)->bool:
 return unmodeled.has(id)

func accept(frame:Variant)->bool:
 if typeof(frame)!=TYPE_DICTIONARY:return reject("Trame illisible")
 if not verified_int(frame.get("v"),1,1):return reject("Version incompatible")
 var epoch:Variant=frame.get("run")
 if typeof(epoch)!=TYPE_STRING or epoch.is_empty() or epoch.length()>45:return reject("Session invalide")
 if not verified_int(frame.get("seq"),1) or not verified_int(frame.get("tick"),0):return reject("Séquence invalide")
 var next_seq:=int(frame.seq)
 var next_tick:=int(frame.tick)
 var payload:Variant=frame.get("nodes")
 if typeof(payload)!=TYPE_DICTIONARY or payload.size()>IDS.size():return reject("Registre invalide")
 var all:bool=frame.get("kind")=="snapshot"
 var absent:Array=[]
 var next_mode:String=mode
 if all:
  var advertised:Variant=frame.get("mode","demo")
  if not advertised is String or not advertised in ["demo","campaign_copy"]:return reject("Mode invalide")
  if epoch==run and advertised!=mode:return reject("Mode de session incohérent")
  next_mode=advertised
 elif frame.has("mode"):return reject("Mode inattendu dans le delta")
 if all:
  if epoch==run and (next_seq<seq or next_tick<tick):return reject("Snapshot ancien")
  var missing:Variant=frame.get("unmodeled")
  if typeof(missing)!=TYPE_ARRAY or missing.size()+payload.size()!=IDS.size():return reject("Inventaire incomplet")
  for id:Variant in missing:
   if not IDS.has(id) or absent.has(id) or payload.has(id):return reject("Inventaire incohérent")
   absent.append(id)
 else:
  if frame.get("kind")!="delta" or run.is_empty() or epoch!=run:return reject("Snapshot nécessaire")
  if not verified_int(frame.get("base"),1) or int(frame.base)!=seq or next_seq<=seq or next_tick<tick:return reject("Delta désynchronisé")
 var network:Dictionary={} if all else exchange
 if frame.has("exchange"):
  var supplied:Variant=frame.exchange
  if not supplied is Dictionary:return reject("Bilan réseau incomplet")
  var fields:Array=EXCHANGE_FIELDS.duplicate()
  if supplied.has("generationMW") or supplied.has("demandMW"):fields.append_array(BALANCE_FIELDS)
  if supplied.size()!=fields.size():return reject("Bilan réseau incomplet")
  network={}
  for field:String in fields:
   var value:Variant=supplied.get(field)
   if not bounded(value,1000000.0) or float(value)<0.0:return reject("Valeur réseau invalide")
   network[field]=float(value)
  if network.limitMW>network.installedMW+0.000001:return reject("Limite réseau incohérente")
 var updated:Dictionary={} if all else nodes.duplicate()
 for id:Variant in payload:
  var item:Variant=payload[id]
  if not IDS.has(id) or (not all and not nodes.has(id)):return reject("Ouvrage inconnu")
  if typeof(item)!=TYPE_DICTIONARY or not verified_int(item.get("sourceId"),1) or not STATES.has(item.get("state")):return reject("Ouvrage invalide")
  var power:Variant=item.get("mw")
  if (typeof(power)!=TYPE_INT and typeof(power)!=TYPE_FLOAT) or not is_finite(float(power)) or float(power)<0.0 or float(power)>1000000.0:return reject("Puissance invalide")
  var nominal:Variant=item.get("nominalMW")
  if item.has("nominalMW") and (not bounded(nominal,1000000.0) or float(nominal)<=0.0):return reject("Capacité nominale invalide")
  var cost:Variant=item.get("costEURh")
  var marginal:Variant=item.get("marginalEURMWh")
  if cost!=null and not bounded(cost,1000000000.0):return reject("Charge d’ouvrage invalide")
  if marginal!=null and not bounded(marginal,1000000000.0):return reject("Coût marginal invalide")
  if not id in ["gas","solar"] or item.get("assetType")!=id:return reject("Modèle témoin incompatible")
  if not bounded(item.get("xM"),36500) or not bounded(item.get("zM"),47500) or not bounded(item.get("yawDeg"),360):return reject("Pose invalide")
  if not all and int(item.sourceId)!=int(nodes[id].sourceId):return reject("Nouvel ouvrage sans état complet")
  updated[id]={"sourceId":int(item.sourceId),"state":item.state,"mw":float(power),"assetType":id,"nominalMW":nominal,"costEURh":cost,"marginalEURMWh":marginal,
   "xM":float(item.xM),"zM":float(item.zM),"yawDeg":float(item.yawDeg)}
 if next_mode=="campaign_copy" and (not updated.is_empty() or not all):return reject("La copie doit rester un relevé figé sans implantation")
 if all:unmodeled=absent
 mode=next_mode
 run=epoch
 seq=next_seq
 tick=next_tick
 nodes=updated
 exchange=network
 last_error=""
 last_full=all
 return true
