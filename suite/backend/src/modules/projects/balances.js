export function balances(c){
 const net=c.people.map(()=>0);
 for(const row of c.rows){
   const cents=Math.round(row.amount*100),weight=row.weights.reduce((a,b)=>a+b,0);
   const amounts=row.weights.map(w=>w*cents/weight);
   const shares=amounts.map(Math.floor);
   const order=amounts.map((v,i)=>({i,part:v-shares[i]})).sort((a,b)=>b.part-a.part);
   const rest=cents-shares.reduce((a,b)=>a+b,0);
   for(const {i} of order.slice(0,rest))shares[i]++;
   net[c.people.indexOf(row.person)]+=cents;
   shares.forEach((v,i)=>net[i]-=v);
 }
 const pay=[];
 const open=net.slice();
 while(open.some(v=>v>0)){
   const a=open.indexOf(Math.min(...open)),b=open.indexOf(Math.max(...open));
   const amount=Math.min(-open[a],open[b]);if(amount<=0)break;
   pay.push({from:c.people[a],to:c.people[b],amount:amount/100});open[a]+=amount;open[b]-=amount;
 }
 return {net,pay};
}
