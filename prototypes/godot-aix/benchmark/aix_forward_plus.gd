extends SceneTree
## Native-only harness. No campaign, bridge or saved-game files are loaded.
const Course=preload("res://benchmark/aix_path.gd")
const Region=preload("res://sector.tscn")
const HEADER:=["frame","phase","path_s_nominal","wall_ms","frame_ms","viewport_cpu_ms","viewport_gpu_ms","draw_calls_visible","primitives_visible","draw_calls_shadow","camera_size_km","aim_x_km","aim_y_km","aim_z_km","camera_yaw_rad","detail"]
var interrupted:=false

func _initialize()->void:
 call_deferred("run")

func stop(code:int,why:String)->void:
 if code!=0:printerr(why)
 else:print(why)
 quit(code)

func valid_time(ms:float)->Variant:
 return ms if is_finite(ms) and ms>0.0 else null

func request_stop()->void:
 interrupted=true

func run()->void:
 var mode:=RenderingServer.get_current_rendering_method()
 var driver:=RenderingServer.get_current_rendering_driver_name()
 if DisplayServer.get_name().to_lower()=="headless" or driver=="dummy" or mode!="forward_plus":
  stop(2,"Banc refusé : Forward+ et un affichage natif sont nécessaires. Aucune métrique GPU exportée.")
  return
 if RenderingServer.get_rendering_device()==null:
  stop(2,"Banc refusé : aucun RenderingDevice. Aucune métrique GPU exportée.")
  return
 var adapter:=RenderingServer.get_video_adapter_name()
 if adapter.to_lower().contains("llvmpipe") or adapter.to_lower().contains("swiftshader") or adapter.to_lower().contains("software"):
  stop(2,"Banc refusé : le pilote de rendu est logiciel.")
  return
 auto_accept_quit=false
 root.close_requested.connect(request_stop)
 Engine.max_fps=0
 DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
 root.size=Course.SIZE
 var vp:=SubViewport.new()
 vp.name="AixBenchmarkViewport"
 vp.size=Course.SIZE
 vp.own_world_3d=true
 vp.render_target_update_mode=SubViewport.UPDATE_ALWAYS
 vp.msaa_3d=Viewport.MSAA_2X
 vp.scaling_3d_scale=1.0
 root.add_child(vp)
 var view:=TextureRect.new()
 view.texture=vp.get_texture()
 view.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
 view.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
 view.mouse_filter=Control.MOUSE_FILTER_IGNORE
 root.add_child(view)
 view.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var scene=Region.instantiate()
 scene.benchmark_mode=true
 vp.add_child(scene)
 scene.set_process(false)
 scene.set_process_input(false)
 scene.set_process_unhandled_input(false)
 var line:Vector3=scene.routes["liaison-solaire"].point
 var gas:Vector3=scene.sites.gas.point
 var rid:=vp.get_viewport_rid()
 RenderingServer.viewport_set_measure_render_time(rid,true)
 var entry:=Course.at(0,line,gas)
 scene.benchmark_pose(entry.target,entry.size,entry.yaw)
 for i in range(2):await RenderingServer.frame_post_draw
 var initial:=Time.get_ticks_usec()
 var previous:=initial
 var rows:Array=[]
 var buckets:={}
 for frame in range(Course.FRAMES):
  if interrupted or not root.has_focus():
   stop(3,"Passe abandonnée : la fenêtre a été fermée ou a perdu le focus. Aucun CSV de comparaison écrit.")
   return
  var p:=Course.at(frame,line,gas)
  scene.benchmark_pose(p.target,p.size,p.yaw)
  await RenderingServer.frame_post_draw
  var elapsed:=Time.get_ticks_usec()
  var frame_ms:=(elapsed-previous)/1000.0
  previous=elapsed
  var cpu:Variant=valid_time(RenderingServer.viewport_get_measured_render_time_cpu(rid))
  var gpu:Variant=valid_time(RenderingServer.viewport_get_measured_render_time_gpu(rid))
  var calls:=RenderingServer.viewport_get_render_info(rid,RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE,RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME)
  var primitives:=RenderingServer.viewport_get_render_info(rid,RenderingServer.VIEWPORT_RENDER_INFO_TYPE_VISIBLE,RenderingServer.VIEWPORT_RENDER_INFO_PRIMITIVES_IN_FRAME)
  var shadows:=RenderingServer.viewport_get_render_info(rid,RenderingServer.VIEWPORT_RENDER_INFO_TYPE_SHADOW,RenderingServer.VIEWPORT_RENDER_INFO_DRAW_CALLS_IN_FRAME)
  rows.append([frame,p.phase,frame/Course.NOMINAL_FPS,(elapsed-initial)/1000.0,frame_ms,cpu,gpu,calls,primitives,shadows,p.size,p.target.x,p.target.y,p.target.z,p.yaw,scene.detail_mode])
  if not buckets.has(p.phase):buckets[p.phase]={"frame":[],"cpu":[],"gpu":[]}
  buckets[p.phase].frame.append(frame_ms)
  buckets[p.phase].cpu.append(cpu)
  buckets[p.phase].gpu.append(gpu)
 RenderingServer.viewport_set_measure_render_time(rid,false)
 if interrupted or not root.has_focus():
  stop(3,"Passe abandonnée en fin de mesure. Aucun CSV écrit.")
  return
 var summary:={}
 var complete:=true
 for k:String in buckets:
  summary[k]={}
  for metric:String in buckets[k]:
   var stat:=Course.stats(buckets[k][metric])
   summary[k][metric]=stat
   if metric!="frame" and stat.valid<290:complete=false
 if not complete:
  stop(4,"Compteurs GPU/CPU incomplets : résultat non comparable, aucun CSV de comparaison écrit.")
  return
 var stamp:=Time.get_datetime_string_from_system(true).replace(":","").replace("-","")
 var base:="user://perf_aix_"+stamp+"_"+str(OS.get_process_id())
 var csv:=FileAccess.open(base+".csv",FileAccess.WRITE)
 if csv==null:
  stop(5,"Écriture du CSV impossible.")
  return
 csv.store_csv_line(PackedStringArray(HEADER))
 for row:Array in rows:
  var line_fields:=PackedStringArray()
  for v:Variant in row:line_fields.append(Course.field(v))
  csv.store_csv_line(line_fields)
 csv.flush()
 var write_error:=csv.get_error()
 csv.close()
 if write_error!=OK:
  stop(5,"CSV incomplet : mesure non validée.")
  return
 var out:=FileAccess.open(base+".json",FileAccess.WRITE)
 if out==null:
  stop(5,"CSV écrit mais manifeste absent : mesure non validée.")
  return
 var metadata:={"profile":Course.PROFILE,"engine":Engine.get_version_info().string,"os":OS.get_name(),
  "cpu_model":OS.get_processor_name(),"gpu":adapter,"renderer":mode,"backend":driver,
  "width_px":vp.size.x,"height_px":vp.size.y,"msaa":int(vp.msaa_3d),"render_scale":vp.scaling_3d_scale,
  "screen_scale":DisplayServer.screen_get_scale(root.current_screen),"screen_hz":DisplayServer.screen_get_refresh_rate(root.current_screen),
  "vsync_reported":int(DisplayServer.window_get_vsync_mode()),"viewport_render_counters":true,"nominal_hz":Course.NOMINAL_FPS,
  "frames":rows.size(),"wall_ms":(previous-initial)/1000.0,"summary":summary}
 out.store_string(JSON.stringify(metadata,"  "))
 out.flush()
 var metadata_error:=out.get_error()
 out.close()
 if metadata_error!=OK:
  stop(5,"Manifeste incomplet : mesure non validée.")
  return
 stop(0,"Banc terminé : "+ProjectSettings.globalize_path(base+".csv"))
