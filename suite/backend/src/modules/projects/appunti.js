import {Router} from 'express';
import mongoose from 'mongoose';
import {z} from 'zod';
import {notifyUser} from '../shared/notifications/notifications.service.js';
import {Notification} from '../shared/notifications/notification.model.js';
import {User} from '../shared/models/User.js';

const oid=mongoose.Schema.Types.ObjectId;
const schema=new mongoose.Schema({
 userId:{type:oid,index:true,required:true},title:String,body:String,tag:String,done:Boolean,pinned:Boolean,
 due:Date,advance:Number,alertAt:Date,alertId:oid,sent:Boolean
},{timestamps:true,optimisticConcurrency:true});
schema.index({done:1,sent:1,alertAt:1});
export const Note=mongoose.model('PersonalNote',schema,'appunti_notes');
const data=z.object({
 title:z.string().trim().min(1).max(120),body:z.string().max(12000).default(''),
 tag:z.string().trim().max(36).default(''),done:z.boolean().default(false),pinned:z.boolean().default(false),
 due:z.string().datetime().nullable().default(null),advance:z.union([0,15,60,1440].map(n=>z.literal(n))).default(0)
});
const router=Router();
export default router;
function schedule(note){
 note.alertId=new mongoose.Types.ObjectId();
 note.alertAt=note.due&&!note.done?new Date(+note.due-60000*note.advance):null;
 note.sent=false;
}
const clean=id=>Notification.deleteOne({_id:id,projectKey:'appunti'});
export async function deliverDue(now=new Date(),userId){
 const queue=await Note.find({...(userId?{userId}:{}),done:false,sent:false,alertAt:{$type:'date',$lte:now}}).sort({alertAt:1}).lean();
 for(const n of queue){
   const key={_id:n._id,alertId:n.alertId,done:false};
   if(!await User.exists({_id:n.userId,$or:[{role:'admin'},{allowedProjects:'appunti'}]}))continue;
   if(!await Note.exists({...key,sent:false}))continue;
   const due=n.due.toLocaleString('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'});
   try{
     await notifyUser(n.userId,{_id:n.alertId,projectKey:'appunti',type:'warning',
       title:n.due<=now?'Appunto scaduto':'Promemoria appunto',
       message:n.title+' · '+due+' (Italia)',meta:{noteId:String(n._id)}});
   }catch(e){if(e.code!==11000)throw e;}
   const result=await Note.updateOne(key,{$set:{sent:true}},{timestamps:false});
   if(!result.matchedCount)await clean(n.alertId);
 }
}
router.get('/',async(req,res)=>{
 const userId=req.user.sub;
 await deliverDue(new Date(),userId);
 res.json(await Note.find({userId}).sort({pinned:-1,updatedAt:-1}));
});
router.post('/',async(req,res)=>{
 const parsed=data.safeParse(req.body);
 if(!parsed.success)return res.status(400).json({message:'Verifica titolo, testo e scadenza.'});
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
 const parsed=data.safeParse(req.body);
 if(!parsed.success)return res.status(400).json({message:'Verifica titolo, testo e scadenza.'});
 const n=req.note,prev=n.alertId;
 const conflict=()=>res.status(409).json({message:'Appunto modificato altrove. Ricarica la pagina.'});
 if(req.body.__v!==n.__v)return conflict();
 n.set(parsed.data);
 const changed=['done','advance','due'].some(k=>n.isModified(k));
 if(changed)schedule(n);
 try{await n.save()}catch(e){if(e.name==='VersionError')return conflict();throw e}
 if(changed)await clean(prev);
 else if(n.sent)await Notification.updateOne({_id:prev},{$set:{message:n.title+' · '+n.due.toLocaleString('it-IT',{timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'})+' (Italia)'}});
 res.json(n);
});
router.delete('/:id',async(req,res)=>{
 const n=await Note.findOneAndDelete({_id:req.note._id,userId:req.user.sub});
 if(n)await clean(n.alertId);
 res.sendStatus(204);
});
