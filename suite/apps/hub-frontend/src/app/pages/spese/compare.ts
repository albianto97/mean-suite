type Entry={date:string;category:string;amount:number;priority:string};

export function compareExpenses(data:Entry[],today:string,offset:number,full:boolean){
  const [year,month,day]=today.split('-').map(Number);
  const end=(back:number)=>new Date(Date.UTC(year,month-back,0)).toISOString().slice(0,10);
  const dates=[end(0),end(offset)];
  const days=Math.min(day,Number(dates[1].slice(-2)));
  const periods=dates.map(last=>{
    const prefix=last.slice(0,7);
    const until=full?last:prefix+'-'+String(days).padStart(2,'0');
    const costs=new Map<string,number>();
    let total=0,count=0;
    for(const m of data){
      if(!m.date.startsWith(prefix)||m.date.slice(0,10)>until||m.priority.startsWith('Guadagno'))continue;
      const cents=Math.round(m.amount*100);
      total+=cents;count++;
      costs.set(m.category,(costs.get(m.category)??0)+cents);
    }
    return {until,total,count,costs};
  });
  const [now,before]=periods;
  const rows=Array.from(new Set([...now.costs.keys(),...before.costs.keys()]),name=>{
    const current=now.costs.get(name)??0,previous=before.costs.get(name)??0;
    return {name,current,previous,delta:current-previous};
  }).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
  return {periods,rows,max:Math.max(now.total,before.total,1),delta:now.total-before.total};
}
