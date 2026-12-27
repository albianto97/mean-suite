const key='albi-travel',t=JSON.parse(localStorage.getItem(key)||'null'),q=s=>document.querySelector(s);
function count(){
 const n=t.items.filter(i=>i.checked).length;
 q('progress').max=t.items.length||1;q('progress').value=n;
 q('#status').textContent=n+' di '+t.items.length+' pronti · '+(t.items.reduce((s,i)=>s+i.qty*(i.weightGrams||0),0)/1000).toFixed(2)+' kg. Al rientro usa Importa spunte offline.';
}
if(t){
 q('h1').textContent=t.title;
 q('a').href='/valigia/'+encodeURIComponent(t.id);
 for(const i of t.items){
  const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.checked=i.checked;
  box.onchange=()=>{i.checked=box.checked;localStorage.setItem(key,JSON.stringify(t));count()};
  label.append(box,document.createTextNode(i.qty+' × '+i.label));q('#list').append(label)
 }
 count();
}else q('#status').textContent='Nessuna lista disponibile. Quando sei online apri il viaggio e scegli Salva offline.';
q('button').onclick=()=>{if(confirm('Rimuovere la lista da questo dispositivo?')){localStorage.removeItem(key);location.reload()}};
