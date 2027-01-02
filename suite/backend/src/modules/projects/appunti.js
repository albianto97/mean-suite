import {moveToTrash} from '../shared/trash/trash.service.js';
import {Router} from 'express';
import mongoose from 'mongoose';
import {z} from 'zod';
import {notifyUser} from '../shared/notifications/notifications.service.js';
import {Notification} from '../shared/notifications/notification.model.js';
import {User} from '../shared/models/User.js';

const oid=mongoose.Schema.Types.ObjectId;
const schema=new mongoose.Schema({
 kind:String,purchase:String,movement:String,offlineId:String,userId:{type:oid,index:true,required:true},title:String,body:String,tag:String,done:Boolean,pinned:Boolean,
 repeat:{type:String,default:"none"},tasks:[{text:String,checked:Boolean}],files:[{name:String,data:String}],
 due:Date,advance:Number,alertAt:Date,alertId:oid,sent:Boolean
},{timestamps:true,optimisticConcurrency:true});
schema.index({userId:1,offlineId:1},{unique:true,partialFilterExpression:{offlineId:{$type:'string'}}});
schema.index({done:1,sent:1,alertAt:1});
export const Note=mongoose.model('PersonalNote',schema,'appunti_notes');
export const noteInput=z.object({
 kind:z.enum(['note','document','warranty']).optional(),
 purchase:z.union([z.literal(''),z.iso.date()]).optional(),
 movement:z.string().regex(/^[a-f0-9]{24}$/i).optional(),
 title:z.string().trim().min(1).max(120),body:z.string().max(12000).default(''),
 tag:z.string().trim().max(36).default(''),done:z.boolean().default(false),pinned:z.boolean().default(false),
 repeat:z.enum(['none','daily','weekly','monthly']).default('none'),
 tasks:z.array(z.object({text:z.string().trim().min(1).max(200),checked:z.boolean()})).max(80).default([]),
 files:z.array(z.object({name:z.string().max(120),data:z.string().regex(/^data:(application\/pdf|image\/(png|jpeg)|text\/plain);base64,[A-Za-z0-9+/=]+$/)})).max(3).default([]).refine(v=>v.reduce((n,f)=>n+f.data.length,0)<820000),
 due:z.string().datetime().nullable().default(null),advance:z.union([0,15,60,1440,10080,43200].map(n=>z.literal(n))).default(0)
})
 .refine(n=>n.kind!=='warranty'||!!n.due)
 .refine(n=>!n.movement||n.kind==='warranty')
 .refine(n=>!['warranty','document'].includes(n.kind)||n.repeat==='none')
 .refine(n=>n.repeat==='none'||n.advance<=1440);
