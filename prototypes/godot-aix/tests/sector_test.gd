extends SceneTree
func _initialize() -> void:
 call_deferred("run")
func require_answer(test:bool, message:String) -> bool:
 if not test:
  printerr(message)
  quit(1)
 return test
func run() -> void:
 var scene = load("res://sector.tscn")
 if not require_answer(scene != null,"Scène manquante"): return
 var s = scene.instantiate()
 if not require_answer(s.has_method("pick"),"Script de caméra indisponible"): return
 root.add_child(s)
 await process_frame
 if not require_answer(s.sites.size()==4 and s.routes.size()==2,"Ouvrages et liaisons manquants"): return
 if not require_answer(s.terrain.mesh.get_surface_count()==1,"Pas de relief"): return
 var uv: Vector2 = s.camera.unproject_position(s.sites["solar"]["point"])
 if not require_answer(s.pick(uv)=="solar","Le clic carte ne sélectionne pas le parc solaire"): return
 var down:=InputEventMouseButton.new()
 down.button_index=MOUSE_BUTTON_LEFT
 down.position=uv
 down.pressed=true
 s._unhandled_input(down)
 var up:=InputEventMouseButton.new()
 up.button_index=MOUSE_BUTTON_LEFT
 up.position=uv
 s._unhandled_input(up)
 if not require_answer(s.selected=="solar","Le chemin événement souris n’a pas sélectionné le parc"): return
 s.inspect()
 for i in range(180):s.tick_camera(1.0/60.0)
 if not require_answer(s.camera.size<6.0 and s.selected=="solar","L’inspection n’a pas préservé la sélection"): return
 if not require_answer(s.pick(s.camera.unproject_position(s.sites["solar"]["point"]))=="solar","Le clic en inspection ne fonctionne pas"): return
 s.overview()
 for i in range(180):s.tick_camera(1.0/60.0)
 var p:Vector3=s.routes["liaison-solaire"]["points"][5]
 if not require_answer(s.pick(s.camera.unproject_position(p))=="liaison-solaire","La liaison n’est pas sélectionnable"): return
 var anchor:=Vector2(740,410)
 var before:Vector3=s.ground_ray(anchor)
 s.zoom_at(anchor,0.7)
 for i in range(180):s.tick_camera(1.0/60.0)
 if not require_answer(before.distance_to(s.ground_ray(anchor))<0.04,"Le zoom a perdu son point d’ancrage"): return
 var before_pan:Vector3=s.focus
 s._unhandled_input(down)
 var drag:=InputEventMouseMotion.new()
 drag.position=uv+Vector2(60,32)
 drag.relative=Vector2(60,32)
 drag.button_mask=MOUSE_BUTTON_MASK_LEFT
 s._unhandled_input(drag)
 up.position=drag.position
 s._unhandled_input(up)
 if not require_answer(before_pan.distance_to(s.focus)>0.5 and s.selected=="solar","Le glisser doit déplacer la caméra sans déclencher un clic"): return
 s.select_item("")
 if not require_answer(s.selected.is_empty(),"La désélection ne fonctionne pas"): return
 print("PASS secteur natif : relief, quatre sites, deux lignes, aller-retour carte/inspection, zoom ancré et clic selon la profondeur")
 quit()
