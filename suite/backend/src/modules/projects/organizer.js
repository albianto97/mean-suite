import {notifyUser} from '../shared/notifications/notifications.service.js';
import {balances} from './balances.js';
import {randomUUID} from 'node:crypto';
import {SpeseMovement} from './spese/models/spese-movement.model.js';
import {Router} from 'express';
import {z} from 'zod';
import mongoose from 'mongoose';
import {User} from '../shared/models/User.js';
import {Santa} from './regali/santa.js';
import {hasProjectAccess} from '../shared/data-scope.js';

export const tools=['dividi','garage','casa','abbonamenti','ricette','serate','obiettivi','prestiti','fantagruppo','dadi','lista'];
const title=z.string().trim().min(1).max(100);
const number=z.number().finite().min(-10000000).max(10000000);
const item=z.object({
  id:z.uuid(),name:title,person:z.string().max(2500),date:z.union([z.literal(''),z.iso.date()]),
  type:z.string().max(60),amount:number,qty:number,extra:number,done:z.boolean(),
  notes:z.string().max(2500),weights:z.array(number.nonnegative().refine(n=>n===0||n>=0.000001)).max(60),
  votes:z.array(z.string().max(80)).max(100)
});
const body=z.object({name:title,people:z.array(z.string().trim().min(1).max(60)).max(60),rows:z.array(item).max(600)})
 .refine(d=>new Set(d.people.map(p=>p.toLowerCase())).size===d.people.length&&new Set(d.rows.map(x=>x.id)).size===d.rows.length);
