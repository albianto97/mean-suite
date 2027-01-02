import {notifyUser} from './modules/shared/notifications/notifications.service.js';
import mongoose from 'mongoose';
import {Router} from 'express';
import {z} from 'zod';
import {createHash,randomBytes} from 'node:crypto';
import QRCode from 'qrcode';
import {User} from './modules/shared/models/User.js';
import {requireAuth} from './middleware/auth.js';
import {PingpongPlayer} from './modules/projects/pingpong/models/pingpongPlayer.model.js';
import {PingpongMatch} from './modules/projects/pingpong/models/pingpongMatch.model.js';
import {PingpongPair} from './modules/projects/pingpong/models/pingpongPair.model.js';
import {replay} from './modules/projects/pingpong/seasons.js';
const keys=['agenda','spese','frigo','valigia','regali','pingpong','sanremo','appunti'];
const access=u=>keys.filter(k=>k==='agenda'||u.role==='admin'||u.allowedProjects.includes(k));
const schema=new mongoose.Schema({kind:{type:String,default:'Famiglia'},name:String,owner:String,members:[{uid:String,apps:[String]}],
 invites:[{digest:String,email:String,apps:[String],until:Date}],
 rows:[{assigned:String,by:String,app:String,title:String,detail:String,date:Date,value:Number,done:Boolean,hidden:String,artists:[String],votes:[{uid:String,pick:String}],result:String}]},{optimisticConcurrency:true});
