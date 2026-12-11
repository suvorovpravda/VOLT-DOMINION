extends SceneTree
const Ribbon = preload("res://power_line_ribbon.gd")
func _initialize()->void:
 call_deferred("run")
func valid(p:bool,message:String)->bool:
 if not p:printerr(message);quit(1)
 return p
func run()->void:
 var mesh:ArrayMesh=Ribbon.build(PackedVector3Array([Vector3.ZERO,Vector3.ZERO,Vector3(2,.1,3),Vector3(3,.2,5)]))
 if not valid(mesh.get_surface_count()==1,"Surface manquante"):return
 var a:Array=mesh.surface_get_arrays(0)
 if not valid(a[Mesh.ARRAY_VERTEX].size()==6 and a[Mesh.ARRAY_INDEX].size()==12,"Ruban continu ou doublon incorrect"):return
 for i in range(0,6,2):
  if not valid(a[Mesh.ARRAY_VERTEX][i].is_equal_approx(a[Mesh.ARRAY_VERTEX][i+1]),"Les deux sommets doivent partager leur axe"):return
  if not valid(a[Mesh.ARRAY_TEX_UV][i].y==-1 and a[Mesh.ARRAY_TEX_UV][i+1].y==1,"Bords non encodés"):return
  if not valid(is_equal_approx(a[Mesh.ARRAY_NORMAL][i].length(),1.0),"Tangente invalide"):return
 if not valid(Ribbon.build(PackedVector3Array([Vector3.ZERO,Vector3.ZERO])).get_surface_count()==0,"Trace dégénérée visible"):return
 var scene=load("res://sector.tscn").instantiate()
 root.add_child(scene)
 await process_frame
 if not valid(scene.routes.size()==2,"Les deux lignes doivent être présentes"):return
 for line:Dictionary in scene.routes.values():
  var t:MeshInstance3D=line.trace
  if not valid(t.material_override is ShaderMaterial and t.mesh.surface_get_array_index_len(0)==(line.points.size()-1)*6,"Ruban non utilisé dans la scène"):return
 print("PASS : largeur écran du ruban configurée, joints partagés, géométrie injectée et doublons nettoyés.")
 quit()
