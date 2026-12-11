extends SceneTree
const View=preload("res://bridge/telemetry_state.gd")
func _initialize()->void:call_deferred("run")
func ensure(ok:bool,message:String)->bool:
 if not ok:
  printerr(message)
  quit(1)
 return ok
func run()->void:
 var w=View.new()
 var s={"v":1,"kind":"snapshot","run":"run-a","seq":1,"tick":18,"nodes":{"gas":{"sourceId":2,"assetType":"gas","xM":7000.0,"zM":-8000.0,"yawDeg":0.0,"mw":0.0,"state":"on"},"solar":{"sourceId":3,"assetType":"solar","xM":-8000.0,"zM":-7000.0,"yawDeg":0.0,"mw":4.5,"state":"on"}},"unmodeled":["battery","grid","liaison-solaire","liaison-batterie"]}
 if not ensure(w.accept(s) and w.record("gas")["mw"]==0.0 and w.is_unmodeled("liaison-solaire"),"État complet incorrect ou confusion entre zéro et absent"):return
 var d={"v":1,"kind":"delta","run":"run-a","base":1,"seq":2,"tick":19,"nodes":{"gas":{"sourceId":2,"assetType":"gas","xM":7000.0,"zM":-8000.0,"yawDeg":0.0,"mw":2.7,"state":"on"}}}
 if not ensure(w.accept(d) and w.record("solar")["mw"]==4.5 and w.record("gas")["mw"]==2.7,"Valeurs inchangées perdues dans le delta"):return
 if not ensure(not w.accept(d) and w.seq==2,"Un delta en double ne doit pas être réappliqué"):return
 var garbled:Dictionary=d.duplicate(true)
 garbled.base=2;garbled.seq=3
 garbled["exchange"]={"installedMW":1.0,"limitMW":99.0,"importMW":0.0,"exportMW":0.0,"shortageMW":0.0}
 if not ensure(not w.accept(garbled) and w.seq==2 and w.exchange.is_empty(),"Bilan réseau impossible accepté"):return
 var corrupt:Dictionary=d.duplicate(true)
 corrupt.base=2;corrupt.seq=3;corrupt.nodes.gas["nominalMW"]=-1.0
 if not ensure(not w.accept(corrupt) and w.seq==2 and w.record("gas")["mw"]==2.7,"Capacité négative acceptée ou état modifié"):return
 d.base=3;d.seq=4
 if not ensure(not w.accept(d) and w.record("gas")["mw"]==2.7,"Saut de séquence accepté"):return
 d.base=2;d.tick=20;d.nodes={"ghost":{"sourceId":7,"mw":999,"state":"on"}}
 if not ensure(not w.accept(d) and w.seq==2,"Identifiant non modélisé accepté"):return
 s.run="run-b";s.seq=1
 if not ensure(w.accept(s) and w.run=="run-b","Snapshot de reconnexion rejeté"):return
 print("PASS état Godot : vrai 0 MW, absence, delta partiel, rejet du saut et des doublons, nouvelle session.")
 quit()
