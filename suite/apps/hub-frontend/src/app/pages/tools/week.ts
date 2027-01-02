export function weekDates(anchor:string,offset=0){
 const monday=new Date(anchor+'T12:00:00');
 monday.setDate(monday.getDate()-(monday.getDay()+6)%7+offset*7);
 return Array.from({length:7},(_,i)=>{
   const date=new Date(monday);
   date.setDate(date.getDate()+i);
   return date.toLocaleDateString('sv-SE')
 })
}
export function groceriesForWeek(meals:{date:string,person:string,done:boolean}[],days:string[],stock:string[]){
 const seen=new Set(stock.map(x=>x.trim().toLowerCase()));
 const result:string[]=[];
 for(const meal of meals){
   if(meal.done||!days.includes(meal.date))continue;
   for(const raw of meal.person.split(/[,;\n]/)){
     const name=raw.trim().replace(/\s+/g,' '),key=name.toLowerCase();
     if(!name||seen.has(key))continue;
     seen.add(key);result.push(name)
   }
 }
 return result.sort((a,b)=>a.localeCompare(b,'it'))
}