const router=Router();
export default router;
function schedule(note){
 note.alertId=new mongoose.Types.ObjectId();
 note.alertAt=note.due&&!note.done?new Date(+note.due-60000*note.advance):null;
 note.sent=false;
}
const clean=id=>Notification.deleteOne({_id:id,projectKey:'appunti'});
// Lavora sul calendario italiano anche quando il server usa UTC.
const zone=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',timeZoneName:'longOffset'});
function offset(ms){
 const name=zone.formatToParts(ms).find(p=>p.type==='timeZoneName').value;
 const [h,m]=name.slice(4).split(':').map(Number);
 return (h*60+m)*60000;
}
export function nextDue(n,now){
 const wall=new Date(+n.due+offset(+n.due));
 const origin=wall.getUTCDate();
 let due;
 do{
   if(n.repeat==='monthly'){
     wall.setUTCMonth(wall.getUTCMonth()+1,1);
     wall.setUTCDate(Math.min(origin,new Date(Date.UTC(wall.getUTCFullYear(),wall.getUTCMonth()+1,0)).getUTCDate()));
   }else wall.setUTCDate(wall.getUTCDate()+(n.repeat==='weekly'?7:1));
   // In primavera sposta in avanti le ore inesistenti, in autunno usa la prima occorrenza.
   const first=+wall-offset(+wall-86400000);
   const second=+wall-offset(first);
   due=new Date(second+offset(second)===+wall?second:first);
 }while(+due-n.advance*60000<=+now);
 return due;
}
export async function deliverDue(now=new Date(),userId){
 const queue=await Note.find({...(userId?{userId}:{}),done:false,sent:false,alertAt:{$type:'date',$lte:now}}).sort({alertAt:1}).lean();
 for(const n of queue){
   const key={_id:n._id,alertId:n.alertId,done:false};
   if(!await User.exists({_id:n.userId,$or:[{role:'admin'},{allowedProjects:'appunti'}]}))continue;
   if(!await Note.exists({...key,sent:false}))continue;
   const due=n.due.toLocaleString('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'});
   try{
     await notifyUser(n.userId,{_id:n.alertId,projectKey:'appunti',type:'warning',
       title:n.kind==='warranty'?'Scadenza garanzia':n.kind==='document'?'Scadenza documento':n.due<=now?'Appunto scaduto':'Promemoria appunto',
       message:n.title+' · '+due+' (Italia)',meta:{noteId:String(n._id)}});
   }catch(e){if(e.code!==11000)throw e;}
   const patch={sent:true};
   if(n.repeat&&n.repeat!=='none'){
     const d=nextDue(n,now);
     Object.assign(patch,{sent:false,due:d,alertAt:new Date(+d-n.advance*60000),alertId:new mongoose.Types.ObjectId()});
   }
   const result=await Note.updateOne(key,{$set:patch,...(patch.sent?{}:{$inc:{__v:1}})},{timestamps:false});
   if(!result.matchedCount&&!await Note.exists({_id:n._id,done:false}))await clean(n.alertId);
 }
}
router.get('/',async(req,res)=>{
 const userId=req.user.sub;
 await deliverDue(new Date(),userId);
 res.json(await Note.find({userId}).sort({pinned:-1,updatedAt:-1}));
});
router.post('/',async(req,res)=>{
 const parsed=noteInput.safeParse(req.body);
 if(!parsed.success||(parsed.data.repeat!=='none'&&!parsed.data.due))return res.status(400).json({message:'Verifica titolo, attività, allegati e scadenza.'});
 if(req.body.offlineId){
   const offlineId=z.uuid().parse(req.body.offlineId),userId=req.user.sub;
   if(req.body.owner!==userId)return res.sendStatus(403);
   const note=await Note.findOneAndUpdate({offlineId,userId},{$setOnInsert:{offlineId,userId,title:parsed.data.title,body:parsed.data.body,tag:'Offline'}},{upsert:true,returnDocument:'after'});
   return res.status(201).json(note);
 }
 const note=new Note({...parsed.data,userId:req.user.sub});schedule(note);await note.save();
 res.status(201).json(note);
});
router.param('id',async(req,res,next,id)=>{
 if(!mongoose.isObjectIdOrHexString(id))return res.sendStatus(404);
 req.note=await Note.findOne({_id:id,userId:req.user.sub});
 if(!req.note)return res.sendStatus(404);
 next();
});
router.put('/:id',async(req,res)=>{
 const parsed=noteInput.safeParse(req.body);
 if(!parsed.success||(parsed.data.repeat!=='none'&&!parsed.data.due))return res.status(400).json({message:'Verifica titolo, attività, allegati e scadenza.'});
 const n=req.note,prev=n.alertId;
 const conflict=()=>res.status(409).json({message:'Appunto modificato altrove. Ricarica la pagina.'});
 if(req.body.__v!==n.__v)return conflict();
 n.set(parsed.data);
 const changed=['done','advance','due','repeat'].some(k=>n.isModified(k));
 if(changed)schedule(n);
 try{await n.save()}catch(e){if(e.name==='VersionError')return conflict();throw e}
 if(changed)await Notification.deleteMany({userId:n.userId,'meta.noteId':String(n._id)});
 else if(n.sent)await Notification.updateOne({_id:prev},{$set:{message:n.title+' · '+n.due.toLocaleString('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'})+' (Italia)'}});
 res.json(n);
});
router.delete('/:id',async(req,res)=>{
 const n=await Note.findOneAndDelete({_id:req.note._id,userId:req.user.sub});
 if(n)await moveToTrash(req,{projectKey:'appunti',entityType:'note',entityId:n._id,title:n.title,snapshot:n.toObject()});
 if(n)await Notification.deleteMany({userId:n.userId,'meta.noteId':String(n._id)});
 res.sendStatus(204);
});
