const {readFileSync}=require('node:fs');
const {join}=require('node:path');
module.exports='const VOLT_CLIENT_VERSION="qa";\n'+['installation-models.js','installation-viewer.js']
 .map(file=>readFileSync(join(__dirname,'../web/atlas',file),'utf8')).join('\n')+'\n';
