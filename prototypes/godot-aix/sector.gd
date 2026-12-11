extends Node3D
## Read-only pilot. Mesh positions and grid flows do not represent the active campaign.
const PowerLine=preload("res://power_line.gd")
const Ribbon=preload("res://power_line_ribbon.gd")
const RibbonShader=preload("res://assets/line_ribbon.gdshader")
const NativeUpdate=preload("res://native_update.gd")
const SectorBalance=preload("res://sector_balance.gd")
const PilotClient=preload("res://bridge/pilot_client.gd")
const Telemetry=preload("res://bridge/telemetry_client.gd")
const WIDTH:=79.2
const LENGTH:=101.2
const HEIGHT_SCALE:=0.008
const LAYOUT:=[["solar","Parc solaire",Vector2(-8,-7),"Panneaux, onduleurs et poste de livraison."],["gas","Centrale à gaz",Vector2(7,-8),"Hall turbines, cheminées et alimentation combustible."],["grid","Interconnexion",Vector2(-.8,3),"Poste de transformation et départ des lignes."],["battery","Stockage par batteries",Vector2(-13,5),"Conteneurs, ventilation et convertisseurs."]]
var benchmark_mode:=false
var camera:=Camera3D.new()
var terrain:=MeshInstance3D.new()
var sites:Dictionary={}
var routes:Dictionary={}
var selected:=""
var focus:=Vector3.ZERO
var target:=Vector3.ZERO
var size_goal:=46.0
var anchor:=Vector2.ZERO
var has_anchor:=false
var heightmap:Image
var emphasis:=StandardMaterial3D.new()
var wire:=ShaderMaterial.new()
var wire_selected:=ShaderMaterial.new()
var conductor:=StandardMaterial3D.new()
var alloy:=StandardMaterial3D.new()
var detail_mode:=false
var designation:=Label.new()
var state:=Label.new()
var detail:=Label.new()
var data_status:=Label.new()
var bridge:=Telemetry.new()
var pilot:=PilotClient.new()
var pilot_button:=Button.new()
var pilot_notice:=Label.new()
var balance:=SectorBalance.new()
var inspect_btn:=Button.new()
var operations_btn:=Button.new()
var operations:=VBoxContainer.new()
var operations_state:=Label.new()
var operations_power:=Label.new()
var operations_cost:=Label.new()
var operations_context:=Label.new()
var operations_zoom:=Button.new()
const OP_STATES:={"on":"En service","off":"À l’arrêt","unwired":"Non raccordé","inspection":"En contrôle","maintenance":"En maintenance","build":"En chantier"}
var focus_ring:=MeshInstance3D.new()
var press_pos:=Vector2.ZERO
var dragging:=false
var pressed:=false

func _ready() -> void:
 heightmap=preload("res://assets/provence-heights.png").get_image()
 build_terrain()
 var sky:=WorldEnvironment.new()
 sky.environment=Environment.new()
 sky.environment.background_mode=Environment.BG_COLOR
 sky.environment.background_color=Color("#1b303c")
 sky.environment.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
 sky.environment.ambient_light_color=Color("#deecf5")
 sky.environment.ambient_light_energy=.66
 add_child(sky)
 var sun:=DirectionalLight3D.new()
 sun.rotation_degrees=Vector3(-52,-26,0)
 sun.light_energy=1.18
 sun.shadow_enabled=true
 sun.directional_shadow_max_distance=62
 add_child(sun)
 add_child(camera)
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.size=size_goal
 camera.far=320
 camera.current=true
 update_camera()
 emphasis.albedo_color=Color("#9df6e4")
 emphasis.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 wire.shader=RibbonShader
 wire.set_shader_parameter("trace_color",Color("#ffd681"))
 wire.set_shader_parameter("width_px",2.5)
 wire_selected.shader=RibbonShader
 wire_selected.set_shader_parameter("trace_color",Color("#9df6e4"))
 wire_selected.set_shader_parameter("width_px",3.5)
 conductor.albedo_color=Color("#b0bfc2")
 conductor.metallic=.5
 conductor.roughness=.52
 alloy.albedo_color=Color("#748a91")
 alloy.metallic=.45
 alloy.roughness=.55
 for item in LAYOUT: add_site(item)
 add_route("liaison-solaire","Liaison solaire → interconnexion","solar","grid",Vector2(-5.7,-1.8))
 add_route("liaison-batterie","Liaison batterie → interconnexion","battery","grid",Vector2(-8.0,6.5))
 var ring:=TorusMesh.new()
 ring.inner_radius=2.05
 ring.outer_radius=2.12
 focus_ring.mesh=ring
 focus_ring.material_override=emphasis
 focus_ring.visible=false
 add_child(focus_ring)
 make_interface()
 add_child(bridge)
 bridge.changed.connect(sync_telemetry)
 bridge.changed.connect(refresh_balance)
 add_child(pilot)
 pilot.changed.connect(update_pilot)
 for arg:String in OS.get_cmdline_user_args():
  if not benchmark_mode and arg.begins_with("--volt-readonly-port="):
   var raw:=arg.trim_prefix("--volt-readonly-port=")
   if raw.is_valid_int() and bridge.start(raw.to_int()):
    for id in ["gas","solar"]:remove_visual_site(id)
 select_item("")
 refresh_balance()
 if not benchmark_mode:
  add_child(NativeUpdate.new())
 if OS.get_cmdline_user_args().has("--vd-probe-install"):
  if sites.size()==4 and routes.size()==2 and terrain.mesh!=null:
   print("VOLT_NATIVE_INSTALL_PROBE_OK")
   get_tree().quit(0)
  else:
   get_tree().quit(1)
 elif not benchmark_mode and DisplayServer.get_name() != "headless":
  confirm_native_first_frame()

