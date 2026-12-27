import {execSync} from 'node:child_process';
import {existsSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
process.chdir(import.meta.dirname);
if(Number(process.versions.node.split('.')[0])<22)throw Error('Installa Node.js 22.12+ o 24 LTS');
for(const cwd of ['suite/backend','gioco']){
 if(!existsSync(cwd+'/node_modules/.package-lock.json')){
   console.log('Preparazione '+cwd);
   execSync('npm ci --include=dev --no-audit --no-fund',{cwd,stdio:'inherit',env:{...process.env,MONGOMS_DISABLE_POSTINSTALL:'true'}});
 }
}
const ui='suite/apps/hub-frontend';
const index=resolve(ui,'dist/hub-frontend/browser/index.html');
const built=existsSync(index)?statSync(index).mtimeMs:0;
const inputs=['angular.json','package-lock.json','tsconfig.json','tsconfig.app.json',
 ...readdirSync(resolve(ui,'src'),{recursive:true}).map(name=>'src/'+name)];
if(!built || inputs.some(name=>statSync(resolve(ui,name)).mtimeMs>built)){
 if(!existsSync(resolve(ui,'node_modules/.package-lock.json'))){
   execSync('npm ci --include=dev --no-audit --no-fund',{cwd:ui,stdio:'inherit'});
 }
 console.log('Aggiornamento della suite e dei file di installazione…');
 execSync('npm run build -- --configuration production',{cwd:ui,stdio:'inherit'});
}
await import('./suite/backend/scripts/demo.mjs');
