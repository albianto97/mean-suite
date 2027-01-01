const moduleKey=location.pathname.split('/')[1];
if(moduleKey){
  document.querySelector('a').href=location.pathname+location.search;
  if(moduleKey!=='valigia'){
    document.querySelector('p').textContent='Riconnettiti per riaprire questa app.';
    document.querySelector('a[href="/assets/viaggio.html"]')?.remove();
  }
}

const owner=localStorage.getItem('albi-notes-offline');
if(owner&&(!moduleKey||moduleKey==='appunti')){
 const box=document.querySelector('#notes'),form=box.querySelector('form');
 box.hidden=false;
 const status=box.querySelector('[role=status]');
 form.onsubmit=e=>{
   e.preventDefault();
   const title=form.querySelector('input').value.trim(),body=form.querySelector('textarea').value;
   if(!title)return;
   try{
     if(owner!==localStorage.getItem('albi-notes-offline'))throw Error();
     const offlineId=crypto.randomUUID();
     localStorage.setItem('albi-draft:'+owner+':'+offlineId,JSON.stringify({title,body,offlineId}));
     form.reset();status.textContent='Salvato. Alla riapertura di Appunti verrà sincronizzato.';
   }catch{status.textContent='Salvataggio non riuscito. Copia il testo prima di uscire.'}
 };
 addEventListener('online',()=>{if(!form.querySelector('input').value&&!form.querySelector('textarea').value)location.assign('/appunti')});
}
