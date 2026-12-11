extends SceneTree
const Update=preload("res://native_update.gd")
func _initialize()->void:call_deferred("run")
func ensure(ok:bool,message:String)->bool:
 if not ok:
  printerr(message)
  quit(1)
 return ok
func run()->void:
 var ui=Update.new()
 OS.set_environment("VOLT_NATIVE_RECOVERY","Une mise à jour n’a pas démarré.")
 root.add_child(ui)
 OS.unset_environment("VOLT_NATIVE_RECOVERY")
 await process_frame
 if not ensure(ui.box.visible and ui.headline.text=="Version précédente ouverte","Repli non annoncé dans le jeu"):return
 ui.launcher=""
 ui.logdir=""
 ui.request_update()
 if not ensure(ui.headline.text=="Lanceur non relié" and not ui.scanning,"Le prototype a simulé un téléchargement"):return
 ui.logdir=ProjectSettings.globalize_path("user://")
 ui.token="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
 ui.scanning=true
 var path:String=ui.logdir.path_join("update-"+ui.token+".ndjson")
 var f:=FileAccess.open(path,FileAccess.WRITE)
 f.store_line(JSON.stringify({"phase":"download","message":"50 % téléchargés","percent":50,"terminal":false}))
 f.close()
 ui._process(.2)
 if not ensure(ui.headline.text=="Téléchargement" and ui.bar.value==50.0,"Progression réelle non affichée dans le jeu"):return
 f=FileAccess.open(path,FileAccess.READ_WRITE)
 f.seek_end()
 f.store_line(JSON.stringify({"phase":"error","message":"Signature refusée. Version actuelle conservée.","percent":0,"terminal":true}))
 f.close()
 ui._process(.2)
 if not ensure(ui.headline.text=="Version actuelle conservée" and not ui.scanning,"Le panneau ne termine pas proprement sur une erreur"):return
 DirAccess.remove_absolute(path)
 print("PASS : repli annoncé, fenêtre intégrée, 50 % réel, erreur visible, et pas de progression inventée.")
 quit()
