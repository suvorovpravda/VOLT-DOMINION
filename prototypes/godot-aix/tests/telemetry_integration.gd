extends SceneTree
func _initialize()->void:call_deferred("run")
func emit_step(kind:String,value:Variant=null)->void:
 print("GODOT_TELEMETRY "+JSON.stringify({"kind":kind,"value":value}))
func failure(s:String)->void:
 printerr(s)
 quit(1)
func run()->void:
 var scene=load("res://sector.tscn").instantiate()
 root.add_child(scene)
 await process_frame
 var bridge=scene.bridge
 if not bridge.enabled:
  failure("Serveur témoin non configuré.")
  return
 bridge.delay_ms=135
 var start:=Time.get_ticks_msec()
 var stage:=0
 var prior:=0
 while Time.get_ticks_msec()-start<9500:
  await create_timer(.035).timeout
  if stage==0 and bridge.online and bridge.state.run=="essai-a":
   prior=bridge.state.seq
   if not scene.balance.visible or not scene.balance.source.text.contains("SCÉNARIO D’ESSAI") or not scene.balance.values[0].text.contains("MW") or not scene.balance.values[2].text.begins_with("Import"):
    failure("Le bandeau n’affiche pas le bilan sans sélection.")
    return
   scene.select_item("gas")
   if not scene.data_status.text.contains("MW"):
    failure("La valeur Node n'apparaît pas dans l'inspecteur.")
    return
   scene.operations_btn.pressed.emit()
   var source:Dictionary=bridge.state.record("gas")
   var output:=("%.3f"%source.mw).replace(".",",")
   if not scene.operations.visible or not scene.operations_power.text.contains(output+" MW") or not scene.operations_power.text.contains("50,000 MW nominaux") or not scene.operations_context.text.contains("Lecture seule"):
    failure("La fiche ne restitue pas la production et le nominal de GRID.")
    return
   scene.operations_zoom.pressed.emit()
   if scene.size_goal>=10.0:
    failure("Le raccourci de la fiche n’inspecte pas le bon ouvrage.")
    return
   emit_step("first",source.mw)
   scene.balance.inspect_grid.emit()
   if scene.selected!="grid" or not scene.operations.visible or not scene.operations_power.visible or not scene.operations_power.text.contains("Import") or not scene.operations_power.text.contains("Export") or not scene.operations_context.text.contains("Pas une mesure des câbles"):
    failure("Le bilan réseau n’est pas affiché au poste.")
    return
   emit_step("exchange",bridge.state.exchange)
   scene.select_item("liaison-solaire")
   if not scene.data_status.text.contains("Non simulée") or scene.data_status.text.contains("MW"):
    failure("Une ligne d’illustration ne doit pas inventer de puissance.")
    return
   if scene.operations_power.visible or scene.operations_cost.visible or scene.operations_state.text!="Non simulée":
    failure("La fiche de la ligne a recyclé les MW de la centrale.")
    return
   emit_step("unmodeled",scene.data_status.text)
   stage=1
  elif stage==1 and bridge.online and bridge.state.run=="essai-a" and bridge.state.seq>prior:
   scene.select_item("grid")
   if bridge.state.exchange.limitMW!=0.0 or not scene.operations_context.text.contains("Aucune capacité"):
    failure("La suppression de la capacité sur le banc ne met pas à jour la fiche réseau.")
    return
   emit_step("delta",bridge.state.record("solar").mw)
   stage=2
  elif stage==2 and not bridge.online:
   scene.select_item("grid")
   if scene.data_status.text.contains("MW"):
    failure("Une valeur ancienne ne doit pas apparaître en ligne.")
    return
   if scene.operations_power.visible or scene.operations_state.text!="Données indisponibles":
    failure("La fiche laisse un ancien chiffre visible.")
    return
   for value:Label in scene.balance.values:
    if value.text!="—":
     failure("Le bandeau montre des chiffres périmés.")
     return
   scene.select_item("gas")
   if scene.operations_cost.visible:
    failure("Des coûts périmés restent à l’écran.")
    return
   emit_step("offline",scene.data_status.text)
   stage=3
  elif stage==3 and bridge.online and bridge.state.run=="essai-b":
   scene.select_item("solar")
   if not scene.balance.values[0].text.contains("MW") or not scene.operations_power.visible or not scene.operations_power.text.contains("10,000 MW nominaux"):
    failure("La fiche ne se rétablit pas après reconnexion.")
    return
   emit_step("reconnected",bridge.state.record("solar").mw)
   quit()
   return
 failure("Le cycle du client n’a pas abouti (étape %d)."%stage)
