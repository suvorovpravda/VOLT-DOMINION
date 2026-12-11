// Export the same geometry and material palettes as the web renderer, without its shader.
const fs=require('node:fs'),paths=require('node:path'),vm=require('node:vm');
const target=process.argv[2];
if(!target)throw Error('Usage: node scripts/export-installations-glb.cjs <output-directory>');
const src=paths.join(__dirname,'../web/atlas/installation-models.js');
const lib=vm.runInNewContext(fs.readFileSync(src,'utf8')+'\nvoltModels');
fs.mkdirSync(target,{recursive:true});
const toLinear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
const align=(n)=>Math.ceil(n/4)*4;
for(const [kind,descriptor] of Object.entries(lib.catalog)){
 const raw=lib.mesh(kind),groups=new Map(),materials=[],accessors=[],bufferViews=[],chunks=[];
 let offset=0;
 for(let i=0;i<raw.length;i+=10){
  const color=Array.from(raw.subarray(i+6,i+10)),key=color.join(',');
  if(!groups.has(key))groups.set(key,{color,points:[],normals:[]});
  const g=groups.get(key);g.points.push(...raw.subarray(i,i+3));g.normals.push(...raw.subarray(i+3,i+6));
 }
 function writeVec3(vec,position){
  const b=Buffer.alloc(vec.length*4);
  for(let i=0;i<vec.length;i++)b.writeFloatLE(vec[i],i*4);
  const view=bufferViews.length;bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target:34962});
  offset+=b.length;chunks.push(b);
  const ex={bufferView:view,componentType:5126,count:vec.length/3,type:'VEC3'};
  if(position){
   ex.min=[Infinity,Infinity,Infinity];ex.max=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<vec.length;i++){const a=i%3;ex.min[a]=Math.min(ex.min[a],vec[i]);ex.max[a]=Math.max(ex.max[a],vec[i]);}
  }
  return accessors.push(ex)-1;
 }
 const primitives=[];
 for(const {color,points,normals} of groups.values()){
  const name=color.slice(0,3).map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
  const material=materials.push({name:'VD '+name,doubleSided:kind==='wind',pbrMetallicRoughness:{
   baseColorFactor:color.slice(0,3).map(toLinear).concat(1),metallicFactor:0,roughnessFactor:color[3]}})-1;
  primitives.push({attributes:{POSITION:writeVec3(points,true),NORMAL:writeVec3(normals,false)},material,mode:4});
 }
 const doc={asset:{version:'2.0',generator:'Volt Dominion'},scene:0,scenes:[{name:descriptor.name,nodes:[0]}],
  nodes:[{name:kind,mesh:0,extras:{isReferenceDiorama:true,parts:descriptor.parts}}],meshes:[{name:kind,primitives}],
  materials,accessors,bufferViews,buffers:[{byteLength:offset}]};
 const data=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(align(data.length),32);data.copy(json);
 const bin=Buffer.concat(chunks,offset);
 const out=Buffer.alloc(28+json.length+bin.length);
 out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);
 out.writeUInt32LE(json.length,12);out.write('JSON',16);json.copy(out,20);
 out.writeUInt32LE(bin.length,20+json.length);out.write('BIN\0',24+json.length);bin.copy(out,28+json.length);
 fs.writeFileSync(paths.join(target,kind+'.glb'),out);
}
console.log(Object.keys(lib.catalog).length+' installations exportées en glTF 2.0 / GLB');
