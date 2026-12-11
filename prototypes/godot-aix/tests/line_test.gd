extends SceneTree
const Line=preload("res://power_line.gd")
func ridge(x:float,z:float)->float:
 return 1.6*exp(-pow((x-4.8)*4,2))+.01*absf(z)
func _initialize() -> void:
 call_deferred("run")
func verify(ok:bool,message:String)->bool:
 if not ok:
  printerr(message)
  quit(1)
 return ok
func run()->void:
 var s=load("res://sector.tscn").instantiate()
 root.add_child(s)
 await process_frame
 if not verify(s.routes.size()==2,"Les deux liaisons doivent être chargées"):return
 for id in s.routes:
  s.overview()
  for i in range(180):s.tick_camera(1.0/60.0)
  var line:Dictionary=s.routes[id]
  if not verify(line.has("supports") and line.has("phases"),"Modèle HT absent : "+id):return
  var supports:Array=line.supports
  if not verify(supports.size()>=3 and line.phases.size()==3,"Pylônes ou conducteurs manquants"):return
  if not verify(line.structure.mesh.get_surface_count()==1 and line.cables.mesh.get_surface_count()==1,"Réseau non regroupé"):return
  var sampled:=0
  for phase in line.phases:
   if not verify(phase.size()==supports.size()-1,"Un tronçon est absent"):return
   for span in phase:
    var count:int=span.size()
    var middle:int=count/2
    if not verify(span[middle].y<span[0].lerp(span[-1],.5).y-.01,"Pas de flèche sous le niveau des attaches"):return
    for i in range(1,count):
     for j in range(5):
      var p:Vector3=span[i-1].lerp(span[i],j*.2)
      if not verify(p.y-s.terrain_y(p.x,p.z)>.15,"Conducteur trop près du relief"):return
      sampled+=1
  if not verify(sampled>300,"Trop peu de contrôles de hauteur"):return
  var tower:Vector3=supports[1].base
  var center:=tower+Vector3.UP*.25
  var pixel:Vector2=s.camera.unproject_position(center)
  if not verify(s.pick(pixel)==id,"Cliquer sur un pylône ne sélectionne pas sa liaison"):return
  s.select_item(id)
  if not verify(line.trace.material_override==s.wire_selected,"Pas de retour visuel en vue secteur"):return
  s.inspect()
  for i in range(180):s.tick_camera(1.0/60.0)
  if not verify(line.cables.visible and not line.trace.visible,"Pas de bascule vers les conducteurs détaillés"):return
  s.overview()
  for i in range(180):s.tick_camera(1.0/60.0)
  if not verify(line.trace.visible and not line.cables.visible,"Pas de retour au tracé lisible"):return
 var synthetic:=Line.plan(Vector3(0,0,0),Vector3(11,0,0),Vector2(5,0),ridge)
 if not verify(synthetic.supports.any(func(t:Dictionary)->bool:return t.height>Line.HEAD+.1),"La crête n’a pas rehaussé les supports"):return
 for phase:Array in synthetic.phases:
  for span:PackedVector3Array in phase:
   for i in range(1,span.size()):
    for j in range(9):
     var pt:=span[i-1].lerp(span[i],float(j)/8)
     if not verify(pt.y-ridge(pt.x,pt.z)>.15,"Le câble artificiel traverse la crête"):return
 print("PASS : deux réseaux, pylônes sélectionnables, 3 conducteurs par portée, flèche, dégagement et changement de détail.")
 quit()
