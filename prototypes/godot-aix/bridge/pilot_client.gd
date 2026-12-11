extends Node
signal changed
var token:=""
var pending:Dictionary={}
var busy:=false
var notice:=""
var confirmed_seq:=0
var http:=HTTPRequest.new()

func _ready()->void:
 var candidate:=OS.get_environment("VOLT_NATIVE_PILOT_TOKEN")
 var check:=RegEx.new()
 check.compile("^[a-f0-9]{64}$")
 if check.search(candidate)!=null:token=candidate
 http.timeout=1.7
 http.body_size_limit=2048
 http.max_redirects=0
 add_child(http)
 http.request_completed.connect(on_response)

func available(bridge:Node)->bool:
 return not token.is_empty() and bridge.online and bridge.state.mode=="demo" and not bridge.state.run.is_empty()

func press(bridge:Node)->void:
 if busy or not available(bridge):return
 var bits:Variant=bridge.state.record("gas")
 if pending.is_empty():
  if bits==null or not bits.state in ["on","off"] or bridge.state.seq<confirmed_seq:return
  var desired:="off" if bits.state=="on" else "on"
  pending={"id":Crypto.new().generate_random_bytes(16).hex_encode(),"run":bridge.state.run,"node":"gas","desired":desired}
 elif pending.run!=bridge.state.run:
  notice="Le banc a changé : aucun ordre ne sera rejoué dans la nouvelle session."
  changed.emit()
  return
 busy=true
 notice="En attente du reçu du banc…"
 changed.emit()
 var url:="http://127.0.0.1:%d/v1/command"%bridge.port
 if http.request(url,["Content-Type: application/json","Authorization: Bearer "+token],HTTPClient.METHOD_POST,JSON.stringify(pending))!=OK:
  uncertain()

func uncertain()->void:
 busy=false
 notice="Reçu non reçu. Réessaie le même ordre, sans créer une nouvelle commande."
 changed.emit()

func on_response(result:int,code:int,_headers:PackedStringArray,body:PackedByteArray)->void:
 busy=false
 if result!=HTTPRequest.RESULT_SUCCESS:
  uncertain()
  return
 var receipt:Variant=JSON.parse_string(body.get_string_from_utf8())
 if not receipt is Dictionary or receipt.get("id")!=pending.get("id"):
  uncertain()
  return
 if code==200 and receipt.get("accepted")==true and receipt.get("seq") is float and receipt.get("tick") is float and receipt.seq>=1.0 and receipt.tick>=0.0 and floorf(receipt.seq)==receipt.seq and floorf(receipt.tick)==receipt.tick:
  confirmed_seq=int(receipt.seq)
  notice="Ordre confirmé au pas %d. Les MW suivent le flux de simulation."%int(receipt.tick)
 elif code==422 and receipt.get("accepted")==false and receipt.get("reason") is String:
  notice="Ordre refusé par le banc : "+receipt.reason.left(185)
 else:
  uncertain()
  return
 pending.clear()
 changed.emit()
