extends RefCounted
## One opaque, continuous ribbon per line. World-space inspection uses physical wires.
static func build(points:PackedVector3Array) -> ArrayMesh:
 var clean:=PackedVector3Array()
 for p:Vector3 in points:
  if p.is_finite() and (clean.is_empty() or p.distance_squared_to(clean[-1])>1e-10):
   clean.append(p)
 var result:=ArrayMesh.new()
 if clean.size()<2:return result
 var v:=PackedVector3Array()
 var n:=PackedVector3Array()
 var uv:=PackedVector2Array()
 var idx:=PackedInt32Array()
 var distance:=0.0
 for i in range(clean.size()):
  var before:Vector3=Vector3.ZERO if i==0 else (clean[i]-clean[i-1]).normalized()
  var after:Vector3=Vector3.ZERO if i==clean.size()-1 else (clean[i+1]-clean[i]).normalized()
  var tangent:Vector3=(before+after).normalized()
  if tangent.is_zero_approx():tangent=after if not after.is_zero_approx() else before
  if i>0:distance+=clean[i].distance_to(clean[i-1])
  for side:float in [-1.0,1.0]:
   v.append(clean[i])
   n.append(tangent)
   uv.append(Vector2(distance,side))
  if i<clean.size()-1:
   var b:=2*i
   idx.append_array(PackedInt32Array([b,b+1,b+2,b+1,b+3,b+2]))
 var arrays:=[]
 arrays.resize(Mesh.ARRAY_MAX)
 arrays[Mesh.ARRAY_VERTEX]=v
 arrays[Mesh.ARRAY_NORMAL]=n
 arrays[Mesh.ARRAY_TEX_UV]=uv
 arrays[Mesh.ARRAY_INDEX]=idx
 result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
 return result
