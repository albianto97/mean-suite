import {notifyUser} from '../shared/notifications/notifications.service.js';
import {Router} from 'express';
import mongoose from 'mongoose';
import {z} from 'zod';
import QRCode from 'qrcode';
import {randomUUID} from 'node:crypto';

const label=z.string().trim().min(1).max(64);
const number=z.number().min(-1000000).max(1000000);
const vector=z.array(number).min(2).max(24);
const rules=z.object({
  game:label,title:label,mode:z.enum(['high','low','penalty','fixed','best','lives']),
  start:number,limit:number,down:z.boolean(),minimum:z.boolean(),exact:z.boolean(),
  negative:z.boolean(),immediate:z.boolean(),tie:z.enum(['extra','gap','share']),
  gap:number.positive(),checkTotal:number.nonnegative(),
  fields:z.array(z.object({label,weight:number})).min(1).max(12)
});
const sheet=z.object({
  id:z.uuid(),rules,names:z.array(label).min(2).max(24),members:z.array(z.array(label).max(24)).max(24),
  time:z.number().int().positive(),event:z.string().max(64),
  round:z.int().positive().optional(),table:z.int().positive().optional(),knockout:z.boolean().optional(),
  kickoff:z.union([z.literal(''),z.iso.datetime()]).optional(),
  hands:z.array(z.object({values:z.array(z.array(number).max(12)).max(24),
    bonus:vector,penalty:vector,out:z.array(z.boolean()).max(24)})).max(500)
}).refine(s=>s.names.length===s.members.length&&s.hands.every(h=>
  [h.values,h.bonus,h.penalty,h.out].every(v=>v.length===s.names.length)&&
  h.values.every(v=>v.length===s.rules.fields.length)));
