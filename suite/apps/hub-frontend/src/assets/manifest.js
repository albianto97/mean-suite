// Pick a stable install identity before the browser evaluates installability.
(()=>{
 const key=location.pathname.split('/')[1];
 const modulePage=['dividi','garage','casa','abbonamenti','ricette','serate','obiettivi','prestiti','fantagruppo','dadi','lista','segnapunti','spese','frigo','appunti','valigia','pingpong','regali','tombola','sanremo'].includes(key);
 const link=document.createElement('link');
 link.rel='manifest';
 link.href=modulePage?'/assets/'+key+'.webmanifest':'/manifest.webmanifest';
 document.head.append(link);
 if(modulePage)document.title='ALBI · '+key[0].toUpperCase()+key.slice(1);
})();
