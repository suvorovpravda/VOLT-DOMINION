extends Node
## Isolated loopback GET transport; commands use a separate client.
signal changed
const View=preload("res://bridge/telemetry_state.gd")
var state:=View.new()
var online:=false
var enabled:=false
var rejected:=false
var port:=0
var next_at:=0
var delay_ms:=650
var backoff_ms:=350
var resync:=true
var busy:=false
var http:=HTTPRequest.new()

func _ready()->void:
 http.timeout=1.5
 http.body_size_limit=16384
 http.max_redirects=0
 add_child(http)
 http.request_completed.connect(on_response)
 set_process(enabled)

func start(p:int)->bool:
 if p<1 or p>65535:return false
 if enabled:return p==port
 enabled=true
 port=p
 set_process(true)
 return true

func _process(_dt:float)->void:
 var now:=Time.get_ticks_msec()
 if busy or now<next_at:return
 var target:="http://127.0.0.1:%d/v1/telemetry"%port
 if not resync and not state.run.is_empty():
  target+="?run="+state.run.uri_encode()+"&since="+str(state.seq)
 busy=true
 if http.request(target,["Accept: application/json"],HTTPClient.METHOD_GET)!=OK:
  lost(false)

func lost(wrong_frame:bool)->void:
 busy=false
 resync=true
 var notify:=online or rejected!=wrong_frame
 online=false
 rejected=wrong_frame
 next_at=Time.get_ticks_msec()+backoff_ms
 backoff_ms=mini(backoff_ms*2,2500)
 if notify:changed.emit()

func on_response(result:int,code:int,_headers:PackedStringArray,body:PackedByteArray)->void:
 busy=false
 if result!=HTTPRequest.RESULT_SUCCESS:
  lost(false)
  return
 if code==204 and not resync:
  if not online:
   online=true
   changed.emit()
 elif code==200:
  var parsed:Variant=JSON.parse_string(body.get_string_from_utf8())
  if resync and (not parsed is Dictionary or parsed.get("kind")!="snapshot"):
   lost(true)
   return
  if not state.accept(parsed):
   lost(true)
   return
  resync=false
  online=true
  rejected=false
  changed.emit()
 else:
  lost(code==200 or code==204)
  return
 backoff_ms=350
 next_at=Time.get_ticks_msec()+delay_ms