func confirm_native_first_frame() -> void:
 var ready_path:=OS.get_environment("VOLT_NATIVE_BOOT_READY")
 if ready_path.is_empty() or not ready_path.is_absolute_path():
  return
 await RenderingServer.frame_post_draw
 var ready_file:=FileAccess.open(ready_path,FileAccess.WRITE)
 if ready_file!=null:
  ready_file.store_line("ready")
  ready_file.close()

func elevation(x:int,z:int) -> float:
 var c:=heightmap.get_pixel(clampi(x,0,heightmap.get_width()-1),clampi(z,0,heightmap.get_height()-1))
 return (roundi(c.r*255)*256+roundi(c.g*255))*HEIGHT_SCALE

func terrain_y(x:float,z:float) -> float:
 var px:=clampf(x/WIDTH+.5,0,1)*(heightmap.get_width()-1)
 var pz:=clampf(z/LENGTH+.5,0,1)*(heightmap.get_height()-1)
 var i:=floori(px)
 var j:=floori(pz)
 var a:=px-i
 var b:=pz-j
 if a+b<=1.0:
  return (1.0-a-b)*elevation(i,j)+a*elevation(i+1,j)+b*elevation(i,j+1)
 return (a+b-1.0)*elevation(i+1,j+1)+(1.0-b)*elevation(i+1,j)+(1.0-a)*elevation(i,j+1)

func build_terrain() -> void:
 var w:=heightmap.get_width()
 var h:=heightmap.get_height()
 var vertices:=PackedVector3Array()
 var normals:=PackedVector3Array()
 var uv:=PackedVector2Array()
 var indices:=PackedInt32Array()
 var dx:=WIDTH/(w-1)
 var dz:=LENGTH/(h-1)
 var border:=Vector2(.0025906736,.0020746888)
 for j in range(h):
  for i in range(w):
   vertices.append(Vector3(i*dx-WIDTH*.5,elevation(i,j),j*dz-LENGTH*.5))
   normals.append(Vector3((elevation(i-1,j)-elevation(i+1,j))/(2*dx),1,(elevation(i,j-1)-elevation(i,j+1))/(2*dz)).normalized())
   uv.append(border+Vector2(float(i)/(w-1),float(j)/(h-1))*(Vector2.ONE-2*border))
   if i<w-1 and j<h-1:
    var k:=j*w+i
    indices.append_array(PackedInt32Array([k,k+1,k+w,k+1,k+w+1,k+w]))
 var arrays:=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=vertices
 arrays[Mesh.ARRAY_NORMAL]=normals
 arrays[Mesh.ARRAY_TEX_UV]=uv
 arrays[Mesh.ARRAY_INDEX]=indices
 var surface:=ArrayMesh.new()
 surface.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 terrain.mesh=surface
 var paint:=ShaderMaterial.new()
 paint.shader=preload("res://assets/terrain.gdshader")
 paint.set_shader_parameter("freeze_water",benchmark_mode)
 var im:=preload("res://assets/provence-ortho.jpg").get_image()
 im.generate_mipmaps()
 paint.set_shader_parameter("orthophoto",ImageTexture.create_from_image(im))
 terrain.material_override=paint
 add_child(terrain)

