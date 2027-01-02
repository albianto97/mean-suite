export function expiry(day:string,months:number){
 const start=new Date(day+'T12:00:00Z');
 if(!Number.isFinite(+start)||start.toISOString().slice(0,10)!==day||!Number.isInteger(months)||months<1||months>600)return '';
 const last=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+months+1,0));
 last.setUTCDate(Math.min(last.getUTCDate(),start.getUTCDate()));
 return last.toISOString().slice(0,10)+'T09:00'
}
export function archiveStatus(due:string|null,now:number){
 if(!due)return 'Senza scadenza';
 const delta=Date.parse(due)-now;
 if(delta<=0)return 'Scaduto';
 return delta<=30*86400000?'Entro 30 giorni':'In corso'
}
