extends SceneTree
const Core=preload("res://benchmark/aix_path.gd")
func _initialize()->void:call_deferred("run")
func check(ok:bool,why:String)->bool:
 if not ok:
  printerr(why)
  quit(1)
 return ok
func run()->void:
 var s=load("res://sector.tscn").instantiate()
 root.add_child(s)
 if not check(s.sites.size()==4 and s.routes.size()==2,"Scène de référence incomplète"):return
 var gas:Vector3=s.sites.gas.point
 var line:Vector3=s.routes["liaison-solaire"].point
 var phases:={}
 for frame in range(Core.FRAMES):
  var p:=Core.at(frame,line,gas)
  phases[p.phase]=phases.get(p.phase,0)+1
  if not check(p.target.is_finite() and p.size>0.0,"Pose invalide"):return
 if not check(phases=={"strategique":300,"transition":300,"inspection":300},"Nombre d’images par phase incorrect"):return
 for n in [299,599]:
  var a:=Core.at(n,line,gas)
  var b:=Core.at(n+1,line,gas)
  if not check(a.target.distance_to(b.target)<0.01 and absf(a.size-b.size)<0.01,"Saut entre paliers"):return
 var first:=Core.at(0,line,gas)
 var close:=Core.at(600,line,gas)
 var last:=Core.at(Core.FRAMES-1,line,gas)
 if not check(first.size>12.0 and close.target.is_equal_approx(line) and last.target.is_equal_approx(gas),"Trajectoire incorrecte"):return
 s.benchmark_pose(first.target,first.size,first.yaw)
 if not check(s.routes["liaison-solaire"].trace.visible and not s.routes["liaison-solaire"].cables.visible,"Mauvais niveau de détail stratégique"):return
 s.benchmark_pose(close.target,close.size,close.yaw)
 if not check(s.routes["liaison-solaire"].cables.visible and not s.routes["liaison-solaire"].trace.visible,"Conduites d’inspection invisibles"):return
 var summary:=Core.stats([0.0,1.0,3.0,null,2.0,50.0])
 if not check(summary.valid==4 and summary.p50_ms==2.0 and summary.p95_ms==50.0 and summary.max_ms==50.0,"Résumé des temps incorrect"):return
 if not check(Core.stats([0.0,null]).p95_ms==null,"Des mesures manquantes deviennent zéro"):return
 print("PASS : 900 poses, 3 paliers, continuité, niveaux de détail, percentiles et mesures manquantes.")
 quit()
