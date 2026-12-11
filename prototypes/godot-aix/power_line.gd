extends RefCounted
## Visual network. Distances, clearances and dimensions are in exaggerated scene units.
const INTERVAL:=1.82
const HEAD:=.70
const WING:=.24
const SEGMENTS:=14
const MIN_CLEARANCE:=.24
const SIDE:=[-.18,0.0,.18]
const FOOT:=[Vector2(-1,-1),Vector2(1,-1),Vector2(1,1),Vector2(-1,1)]

static func plan(start:Vector3,finish:Vector3,bend:Vector2,height:Callable)->Dictionary:
 var a:=Vector2(start.x,start.z)
 var b:=Vector2(finish.x,finish.z)
 var from_dir:=(bend-a).normalized()
 var to_dir:=(bend-b).normalized()
 # Terminations sit at the edge of each industrial pad, not across its building.
 a+=from_dir*1.72
 b+=to_dir*1.72
 var distance:=a.distance_to(bend)+bend.distance_to(b)
 var count:=clampi(ceili(distance/INTERVAL),3,20)
 var supports:Array[Dictionary]=[]
 for i in range(count+1):
  var t:=float(i)/count
  var p:=a.lerp(bend,t).lerp(bend.lerp(b,t),t)
  var direction:=(bend-a).lerp(b-bend,t).normalized()
  if direction.is_zero_approx():direction=(b-a).normalized()
  if direction.is_zero_approx():direction=Vector2.RIGHT
  var lateral:=Vector3(-direction.y,0,direction.x)
  var y:=float(height.call(p.x,p.y))
  for x:float in [-.14,.14]:
   for z:float in [-.14,.14]:
    y=maxf(y,float(height.call(p.x+x,p.y+z)))
  supports.append({"base":Vector3(p.x,y+.012,p.y),"axis":lateral,"height":HEAD})
 # Lift both endpoints of each span by its worst sampled deficit. Earlier spans
 # remain safe when a later pass increases a shared tower’s height.
 for i in range(count):
  var left:Dictionary=supports[i]
  var right:Dictionary=supports[i+1]
  var lift:=0.0
  for phase in range(3):
   var p:=attach_point(left,phase)
   var q:=attach_point(right,phase)
   var sag:=sag_height(p,q)
   for sample in range(65):
    var pt:=curve(p,q,sag,float(sample)/64)
    lift=maxf(lift,float(height.call(pt.x,pt.z))+MIN_CLEARANCE-pt.y)
  if lift>0:
   left.height+=lift
   right.height+=lift
 var phases:Array=[]
 for phase in range(3):
  var spans:Array[PackedVector3Array]=[]
  for i in range(count):
   var p:=attach_point(supports[i],phase)
   var q:=attach_point(supports[i+1],phase)
   var sag:=sag_height(p,q)
   var span:=PackedVector3Array()
   for j in range(SEGMENTS+1):span.append(curve(p,q,sag,float(j)/SEGMENTS))
   spans.append(span)
  phases.append(spans)
 var trace:=PackedVector3Array()
 for span:PackedVector3Array in phases[1]:
  for i in range(span.size()):
   if i==0 and not trace.is_empty():continue
   trace.append(span[i])
 return {"supports":supports,"phases":phases,"points":trace}

static func sag_height(p:Vector3,q:Vector3)->float:
 return clampf(Vector2(p.x-q.x,p.z-q.z).length()*.067,.032,.19)

static func curve(a:Vector3,b:Vector3,sag:float,t:float)->Vector3:
 return a.lerp(b,t)-Vector3.UP*(4*t*(1-t)*sag)

static func attach_point(s:Dictionary,phase:int)->Vector3:
 return s.base+s.axis*SIDE[phase]+Vector3.UP*(s.height-.066)

static func attach_head(s:Dictionary)->Vector3:
 return s.base+Vector3.UP*s.height

static func ground_hitbox(s:Dictionary)->AABB:
 var y:float=s.height
 return AABB(s.base+Vector3(-.16,-.035,-.16),Vector3(.32,y+.15,.32))

static func steel_mesh(supports:Array)->ArrayMesh:
 var m:=SurfaceTool.new()
 m.begin(Mesh.PRIMITIVE_TRIANGLES)
 var unit:=rod(4)
 for support:Dictionary in supports:
  var y:float=support.height
  var base:Vector3=support.base
  var axis:Vector3=support.axis
  var cross:=axis.cross(Vector3.UP)
  for i in range(4):
   var foot:Vector3=axis*FOOT[i].x+cross*FOOT[i].y
   var next:Vector3=axis*FOOT[(i+1)%4].x+cross*FOOT[(i+1)%4].y
   beam(m,unit,base+foot*.12,base+foot*.04+Vector3.UP*y,.010)
   for level in range(4):
    var t:=level*.25
    var u:=(level+1)*.25
    var at:=base+Vector3.UP*(y*t)
    var top:=base+Vector3.UP*(y*u)
    var w:=lerpf(.12,.04,t)
    var dw:=lerpf(.12,.04,u)
    beam(m,unit,at+foot*w,top+next*dw,.006)
    beam(m,unit,top+foot*dw,top+next*dw,.006)
  var crown:=attach_head(support)
  beam(m,unit,crown-axis*WING,crown+axis*WING,.016)
  for offset:float in SIDE:
   var upper:=crown+axis*offset
   beam(m,unit,upper,upper-Vector3.UP*.066,.014)
 return m.commit()

static func cable_mesh(groups:Array,radius:float)->ArrayMesh:
 var m:=SurfaceTool.new()
 m.begin(Mesh.PRIMITIVE_TRIANGLES)
 var unit:=rod(6)
 for phase:Array in groups:
  for span:PackedVector3Array in phase:
   for i in range(1,span.size()):beam(m,unit,span[i-1],span[i],radius)
 return m.commit()

static func rod(detail:int)->CylinderMesh:
 var unit:=CylinderMesh.new()
 unit.top_radius=1
 unit.bottom_radius=1
 unit.height=1
 unit.rings=0
 unit.radial_segments=detail
 unit.cap_bottom=false
 unit.cap_top=false
 return unit

static func beam(m:SurfaceTool,unit:CylinderMesh,a:Vector3,b:Vector3,r:float)->void:
 var d:=b-a
 if d.length_squared()<.0000001:return
 var rot:=Basis(Quaternion(Vector3.UP,d.normalized()))
 m.append_from(unit,0,Transform3D(rot*Basis.from_scale(Vector3(r,d.length(),r)),a.lerp(b,.5)))
