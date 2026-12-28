import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const dir='dist/hub-frontend/browser';
const {version}=JSON.parse(readFileSync('package.json','utf8'));
const digest=createHash('sha256');
for(const file of readdirSync(dir,{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name)).sort()){
  digest.update(file).update(readFileSync(file));
}
const build=digest.digest('hex').slice(0,16);
const file=join(dir,'index.html');
const html=readFileSync(file,'utf8');
if (!html.includes('<head>')) throw Error('Intestazione HTML mancante');
writeFileSync(file,html.replace('<head>', '<head><meta name="albi-build" content="'+build+'"><meta name="albi-version" content="'+version+'">'));
writeFileSync(join(dir,'version.json'),JSON.stringify({version,build}));
