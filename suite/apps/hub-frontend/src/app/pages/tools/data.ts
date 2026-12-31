export const tools={
 dividi:['Dividi spese','Gruppi','Chi ha pagato, quote e rimborsi.','€','#80e4bf'],
 garage:['Garage','Viaggi','Rifornimenti, costi e scadenze dei veicoli.','Km','#ffb976'],
 casa:['Casa','Casa','Turni, bollette e manutenzioni.','C','#ffd3ac'],
 abbonamenti:['Abbonamenti','Personale','Rinnovi, disdette e costo annuo.','A','#b9ceff'],
 ricette:['Ricettario','Casa','Ingredienti in frigo e menu della settimana.','R','#96deb4'],
 serate:['Organizza serata','Gruppi','Proponi date, raccogli voti e scegli un gioco.','S','#eabaf8'],
 obiettivi:['Obiettivi','Personale','Risparmio, abitudini e progressi.','%','#f4dd76'],
 prestiti:['Prestiti','Personale','Libri, oggetti e soldi da restituire.','P','#9dd6fb'],
 fantagruppo:['Fantagruppo','Giochi','Sfide, pronostici e classifica tra amici.','1°','#ffc186'],
 dadi:['Giochi da tavolo','Giochi','Dadi, squadre casuali, timer e primo turno.','6','#a8efd5'],
 lista:['Lista della spesa','Casa','Prodotti, prezzi e supermercati a confronto.','L','#f3c4d2']
} as const;
export type Tool=keyof typeof tools;
export const keys=Object.keys(tools) as Tool[];
export type Row={id:string,name:string,date:string,person:string,type:string,amount:number,qty:number,extra:number,done:boolean,notes:string,weights:number[],votes:string[]};
export type Content={name:string,people:string[],rows:Row[]};
export type Book={id:string,mine:boolean,shared:number,revision:number,content:Content};
export const money=(n:number)=>n.toLocaleString('it-IT',{style:'currency',currency:'EUR'});
// Largest remainders allocate every cent, including unequal shares.
export function balances(c:Content){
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
 const pay:{from:string,to:string,amount:number}[]=[];
 const open=net.slice();
 while(open.some(v=>v>0)){
   const a=open.indexOf(Math.min(...open)),b=open.indexOf(Math.max(...open));
   const amount=Math.min(-open[a],open[b]);if(amount<=0)break;
   pay.push({from:c.people[a],to:c.people[b],amount:amount/100});open[a]+=amount;open[b]-=amount;
 }
 return {net,pay};
}
export function renew(day:string,months:number){
 const d=new Date(day+'T12:00Z'),n=d.getUTCDate();
 d.setUTCMonth(d.getUTCMonth()+months+1,0);d.setUTCDate(Math.min(n,d.getUTCDate()));
 return d.toISOString().slice(0,10);
}
