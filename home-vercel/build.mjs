import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const url = new URL(process.env.ALBI_URL || 'https://invalid.local');
if (!process.env.ALBI_URL || url.protocol !== 'https:' || url.href !== url.origin + '/') {
  throw Error('Imposta ALBI_URL con il dominio HTTPS della suite completa su Render.');
}
const source = readFileSync('index.html','utf8');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',source.replace('const suite="";','const suite='+JSON.stringify(url.origin)+';'));
