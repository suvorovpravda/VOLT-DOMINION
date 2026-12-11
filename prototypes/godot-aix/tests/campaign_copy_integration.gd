extends SceneTree
func _initialize()->void:call_deferred("run")
func abort(message:String)->void:
 printerr(message)
 quit(1)
func run()->void:
 var scene=load("res://sector.tscn").instantiate()
 root.add_child(scene)
 var until:=Time.get_ticks_msec()+5000
 while not scene.bridge.online and Time.get_ticks_msec()<until:
  await create_timer(.05).timeout
 if not scene.bridge.online or scene.bridge.state.mode!="campaign_copy":
  abort("Copie non reconnue par Godot.")
  return
 if not scene.balance.source.text.contains("COPIE DE CAMPAGNE · LECTURE SEULE") or scene.balance.values[0].text=="—":
  abort("Bandeau de copie absent.")
  return
 if scene.sites.has("gas") or scene.sites.has("solar"):
  abort("Coordonnées de campagne inventées.")
  return
 scene.balance.inspect_grid.emit()
 if not scene.operations.visible or not scene.operations_context.text.contains("Bilan global figé"):
  abort("Le poste ne distingue pas bilan global et carte d’Aix.")
  return
 var tick:int=scene.bridge.state.tick
 var seq:int=scene.bridge.state.seq
 await create_timer(1.4).timeout
 if not scene.bridge.online or scene.bridge.state.tick!=tick or scene.bridge.state.seq!=seq:
  abort("Horloge ou révision de la copie modifiée.")
  return
 print("VOLT_CAMPAIGN_COPY_VIEW_OK "+str(tick))
 quit()
