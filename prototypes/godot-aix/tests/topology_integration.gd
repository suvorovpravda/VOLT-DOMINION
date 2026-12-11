extends SceneTree
func _initialize()->void:call_deferred("run")
func record(kind:String,value:Variant=null)->void:
 print("GODOT_TOPOLOGY "+JSON.stringify({"kind":kind,"value":value}))
func check(ok:bool,why:String)->bool:
 if not ok:
  printerr(why)
  quit(1)
 return ok
func run()->void:
 var scene=load("res://sector.tscn").instantiate()
 root.add_child(scene)
 var terrain_id:int=scene.terrain.get_instance_id()
 var battery:int=scene.sites.battery.model.get_instance_id()
 if not check(not scene.sites.has("gas") and not scene.sites.has("solar"),"Les centrales du banc ne doivent pas apparaître avant le snapshot"):return
 var bridge=scene.bridge
 bridge.delay_ms=100
 var start:=Time.get_ticks_msec()
 var stage:=0
 var gas_id:=0
 var solar_id:=0
 var old:=Vector3.ZERO
 var moved:=Vector3.ZERO
 while Time.get_ticks_msec()-start<9000:
  await create_timer(.03).timeout
  if not bridge.online:continue
  if stage==0 and scene.sites.has("gas"):
   var a:Dictionary=scene.sites.gas
   gas_id=a.model.get_instance_id()
   solar_id=scene.sites.solar.model.get_instance_id()
   old=a.point
   if not check(scene.pick(scene.camera.unproject_position(old))=="gas","Centrale initiale non cliquable"):return
   record("appeared",{"id":a.source_id,"mw":bridge.state.record("gas").mw})
   stage=1
  elif stage==1 and scene.sites.has("gas") and absf(float(scene.sites.gas.get("yaw",0)))>1.0:
   var a:Dictionary=scene.sites.gas
   var model:Node3D=a.model
   var box:AABB=a.box
   var world_xz:=Vector2(model.position.x,model.position.z)
   if not check(world_xz.distance_to(Vector2(1.4205,-.8300))<1e-5,"Conversion mètres → kilomètres erronée"):return
   var bottom_y:=model.to_global(Vector3(box.get_center().x,box.position.y,box.get_center().z)).y
   if not check(bottom_y>=scene.terrain_y(world_xz.x,world_xz.y),"Centrale enfouie après déplacement"):return
   if not check(absf(model.rotation_degrees.y-90)<.001,"Le pivot n'a pas été appliqué"):return
   if not check(model.get_instance_id()==gas_id and scene.sites.solar.model.get_instance_id()==solar_id,"Delta fraye un duplicata ou recrée un ouvrage inchangé"):return
   moved=model.to_global(box.get_center()+Vector3(box.size.x*.31,0,0))
   if not check(scene.pick(scene.camera.unproject_position(moved))=="gas","Le clic n’a pas suivi l’aile tournée"):return
   if not check(scene.pick(scene.camera.unproject_position(old))!="gas","Ancienne emprise encore active"):return
   scene.select_item("gas")
   record("moved",{"yaw":model.rotation_degrees.y,"xKm":model.position.x,"zKm":model.position.z})
   stage=2
  elif stage==2 and not scene.sites.has("gas"):
   if not check(scene.selected.is_empty() and scene.pick(scene.camera.unproject_position(moved))!="gas","Sélection fantôme après retrait"):return
   if not check(scene.sites.solar.model.get_instance_id()==solar_id and scene.sites.battery.model.get_instance_id()==battery,"D’autres ouvrages ont été retirés"):return
   if not check(scene.terrain.get_instance_id()==terrain_id and scene.routes.size()==2,"Le décor du secteur a été changé"):return
   record("removed")
   quit()
   return
 check(false,"Cycle inachevé à l’étape %d"%stage)
