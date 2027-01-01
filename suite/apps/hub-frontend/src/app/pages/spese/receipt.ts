export function receiptAmounts(text:string){
 const found:number[]=[];
 for(const line of text.split(/\r?\n/)){
   if(!/\b(totale|tot\.?|saldo|da pagare|pagato)\b/i.test(line)||/subtot|parziale|sconto|iva|resto|risparmio/i.test(line))continue;
   const values=[...line.matchAll(/(?:^|[^\d.,])(\d{1,6})[,.](\d\d)(?!\d)/g)];
   if(values.length!==1)continue;
   const amount=(Number(values[0][1])*100+Number(values[0][2]))/100;
   if(amount>0&&!found.includes(amount))found.push(amount);
 }
 return found
}