## The map and model cache are separate: a topology update cannot delete the terrain or static lines.
func add_site(item:Array) -> void:
 var id:String=item[0]
 var source:=load("res://assets/%s.glb"%id) as PackedScene
 if source==null:
  push_error("Maillage manquant : "+id)
  return
 var model:=source.instantiate() as Node3D
 model.scale=Vector3.ONE*.31
 add_child(model)
 var collision:=visual_bounds(model)
 var marker:=Label3D.new()
 marker.text=item[1]
 marker.font_size=49
 marker.pixel_size=.012
 marker.outline_size=12
 marker.modulate=Color("#f4f9fb")
 marker.outline_modulate=Color("#182831")
 marker.billboard=BaseMaterial3D.BILLBOARD_ENABLED
 marker.no_depth_test=true
 add_child(marker)
 sites[id]={"name":item[1],"description":item[3],"model":model,"label":marker,"box":collision,"source_id":-1}
 pose_site(id,item[2],0.0)

func visual_bounds(model:Node3D)->AABB:
 var combined:=AABB()
 var have:=false
 var inverse:=model.global_transform.affine_inverse()
 for n:Node in model.find_children("*","MeshInstance3D",true,false):
  var mesh:=n as MeshInstance3D
  if mesh.mesh==null:continue
  var rel:=inverse*mesh.global_transform
  var box:=rel*mesh.get_aabb()
  combined=combined.merge(box) if have else box
  have=true
 return combined if have else AABB(Vector3(-.012,0,-.012),Vector3(.024,.024,.024))

func pose_site(id:String,xz:Vector2,yaw_deg:float)->void:
 var site:Dictionary=sites[id]
 if site.get("xz")==xz and site.get("yaw")==yaw_deg:return
 var model:Node3D=site.model
 var box:AABB=site.box
 model.rotation.y=deg_to_rad(yaw_deg)
 var floor_max:=terrain_y(xz.x,xz.y)
 # Sample the rotated foundation at corners, edges and center of the visual bounds.
 for x in [box.position.x,box.get_center().x,box.end.x]:
  for z in [box.position.z,box.get_center().z,box.end.z]:
   var at:=model.basis*Vector3(x,0,z)
   floor_max=maxf(floor_max,terrain_y(xz.x+at.x,xz.y+at.z))
 model.position=Vector3(xz.x,floor_max-box.position.y*model.scale.y+.018,xz.y)
 site.xz=xz
 site.yaw=yaw_deg
 site.point=model.to_global(box.get_center())
 var marker:Label3D=site.label
 marker.position=model.to_global(Vector3(box.get_center().x,box.end.y,box.get_center().z))+Vector3.UP*.29

func remove_visual_site(id:String)->void:
 if not sites.has(id):return
 var site:Dictionary=sites[id]
 for node:Node in [site.model,site.label]:
  node.hide()
  node.queue_free()
 sites.erase(id)

func sync_telemetry()->void:
 if bridge.online:
  for id:String in ["gas","solar"]:
   var data:Variant=bridge.state.record(id)
   if data==null:
    if bridge.state.last_full:remove_visual_site(id)
    continue
   if sites.has(id) and sites[id].source_id!=int(data.sourceId):remove_visual_site(id)
   if not sites.has(id):
    for item in LAYOUT:
     if item[0]==id:
      # Reuse the actual catalogue asset, not a synthetic collider or terrain marker.
      add_site(item)
      break
   if sites.has(id):
    sites[id].source_id=int(data.sourceId)
    pose_site(id,Vector2(float(data.xM),float(data.zM))*.001,float(data.yawDeg))
  select_item(selected)
 else:
  update_telemetry()

