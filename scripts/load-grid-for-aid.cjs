const fs=require('node:fs'), vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
// Use the same ordered source list as the Worker build.
const list=read('scripts/build.py').match(/^inputs=.*$/m)[0];
const inputs=[...list.matchAll(/root\/'(engine\/[^']+)'/g)].map(m=>m[1]);
module.exports=vm.runInNewContext(inputs.map(read).join('\n')+'\n;GRID',{structuredClone});
