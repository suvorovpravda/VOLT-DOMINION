// The build validates the manifest; this layer seals the read-only client index.
function registerApp(table,value){
 if(Object.hasOwn(table,value.id))throw Error("Duplicate UI app "+value.id);
 table[value.id]=value;
}
function registerModule(table,value){
 if(Object.hasOwn(table,value.id))throw Error("Duplicate UI route "+value.id);
 table[value.id]=value;
}
function sealRegistry(manifest){
 const appTable=Object.create(null),moduleTable=Object.create(null);
 for(const app of manifest.apps)registerApp(appTable,app);
 for(const mod of manifest.modules)registerModule(moduleTable,mod);
 function freeze(value){
  if(value&&typeof value==="object"&&!Object.isFrozen(value)){Object.freeze(value);Object.values(value).forEach(freeze);}
  return value;
 }
 const order=(a,b)=>a.order-b.order||(a.id<b.id?-1:a.id>b.id?1:0);
 const apps=Object.values(appTable).sort(order),modules=Object.values(moduleTable).sort(order);
 const exact=new Map(),dynamic=[];
 for(const module of modules){
  for(const route of [module.route.path,...module.route.aliases]){
   const href=route.startsWith("#")?route:"#"+route;
   if(module.route.entity)dynamic.push({prefix:href.slice(0,-3),module});
   else exact.set(href,module);
  }
 }
 const match=hash=>{
  const module=exact.get(hash);
  if(module)return {module,params:{}};
  for(const d of dynamic)if(hash.startsWith(d.prefix)){
   const id=hash.slice(d.prefix.length);
   if(/^[1-9]\d{0,14}$/.test(id))return {module:d.module,params:{id}};
  }
  return null;
 };
 const forLegacy=(view,part,directory)=>{
  if(directory)return match("#service-"+directory)?.module??null;
  const hash="#poste-"+view+(part&&part!=="room"?"/"+part:part==="room"?"/fleet":"");
  return (match(hash)??match("#poste-"+view))?.module??null;
 };
 return freeze({apps,modules,app:key=>appTable[key]??null,module:key=>moduleTable[key]??null,
  tabs:id=>modules.filter(m=>m.appId===id&&m.nav.placement==="tab"), match,forLegacy});
}
const uiRegistry=sealRegistry(VOLT_UI_MANIFEST);
