import {catalog} from '../../core/projects/catalog';
import {ProjectKey} from '../../core/projects/project.config';

export type Row={title:string,detail:string,value:string,done?:boolean};
export type Example={key:string,name:string,color:string,title:string,summary:string,rows:Row[]};
export const profiles=['Anna','Luca','Sara','Pietro','Emma'];
const money=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'});
const euro=(cents:number)=>money.format(cents/100);
const date=(offset:number)=>{
  const d=new Date();d.setDate(d.getDate()+offset);
  return d.toLocaleDateString('it-IT',{day:'numeric',month:'short'});
};
const row=(title:string,detail:string,value:string):Row=>({title,detail,value});
function moduleData(key:ProjectKey,title:string,summary:string,rows:Row[]):Example{
  const {name,color}=catalog[key];
  return {key,name,color,title,summary,rows};
}
function rotate<T>(items:T[],n:number){return [...items.slice(n),...items.slice(0,n)]}
function expenses(person:number){
  const kinds=['Spesa','Treno','Cena','Farmacia','Benzina','Colazione','Cinema','Pranzo','Libri','Telefono'];
  const amounts=[5300,1450,2700,1300,4500,280,950,1250,1800,990];
  const list=Array.from({length:90},(_,i)=>{
    const day=i%30,k=(i+person)%10;
    const value=day===22?162000+8500*person:day===19?-48000-person*2000:
      -Math.round(amounts[k]*(0.7+((i*37+person*19)%61)/100));
    const name=day===22?'Stipendio':day===19?'Affitto':kinds[k];
    return {value,item:row(name,date(-i)+' · '+(day===22||day===19?'Conto':i%3?'Carta':'Contanti'),euro(value))};
  });
  const net=list.reduce((s,r)=>s+r.value,0);
  return moduleData('spese','Ultimi 90 giorni',euro(net)+' di saldo',list.map(x=>x.item));
}
export function generate(person:number):Example[]{
  const names=rotate(profiles,person);
  const city=['Torino','Bologna','Trento','Verona','Firenze'][person];
  const tasks=['Ritirare il pacco','Prenotare il treno','Preparare la cena','Portare la bici in officina','Stampare i biglietti','Organizzare la partita','Telefonare al dentista','Scegliere il regalo'];
  const pantry=['Ricotta','Latte','Yogurt','Uova','Carote','Insalata','Pomodori','Pane','Salmone','Piselli','Caffè','Riso'];
  const gifts=['Una guida di viaggio','Cuffie wireless','Libro di cucina','Due biglietti al cinema','Una pianta da interno','Lampada da lettura','Zaino da weekend','Borraccia termica'];
  const packing=['Documento','Biglietti del treno','Caricatore','Felpa','Scarpe comode','Ombrello','Spazzolino','Sciarpa','Pigiama','Auricolari','Occhiali','Borraccia'];
  const songs=['Vento di marzo','Punto e a capo','La città di notte','Piccole stelle','Sempre qui','Fari accesi','Un altro giro','Le nostre strade'];
  const draws=Array.from({length:90},(_,i)=>(i*37+person*13+7)%90+1);
  return [
    expenses(person),
    moduleData('appunti','La mia settimana','8 promemoria',rotate(tasks,person).map((t,i)=>({
      ...row(t,['Casa','Viaggi','Tempo libero'][i%3],date(i<5?i:4-i)),done:i>=5
    }))),
    moduleData('frigo','Scorte e scadenze','12 prodotti',rotate(pantry.slice(0,7),person).concat(pantry.slice(7)).map((t,i)=>
      row(t,i<7?'Frigorifero':i<10?'Congelatore':'Dispensa','Scade '+date([1,1,2,4,5,6,9,24,36,44,72,135][i])))),
    moduleData('valigia','Weekend a '+city,date(7)+' – '+date(9),packing.map((t,i)=>({
      ...row(t,i<3?'Bagaglio a mano':'Valigia',''),done:i<5+person
    }))),
    moduleData('regali','Festa di compleanno','8 idee regalo',rotate(gifts,person).map((g,i)=>({
      ...row(g,'Per '+names[1+i%4],euro([1950,5900,2400,2200,1400,2700,4900,1800][i])),done:i%3===0
    }))),
    moduleData('pingpong','Partite di '+names[0],'12 partite',Array.from({length:12},(_,i)=>
      row(names[0]+' – '+names[1+i%4],date(-i*2)+' · Singolo',['3–1','2–3','3–2','3–0','1–3'][(person+i)%5]))),
    moduleData('sanremo','Classifica della serata','8 brani immaginari',rotate(songs,person).map((s,i)=>
      row((i+1)+'. '+s,'Voto medio',((96-5*i-person)/10).toFixed(1).replace('.',',')+' / 10'))),
    moduleData('tombola','Tombola tra amici','5 giocatori',draws.map((n,i)=>row('Numero '+n,'Estrazione '+(i+1),''))),
    {key:'ncc',name:'Nomi Cose Città',color:'#b7abff',title:'Classifica finale',summary:'5 giocatori · 6 manche',
      rows:names.map((name,i)=>row((i+1)+'. '+name,'Lettere M, C, S, R, B, F',(245-20*i-person*5)+' pt'))}
  ];
}
