export const modes = {
  high:'Traguardo', low:'Conto alla rovescia', penalty:'Limite di penalità',
  lives:'Eliminazione', fixed:'Mani fisse', best:'Manche vinte'
};
export type Mode=keyof typeof modes;
export type Field={label:string,weight:number};
export type Rules={
  game:string, title:string, mode:Mode, start:number, limit:number, down:boolean,
  minimum:boolean, exact:boolean, negative:boolean, immediate:boolean,
  tie:'share'|'extra'|'gap', gap:number, fields:Field[], checkTotal:number
};
export type Hand={values:number[][],bonus:number[],penalty:number[],out:boolean[]};
export type Sheet={id:string,rules:Rules,names:string[],members:string[][],hands:Hand[],time:number,event:string,round?:number,table?:number,kickoff?:string,knockout?:boolean};
export type State={scores:number[],active:number[],winners:number[],tie:boolean,history:number[][]};
type Model={mode:Mode,limit:number,hint:string,fields?:Record<string,number>,start?:number,players?:number};
export const games:Record<string,Model>={
  'Pedro':{mode:'high',limit:100,hint:'Scegli limite, premi e penalità secondo le regole del tavolo.'},
  'Briscola':{mode:'best',limit:3,hint:'Due lati. Inserisci i punti delle prese. Una parità non assegna la manche.',fields:{Prese:1}},
  'Flip 7':{mode:'high',limit:200,hint:'Inserisci il valore delle carte dopo i moltiplicatori. Se sei fuori, spunta Salta.',fields:{Carte:1,Modificatori:1,'Sette carte':15}},
  'Burraco':{mode:'high',limit:2005,hint:'Usa il numero di bonus e i punti delle carte rimaste.',fields:{Carte:1,Puliti:200,Sporchi:100,Chiusura:100,'Pozzetto perso':-100,Rimanenze:-1}},
  'Scopa':{mode:'high',limit:11,hint:'Segna 1 per ogni voce vinta, 0 in caso di parità e il numero di scope.',fields:{Carte:1,Denari:1,Settebello:1,Primiera:1,Scope:1}},
  'Scopone':{mode:'high',limit:21,hint:'Due coppie. Assegna ogni voce una volta, saltando le parità.',players:4,fields:{Carte:1,Denari:1,Settebello:1,Primiera:1,Scope:1}},
  'Scala 40':{mode:'penalty',limit:101,hint:'Conta le carte residue. Puoi scegliere anche Eliminazione.'},
  'UNO':{mode:'fixed',limit:8,hint:'Vince chi accumula meno penalità nelle mani previste.'},
  'Tressette':{mode:'high',limit:21,hint:'Inserisci i terzi come numero di carte. Si arrotonda per difetto a fine mano.',fields:{Assi:1,Terzi:1,'Ultima presa':1,Dichiarazioni:1}},
  'Freccette':{mode:'low',limit:0,start:301,hint:'Scegli 301 o 501. Per chiudere serve lo zero esatto.'},
  'Ramino':{mode:'penalty',limit:101,hint:'Somma i punti delle carte rimaste. Vince il totale minore al limite concordato.'},
  'Pinnacola':{mode:'high',limit:1500,hint:'Inserisci i totali positivi e il valore da sottrarre.',fields:{Calate:1,Bonus:1,Residui:-1}},
  'Machiavelli':{mode:'penalty',limit:100,hint:'Assegna le penalità concordate per le carte rimaste.'},
  'Yatzy':{mode:'fixed',limit:15,hint:'Segna il risultato di ogni turno, bonus inclusi.'},
  'Risiko':{mode:'fixed',limit:1,hint:'Annota i punti finali secondo gli accordi del tavolo.'},
  'Personalizzato':{mode:'high',limit:100,hint:'Crea le voci e assegna un moltiplicatore a ciascuna.'}
};
export function preset(game:string):Rules{
  const {mode,limit,start=0,fields={Punti:1}}=games[game];
  return {game,title:game,mode,start,limit,down:mode==='low',minimum:mode==='penalty'||game==='UNO'||mode==='low',
    exact:mode==='low',negative:game==='Burraco',immediate:mode==='low',tie:'extra',gap:2,
    fields:Object.entries(fields).map(([label,weight])=>({label,weight})),checkTotal:game==='Briscola'?120:0};
}
const round=(v:number)=>Math.round(v*100)/100;
export function points(r:Rules,h:Hand,i:number){
  if(h.out[i])return 0;
  let v=r.fields.reduce((sum,f,k)=>{
    const value=h.values[i][k];
    return sum+f.weight*(r.game==='Tressette'&&f.label==='Terzi'?Math.floor(value/3):value);
  },0);
  return round(v+(r.down?-1:1)*(h.bonus[i]-h.penalty[i]));
}
export function replay(sheet:Sheet):State{
  const {rules:r,names,hands}=sheet;
  const scores=names.map(()=>r.start), history:number[][]=[];
  let active=names.map((_,i)=>i),winners:number[]=[],tie=false;
  for(const hand of hands){
    if(winners.length)break;
    const deltas=names.map((_,i)=>points(r,hand,i));
    const max=Math.max(...active.map(i=>deltas[i]));
    const leaders=active.filter(i=>deltas[i]===max);
    let crossed=false;
    for(const i of active){
      if(r.mode==='best'){
        if(leaders.length===1&&leaders[0]===i)scores[i]++;
      }else{
        const value=round(scores[i]+(r.down?-1:1)*deltas[i]);
        if(r.exact&&(r.down?value<r.limit:value>r.limit))continue;
        scores[i]=r.negative?value:Math.max(0,value);
      }
      if(r.mode!=='fixed'&&r.mode!=='lives'&&(r.down?scores[i]<=r.limit:scores[i]>=r.limit)){
        crossed=true;
        if(r.immediate&&r.mode!=='penalty'&&!tie&&r.tie!=='gap'){winners=[i];break}
      }
    }
    history.push([...scores]);
    if(winners.length)break;
    if(r.mode==='lives'){
      const left=active.filter(i=>r.down?scores[i]>r.limit:scores[i]<r.limit);
      if(!left.length){
        // A simultaneous knockout replays the round with the previous lives.
        for(const i of active)scores[i]=history[history.length-2]?.[i]??r.start;
        history[history.length-1]=[...scores];
        if(r.tie==='share')winners=[...active];else tie=true;
      }else{
        active=left;tie=false;
        if(left.length===1)winners=[...left];
      }
      continue;
    }
    if(!tie&&!(r.mode==='fixed'?history.length>=r.limit:crossed))continue;
    const sorted=[...active].sort((a,b)=>(r.minimum?1:-1)*(scores[a]-scores[b]));
    const top=sorted.filter(i=>scores[i]===scores[sorted[0]]);
    const gap=Math.abs(scores[sorted[0]]-scores[sorted[1]]);
    if(r.tie==='gap'&&round(gap)<r.gap){tie=true;continue}
    if(top.length>1&&r.tie==='extra'){active=top;tie=true;continue}
    winners=top;
  }
  return {scores,active,winners,tie:tie&&!winners.length,history};
}

// Circle method. A missing opponent means a bye in this round.
export function fixtures(count:number,knockout:boolean){
  const ring=Array.from({length:count+count%2},(_,i)=>i);
  const pairs:{a:number,b:number,round:number}[]=[];
  for(let turn=1;turn<=(knockout?1:ring.length-1);turn++){
    for(let i=0;i<ring.length/2;i++){
      const a=ring[i],b=ring[ring.length-1-i];
      if(a<count&&b<count)pairs.push({a,b,round:turn});
    }
    ring.splice(1,0,ring.pop()!);
  }
  return pairs;
}
