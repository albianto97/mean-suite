import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
let suite='';
if(process.env.ALBI_URL?.trim()){
 const url=new URL(process.env.ALBI_URL.trim());
 if(url.protocol!=='https:'||url.href!==url.origin+'/' || ['nomi-cose-citta-weld.vercel.app','nomi-cose-citta-dcj7.onrender.com'].includes(url.hostname)) throw Error('ALBI_URL deve essere la URL HTTPS della suite Angular completa. Lascia vuoto per il solo gioco.');
 suite=url.origin;
}
mkdirSync('dist',{recursive:true});
writeFileSync('dist/index.html',readFileSync('index.html','utf8').replace('const suite="";','const suite='+JSON.stringify(suite)+';'));
