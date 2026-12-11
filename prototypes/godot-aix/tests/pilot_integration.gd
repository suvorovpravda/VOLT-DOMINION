extends SceneTree
func _initialize()->void:call_deferred("run")
func until(check:Callable)->bool:
 var deadline:=Time.get_ticks_msec()+5200
 while Time.get_ticks_msec()<deadline:
  if check.call():return true
  await create_timer(.05).timeout
 return false
func fail(why:String)->void:
 printerr(why)
 quit(1)
func run()->void:
 var scene=load("res://sector.tscn").instantiate()
 root.add_child(scene)
 if not await until(func()->bool:return scene.bridge.online):
  fail("Connexion d’essai absente.")
  return
 scene.select_item("gas")
 scene.operations_btn.pressed.emit()
 if scene.pilot_button.disabled or not scene.pilot_button.text.begins_with("Arrêter"):
  fail("Arrêt indisponible dans la fiche.")
  return
 if not scene.operations_cost.visible or not scene.operations_cost.text.contains("€/MWh"):
  fail("Coût marginal absent de la fiche active.")
  return
 var charge_en_service:float=scene.bridge.state.record("gas").costEURh
 scene.pilot_button.pressed.emit()
 var key:String=scene.pilot.pending.id
 if not await until(func()->bool:return not scene.pilot.busy and scene.pilot.notice.begins_with("Reçu non reçu") and scene.bridge.state.record("gas").state=="off"):
  fail("Coupure non détectée ou moteur non arrêté : "+scene.pilot.notice)
  return
 if scene.pilot.pending.id!=key or not scene.pilot_button.text.begins_with("Réessayer"):
  fail("Un nouveau numéro de commande a été créé.")
  return
 scene.pilot_button.pressed.emit()
 if not await until(func()->bool:return scene.pilot.pending.is_empty() and scene.pilot_button.text.begins_with("Démarrer")):
  fail("Rejeu du reçu non affiché : "+scene.pilot.notice)
  return
 var charge_arret:float=scene.bridge.state.record("gas").costEURh
 if not scene.operations_cost.visible or scene.operations_cost.text.contains("€/MWh") or charge_arret<=0.0 or charge_arret>=charge_en_service:
  fail("La fiche ne distingue pas l’entretien restant du coût marginal à l’arrêt.")
  return
 if not scene.pilot_notice.text.begins_with("Ordre confirmé") or not scene.operations_power.text.contains("0,000 MW"):
  fail("Reçu et télémétrie non distingués.")
  return
 scene.pilot_button.pressed.emit()
 if not await until(func()->bool:return scene.pilot.pending.is_empty() and scene.bridge.state.record("gas").state=="on"):
  fail("Le redémarrage n’est pas apparu dans la télémétrie.")
  return
 print("VOLT_PILOT_RETRY_OK")
 quit()
