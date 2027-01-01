import {Router} from 'express';
import mongoose from 'mongoose';
import {z} from 'zod';
import {requireAuth} from './middleware/auth.js';
import {hasProjectAccess} from './modules/shared/data-scope.js';
import {notifyUser} from './modules/shared/notifications/notifications.service.js';
import {PingpongPlayer} from './modules/projects/pingpong/models/pingpongPlayer.model.js';
import {SanremoAdvancedPrediction} from './modules/projects/sanremo/models/sanremo-prediction.model.js';
import {SanremoVote} from './modules/projects/sanremo/models/sanremo.model.js';

const Profile=mongoose.model('PersonalProfile',new mongoose.Schema({
 _id:String,firstName:String,lastName:String,nickname:String,image:String,birth:String,
 greetings:Boolean,theme:String,color:String,revision:Number,greeted:Number
},{timestamps:true,collection:'personal_profiles'}));
const fields='firstName lastName nickname image birth greetings theme color revision -_id';
const day=d=>d.toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
const line=z.string().trim().max(48);
const input=z.object({
 firstName:line,lastName:line,nickname:line.max(32),
 image:z.string().max(120000).regex(/^(?:data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*)?$/),
 birth:z.union([z.literal(''),z.iso.date().refine(v=>v>='1900-01-01'&&v<=day(new Date()))]),
 greetings:z.boolean(),theme:z.enum(['system','custom','dark','light','orange','green','yellow','blue','purple']),
 color:z.string().regex(/^#[a-f0-9]{6}$/i),revision:z.int().nonnegative()
}).strict();

export async function greet(now=new Date(),uid){
 const today=day(now),year=Number(today.slice(0,4));
 const filter={greetings:true,greeted:{$ne:year},birth:{$regex:today.slice(4)+'$'},...(uid?{_id:uid}:{})};
 for(const {_id} of await Profile.find(filter).select('_id').lean()){
  const p=await Profile.findOneAndUpdate({...filter,_id},{$set:{greeted:year}}).lean();
  if(!p)continue;
  try{
   await notifyUser(_id,{title:'Buon compleanno! 🎂',message:'Tanti auguri'+(p.nickname||p.firstName?', '+(p.nickname||p.firstName):'')+'! Ti auguriamo una giornata piena di belle sorprese.',type:'warning',meta:{type:'birthday',route:'/profilo'}});
  }catch(e){await Profile.updateOne({_id,greeted:year},{$unset:{greeted:1}});throw e}
 }
}
const router=Router();
export default router;
router.use(requireAuth,(req,res,next)=>{res.set('Cache-Control','private, no-store');next()});
router.get('/',async(req,res)=>{
 res.json({profile:await Profile.findById(req.user.sub).select(fields).lean()});
});
router.put('/',async(req,res)=>{
 const parsed=input.safeParse(req.body);
 if(!parsed.success)return res.status(400).json({error:'Controlla la data e i dati del profilo.'});
 const {revision,...values}=parsed.data,_id=req.user.sub;
 try{
  const profile=await Profile.findOneAndUpdate({_id,revision},{$set:values,$inc:{revision:1}},
   {upsert:revision===0,returnDocument:'after'}).select(fields).lean();
  if(!profile)return res.sendStatus(409);
  if(values.birth&&values.greetings)await greet(new Date(),_id).catch(()=>console.warn('Auguri da riprovare'));
  res.json({profile});
 }catch(e){if(e.code===11000)return res.sendStatus(409);throw e}
});
router.get('/summary',async(req,res)=>{
 const uid=req.user.sub,allowed=k=>hasProjectAccess(req.user,k);
 const [groups,player,sheets,votes,prediction]=await Promise.all([
  mongoose.model('Family').find({'members.uid':uid}).select('name owner').lean(),
  allowed('pingpong')?PingpongPlayer.findOne({userId:uid}).select('stats singleRating').lean():null,
  allowed('segnapunti')?mongoose.model('ScoreSheet').find({owner:uid}).select('content.rules.game content.event updatedAt').sort({updatedAt:-1}).lean():null,
  allowed('sanremo')?SanremoVote.countDocuments({userId:uid}):null,
  allowed('sanremo')?SanremoAdvancedPrediction.findOne({userId:uid}).sort({editionYear:-1}).select('score editionYear locked').lean():null
 ]);
 const trophies=[];
 if(player?.stats?.wins)trophies.push('Prima vittoria a Ping Pong');
 if(player?.stats?.wins>=10)trophies.push('Dieci vittorie a Ping Pong');
 if(sheets?.length>=1)trophies.push('Prima partita salvata');
 if(sheets?.some(s=>s.content?.event))trophies.push('Organizzatore di tornei');
 if(votes>=20)trophies.push('Critico musicale');
 if(prediction?.score>=50)trophies.push('Previsore d’oro');
 res.json({groups:groups.map(g=>({id:g._id,name:g.name,own:g.owner===uid})),trophies,
   ping:player?{matches:player.stats?.matchesPlayed||0,wins:player.stats?.wins||0,rating:player.singleRating}:null,
   games:sheets?{total:sheets.length,last:sheets[0]?.content?.rules?.game,tournaments:new Set(sheets.map(s=>s.content?.event).filter(Boolean)).size}:null,
   festival:votes===null?null:{votes,score:prediction?.score,year:prediction?.editionYear}});
});
