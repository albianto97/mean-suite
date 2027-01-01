export function installment(principal:number,months:number,annual:number){
 if(!Number.isFinite(principal)||principal<=0||principal>1e9||!Number.isInteger(months)||months<1||months>600||!Number.isFinite(annual)||annual<0||annual>100)return;
 const rate=annual/1200;
 const payment=rate?principal*rate/-Math.expm1(-months*Math.log1p(rate)):principal/months;
 return {monthly:Math.round(payment*100),total:Math.round(payment*months*100),interest:Math.round((payment*months-principal)*100)}
}
export function splitCents(value:number,size:number){
 const cents=Math.abs(value);
 if(!Number.isSafeInteger(cents)||size<1||!Number.isInteger(size))return [];
 return Array.from({length:size},(_,i)=>Math.floor(cents/size)+Number(i<cents%size))
}