schema.index({'members.uid':1,owner:1});
const Family=mongoose.model('Family',schema);
const digest=t=>createHash('sha256').update(t).digest('hex');
const name=z.string().trim().min(1).max(85);
const apps=z.array(z.enum(keys)).min(1).max(8);
const id=z.string().regex(/^[a-f0-9]{24}$/);
const fail=(res,error='Operazione non consentita o dati incompleti')=>res.status(400).json({error});
const scopes=(f,u)=>access(u).filter(k=>f.members.some(m=>m.uid===u.sub&&m.apps.includes(k)));
const visible=(r,uid,allowed)=>allowed.includes(r.app)&&r.hidden!==uid;
export async function eventsFor(user,from,to){
 const all=await Family.find({'members.uid':user.sub});
 return all.flatMap(f=>f.rows.filter(r=>visible(r,user.sub,scopes(f,user))&&r.date>=from&&r.date<=to&&!r.done&&!r.result).map(r=>({projectKey:'famiglia',title:r.title,date:r.date,route:'/famiglia?gruppo='+f.id,sourceId:r.id,type:'family'})));
}
const router=Router();
export default router;
router.use(requireAuth,(req,res,next)=>{res.set('Cache-Control','no-store');next()});
async function incoming(user){
 const email=user.email.toLowerCase(),now=new Date();
 const families=await Family.find({invites:{$elemMatch:{email,until:{$gt:now}}}})
  .select('name invites._id invites.email invites.apps invites.until');
 return families.flatMap(f=>f.invites.filter(i=>i.email===email&&i.until>now)
  .map(i=>({id:i.id,name:f.name,apps:i.apps,until:i.until})));
}
router.get('/invites',async(req,res)=>res.json({received:await incoming(req.user)}));
router.get('/',async(req,res)=>{
 const received=await incoming(req.user);
 const uid=req.user.sub;
 const groups=(await Family.find({'members.uid':uid}).select('name kind')).map(d=>({id:d.id,name:d.name,kind:d.kind}));
 const selected=groups.find(g=>g.id===req.query?.group)||groups[0];
 const f=selected&&await Family.findOne({_id:selected.id,'members.uid':uid});
 if(!f)return res.json({received,available:access(req.user)});
 const own=uid===f.owner,allowed=scopes(f,req.user);
 const users=await User.find({_id:{$in:f.members.map(m=>m.uid)}}).select('email allowedProjects role');
 const people=f.members.map(m=>({uid:m.uid,name:users.find(u=>u.id===m.uid)?.email.split('@')[0]||'Ex utente',apps:m.apps}));
 const rows=f.rows.filter(r=>visible(r,uid,allowed)).map(r=>({...r.toObject(),votes:r.result?r.votes:r.votes.filter(v=>v.uid===uid)}));
 const ranks=[];
 if(allowed.includes('pingpong')){
  const players=await PingpongPlayer.find({userId:users.filter(u=>access(u).includes('pingpong')&&people.some(m=>m.uid===u.id&&m.apps.includes('pingpong'))).map(u=>u.id)});
  const names=new Map(players.map(p=>[p.id,p.username]));
  const pairs=(await PingpongPair.find({players:{$in:players.map(p=>p._id)}})).filter(p=>p.players.every(x=>names.has(String(x))));
  for(const p of pairs)names.set(p.id,p.players.map(x=>names.get(String(x))).join(' + '));
  for(const [type,group,a,b] of [['single',players,'player1','player2'],['double',pairs,'pair1','pair2']]){
   const ids=group.map(x=>x._id);
   const games=await PingpongMatch.find({type,[a]:{$in:ids},[b]:{$in:ids}}).sort({createdAt:1,_id:1}).lean();
   ranks.push(...replay(games,type==='single'?1200:1000).map(r=>({...r,name:names.get(r.id),type})));
  }
 }
 res.json({received,groups,group:f.id,name:f.name,kind:f.kind,me:uid,owner:f.owner,own,people,allowed,rows,ranks,invites:own?f.invites.filter(i=>i.until>new Date()).map(i=>({id:i.id,email:i.email,until:i.until})):[]});
});
router.post('/:action',async(req,res,next)=>{
 const u=req.user,uid=u.sub,b=req.body||{},action=req.params.action;
 try{
 if(action==='create'){
  const kind=z.enum(['Famiglia','Coppia','Coinquilini','Amici','Viaggio','Squadra sportiva']).default('Famiglia').safeParse(b.kind);
  if(!kind.success)return res.sendStatus(400);
  const created=await Family.create({kind:kind.data,owner:uid,name:name.parse(b.name),members:[{uid,apps:keys}]});return res.json({ok:true,group:created.id});
 }
 if(action==='join'||action==='decline'){
  const byId=action==='decline'||b.id!==undefined;
  const key=byId?id.parse(b.id):digest(z.string().length(43).parse(b.token));
  const f=await Family.findOne({invites:{$elemMatch:{
   [byId?'_id':'digest']:key,email:u.email.toLowerCase(),until:{$gt:new Date()}
  }}});
  const i=f?.invites.find(i=>(byId?i.id:i.digest)===key&&i.until>new Date()&&i.email===u.email.toLowerCase());
  if(!i)return fail(res,'Invito scaduto, revocato o destinato a un altro account.');
  if(action==='decline'){i.deleteOne();await f.save();return res.json({ok:true})}
  if(b.confirm!==true)return res.json({name:f.name,apps:i.apps});
  const m=f.members.find(x=>x.uid===uid);
  if(m)m.apps=[...new Set([...m.apps,...i.apps])];else f.members.push({uid,apps:i.apps});
  i.deleteOne();await f.save();return res.json({ok:true,group:f.id});
 }
 if(!b.group&&await Family.countDocuments({'members.uid':uid})>1)return fail(res,'Seleziona un gruppo.');
 const f=await Family.findOne({'members.uid':uid,...(b.group?{_id:id.parse(b.group)}:{})});
 if(!f)return res.sendStatus(403);
 const own=f.owner===uid,allowed=scopes(f,u);
 let out={ok:true},recipient,notice;
 if(action==='invite'&&own){
  const email=z.string().email().parse(b.email).toLowerCase(),list=[...new Set(apps.parse(b.apps))];
  recipient=(await User.findOne({email}).select('_id'))?.id;
  if(!list.every(k=>allowed.includes(k))||!recipient||email===u.email.toLowerCase())return fail(res,'Indica un altro account ALBA registrato.');
  f.invites=f.invites.filter(i=>i.until>new Date()&&i.email!==email);
  const t=randomBytes(32).toString('base64url');
  const link=new URL('/famiglia',process.env.PUBLIC_URL||'http://localhost:8080');link.hash='invito='+t;
  notice='Hai ricevuto un invito. Apri Famiglia per rispondere.';
  f.invites.push({email,apps:list,digest:digest(t),until:new Date(Date.now()+48*3600000)});
  out={link:link.href,qr:await QRCode.toDataURL(link.href,{width:256})};
 }else if(action==='cancel'&&own){f.invites.id(id.parse(b.id))?.deleteOne()}
 else if(action==='remove'&&(own||b.uid===uid)&&b.uid!==f.owner){
  const m=f.members.find(m=>m.uid===b.uid);if(!m)return fail(res);
  const account=await User.findById(m.uid);
  f.invites=f.invites.filter(i=>i.email!==account?.email.toLowerCase());m.deleteOne();
 }else if(action==='close'&&own){
  await Family.deleteOne({_id:f._id,__v:f.__v});return res.json(out);
 }else{
 const r=b.id?f.rows.id(id.parse(b.id)):null;
 const app=r?.app||z.enum(keys).parse(b.app);
 if(!allowed.includes(app)||app==='pingpong'||(r&&!visible(r,uid,allowed)))return res.sendStatus(403);
 if(app!=='agenda'&&u.projectRoles?.[app]==='viewer')return res.sendStatus(403);
 if(action==='add'){
  const row={app,by:uid,title:name.parse(b.title),detail:z.string().max(1500).parse(b.detail||''),done:false};
  if(b.date||app==='agenda')row.date=new Date(z.string().datetime().parse(b.date));
  if(app==='agenda'&&b.assigned){
   if(!f.members.some(m=>m.uid===b.assigned&&m.apps.includes('agenda')))return fail(res);
   row.assigned=b.assigned;recipient=row.assigned;notice='Hai un nuovo turno in Famiglia.';
  }
  if(app==='spese'&&b.goal){row.done=true;row.value=z.number().int().positive().max(1e10).parse(b.value)}else if(app==='spese')row.value=z.number().int().min(-1e10).max(1e10).refine(n=>n!==0).parse(b.value);
  if(app==='regali'&&b.hidden){if(!f.members.some(m=>m.uid===b.hidden&&m.uid!==uid))return fail(res);row.hidden=b.hidden}
  if(app==='sanremo')row.artists=z.array(name).min(2).max(50).parse([...new Set(row.detail.split(',').map(s=>s.trim()).filter(Boolean))]);
  if(f.rows.length>=1500)return fail(res,'Archivio pieno. Rimuovi alcune voci.');
  f.rows.push(row);
 }else if(!r)return fail(res);
 else if(action==='delete'&&(r.by===uid||own))r.deleteOne();
 else if(action==='check'&&['agenda','frigo','valigia','regali'].includes(app))r.done=z.boolean().parse(b.done);
 else if(action==='vote'&&app==='sanremo'&&!r.result&&r.artists.includes(b.pick)){
  r.votes=r.votes.filter(v=>v.uid!==uid);r.votes.push({uid,pick:b.pick});
 }else if(action==='finish'&&app==='sanremo'&&r.by===uid&&!r.result&&r.artists.includes(b.pick))r.result=b.pick;
 else return res.sendStatus(403);
 }
 await f.save();
 if(recipient&&recipient!==uid)await notifyUser(recipient,{type:'warning',title:'Famiglia',message:notice,meta:{route:'/famiglia'}}).catch(()=>console.warn('Avviso famiglia non inviato'));
 res.json(out);
 }catch(e){
 if(e.code===11000)return fail(res,'Ricarica il gruppo e riprova.');
 if(e.name==='VersionError')return fail(res,'Dati cambiati, aggiorna e riprova.');
 if(e instanceof z.ZodError)return fail(res);
 next(e);
 }
});
