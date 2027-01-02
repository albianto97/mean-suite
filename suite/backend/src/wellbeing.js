import mongoose from 'mongoose';
import {Router} from 'express';
import {requireAuth} from './middleware/auth.js';
import {User} from './modules/shared/models/User.js';
import {hasProjectAccess,speseOwnedScope} from './modules/shared/data-scope.js';
import {Note} from './modules/projects/appunti.js';
import {SpeseMovement} from './modules/projects/spese/models/spese-movement.model.js';
import {z} from 'zod';

const Pref=mongoose.model('AlertOptions',new mongoose.Schema({_id:String,quiet:Boolean,start:Number,end:Number,evening:Boolean,last:String,mutedApps:[String],birthGroups:[String]}));
const options=z.object({mutedApps:z.array(z.string().regex(/^[a-z0-9-]{1,48}$/)).max(50).optional(),quiet:z.boolean(),start:z.int().min(0).max(23),end:z.int().min(0).max(23),evening:z.boolean(),birthGroups:z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(100)}).strict()
 .refine(p=>!p.quiet||p.start!==p.end);
const local={timeZone:'Europe/Rome'};
const day=d=>d.toLocaleDateString('sv-SE',local);
const hour=d=>Number(d.toLocaleTimeString('it-IT',{...local,hour:'2-digit',hourCycle:'h23'}));
export function quietAt(p,d=new Date()){
 if(!p?.quiet)return false;
 const h=hour(d);
 return p.start<p.end?h>=p.start&&h<p.end:h>=p.start||h<p.end;
}
export async function muted(id,key){
 const prefs=await Pref.findById(id).lean();
 return quietAt(prefs)||Boolean(key&&prefs?.mutedApps?.includes(key))
}
const router=Router();
export default router;
router.use(requireAuth,(req,res,next)=>{res.set('Cache-Control','private, no-store');next()});
const groups=uid=>mongoose.model('Family').find({'members.uid':uid}).select('name').lean();
router.get('/',async(req,res)=>{
 const uid=req.user.sub,all=await groups(uid);
 const p=await Pref.findById(uid).select('quiet start end evening mutedApps birthGroups -_id').lean()||{quiet:false,start:22,end:8,evening:false,birthGroups:[]};
 p.mutedApps??=[];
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
const Removal=mongoose.model('AccountRemoval',new mongoose.Schema({_id:String,requested:Date}));
router.get('/removal',async(req,res)=>{
 const own=await Removal.findById(req.user.sub).lean();
 const queue=req.user.role==='admin'?await Removal.find().sort({requested:1}).lean():[];
 const users=await User.find({_id:{$in:queue.map(q=>q._id)}}).select('email');
 res.json({requested:own?.requested,queue:queue.map(q=>({requested:q.requested,email:users.find(u=>u.id===q._id)?.email})).filter(q=>q.email)});
});
router.post('/removal',async(req,res)=>{
 const uid=req.user.sub;
 if(req.body?.cancel===true){await Removal.deleteOne({_id:uid});return res.json({ok:true})}
 if(req.user.role==='admin'||req.body?.confirm!=='ELIMINA')return res.sendStatus(403);
 await Removal.updateOne({_id:uid},{$setOnInsert:{requested:new Date()}},{upsert:true});
 res.json({ok:true});
});
router.get('/export',async(req,res)=>{
 const uid=req.user.sub;
 const [profile,notes,movements]=await Promise.all([
  mongoose.model('PersonalProfile').findById(uid).select('firstName lastName nickname image birth greetings theme color -_id').lean(),
  hasProjectAccess(req.user,'appunti')?Note.find({userId:uid}).select('title body tag tasks done due repeat advance pinned -_id').lean():[],
  hasProjectAccess(req.user,'spese')?SpeseMovement.find(speseOwnedScope(uid)).select('description date notes amount -_id').lean():[]
 ]);
 const allowed=k=>hasProjectAccess(req.user,k);
 const [preferences,books,games,budgets,recurring,fridge]=await Promise.all([
   Pref.findById(uid).select('quiet start end evening mutedApps -_id').lean(),
   mongoose.model('AlbiBook').find({owner:uid}).select('app archived content -_id').lean(),
   allowed('segnapunti')?mongoose.model('ScoreSheet').find({owner:uid}).select('content -_id').lean():[],
   allowed('spese')?mongoose.model('SpeseBudget').find({userId:uid}).select('year month category priority limitAmount color -_id').lean():[],
   allowed('spese')?mongoose.model('SpeseRecurringMovement').find({userId:uid}).select('description note amount active frequency dayOfMonth -_id').lean():[],
   allowed('frigo')?mongoose.connection.collection('frigo_products').find({owner:new mongoose.Types.ObjectId(uid)},{projection:{name:1,quantity:1,unit:1,category:1,expiryDate:1,description:1,_id:0}}).toArray():[]
 ]);
 const own=(key,model,fields,filter={userId:uid})=>allowed(key)?mongoose.model(model).find(filter).select(fields+' -_id').lean():[];
 const [trips,gifts,events,athlete,predictions,tombola]=await Promise.all([
   own('valigia','ValigiaTrip','answers.title answers.destinationCity answers.days answers.startDate items.label items.qty items.checked items.category items.notes'),
   own('regali','RegaliGiftProduct','name description url price quantity notes',{owner:uid}),
   own('regali','RegaliEvent','name date notes',{owner:uid}),
   own('pingpong','PingpongPlayer','username singleRating stats'),
   own('sanremo','SanremoAdvancedPrediction','editionYear top5 winnerArtistId bestLookArtistId bestPerformanceArtistId surpriseArtistId score'),
   own('tombola','TombolaGame','name status drawnNumbers concludedAt',{createdBy:uid})
 ]);
 const collections=books.filter(b=>allowed(b.app));
 for(const b of collections)for(const r of b.content.rows){r.myVote=r.votes?.includes(uid);delete r.votes}
 res.attachment('ALBA-dati.json').json({email:req.user.email,profile,notes,movements,preferences,collections,games,budgets,recurring,fridge,trips,gifts,events,athlete,predictions,tombola});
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
   try{await notifyUser(p.id,{type:'warning',title:'Domani in ALBA',message:'Impegni e scadenze in calendario · '+n,meta:{type:'evening',route:'/calendario'}})}
   catch(e){await Pref.updateOne({_id:p.id,last:today},{$unset:{last:1}});throw e}
  }catch{console.warn('Riepilogo serale non disponibile')}
 }
}
