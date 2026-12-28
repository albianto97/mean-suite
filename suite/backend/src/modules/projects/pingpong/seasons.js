import {weightedRanking} from './services/weighted.js';
import {PingpongMatch as Match} from './models/pingpongMatch.model.js';
import {PingpongPlayer as Player} from './models/pingpongPlayer.model.js';
import {PingpongPair as Pair} from './models/pingpongPair.model.js';
import {PingpongTournament as Cup} from './models/pingpongTournament.model.js';
import {calculateElo,applySingleStats,applyPairStats,participantId} from './services/pingpong.service.js';
import {updateStanding,sortStandings} from './services/tournament.service.js';
import mongoose from 'mongoose';
let serial=Promise.resolve();
export function serialize(fn){
 return (req,res,next)=>{
  const task=serial.then(()=>fn(req,res,next));
  serial=task.catch(()=>{});
  return task;
 }
}
const sides=m=>m.type==='double'?[m.pair1,m.pair2]:[m.player1,m.player2];
function stats(m){
 const a=m.sets.filter(s=>s.p1>s.p2).length,b=m.sets.length-a;
 const [x,y]=m.sets.reduce(([x,y],s)=>[x+s.p1,y+s.p2],[0,0]);
 return [0,1].map(i=>({won:m.winnerSide==='side'+(i+1),setsWon:i?b:a,setsLost:i?a:b,pointsFor:i?y:x,pointsAgainst:i?x:y}));
}
export function replay(list,initial){
 const ratings=new Map(),table=new Map();
 for(const m of list){
  const [a,b]=sides(m).map(String),ra=ratings.get(a)??initial,rb=ratings.get(b)??initial;
  const e=calculateElo(ra,rb,m.winnerSide==='side1'?1:0,m.kFactor||32);
  ratings.set(a,e.newA);ratings.set(b,e.newB);
  m.ratingBefore={side1:ra,side2:rb};m.ratingAfter={side1:e.newA,side2:e.newB};m.ratingDelta={side1:e.deltaA,side2:e.deltaB};
  [a,b].forEach((id,i)=>{
    const row=table.get(id)||{id,played:0,wins:0,run:0,record:0,peak:initial};
    row.played++;row.rating=ratings.get(id);row.peak=Math.max(row.peak,row.rating);
    if(stats(m)[i].won){row.wins++;row.run++;row.record=Math.max(row.run,row.record)}else row.run=0;
    table.set(id,row);
  });
 }
 return [...table.values()].sort((a,b)=>b.rating-a.rating||b.wins-a.wins||a.id.localeCompare(b.id));
}
export async function season(req,res){
 const type=req.query.type==='double'?'double':'single',double=type==='double';
 const matches=await Match.find({type}).sort({createdAt:1,_id:1}).lean();
 const year=d=>new Intl.DateTimeFormat('it',{year:'numeric',timeZone:'Europe/Rome'}).format(d);
 const list=matches.filter(m=>!req.query.year||year(m.createdAt)===req.query.year);
 const records=replay(list,double?1000:1200);
 const entries=double?await Pair.find().populate('players'):await Player.find();
 const names=new Map(entries.map(p=>[p.id,double?p.players.map(x=>x.username).join(' + '):p.username]));
 const groups=weightedRanking(list).map(group=>group.map(r=>({...r,name:names.get(r.id)||"Partecipante"})));
 res.json({groups,years:[...new Set(matches.map(m=>year(m.createdAt)))].reverse(),rows:records.map(r=>({...r,name:names.get(r.id)})),
 matches:list.reverse().map(m=>({id:m._id,at:m.createdAt,teams:sides(m).map(id=>names.get(String(id))),score:m.sets.map(s=>s.p1+'–'+s.p2).join(' / '),canUndo:req.user.role==='admin'||String(m.createdBy)===req.user.sub||req.user.projectRoles?.pingpong==='admin'}))});
}
export async function undo(req,res){
 if(!mongoose.isObjectIdOrHexString(req.params.id))return res.sendStatus(400);
 const item=await Match.findById(req.params.id);
 if(!item)return res.sendStatus(404);
 if(req.user.role!=='admin'&&req.user.projectRoles?.pingpong!=='admin'&&String(item.createdBy)!==req.user.sub)return res.sendStatus(403);
 const double=item.type==='double';
 const list=await Match.find({type:item.type,_id:{$ne:item._id}}).sort({createdAt:1,_id:1});
 const entries=double?await Pair.find():await Player.find();
 const index=new Map(entries.map(p=>[p.id,p]));
 const cups=await Cup.find({type:item.type});
 if(item.tournamentId&&!cups.some(t=>t.id===String(item.tournamentId))){
  const cup=await Cup.findById(item.tournamentId);if(cup)cups.push(cup)
 }
 const lookup=new Map(list.map(m=>[m.id,m]));
 for(const t of cups){
  const game=t.matches.find(g=>String(g.matchId)===item.id);
  if(!game)continue;
  for(const g of t.matches)for(const i of [1,2])if(g['source'+i]===game.bracketId){
    if(g.matchId)return res.status(409).json({message:'Annulla prima la partita del turno successivo.'});
    g['side'+i]=null;g.completed=false;g.winner=null;
  }
  game.matchId=null;game.completed=false;game.winner=null;
  t.status='active';t.completedAt=t.winnerPlayer=t.winnerPair=null;
 }
 for(const p of entries){
  for(const k of ['matchesPlayed','wins','losses','setsWon','setsLost','pointsFor','pointsAgainst'])p.stats[k]=0;
  if(double){p.doubleRating=1000;p.lastDoubleRatingDelta=0}else{p.singleRating=1200;p.lastSingleRatingDelta=0}
 }
 replay(list,double?1000:1200);
 for(const m of list){
  const ids=sides(m).map(String);
  if(ids.some(id=>!index.has(id)))return res.status(409).json({message:'Storico incompleto, verifica i partecipanti.'});
  stats(m).forEach((v,i)=>(double?applyPairStats:applySingleStats)(index.get(ids[i]),{...v,rating:m.ratingAfter['side'+(i+1)],delta:m.ratingDelta['side'+(i+1)]}));
 }
 for(const t of cups){
  for(const row of t.standings)for(const k of ['played','wins','losses','setsWon','setsLost','pointsFor','pointsAgainst','eloDelta','atpPoints'])row[k]=0;
  for(const g of t.matches)if(g.matchId){
   const m=lookup.get(String(g.matchId));if(!m)return res.status(409).json({message:'Storico torneo incompleto.'});
   stats(m).forEach((v,i)=>updateStanding(t,g['side'+(i+1)],{...v,eloDelta:m.ratingDelta['side'+(i+1)]}));
  }
 }
 const write=async session=>{
  for(const docs of [list,entries,cups])for(const doc of docs)if(doc.isModified())await doc.save({session});
  await Match.deleteOne({_id:item._id},{session});
 };
 const hello=await mongoose.connection.db.admin().command({hello:1});
 if(hello.setName||hello.msg==='isdbgrid')await mongoose.connection.transaction(write);
 else await write(null);
 res.json({ok:true});
}
