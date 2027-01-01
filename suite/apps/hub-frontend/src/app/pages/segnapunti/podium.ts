import {Sheet,replay} from './engine';
export function podium(list:Sheet[]){
 const scores=new Map<string,{name:string;games:number;wins:number;streak:number;record:number;opponents:Set<string>}>();
 for(const game of [...list].sort((a,b)=>a.time-b.time)){
   const winners=replay(game).winners;
   if(!winners.length)continue;
   const keys=game.names.map(name=>name.trim().toLocaleLowerCase('it-IT'));
   if(new Set(keys).size!==keys.length)continue;
   keys.forEach((key,i)=>{
     const p=scores.get(key)||{name:game.names[i],games:0,wins:0,streak:0,record:0,opponents:new Set<string>()};
     p.games++;
     if(winners.includes(i)){p.wins++;p.streak++}else p.streak=0;
     p.record=Math.max(p.streak,p.record);
     for(const k of keys)if(k!==key)p.opponents.add(k);
     scores.set(key,p);
   })
 }
 return [...scores.values()].sort((a,b)=>b.wins-a.wins||a.games-b.games||a.name.localeCompare(b.name,'it'))
}
