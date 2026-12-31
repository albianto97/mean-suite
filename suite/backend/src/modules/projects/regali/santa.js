import {Router} from 'express';
import {randomInt} from 'node:crypto';
import mongoose from 'mongoose';
import {z} from 'zod';
import {User} from '../../shared/models/User.js';
import {notifyUser} from '../../shared/notifications/notifications.service.js';

const schema=new mongoose.Schema({
  title:String,owner:String,members:[String],budget:Number,day:String,
  pairs:{type:Map,of:String,select:false},closed:{type:Boolean,default:false}
},{timestamps:true,collection:'regali_santa'});
schema.index({members:1,createdAt:-1});
export const Santa=mongoose.model('SantaExchange',schema);
const id=z.string().regex(/^[0-9a-f]{24}$/);
const input=z.object({
  title:z.string().trim().min(1).max(70),members:z.array(id).min(2).max(100),
  budget:z.int().min(0).max(10000000),day:z.union([z.literal(''),z.iso.date()]),
  exclusions:z.array(z.tuple([id,id])).max(500).default([])
});
function mix(list){
  for(let i=list.length-1;i>0;i--){
    const j=randomInt(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
// Randomised bipartite matching can reassign earlier choices when exclusions block a person.
export function match(members,exclusions=[]){
  const blocked=new Set(exclusions.flatMap(([a,b])=>[a+':'+b,b+':'+a]));
  const taken=new Map();
  function assign(from,seen){
    for(const to of mix([...members])){
      if(to===from||blocked.has(from+':'+to)||seen.has(to))continue;
      seen.add(to);
      if(!taken.has(to)||assign(taken.get(to),seen)){
        taken.set(to,from);return true;
      }
    }
    return false;
  }
  for(const from of mix([...members]))if(!assign(from,new Set()))return null;
  return Object.fromEntries([...taken].map(([to,from])=>[from,to]));
}
const router=Router();
export default router;
router.get('/',async(req,res)=>{
  const me=req.user.sub;
  const list=await Santa.find({$or:[{owner:me},{members:me}],closed:false}).sort({createdAt:-1}).lean();
  res.json(list.map(x=>({id:x._id,title:x.title,day:x.day,budget:x.budget,count:x.members.length,organizer:x.owner===me,playing:x.members.includes(me)})));
});
router.post('/',async(req,res)=>{
  const parsed=input.safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Controlla titolo, data, budget e partecipanti.'});
  const {members,exclusions,...data}=parsed.data;
  if(new Set(members).size!==members.length||exclusions.flat().some(v=>!members.includes(v))||
    await User.countDocuments({_id:{$in:members},allowedProjects:'regali'})!==members.length)
    return res.status(400).json({error:'Seleziona utenti distinti con accesso a Regali.'});
  const pairs=match(members,exclusions);
  if(!pairs)return res.status(422).json({error:'Non esiste un abbinamento valido. Togli una esclusione o aggiungi persone.'});
  const item=await Santa.create({...data,owner:req.user.sub,members,pairs});
  await Promise.allSettled(members.map(uid=>notifyUser(uid,{projectKey:'regali',title:'Secret Santa',message:'Apri Regali → Secret Santa per scoprire a chi fare il regalo.',meta:{route:'/regali/secret-santa'}})));
  res.status(201).json({id:item.id});
});
router.get('/:id/mine',async(req,res)=>{
  if(!id.safeParse(req.params.id).success)return res.sendStatus(404);
  const x=await Santa.findOne({_id:req.params.id,members:req.user.sub,closed:false}).select('+pairs');
  const recipient=x&&await User.findOne({_id:x.pairs.get(req.user.sub),allowedProjects:'regali'}).select('email').lean();
  if(!recipient)return res.status(404).json({error:'Abbinamento non disponibile.'});
  res.json({id:recipient._id,email:recipient.email});
});
router.post('/:id/close',async(req,res)=>{
  if(!id.safeParse(req.params.id).success)return res.sendStatus(404);
  const result=await Santa.updateOne({_id:req.params.id,owner:req.user.sub,closed:false},{$set:{closed:true},$unset:{pairs:1}});
  res.sendStatus(result.modifiedCount?204:404);
});
