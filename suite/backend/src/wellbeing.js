import mongoose from 'mongoose';
import {Router} from 'express';
import {requireAuth} from './middleware/auth.js';
import {User} from './modules/shared/models/User.js';
import {hasProjectAccess,speseOwnedScope} from './modules/shared/data-scope.js';
import {Note} from './modules/projects/appunti.js';
import {SpeseMovement} from './modules/projects/spese/models/spese-movement.model.js';
import {z} from 'zod';

const Pref=mongoose.model('AlertOptions',new mongoose.Schema({_id:String,quiet:Boolean,start:Number,end:Number,evening:Boolean,last:String,birthGroups:[String]}));
const options=z.object({quiet:z.boolean(),start:z.int().min(0).max(23),end:z.int().min(0).max(23),evening:z.boolean(),birthGroups:z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(100)}).strict()
 .refine(p=>!p.quiet||p.start!==p.end);
const local={timeZone:'Europe/Rome'};
const day=d=>d.toLocaleDateString('sv-SE',local);
const hour=d=>Number(d.toLocaleTimeString('it-IT',{...local,hour:'2-digit',hourCycle:'h23'}));
export function quietAt(p,d=new Date()){
 if(!p?.quiet)return false;
 const h=hour(d);
 return p.start<p.end?h>=p.start&&h<p.end:h>=p.start||h<p.end;
}
export async function muted(id){return quietAt(await Pref.findById(id).lean())}
const router=Router();
export default router;
router.use(requireAuth,(req,res,next)=>{res.set('Cache-Control','private, no-store');next()});
const groups=uid=>mongoose.model('Family').find({'members.uid':uid}).select('name').lean();
router.get('/',async(req,res)=>{
 const uid=req.user.sub,all=await groups(uid);
 const p=await Pref.findById(uid).select('quiet start end evening birthGroups -_id').lean()||{quiet:false,start:22,end:8,evening:false,birthGroups:[]};
 p.birthGroups=p.birthGroups.filter(id=>all.some(g=>String(g._id)===id));
 res.json({preferences:p,groups:all});
});
router.put('/',async(req,res)=>{
 const p=options.safeParse(req.body);
 if(!p.success)return res.sendStatus(400);
 const uid=req.user.sub,all=await groups(uid);
 if(p.data.birthGroups.some(id=>!all.some(g=>String(g._id)===id)))return res.sendStatus(403);
 await Pref.updateOne({_id:uid},{$set:p.data},{upsert:true});
 res.json({ok:true});
});
router.get('/export',async(req,res)=>{
 const uid=req.user.sub;
 const [profile,notes,movements]=await Promise.all([
  mongoose.model('PersonalProfile').findById(uid).select('firstName lastName nickname image birth greetings theme color -_id').lean(),
  hasProjectAccess(req.user,'appunti')?Note.find({userId:uid}).select('title body tag tasks done due repeat advance pinned -_id').lean():[],
  hasProjectAccess(req.user,'spese')?SpeseMovement.find(speseOwnedScope(uid)).select('description date notes amount -_id').lean():[]
 ]);
 res.attachment('ALBI-dati.json').json({email:req.user.email,profile,notes,movements});
});
export async function familyBirthdays(user,from,to){
 const uid=String(user.sub),all=await mongoose.model('Family').find({'members.uid':uid}).select('members.uid').lean();
 if(!all.length)return [];
 const prefs=await Pref.find({birthGroups:{$in:all.map(f=>String(f._id))},_id:{$ne:uid}}).lean();
 const ids=prefs.filter(p=>all.some(f=>p.birthGroups.includes(String(f._id))&&f.members.some(m=>m.uid===p._id))).map(p=>p._id);
 const profiles=await mongoose.model('PersonalProfile').find({_id:{$in:ids},birth:/^\d{4}-/}).select('birth nickname firstName').lean();
 const events=[];
 for(const p of profiles)for(let y=from.getUTCFullYear();y<=Math.min(to.getUTCFullYear(),from.getUTCFullYear()+10);y++){
  const date=new Date(y+p.birth.slice(4)+'T11:00:00Z');
  if(date>=from&&date<=to&&date.toISOString().slice(5,10)===p.birth.slice(5))events.push({date,title:'Compleanno · '+(p.nickname||p.firstName||'Membro del gruppo'),projectKey:'famiglia',route:'/famiglia',type:'birthday'});
 }
 return events
}
export async function evening(now=new Date()){
 if(hour(now)!==20)return;
 const {collectEvents}=await import('./modules/shared/calendar/calendar.routes.js');
 const {notifyUser}=await import('./modules/shared/notifications/notifications.service.js');
 const today=day(now),tomorrow=day(new Date(+now+86400000));
 for await(const p of Pref.find({evening:true,last:{$ne:today}}).cursor()){
  try{
   const u=await User.findById(p.id).select('email allowedProjects role').lean();if(!u)continue;
   const items=await collectEvents({...u,sub:p.id},now,new Date(+now+36*3600000));
   const n=items.filter(e=>day(new Date(e.date))===tomorrow).length;
   if(!n||!(await Pref.updateOne({_id:p.id,evening:true,last:{$ne:today}},{$set:{last:today}})).modifiedCount)continue;
   try{await notifyUser(p.id,{type:'warning',title:'Domani in ALBI',message:'Impegni e scadenze in calendario · '+n,meta:{type:'evening',route:'/calendario'}})}
   catch(e){await Pref.updateOne({_id:p.id,last:today},{$unset:{last:1}});throw e}
  }catch{console.warn('Riepilogo serale non disponibile')}
 }
}
