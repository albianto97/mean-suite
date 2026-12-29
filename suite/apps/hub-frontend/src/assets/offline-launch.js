const moduleKey=location.pathname.split('/')[1];
if(moduleKey){
  document.querySelector('a').href=location.pathname+location.search;
  if(moduleKey!=='valigia'){
    document.querySelector('p').textContent='Riconnettiti per riaprire questa app.';
    document.querySelector('a[href="/assets/viaggio.html"]')?.remove();
  }
}