const schema=new mongoose.Schema({
  owner:{type:mongoose.Schema.Types.ObjectId,required:true},key:String,
  revision:Number,content:mongoose.Schema.Types.Mixed,token:String,expires:Date,writerCode:String,writerUntil:Date,writer:mongoose.Schema.Types.ObjectId
},{timestamps:true,collection:'segnapunti_partite'});
schema.index({owner:1,key:1},{unique:true});
schema.index({token:1},{sparse:true});
const Sheet=mongoose.model('ScoreSheet',schema);
const router=Router();
const resultSchema=new mongoose.Schema({owner:String,player:String,game:String,revision:Number,seat:Number,status:String});
resultSchema.index({owner:1,game:1,revision:1,seat:1},{unique:true});
resultSchema.index({owner:1,game:1,revision:1,player:1},{unique:true});
const Result=mongoose.model('ScoreConsent',resultSchema);
router.post('/:id/confirm-player',async(req,res)=>{
 const owner=req.user.sub,{seat,revision,email}=req.body||{};
 if(!Number.isInteger(seat)||seat<0||!Number.isInteger(revision)||!z.email().safeParse(email).success)return res.sendStatus(400);
 const doc=await Sheet.findOne({owner,key:req.params.id,revision}).lean();
 if(!doc||!doc.content.hands.length||!doc.content.names[seat]||doc.content.members.some(m=>m.length>1))return res.sendStatus(409);
 const user=await mongoose.model('User').findOne({email:email.toLowerCase(),$or:[{role:'admin'},{allowedProjects:'segnapunti'}]}).select('_id');
 if(!user)return res.sendStatus(404);
 try{
   await Result.create({owner,player:user.id,game:doc.key,revision,seat,status:'pending'});
 }catch(e){if(e.code===11000)return res.sendStatus(409);throw e}
 if(user.id!==owner){
   await notifyUser(user.id,{projectKey:'segnapunti',title:'Conferma una partita',message:'Apri Segnapunti per controllare i punteggi e rispondere.',meta:{route:'/segnapunti'}}).catch(()=>console.warn('Avviso Segnapunti non disponibile'));
 }
 res.json({ok:true});
});
router.get('/confirmations',async(req,res)=>{
 const uid=req.user.sub;
 const records=await Result.find({$or:[{player:uid,status:'pending'},{owner:uid,status:'accepted'}]}).lean();
 const games=await Sheet.find({key:{$in:records.map(r=>r.game)},owner:{$in:records.map(r=>r.owner)}}).select('content revision owner key').lean();
 const pending=[],confirmed=[];
 for(const r of records){
   const g=games.find(x=>String(x.owner)===r.owner&&x.key===r.game&&x.revision===r.revision);
   if(!g)continue;
   if(r.status==='pending')pending.push({id:r._id,seat:r.seat,content:{names:g.content.names,hands:g.content.hands,rules:g.content.rules}});
   else confirmed.push({id:g.key,revision:g.revision,seat:r.seat,player:r.player})
 }
 res.set('Cache-Control','private, no-store').json({pending,confirmed});
});
router.post('/confirmations/:id',async(req,res)=>{
 if(!mongoose.isObjectIdOrHexString(req.params.id)||typeof req.body?.accept!=='boolean')return res.sendStatus(400);
 const r=await Result.findOneAndUpdate({_id:req.params.id,player:req.user.sub,status:'pending'},{$set:{status:req.body.accept?'accepted':'declined'}});
 if(!r)return res.sendStatus(404);
 res.json({ok:true});
});
const scope=req=>({owner:req.user.sub,key:req.params.id});
// The code binds to the first signed-in editor who redeems it. Spectator links never grant writes.
router.post('/:id/delegate',async(req,res)=>{
  const writerCode=randomUUID();
  const updated=await Sheet.updateOne({...scope(req),'content.knockout':{$ne:true}},
    {$set:{writerCode,writerUntil:new Date(Date.now()+4*3600000)},$unset:{writer:1}});
  if(!updated.matchedCount)return res.sendStatus(404);
  res.json({writerCode});
});
router.delete('/:id/delegate',async(req,res)=>{
  await Sheet.updateOne(scope(req),{$unset:{writerCode:1,writerUntil:1,writer:1}});
  res.sendStatus(204);
});
router.post('/join',async(req,res)=>{
  if(!z.uuid().safeParse(req.body?.code).success)return res.sendStatus(400);
  const doc=await Sheet.findOneAndUpdate({writerCode:req.body.code,writerUntil:{$gt:new Date()},
    owner:{$ne:req.user.sub},$or:[{writer:null},{writer:req.user.sub}]},
    {$set:{writer:req.user.sub}},{projection:{revision:1,content:1,_id:0}});
  if(!doc)return res.sendStatus(404);
  res.json(doc);
});
router.put('/guest/:id',async(req,res)=>{
  const scope={writer:req.user.sub,key:req.params.id,writerUntil:{$gt:new Date()}};
  const doc=await Sheet.findOne(scope,'content revision -_id').lean();
  if(!doc)return res.sendStatus(403);
  const parsed=sheet.safeParse({...doc.content,hands:req.body?.hands,time:Date.now()});
  if(!parsed.success||!Number.isInteger(req.body?.revision))return res.sendStatus(400);
  const result=await Sheet.updateOne({...scope,revision:req.body.revision},
    {$set:{content:parsed.data},$inc:{revision:1}});
  if(!result.matchedCount)return res.status(409).json({error:'Sincronizza prima di continuare'});
  res.json({revision:req.body.revision+1});
});
router.get('/',async(req,res)=>{
  const list=await Sheet.find({owner:req.user.sub},'content revision -_id').sort({updatedAt:-1}).lean();
  res.json(list);
});
router.put('/:id',async(req,res)=>{
  const parsed=z.object({revision:z.int().nonnegative(),content:sheet}).safeParse(req.body);
  if(!parsed.success||parsed.data.content.id!==req.params.id)return res.status(400).json({error:'Partita non valida'});
  const {revision,content}=parsed.data;
  let doc;
  try{
    doc=revision===0?await Sheet.create({...scope(req),content,revision:1}):
      await Sheet.findOneAndUpdate({...scope(req),revision},{$set:{content},$inc:{revision:1}},{returnDocument:'after'});
  }catch(e){if(e.code!==11000)throw e}
  if(!doc){
    const current=await Sheet.findOne(scope(req),'content revision -_id').lean();
    if(current&&JSON.stringify(current.content)===JSON.stringify(content))return res.json({revision:current.revision});
    return res.status(409).json({current});
  }
  res.json({revision:doc.revision});
});
router.post('/:id/share',async(req,res)=>{
  const token=randomUUID();
  const doc=await Sheet.findOneAndUpdate(scope(req),{$set:{token,expires:new Date(Date.now()+86400000)}});
  if(!doc)return res.sendStatus(404);
  const origin=process.env.PUBLIC_URL||process.env.CORS_ORIGIN?.split(',')[0]||req.get('origin')||'http://localhost:4200';
  const url=new URL('/tabellone/'+token,origin).href;
  res.json({url,qr:await QRCode.toDataURL(url,{width:320})});
});
router.delete('/:id/share',async(req,res)=>{
  await Sheet.updateOne(scope(req),{$unset:{token:1,expires:1}});
  res.sendStatus(204);
});
export async function scoreboard(req,res){
  if(!z.uuid().safeParse(req.params.token).success)return res.sendStatus(404);
  const doc=await Sheet.findOne({token:req.params.token,expires:{$gt:new Date()}},'content -_id').lean();
  res.set('Cache-Control','no-store');
  if(!doc)return res.sendStatus(404);
  const {names,rules,hands}=doc.content;
  res.json({names,rules,hands});
}
export default router;
