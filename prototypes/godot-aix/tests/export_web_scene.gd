extends SceneTree
func _initialize()->void:
 call_deferred("run")
func point(x:Vector3)->Array:
 return [snappedf(x.x,.0001),snappedf(x.y,.0001),snappedf(x.z,.0001)]
func points(a:PackedVector3Array)->Array:
 var b:Array=[]
 for p:Vector3 in a:b.append(point(p))
 return b
func run()->void:
 var args:=OS.get_cmdline_user_args()
 if args.size()!=1:
  quit(1)
  return
 var pilot=load("res://sector.tscn").instantiate()
 root.add_child(pilot)
 var sites:Array=[]
 var routes:Array=[]
 for id:String in pilot.sites.keys():
  var s:Dictionary=pilot.sites[id]
  sites.append({"id":id,"label":s.name,"detail":s.description,"point":point(s.point)})
 for id:String in pilot.routes.keys():
  var r:Dictionary=pilot.routes[id]
  var supports:Array=[]
  var phases:Array=[]
  for t:Dictionary in r.supports:supports.append({"base":point(t.base),"side":point(t.axis),"height":snappedf(t.height,.0001)})
  for phase:Array in r.phases:
   var spans:Array=[]
   for span:PackedVector3Array in phase:spans.append(points(span))
   phases.append(spans)
  routes.append({"id":id,"label":r.name,"detail":r.description,"point":point(r.point),"supports":supports,"phases":phases,"points":points(r.points)})
 var io:=FileAccess.open(args[0],FileAccess.WRITE)
 if not io:
  quit(1)
  return
 io.store_string(JSON.stringify({"sites":sites,"routes":routes}))
 io.close()
 print("Géométrie du pilote exportée vers la scène de recette Web.")
 quit()