const schema=new mongoose.Schema({
  app:String,owner:String,members:[String],revision:Number,content:mongoose.Schema.Types.Mixed,archived:Boolean
},{timestamps:true,collection:'albi_quaderni'});
schema.index({app:1,members:1});
const Book=mongoose.model('AlbiBook',schema);
const view=(d,uid)=>({id:String(d._id),revision:d.revision,mine:d.owner===uid,shared:d.members.length-1,content:d.content});
const validate=(req,res)=>{
 const parsed=body.safeParse(req.body?.content);
 if(!parsed.success){res.status(400).json({error:'Controlla nomi, date e quantità.'});return}
 const d=parsed.data;
 if(req.projectKey==='dividi'&&(d.people.length<2||d.rows.some(row=>
    !d.people.includes(row.person)||row.amount<0.01||Math.abs(row.amount*100-Math.round(row.amount*100))>0.000001||row.weights.length!==d.people.length||!row.weights.some(n=>n>0)))){
   res.status(400).json({error:'Controlla chi paga e le quote.'});return
 }
 return d;
};
export const books=Router();
books.get('/',async(req,res)=>{
 const docs=await Book.find({app:req.projectKey,members:req.user.sub,archived:false}).sort({createdAt:1}).lean();
 res.json(docs.map(doc=>view(doc,req.user.sub)));
});
books.post('/',async(req,res)=>{
 const content=validate(req,res);if(!content)return;
 const owner=req.user.sub;
 for(const r of content.rows)r.votes=req.projectKey==='serate'&&r.votes.includes(owner)?[owner]:[];
 const d=await Book.create({app:req.projectKey,owner,members:[owner],revision:1,content,archived:false});
 res.status(201).json(view(d,owner));
});
books.param('id',(req,res,next)=>mongoose.isObjectIdOrHexString(req.params.id)?next():res.sendStatus(404));
const scope=req=>({_id:req.params.id,app:req.projectKey,members:req.user.sub,archived:false});
async function update(req,res,filter,set){
 if(!Number.isSafeInteger(req.body?.revision))return res.sendStatus(400);
 const doc=await Book.findOneAndUpdate({...filter,revision:req.body.revision},{$set:set,$inc:{revision:1}},{returnDocument:'after'});
 if(!doc)return res.status(409).json({error:'La lista è cambiata o non è disponibile. Aggiorna prima di riprovare.'});
 if(doc.app==='serate'&&set.members?.length>1){
   const recipient=set.members.at(-1);
   try{
     await notifyUser(recipient,{projectKey:'serate',title:'Invito a una serata',message:doc.content.name+' · Apri la serata e vota le proposte.',meta:{route:'/serate?lista='+doc.id}});
   }catch{return res.json({...view(doc,req.user.sub),notice:'Accesso concesso. Invio dell’avviso non riuscito.'})}
 }
 res.json(view(doc,req.user.sub));
}
books.post('/:id/settle',async(req,res)=>{
 const uid=req.user.sub;
 if(req.projectKey!=='dividi'||req.projectRole==='viewer'||!hasProjectAccess(req.user,'spese')||
    (req.user.role!=='admin'&&req.user.projectRoles?.spese==='viewer'))return res.sendStatus(403);
 const {from,to,amount,revision}=req.body||{};
 if(!Number.isSafeInteger(revision))return res.sendStatus(400);
 const doc=await mongoose.connection.transaction(async session=>{
   const d=await Book.findOne({...scope(req),revision}).session(session);
   if(!d||d.content.rows.length>=600)return null;
   const c=d.content;
   if(!balances(c).pay.some(t=>t.from===from&&t.to===to&&t.amount===amount))return null;
   const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
   const row={id:randomUUID(),name:('Rimborso a '+to).slice(0,100),person:from,type:'Rimborso',date,amount,
     weights:c.people.map(n=>Number(n===to)),qty:0,extra:0,notes:'',votes:[],done:false};
   c.rows.unshift(row);
   const updated=await Book.findOneAndUpdate({...scope(req),revision},{$set:{content:c},$inc:{revision:1}},{session,returnDocument:'after'});
   if(!updated)return null;
   await SpeseMovement.create([{userId:uid,amount,date:new Date(date),description:'Cointestate',
     notes:'Dividi spese · '+c.name+' · Rimborso a '+to}],{session});
   return updated;
 });
 if(!doc)return res.status(409).json({error:'Saldo cambiato o lista piena. Aggiorna i conti.'});
 res.json(view(doc,uid));
});
books.put('/:id',async(req,res)=>{
 const content=validate(req,res);if(!content)return;
 if(req.projectKey==='serate'){
   const doc=await Book.findOne(scope(req)).lean();
   if(!doc)return res.sendStatus(404);
   const previous=new Map(doc.content.rows.map(r=>[r.id,r]));
   for(const r of content.rows){
     const old=previous.get(r.id),me=req.user.sub;
     const keep=old&&old.name===r.name&&old.date===r.date?old.votes.filter(v=>v!==me&&doc.members.includes(v)):[];
     r.votes=r.votes.includes(me)?[...keep,me]:keep;
   }
 }else for(const r of content.rows)r.votes=[];
 await update(req,res,scope(req),{content});
});
books.post('/:id/access',async(req,res)=>{
 const filter={...scope(req),owner:req.user.sub};
 const doc=await Book.findOne(filter).lean();if(!doc)return res.sendStatus(404);
 if(req.body?.revoke===true)return update(req,res,filter,{members:[req.user.sub]});
 const email=z.email().safeParse(req.body?.email);
 if(!email.success)return res.sendStatus(400);
 const other=await User.findOne({email:email.data.toLowerCase(),$or:[{role:'admin'},{allowedProjects:req.projectKey}]}).select('_id');
 if(!other||doc.members.includes(other.id)||doc.members.length>=60)return res.status(400).json({error:'Scegli un altro account abilitato e non ancora invitato.'});
 await update(req,res,filter,{members:[...doc.members,other.id]});
});
books.post('/:id/archive',async(req,res)=>update(req,res,{...scope(req),owner:req.user.sub},{archived:true,members:[req.user.sub]}));
export async function organizerEvents(user,from,to){
 const uid=user.sub,events=[];
 const docs=await Book.find({members:uid,archived:false,app:{$in:tools.filter(k=>hasProjectAccess(user,k))}}).lean();
 const add=(projectKey,title,day,route,sourceId)=>{
   if(!day)return;
   const date=new Date(day+'T11:00:00Z');
   if(date>=from&&date<=to)events.push({projectKey,title,date,route,sourceId});
 };
 for(const doc of docs)for(const row of doc.content.rows){
   if(row.done||!row.date||['dividi','fantagruppo'].includes(doc.app))continue;
   if(doc.app==='garage'&&row.type==='Rifornimento')continue;
   add(doc.app,doc.content.name+' · '+row.name,row.date,'/'+doc.app+'?lista='+doc._id,row.id);
 }
 if(hasProjectAccess(user,'regali')){
   const exchanges=await Santa.find({members:uid,closed:false}).select('title day').lean();
   for(const e of exchanges)add('regali','Secret Santa · '+e.title,e.day,'/regali/secret-santa',String(e._id));
 }
 return events;
}