func add_route(id:String,title:String,from:String,to:String,bend:Vector2) -> void:
 var line:=PowerLine.plan(sites[from].point,sites[to].point,bend,terrain_y)
 var structure:=MeshInstance3D.new()
 structure.mesh=PowerLine.steel_mesh(line.supports)
 structure.material_override=alloy
 add_child(structure)
 var cables:=MeshInstance3D.new()
 cables.mesh=PowerLine.cable_mesh(line.phases,.006)
 cables.material_override=conductor
 cables.visible=false
 add_child(cables)
 var trace:=MeshInstance3D.new()
 trace.mesh=Ribbon.build(line.points)
 trace.extra_cull_margin=.45
 trace.material_override=wire
 trace.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 add_child(trace)
 line.merge({"name":title,"description":"%d supports · %d portées · 3 conducteurs par portée"%[line.supports.size(),line.supports.size()-1],
  "point":line.points[line.points.size()/2],"structure":structure,"cables":cables,"trace":trace})
 routes[id]=line

func refresh_line_detail() -> void:
 var wanted:=camera.size<12.0 if not detail_mode else camera.size<14.0
 if wanted==detail_mode:return
 detail_mode=wanted
 for line:Dictionary in routes.values():
  line.trace.visible=not detail_mode
  line.cables.visible=detail_mode

func update_camera() -> void:
 camera.position=focus+Vector3(18,68,63)
 camera.look_at(focus,Vector3.UP)

func benchmark_pose(p:Vector3,frame_size:float,yaw:float) -> void:
 focus=p
 target=p
 camera.size=frame_size
 size_goal=frame_size
 camera.position=p+Vector3(18,68,63).rotated(Vector3.UP,yaw)
 camera.look_at(p,Vector3.UP)
 refresh_line_detail()

func ground_ray(pixel:Vector2) -> Vector3:
 var p:=camera.project_ray_origin(pixel)
 var d:=camera.project_ray_normal(pixel)
 return p-d*(p.y/d.y)

func bounded(p:Vector3) -> Vector3:
 return Vector3(clampf(p.x,-WIDTH*.45,WIDTH*.45),clampf(p.y,0,11),clampf(p.z,-LENGTH*.45,LENGTH*.45))

func zoom_at(pixel:Vector2,multiplier:float) -> void:
 var goal:=clampf(size_goal*multiplier,3.8,61)
 if is_equal_approx(goal,size_goal):return
 anchor=pixel
 has_anchor=true
 target=focus
 size_goal=goal

func tick_camera(dt:float) -> void:
 if not is_finite(dt) or dt<=0:return
 var step:=1-exp(-13*dt)
 if has_anchor and not is_equal_approx(camera.size,size_goal):
  var before:=ground_ray(anchor)
  camera.size=lerpf(camera.size,size_goal,step)
  focus=bounded(focus+before-ground_ray(anchor))
  target=focus
 elif not has_anchor:
  camera.size=lerpf(camera.size,size_goal,step)
  focus=bounded(focus.lerp(target,step))
 update_camera()
 refresh_line_detail()
 if is_instance_valid(state):
  var mode:="Inspection" if camera.size<=10 else "Secteur"
  var detail:="%s  •  cadre %.1f km  •  PLACEMENTS DE DÉMONSTRATION"%[mode,camera.size]
  if state.text!=detail:state.text=detail

func _process(dt:float) -> void:
 tick_camera(dt)

func pick(pixel:Vector2) -> String:
 var origin:=camera.project_ray_origin(pixel)
 var end:=origin+camera.project_ray_normal(pixel)*camera.far
 var best:=""
 var depth:=INF
 for id in sites.keys():
  var box:AABB=sites[id].box
  var model:Node3D=sites[id].model
  var inverse:=model.global_transform.affine_inverse()
  var hit:Variant=box.intersects_segment(inverse*origin,inverse*end)
  if hit is Vector3:
   var d:=origin.distance_squared_to(model.to_global(hit))
   if d<depth:
    depth=d
    best=id
 var radius:=clampf(camera.size*6.0/maxf(1,get_viewport().get_visible_rect().size.y),.045,.40)
 for id in routes.keys():
  var line:Dictionary=routes[id]
  for support:Dictionary in line.supports:
   var hit:Variant=PowerLine.ground_hitbox(support).intersects_segment(origin,end)
   if hit is Vector3 and origin.distance_squared_to(hit)<depth:
    depth=origin.distance_squared_to(hit)
    best=id
  var groups:Array=line.phases if detail_mode else [[line.points]]
  for phase:Array in groups:
   for points:PackedVector3Array in phase:
    for j in range(1,points.size()):
     var pair:=Geometry3D.get_closest_points_between_segments(origin,end,points[j-1],points[j])
     var d:=origin.distance_squared_to(pair[0])
     if d<depth and pair[0].distance_squared_to(pair[1])<=radius*radius:
      depth=d
      best=id
 return best

