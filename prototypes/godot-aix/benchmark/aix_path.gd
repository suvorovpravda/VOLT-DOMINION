extends RefCounted
const FRAMES:=900
const NOMINAL_FPS:=60.0
const PER_PHASE:=300
const SIZE:=Vector2i(1600,900)
const PROFILE:="aix-forward-plus-v1"

static func shape(t:float)->float:
 var x:=clampf(t,0.0,1.0)
 return x*x*(3-2*x)

static func at(frame:int,line:Vector3,gas:Vector3)->Dictionary:
 var i:=clampi(frame,0,FRAMES-1)
 if i<PER_PHASE:
  return {"phase":"strategique","target":Vector3.ZERO,"size":46.0,"yaw":0.0}
 if i<2*PER_PHASE:
  var t:=shape(float(i-PER_PHASE)/(PER_PHASE-1))
  return {"phase":"transition","target":Vector3.ZERO.lerp(line,t),"size":lerpf(46.0,7.1,t),"yaw":lerpf(0.0,.18,t)}
 var u:=shape(float(i-2*PER_PHASE-45)/180.0)
 return {"phase":"inspection","target":line.lerp(gas,u),"size":lerpf(7.1,5.6,u),"yaw":lerpf(.18,-.12,u)}

static func field(v:Variant)->String:
 if v==null:return ""
 if typeof(v)==TYPE_FLOAT:return "%.5f"%v
 return str(v)

static func stats(values:Array)->Dictionary:
 var sample:Array[float]=[]
 var total:=0.0
 for v:Variant in values:
  if (typeof(v)==TYPE_FLOAT or typeof(v)==TYPE_INT) and is_finite(float(v)) and float(v)>0.0:
   sample.append(float(v))
   total+=float(v)
 if sample.is_empty():return {"valid":0,"mean_ms":null,"p50_ms":null,"p95_ms":null,"p99_ms":null,"max_ms":null}
 sample.sort()
 var n:=sample.size()
 return {"valid":n,"mean_ms":total/n,
  "p50_ms":sample[ceili(n*.50)-1],"p95_ms":sample[ceili(n*.95)-1],
  "p99_ms":sample[ceili(n*.99)-1],"max_ms":sample[-1]}
