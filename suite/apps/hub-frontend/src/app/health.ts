import {single} from './launch';
import {environment} from '../environments/environment';

export type Health='ready'|'offline'|'server'|'database';
export async function health():Promise<Health>{
 if(!navigator.onLine)return 'offline';
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),9000);
 try{
  const res=await fetch(environment.apiBaseUrl+'/api/status',{
   cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal
  });
  const result=await res.json();
  if(result?.server!==true)return 'server';
  return res.ok && result.database===true?'ready':'database';
 }catch{return navigator.onLine?'server':'offline'}
 finally{clearTimeout(timeout)}
}

export async function waitForSuite(){
 const title=document.getElementById('boot-title')!;
 const message=document.getElementById('boot-info')!;
 const retry=document.getElementById('boot-retry')!;
 const travel=document.getElementById('boot-travel')!;
 let attempts=0;
 for(;;){
  const result=await health();
  if(result==='ready')return;
  attempts++;
  const stopped=result==='offline'||attempts>=8;
  title.textContent=result==='offline'?'Sei offline':stopped?'ALBA non è raggiungibile':'Stiamo preparando ALBA';
  message.textContent=result==='offline'?'Controlla la connessione e riprova.':
    result==='database'?'Il server risponde. Attendiamo il database.':
    stopped?'Il server non risponde. Riprova tra poco.':'Il server si sta avviando. Ancora qualche secondo…';
  retry.hidden=false;
  travel.hidden=result!=='offline'||!!(single&&single.key!=='valigia');
  await new Promise<void>(resolve=>{
   const timer=stopped?undefined:setTimeout(done,Math.min(8000,attempts*1500));
   function done(){
    clearTimeout(timer);
    retry.removeEventListener('click',done);
    window.removeEventListener('online',done);
    resolve();
   }
   retry.addEventListener('click',done);
   window.addEventListener('online',done);
  });
  retry.hidden=true;
  travel.hidden=true;
  title.textContent='Stiamo preparando ALBA';
  message.textContent='Verifica della connessione in corso…';
  if(stopped)attempts=0;
 }
}