func select_item(id:String) -> void:
 selected=id if sites.has(id) or routes.has(id) else ""
 for key in sites.keys():
  var label:Label3D=sites[key].label
  label.modulate=Color("#9df6e4") if selected==key else Color("#f4f9fb")
 for key in routes.keys():
  var line:Dictionary=routes[key]
  line.trace.material_override=wire_selected if key==selected else wire
  line.cables.material_override=emphasis if key==selected else conductor
  line.structure.material_override=emphasis if key==selected else alloy
 focus_ring.visible=sites.has(selected)
 if focus_ring.visible:
  focus_ring.position=sites[selected].point-Vector3.UP*.39
 var item:Dictionary=sites.get(selected,routes.get(selected,{}))
 designation.text="Choisis un ouvrage ou une liaison" if item.is_empty() else str(item.name)
 detail.text=str(item.get("description",""))
 detail.visible=not item.is_empty()
 inspect_btn.disabled=item.is_empty()
 operations_btn.disabled=item.is_empty()
 if item.is_empty():operations.hide()
 inspect_btn.tooltip_text=str(item.get("description","Liaison du scénario témoin, sans opération sur le jeu."))
 update_telemetry()

func update_telemetry() -> void:
 update_operations()
 if not bridge.enabled:
  data_status.text="Télémétrie : non connectée"
  return
 if not bridge.online:
  data_status.text="Banc Node : trame rejetée, resynchronisation" if bridge.rejected else "Banc Node : connexion en attente"
  return
 var status_text:=("Copie de campagne  •  lecture seule  •  pas %d" if bridge.state.mode=="campaign_copy" else "Banc Node  •  lecture seule  •  pas %d")%bridge.state.tick
 if selected.is_empty():
  data_status.text=status_text
  return
 if selected=="grid" and not bridge.state.exchange.is_empty():
  data_status.text=status_text+"  •  Bilan d’interconnexion"
  return
 if bridge.state.is_unmodeled(selected):
  data_status.text=status_text+"  •  Non simulée" if routes.has(selected) else status_text+"  •  Non simulé"
  return
 var bits:Variant=bridge.state.record(selected)
 if bits==null:
  data_status.text=status_text+"  •  Donnée absente"
  return
 data_status.text=status_text+"  •  %.3f MW  ·  %s"%[bits.mw,OP_STATES.get(bits.state,"État inconnu")]

func update_operations() -> void:
 update_pilot()
 operations_power.text=""
 operations_power.hide()
 operations_cost.hide()
 operations_cost.text=""
 if selected.is_empty():return
 if not bridge.enabled:
  operations_state.text="Visite libre"
  operations_context.text="Aucune simulation connectée. L’inspection 3D reste disponible ; aucun ordre n’est envoyé."
  return
 if not bridge.online:
  operations_state.text="Données indisponibles"
  operations_context.text="Banc local non joignable. Les anciens chiffres sont masqués en attendant une nouvelle lecture."
  if bridge.rejected:operations_context.text="Trame non reconnue. Les chiffres sont masqués pendant la resynchronisation."
  return
 if selected=="grid" and not bridge.state.exchange.is_empty():
  show_exchange(bridge.state.exchange)
  return
 var bits:Variant=bridge.state.record(selected)
 if bits==null:
  operations_state.text="Non simulée" if routes.has(selected) else "Non simulé"
  operations_context.text="Décor du secteur d’Aix : aucune donnée d’exploitation pour cet ouvrage."
  return
 operations_state.text=str(OP_STATES.get(bits.state,"État inconnu"))
 var output:=("%.3f"%bits.mw).replace(".",",")
 if bits.nominalMW==null:
  operations_power.text="Production au pas courant : %s MW"%output
 else:
  var nominal:=("%.3f"%bits.nominalMW).replace(".",",")
  operations_power.text="Production : %s MW  /  %s MW nominaux"%[output,nominal]
 operations_power.show()
 var charges:=PackedStringArray()
 if bits.costEURh!=null:
  charges.append("Charges directes estimées : "+fmt_euro(float(bits.costEURh))+" €/h")
 if bits.marginalEURMWh!=null:
  charges.append("Coût de production d’un MWh de plus : "+fmt_euro(float(bits.marginalEURMWh))+" €/MWh")
 if not charges.is_empty():
  operations_cost.text="\n".join(charges)
  operations_cost.show()
 operations_context.text="Pas %d du scénario d’essai. Le nominal est la capacité du catalogue, pas une production garantie. Lecture seule : ce n’est pas ta campagne web."%bridge.state.tick

