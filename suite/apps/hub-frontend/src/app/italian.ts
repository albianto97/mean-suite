const months='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
const numbers='zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove venti'.split(' ');
export function commands(raw:string){
 return raw.split(/(?:;|\n|\s+(?:e\s+)?poi\s+)(?=\s*(?:aggiungi|metti|segna|ricorda|scrivi|ho speso|compra|inserisci|ho comprato))/i).map(x=>x.trim()).filter(Boolean)
}
function numeric(s:string){
 const words=new Map<string,number>();
 for(const [i,t] of ['venti','trenta','quaranta','cinquanta','sessanta','settanta','ottanta','novanta'].entries()){
   for(let j=0;j<10;j++)words.set(([1,8].includes(j)?t.slice(0,-1):t)+(j?numbers[j]:''),20+i*10+j)
 }
 return s.toLowerCase().replace(/\b[a-z]+(?:é)?/g,w=>String(words.get(w.replace(/é$/,'e'))??w)).replace(/(\d+) virgola (\d+)/g,'$1,$2').replace(/\b(un|una)\b(?=\s+(litro|kg|confezione|euro|pacco)\b)/g,'1')
 .replace(/[a-z]+/g,w=>numbers.includes(w)?String(numbers.indexOf(w)):w)
}
export function parseItalian(raw:string,now=new Date()){
 let text=numeric(raw.trim());
 const weekday=text.match(/\b(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)(?: prossimo| prossima)?(?![a-zà-ÿ])/);
 const clock=text.match(/\b(?:alle|ore)\s+(\d{1,2})(?:[:.](\d\d)| e (mezza|\d\d))?\b/);
 const day=text.match(/\b(dopodomani|domani|oggi|ieri)\b/);
 const date=text.match(new RegExp('\\b(\\d{1,2}) +('+months.join('|')+')(?: +(\\d{4}))?\\b'));
 const d=new Date(now);d.setHours(12,0,0,0);
 if(weekday&&!date&&!day){
   const index=['dom','lun','mar','mer','gio','ven','sab'].indexOf(weekday[1].slice(0,3));
   d.setDate(d.getDate()+((index-d.getDay()+7)%7||7));text=text.replace(weekday[0],'')
 }
 if(day)d.setDate(d.getDate()+({dopodomani:2,domani:1,oggi:0,ieri:-1} as Record<string,number>)[day[1]]);
 if(date){
   const month=months.indexOf(date[2]);
   d.setFullYear(Number(date[3])||now.getFullYear(),month,+date[1]);
   if(!date[3]&&d.toLocaleDateString('sv-SE')<now.toLocaleDateString('sv-SE'))d.setFullYear(d.getFullYear()+1);
   if(d.getMonth()!==month)throw Error('Data non valida. Specifica giorno, mese e anno.')
 }
 if(clock)text=text.replace(clock[0],'');
 if(date)text=text.replace(date[0],'');
 if(day)text=text.replace(day[0],'');
 const time=clock?[+clock[1],clock[3]==='mezza'?30:Number(clock[2]||clock[3]||0)]:[];
 if(clock&&(time[0]>23||time[1]>59))throw Error('Controlla l’orario.');
 text=text.replace(/€\s*(\d+(?:[.,]\d+)?)/g,'$1 euro');
 const euro=text.match(/(?:€\s*)?(\d+(?:[.,]\d{1,2})?)\s*(?:euro|€)(?:\s+e\s+(\d{1,2})\b)?/);
 const value=euro?Math.round((+euro[1].replace(',','.')*100+Number(euro[2]||0)))/100:null;
 const pay=text.match(/\b(carta|contanti|conto)\b/)?.[1]||'';
 const clean=text.replace(euro?.[0]||'','').replace(/^(?:aggiungi|ho comprato|ho speso|ricordami|scrivi|segna|inserisci)\s*/,'').replace(/^(?:di |per )/,'').replace(/\s+(?:che )?scad(?:e|ono)(?: il)?\s*$/,'').replace(/\s+/g,' ').trim();
 return {text:clean,amount:value,date:d.toLocaleDateString('sv-SE'),dated:!!(day||date||weekday),time:time.map(n=>String(n).padStart(2,'0')).join(':'),payment:pay.charAt(0).toUpperCase()+pay.slice(1)}
}
export function groceries(raw:string){
 return numeric(raw).replace(/^(?:aggiungi|compra|metti|ho comprato)\s+(?:(?:alla|nella) lista(?: della spesa)?\s*)?/,'').split(/[,;\n]|\s+e\s+/).map(s=>s.trim()).filter(Boolean).map(s=>{
 const m=s.match(/^(?:(\d+)\s+)?(?:(litri?|litro|l|kg|g|ml|pacchi|pacco|confezioni?|confezione|pz)\s+(?:di )?)?(.+)$/)!;
 const unit=m[2]||'pz';
 return {qty:Number(m[1]||1),type:unit.startsWith('l')?'l':/^(pacc|conf)/.test(unit)?'confezioni':unit,name:m[3]}
 })
}
