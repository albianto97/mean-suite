import {Router} from 'express';
import {z} from 'zod';
import mongoose from 'mongoose';
import {User} from '../shared/models/User.js';
import {notifyUser} from '../shared/notifications/notifications.service.js';
import {FrigoProductModel} from './frigo/models/frigo-product.model.js';
import {frigoWritableScope} from '../shared/data-scope.js';
import {SanremoArtist} from './sanremo/models/sanremo.model.js';
import {ValigiaTrip} from './valigia/models/valigiaTrip.model.js';
const model=(name,fields)=>mongoose.model(name,new mongoose.Schema(fields,{timestamps:true,optimisticConcurrency:true}));
const text=z.string().trim().min(1).max(100);
const id=z.string().regex(/^[a-f\d]{24}$/);
const Group=model('GroupGift',{title:String,owner:String,total:Number,members:[String],parts:[{email:String,userId:String,share:Number,paid:Boolean}]});
const Birthday=model('Birthday',{userId:String,name:String,date:String,days:Number,last:Number});
const League=model('League',{name:String,owner:String,members:[String],artists:[String],picks:[{userId:String,name:String,order:[String]}],result:[String],simulation:Boolean});
const Code=model('Barcode',{userId:String,code:String,name:String});
Code.schema.index({userId:1,code:1},{unique:true});
export const gifts=Router(),music=Router(),kitchen=Router(),travel=Router();
function invalid(res,message='Controlla i dati inseriti.'){return res.status(400).json({message})}
async function members(req,key){
 const parsed=z.array(z.string().trim().email()).max(24).safeParse(req.body.emails);
 if(!parsed.success)return null;
 const emails=[...new Set(parsed.data.map(e=>e.toLowerCase()))].filter(e=>e!==req.user.email.toLowerCase());
 const others=await User.find({email:{$in:emails},$or:[{role:'admin'},{allowedProjects:key}]}).select('email').sort({email:1});
 if(others.length!==emails.length)return null;
 return [{userId:req.user.sub,email:req.user.email},...others.map(u=>({userId:u.id,email:u.email}))];
}
gifts.get('/',async(req,res)=>{
 res.json({groups:await Group.find({members:req.user.sub}).sort({createdAt:-1}),birthdays:await Birthday.find({userId:req.user.sub}).sort({date:1}),me:req.user.sub});
});
gifts.post('/',async(req,res)=>{
 const parsed=z.object({title:text,total:z.number().int().positive().max(1e9)}).safeParse(req.body);
 if(!parsed.success)return invalid(res);
 const people=await members(req,'regali');
 if(!people||people.length<2||parsed.data.total<people.length)return invalid(res,'Indica almeno un altro account abilitato a Regali e un importo valido.');
 const {total}=parsed.data;
 const group=await Group.create({...parsed.data,owner:req.user.sub,members:people.map(p=>p.userId),parts:people.map((p,i)=>({...p,share:Math.floor(total/people.length)+Number(i<total%people.length),paid:false}))});
 res.status(201).json(group);
});
gifts.patch('/:id',async(req,res)=>{
 if(!id.safeParse(req.params.id).success||typeof req.body.paid!=='boolean'||!id.safeParse(req.body.userId).success)return invalid(res);
 const g=await Group.findOneAndUpdate({_id:req.params.id,owner:req.user.sub,'parts.userId':req.body.userId},{$set:{'parts.$.paid':req.body.paid}},{returnDocument:'after'});
 if(!g)return res.sendStatus(404);res.json(g);
});
gifts.delete('/:id',async(req,res)=>{
 if(!id.safeParse(req.params.id).success)return invalid(res);
 await Group.deleteOne({_id:req.params.id,owner:req.user.sub});res.sendStatus(204);
});
gifts.post('/birthdays',async(req,res)=>{
 const parsed=z.object({name:text,date:z.string().regex(/^\d\d-\d\d$/),days:z.number().int().min(0).max(30)}).safeParse(req.body);
 if(!parsed.success)return invalid(res);
 const d=new Date('2000-'+parsed.data.date+'T00:00:00Z');
 if(!Number.isFinite(+d)||d.toISOString().slice(5,10)!==parsed.data.date)return invalid(res,'Giorno non valido.');
 const b=await Birthday.create({...parsed.data,userId:req.user.sub});res.status(201).json(b);
});
gifts.delete('/birthdays/:id',async(req,res)=>{
 if(!id.safeParse(req.params.id).success)return invalid(res);
 await Birthday.deleteOne({_id:req.params.id,userId:req.user.sub});res.sendStatus(204);
});
export async function birthdays(now=new Date()){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome'}).format(now);
 const year=Number(today.slice(0,4));
 for(const b of await Birthday.find()){
  for(const y of [year,year+1]){
   const at=new Date(y+'-'+b.date+'T00:00:00Z'),left=(+at-Date.parse(today))/86400000;
   if(left<0||left>b.days||b.last>=y)continue;
   if(!await User.exists({_id:b.userId,$or:[{role:'admin'},{allowedProjects:'regali'}]}))continue;
   const locked=await Birthday.findOneAndUpdate({_id:b.id,$or:[{last:{$lt:y}},{last:null}]},{$set:{last:y}});
   if(!locked)continue;
   try{await notifyUser(b.userId,{type:'warning',projectKey:'regali',title:'Compleanno · '+b.name,message:left?'Mancano '+left+' giorni.':'È oggi!'})}
   catch(e){await Birthday.updateOne({_id:b.id,last:y},{$unset:{last:1}});throw e}
  }
 }
}
music.get('/',async(req,res)=>{
 const artists=await SanremoArtist.find({active:true}).sort({order:1});
 const leagues=await League.find({members:req.user.sub}).sort({createdAt:-1}).lean();
 res.json({artists:artists.map(a=>a.name),me:req.user.sub,leagues:leagues.map(l=>{
  const locked=l.result.length>0;
  return {...l,picks:l.picks.map(p=>({...p,order:locked||p.userId===req.user.sub?p.order:[],score:locked?p.order.reduce((s,v,i)=>s+(l.result[i]===v?3:l.result.includes(v)?1:0),0):0})).sort((a,b)=>b.score-a.score)};
 })});
});
music.post('/',async(req,res)=>{
 const parsed=z.object({name:text,artists:z.array(text).min(3).max(50)}).safeParse(req.body);
 if(!parsed.success||new Set(parsed.data.artists.map(n=>n.toLowerCase())).size!==parsed.data.artists.length)return invalid(res,'Inserisci almeno tre artisti diversi.');
 const people=await members(req,'sanremo');
 if(!people)return invalid(res,'Controlla le email e i permessi Sanremo.');
 const l=await League.create({...parsed.data,owner:req.user.sub,members:people.map(p=>p.userId)});res.status(201).json(l);
});
music.post('/:id',async(req,res)=>{
 if(!id.safeParse(req.params.id).success)return invalid(res);
 const l=await League.findOne({_id:req.params.id,members:req.user.sub});
 if(!l)return res.sendStatus(404);
 const {action,order}=req.body;
 const owner=l.owner===req.user.sub;
 if(action!=='pick'&&!owner)return res.sendStatus(403);
 if(l.result.length)return invalid(res,'Lega già conclusa.');
 if(action==='simulate'){
  if(!l.picks.length)return invalid(res,'Inserisci prima un pronostico.');
  const scores=l.artists.map(name=>({name,points:0}));
  for(let i=0;i<5;i++)for(const a of scores)a.points+=1+Math.floor(Math.random()*10);
  l.result=scores.sort((a,b)=>b.points-a.points).slice(0,3).map(a=>a.name);
  l.simulation=true;
 }else{
  if(!Array.isArray(order)||order.length!==3||new Set(order).size!==3||order.some(n=>typeof n!=='string'||!l.artists.includes(n)))return invalid(res,'Seleziona tre artisti diversi.');
  if(action==='finish')l.result=order;
  else if(action==='pick'){
   const p=l.picks.find(p=>p.userId===req.user.sub);
   if(p)p.order=order;
   else l.picks.push({userId:req.user.sub,name:req.user.email.split('@')[0],order});
  }else return invalid(res);
 }
 try{await l.save()}catch(e){if(e.name==='VersionError')return res.status(409).json({message:'Lega aggiornata. Ricarica.'});throw e}
 res.json({ok:true});
});
music.delete('/:id',async(req,res)=>{
 if(!id.safeParse(req.params.id).success)return invalid(res);
 await League.deleteOne({_id:req.params.id,owner:req.user.sub});res.sendStatus(204);
});
kitchen.get('/',async(req,res)=>{
 const docs=await FrigoProductModel().find(frigoWritableScope(req.user.sub)).select('name quantity unit expiryDate consumed');
 const history=docs.flatMap(d=>d.consumed.map(c=>({name:d.name,qty:c.qty,at:c.at,unit:d.unit}))).sort((a,b)=>b.at-a.at);
 res.json({products:docs.map(d=>({name:d.name,_id:d._id,quantity:d.quantity,unit:d.unit,expiryDate:d.expiryDate})),codes:await Code.find({userId:req.user.sub}),history});
});
kitchen.post('/barcode',async(req,res)=>{
 const parsed=z.object({code:z.string().regex(/^\d{8,14}$/),name:text}).safeParse(req.body);
 if(!parsed.success)return invalid(res);
 await Code.updateOne({userId:req.user.sub,code:parsed.data.code},{$set:{name:parsed.data.name}},{upsert:true});
 res.json({ok:true});
});
kitchen.post('/consume',async(req,res)=>{
 const parsed=z.object({product:id,qty:z.number().positive().max(100000)}).safeParse(req.body);
 if(!parsed.success)return invalid(res);
 const {product,qty}=parsed.data;
 const updated=await FrigoProductModel().findOneAndUpdate({_id:product,...frigoWritableScope(req.user.sub),quantity:{$gte:qty}},{$inc:{quantity:-qty},$push:{consumed:{qty,at:new Date()}}},{returnDocument:'after'});
 if(!updated)return invalid(res,'Quantità insufficiente o prodotto non modificabile.');
 res.json({ok:true});
});
travel.post('/plan',async(req,res)=>{
 const parsed=z.object({id:z.string().regex(/^[a-f0-9]{24}$/),updatedAt:z.string().datetime(),
   currency:z.string().regex(/^[A-Z]{3}$/).optional(),rate:z.number().positive().max(1e8).optional(),
   documents:z.array(z.object({title:z.string().trim().min(1).max(100),url:z.string().url().max(1000).regex(/^https:\/\//i)})).max(25).optional(),
   budget:z.number().min(0).max(1e8),book:z.string().regex(/^(?:[a-f0-9]{24})?$/),
   stops:z.array(z.object({date:z.iso.date(),title:z.string().trim().min(1).max(150),notes:z.string().max(600)})).max(365)}).safeParse(req.body);
 if(!parsed.success)return res.status(400).json({message:'Verifica date, tappe e budget.'});
 const {id,updatedAt,...plan}=parsed.data;
 const uid=req.user.sub;
 const allowed={_id:id,updatedAt:new Date(updatedAt),$or:[{userId:uid},{sharedWith:{$elemMatch:{userId:uid,role:'editor'}}}]};
 const current=await ValigiaTrip.findOne(allowed);
 if(!current)return res.status(409).json({message:'Viaggio modificato o non accessibile. Ricarica la pagina.'});
 if(plan.book&&plan.book!==current.plan?.book){
  if(!(req.user.role==='admin'||req.user.allowedProjects.includes('dividi'))||!await mongoose.model('AlbiBook').exists({_id:plan.book,app:'dividi',archived:false,members:uid}))return res.sendStatus(403);
 }
 plan.stops.sort((a,b)=>a.date.localeCompare(b.date));
 const trip=await ValigiaTrip.findOneAndUpdate(allowed,{$set:{plan}},{returnDocument:'after'});
 if(!trip)return res.sendStatus(409);
 res.json({trip});
});
travel.post('/sync',async(req,res)=>{
 const parsed=z.object({id,updatedAt:z.string().datetime(),checked:z.array(z.boolean()).max(1500)}).safeParse(req.body);
 if(!parsed.success)return invalid(res);
 const {id:tripId,updatedAt,checked}=parsed.data;
 const updates=Object.fromEntries(checked.map((v,i)=>['items.'+i+'.checked',v]));
 const trip=await ValigiaTrip.findOneAndUpdate({_id:tripId,updatedAt:new Date(updatedAt),items:{$size:checked.length},$or:[{userId:req.user.sub},{sharedWith:{$elemMatch:{userId:req.user.sub,role:'editor'}}}]},{$set:updates},{returnDocument:'after'});
 if(!trip)return res.status(409).json({message:'Lista cambiata o accesso revocato. Confronta la copia offline prima di sostituirla.'});
 res.json({trip});
});