func fmt_euro(value:float)->String:
 return ("%.2f"%value).replace(".",",")

func update_pilot()->void:
 pilot_button.visible=selected=="gas" and not pilot.token.is_empty() and bridge.state.mode=="demo"
 pilot_notice.visible=pilot_button.visible and not pilot.notice.is_empty()
 pilot_notice.text=pilot.notice
 if not pilot_button.visible:return
 var unit:Variant=bridge.state.record("gas")
 pilot_button.disabled=true
 if not pilot.pending.is_empty():
  pilot_button.text="Reçu en attente…" if pilot.busy else "Réessayer le même ordre"
  pilot_button.disabled=pilot.busy or not pilot.available(bridge) or pilot.pending.run!=bridge.state.run
  return
 if not pilot.available(bridge) or unit==null or not unit.state in ["on","off"]:
  pilot_button.text="Pilotage indisponible"
  return
 if bridge.state.seq<pilot.confirmed_seq:
  pilot_button.text="Actualisation de la centrale…"
  return
 pilot_button.text="Arrêter · Banc d’essai" if unit.state=="on" else "Démarrer · Banc d’essai"
 pilot_button.disabled=false

func mw_text(value:float)->String:
 if value>0.0 and value<0.001:return "< 0,001"
 return ("%.3f"%value).replace(".",",")

func show_exchange(network:Dictionary)->void:
 operations_state.text="Échanges du secteur"
 operations_power.text="Import : %s MW   |   Export : %s MW\nLimite au pas courant : %s / %s MW"%[
  mw_text(network.importMW),mw_text(network.exportMW),mw_text(network.limitMW),mw_text(network.installedMW)]
 operations_power.show()
 var notes:=PackedStringArray()
 if network.shortageMW>0.000001:
  notes.append("Demande non servie : "+mw_text(network.shortageMW)+" MW.")
 if network.limitMW<=0.000001:
  notes.append("Aucune capacité d’échange au pas courant.")
 elif network.limitMW+0.000001<network.installedMW:
  notes.append("Capacité d’échange réduite par le modèle.")
 if network.limitMW>0.000001 and maxf(network.importMW,network.exportMW)>=network.limitMW-0.000001:
  notes.append("Plafond atteint dans au moins un sens d’échange.")
 if bridge.state.mode=="campaign_copy":
  notes.append("Bilan global figé de la copie au pas %d. Le relief et les câbles d’Aix ne cartographient pas tes ouvrages."%bridge.state.tick)
 else:
  notes.append("Bilan du scénario au pas %d. Pas une mesure des câbles dessinés."%bridge.state.tick)
 operations_context.text="\n".join(notes)

func inspect() -> void:
 if selected.is_empty():return
 var item:Dictionary=sites.get(selected,routes.get(selected,{}))
 has_anchor=false
 target=item.point
 size_goal=5.4

func overview() -> void:
 has_anchor=false
 target=Vector3.ZERO
 size_goal=46

func _input(event:InputEvent) -> void:
 # Let the viewport dispatch the release first, then clear presses swallowed by HUD controls.
 if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT and not event.pressed:
  clear_pointer.call_deferred()
 elif event is InputEventMouseMotion and pressed and (event.button_mask & MOUSE_BUTTON_MASK_LEFT)==0:
  clear_pointer()

func clear_pointer() -> void:
 pressed=false
 dragging=false

func _unhandled_input(event:InputEvent) -> void:
 if event is InputEventMouseButton:
  if event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
   zoom_at(event.position,.80 if event.button_index==MOUSE_BUTTON_WHEEL_UP else 1.25)
  elif event.button_index==MOUSE_BUTTON_LEFT:
   if event.pressed:
    press_pos=event.position
    pressed=true
    dragging=false
   else:
    if pressed and not dragging:select_item(pick(event.position))
    pressed=false
    dragging=false
 elif event is InputEventMouseMotion and pressed:
  if event.position.distance_to(press_pos)>5:dragging=true
  if dragging:
   has_anchor=false
   focus=bounded(focus+ground_ray(event.position-event.relative)-ground_ray(event.position))
   target=focus
   update_camera()
 elif event is InputEventKey and event.pressed and not event.echo:
  if event.keycode==KEY_ESCAPE:overview()
  elif event.keycode==KEY_ENTER:inspect()

