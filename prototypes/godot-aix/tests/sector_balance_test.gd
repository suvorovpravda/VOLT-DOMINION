extends SceneTree
const Balance=preload("res://sector_balance.gd")
func _initialize()->void:call_deferred("run")
func check(ok:bool,message:String)->bool:
 if not ok:
  printerr(message)
  quit(1)
 return ok
func run()->void:
 var banner=Balance.new()
 root.add_child(banner)
 var data:={"generationMW":41.0,"demandMW":50.0,"exportMW":2.0,"importMW":2.0,"shortageMW":0.0005}
 banner.refresh(true,true,false,data,10)
 if not check(banner.values[2].text=="Solde nul" and banner.values[3].text=="< 0,001 MW","Solde nul confondu avec absence de déficit"):return
 data.exportMW=6.0
 banner.refresh(true,true,false,data,11)
 if not check(banner.values[2].text=="Export 4,000 MW","Mauvais sens de l’échange"):return
 banner.refresh(true,true,false,{"importMW":1.0},12)
 if not check(banner.values[0].text=="—" and banner.source.text.contains("BILAN INDISPONIBLE"),"Une trame ancienne est convertie en vrais zéros"):return
 print("PASS bandeau : solde nul distinct du déficit, export et données manquantes.")
 quit()
