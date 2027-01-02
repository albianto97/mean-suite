import {Router} from 'express';
import mongoose from 'mongoose';
import {z} from 'zod';
import {requireAuth} from './middleware/auth.js';
import {User} from './modules/shared/models/User.js';
import {combineScopes,frigoReadableScope,hasProjectAccess,regaliVisibleEventsScope,speseOwnedScope,valigiaReadableScope} from './modules/shared/data-scope.js';
import {RegaliEvent} from './modules/projects/regali/models/regali-advanced.model.js';
import {FrigoProductModel} from './modules/projects/frigo/models/frigo-product.model.js';
import {SpeseMovementModel} from './modules/projects/spese/models/spese-movement.model.js';
import {PingpongMatch} from './modules/projects/pingpong/models/pingpongMatch.model.js';
import {ValigiaTrip} from './modules/projects/valigia/models/valigiaTrip.model.js';
import {Note} from './modules/projects/appunti.js';
import {mailReady,sendMail} from './delivery.js';
import {balances} from './modules/projects/balances.js';
const books={dividi:'Dividi spese',casa:'Casa',garage:'Garage',abbonamenti:'Abbonamenti',ricette:'Ricettario',serate:'Organizza serata',obiettivi:'Obiettivi',prestiti:'Prestiti',fantagruppo:'Fantagruppo',lista:'Lista della spesa'};
const keys=[...Object.keys(books),'appunti','frigo','spese','valigia','regali','pingpong','sanremo','tombola','segnapunti'];
const Pref=mongoose.model('Pulse',new mongoose.Schema({_id:String,order:[String],weekly:Boolean,last:String}));
const schema=z.object({order:z.array(z.enum(keys)).max(keys.length).refine(a=>new Set(a).size===a.length),weekly:z.boolean()});
export async function overview(user,now=new Date()){
 const uid=String(user.sub||user._id),week=7*86400000,from=new Date(+now-week),to=new Date(+now+week);
 const pref=await Pref.findById(uid);
 const available=keys.filter(k=>hasProjectAccess(user,k));
 const order=(pref?.order??keys).filter(k=>available.includes(k));
 const sources={
  segnapunti:['Segnapunti','Partite salvate',()=>mongoose.model('ScoreSheet').countDocuments({owner:uid})],
  tombola:['Tombola','Numeri estratti nella partita attiva',async()=> (await mongoose.model('TombolaGame').findOne({status:'active'}))?.drawnNumbers.length||0],
  appunti:['Appunti','Scadenze nei prossimi 7 giorni',()=>Note.countDocuments({userId:uid,done:false,due:{$gte:now,$lt:to}})],
  frigo:['Frigo','In scadenza entro 7 giorni',()=>FrigoProductModel().countDocuments(combineScopes(frigoReadableScope(uid),{quantity:{$gt:0},expiryDate:{$gte:new Date(now.toISOString().slice(0,10)),$lte:to}}))],
  spese:['Spese','Movimenti negli ultimi 7 giorni',()=>SpeseMovementModel().countDocuments(combineScopes(speseOwnedScope(uid),{date:{$gte:from,$lte:now}}))],
  valigia:['Valigia','Viaggi nei prossimi 7 giorni',()=>ValigiaTrip.countDocuments(combineScopes(valigiaReadableScope(uid),{'answers.startDate':{$gte:now,$lt:to}}))],
  regali:['Regali','Eventi nei prossimi 7 giorni',()=>RegaliEvent.countDocuments(combineScopes(regaliVisibleEventsScope(uid,now),{date:{$gte:now,$lt:to}}))],
  pingpong:['Ping Pong','Partite del gruppo in 7 giorni',()=>PingpongMatch.countDocuments({createdAt:{$gte:from,$lte:now}})],
  sanremo:['Sanremo','Leghe private ancora aperte',()=>mongoose.model('League').countDocuments({members:uid,result:{$size:0}})]
 };
 const docs=await mongoose.model('AlbiBook').find({members:uid,archived:false,app:{$in:available.filter(k=>books[k])}}).select('app content').lean();
 for(const [k,name] of Object.entries(books)){
   const mine=docs.filter(d=>d.app===k);
   sources[k]=[name,k==='dividi'?'Rimborsi da saldare':'Voci attive',()=>mine.reduce((sum,d)=>sum+(k==='dividi'?balances(d.content).pay.length:d.content.rows.filter(r=>!r.done).length),0)];
 }
 const cards=await Promise.all(available.map(async key=>{
  const [name,label,count]=sources[key];return {key,name,label,value:await count()};
 }));
 return {cards,order,weekly:mailReady() && !!pref?.weekly,ready:mailReady()};
}
export const pulse=Router();
pulse.use(requireAuth);
pulse.get('/',async(req,res)=>res.json(await overview(req.user)));
pulse.put('/',async(req,res)=>{
 const parsed=schema.safeParse(req.body);
 if(parsed.success && parsed.data.weekly && !mailReady())return res.status(503).json({error:'Riepilogo via email · a breve disponibile'});
 if(!parsed.success||parsed.data.order.some(k=>!hasProjectAccess(req.user,k))||(parsed.data.weekly&&!parsed.data.order.length))return res.status(400).json({error:'Per il riepilogo seleziona almeno una scheda.'});
 await Pref.updateOne({_id:req.user.sub},{$set:mailReady()?parsed.data:{order:parsed.data.order}},{upsert:true});
 res.json(await overview(req.user));
});
export async function weekly(now=new Date(),send=sendMail){
 if(!mailReady())return;
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(now);
 for await(const pref of Pref.find({weekly:true,last:{$ne:day}}).cursor()){
  try{
   const u=await User.findById(pref.id);
   if(!u)continue;
   const {cards,order}=await overview(u,now);
   if(!order.length)continue;
   const lines=order.map(k=>cards.find(c=>c.key===k)).map(c=>c.name+' · '+c.label+' — '+c.value);
   const locked=await Pref.updateOne({_id:pref.id,weekly:true,last:{$ne:day},order},{$set:{last:day}});
   if(!locked.modifiedCount)continue;
   try{await send({from:process.env.MAIL_FROM,to:u.email,subject:'ALBA · La tua settimana',text:['Il tuo riepilogo settimanale','',...lines,'',new URL('/',process.env.PUBLIC_URL).href,'Modifica o disattiva il riepilogo dalla home, in Personalizza schede.'].join('\n')})}
   catch(e){await Pref.updateOne({_id:pref.id,last:day},{$unset:{last:1}});throw e}
  }catch{console.warn('Riepilogo non inviato')}
 }
}