func refresh_balance()->void:
 balance.refresh(bridge.enabled,bridge.online,bridge.rejected,bridge.state.exchange,bridge.state.tick,bridge.state.mode=="campaign_copy")

func open_grid_fiche()->void:
 select_item("grid")
 operations.show()
 operations_zoom.grab_focus()

func make_interface() -> void:
 var hud:=CanvasLayer.new()
 add_child(hud)
 var panel:=PanelContainer.new()
 panel.position=Vector2(22,22)
 var skin:=StyleBoxFlat.new()
 skin.bg_color=Color("#16232eef")
 skin.border_color=Color("#4b707c")
 skin.set_border_width_all(1)
 skin.set_corner_radius_all(11)
 skin.content_margin_left=16
 skin.content_margin_right=16
 skin.content_margin_top=11
 skin.content_margin_bottom=13
 panel.add_theme_stylebox_override("panel",skin)
 hud.add_child(panel)
 hud.add_child(balance)
 balance.visible=not benchmark_mode
 balance.inspect_grid.connect(open_grid_fiche)
 var stack:=VBoxContainer.new()
 panel.add_child(stack)
 var title:=Label.new()
 title.text="VOLT DOMINION  /  SECTEUR D’AIX"
 title.add_theme_color_override("font_color",Color("#99d9d4"))
 stack.add_child(title)
 stack.add_child(state)
 stack.add_child(designation)
 stack.add_child(detail)
 data_status.add_theme_color_override("font_color",Color("#c1dedc"))
 stack.add_child(data_status)
 var buttons:=HBoxContainer.new()
 stack.add_child(buttons)
 var home:=Button.new()
 home.text="Vue secteur  ·  Échap"
 home.pressed.connect(overview)
 buttons.add_child(home)
 inspect_btn.text="Inspecter"
 inspect_btn.pressed.connect(inspect)
 buttons.add_child(inspect_btn)
 operations_btn.text="Fiche d’exploitation"
 operations_btn.pressed.connect(func()->void:
  operations.visible=not operations.visible
  if operations.visible:
   update_operations()
   operations_zoom.grab_focus()
 )
 buttons.add_child(operations_btn)
 stack.add_child(operations)
 operations.add_theme_constant_override("separation",7)
 operations.hide()
 var divider:=HSeparator.new()
 operations.add_child(divider)
 var section:=Label.new()
 section.text="EXPLOITATION  /  LECTURE SEULE"
 section.add_theme_color_override("font_color",Color("#99d9d4"))
 operations.add_child(section)
 operations_state.add_theme_font_size_override("font_size",21)
 operations.add_child(operations_state)
 operations.add_child(operations_power)
 operations_cost.custom_minimum_size.x=355
 operations_cost.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 operations_cost.tooltip_text="Charges attribuées à cet ouvrage par le moteur. Pas un bénéfice ni un relevé des recettes ; frais centraux exclus."
 operations.add_child(operations_cost)
 operations_cost.hide()
 operations_context.custom_minimum_size.x=355
 operations_context.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 operations.add_child(operations_context)
 var ops_actions:=HBoxContainer.new()
 operations.add_child(ops_actions)
 operations_zoom.text="Voir sur la carte"
 operations_zoom.pressed.connect(inspect)
 ops_actions.add_child(operations_zoom)
 var close_ops:=Button.new()
 close_ops.text="Fermer la fiche"
 close_ops.pressed.connect(func()->void:
  operations.hide()
  operations_btn.grab_focus()
 )
 ops_actions.add_child(close_ops)
 pilot_button.hide()
 pilot_button.pressed.connect(func()->void:pilot.press(bridge))
 operations.add_child(pilot_button)
 pilot_notice.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 pilot_notice.hide()
 operations.add_child(pilot_notice)
 var hint:=Label.new()
 hint.text="Molette : zoom  •  Glisser : déplacer  •  Clic : sélectionner"
 stack.add_child(hint)
