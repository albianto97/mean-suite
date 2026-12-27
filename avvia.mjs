import {spawn,execSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
process.chdir(import.meta.dirname);
if(Number(process.versions.node.split('.')[0])<22)throw Error('Installa Node.js 22.12+ o 24 LTS');
for(const cwd of ['suite/backend','gioco']){
 if(!existsSync(cwd+'/node_modules/.package-lock.json')){
   console.log('Preparazione '+cwd);
   execSync('npm ci --include=dev --no-audit --no-fund',{cwd,stdio:'inherit',env:{...process.env,MONGOMS_DISABLE_POSTINSTALL:'true'}});
 }
}
await import('./suite/backend/scripts/demo.mjs');
