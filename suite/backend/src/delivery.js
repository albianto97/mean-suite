import {emailEnabled,sendBrevo} from './brevo.js';
import {Router} from 'express';
import {createHash,randomBytes} from 'node:crypto';
import nodemailer from 'nodemailer';
import * as push from 'web-push';
import mongoose from 'mongoose';
import {requireAuth} from './middleware/auth.js';
import {User} from './modules/shared/models/User.js';
import {hashPassword} from './modules/shared/services/auth.service.js';
const env=process.env;
const digest=t=>createHash('sha256').update(t).digest('hex');
export const mailReady=()=>emailEnabled() && !!((env.BREVO_API_KEY||env.SMTP_URL)&&env.MAIL_FROM&&env.PUBLIC_URL);
export async function issue(user,send){
 const token=randomBytes(32).toString('hex');
 const link=new URL('/login',env.PUBLIC_URL);
 if(link.protocol!=='https:'&&link.hostname!=='127.0.0.1'&&link.hostname!=='localhost')throw Error('Richiesto HTTPS');
 link.hash='reset='+token;
 const resetHash=digest(token);
 await User.updateOne({_id:user._id},{$set:{resetHash,resetUntil:new Date(Date.now()+1800000)}});
 try{await send({from:env.MAIL_FROM,to:user.email,subject:'ALBI · Reimposta la password',text:'Apri il link entro 30 minuti per impostare la nuova password. Se non hai chiesto il cambio, ignora il messaggio.\n'+link.href})}
 catch(e){await User.updateOne({_id:user._id,resetHash},{$unset:{resetHash:1,resetUntil:1}});throw e}
}
export const sendMail=async msg=>{
 if(!mailReady()) throw Error('Email · a breve disponibile');
 return env.BREVO_API_KEY?sendBrevo(msg,env.BREVO_API_KEY):nodemailer.createTransport(env.SMTP_URL).sendMail(msg);
};
export const sendReset=user=>issue(user,sendMail);
export async function complete(req,res){
 const {token,password}=req.body||{};
 if(!/^[a-f0-9]{64}$/.test(token)||typeof password!=='string'||password.length<10||Buffer.byteLength(password)>72)return res.status(400).json({error:'Verifica link e password (10–72 byte).'});
 const user=await User.findOneAndUpdate({resetHash:digest(token),resetUntil:{$gt:new Date()}},
 {$unset:{resetHash:1,resetUntil:1},$inc:{sessionVersion:1},$set:{passwordHash:await hashPassword(password),passwordResetStatus:'resolved',mustChangePassword:false,passwordResetResolvedAt:new Date()}});
 if(!user)return res.status(400).json({error:'Link già usato o scaduto.'});
 req.app.get('io')?.in('user:'+user.id).disconnectSockets(true);
 res.json({ok:true});
}
const Device=mongoose.model('PushDevice',new mongoose.Schema({userId:String,endpoint:{type:String,unique:true},keys:{auth:String,p256dh:String}},{collection:'push_devices'}));
const ready=()=>!!(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY&&env.VAPID_SUBJECT);
export const devices=Router();
devices.use(requireAuth);
devices.get('/',(req,res)=>res.json({key:ready()?env.VAPID_PUBLIC_KEY:null}));
devices.post('/test',async(req,res)=>{
 if(!ready()||!await Device.exists({userId:req.user.sub}))return res.sendStatus(409);
 const {notifyUser}=await import('./modules/shared/notifications/notifications.service.js');
 await notifyUser(req.user.sub,{type:'warning',title:'Prova notifiche',message:'Avviso di prova richiesto dal tuo account.'});
 res.json({ok:true});
});
devices.post('/',async(req,res)=>{
 if(!ready())return res.sendStatus(503);
 const {endpoint,keys}=req.body;
 let u;try{u=new URL(endpoint)}catch{return res.sendStatus(400)}
 if(u.protocol!=='https:'||u.port||u.username||u.password||!(/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(u.hostname))||![keys?.p256dh,keys?.auth].every(k=>typeof k==='string'&&/^[\w-]{16,128}$/.test(k)))return res.sendStatus(400);
 await Device.updateOne({endpoint:u.href},{$set:{userId:req.user.sub,keys:{auth:keys.auth,p256dh:keys.p256dh}}},{upsert:true});
 res.json({ok:true});
});
devices.delete('/',async(req,res)=>{await Device.deleteOne({userId:req.user.sub,endpoint:String(req.body.endpoint)});res.json({ok:true})});
export async function dispatch(userId,id){
 if(!ready())return;
 for(const d of await Device.find({userId:String(userId)}).lean()){
  try{await push.sendNotification({endpoint:d.endpoint,keys:d.keys},JSON.stringify({id:String(id)}),{TTL:86400,timeout:10000,vapidDetails:{subject:env.VAPID_SUBJECT,publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY}})}
  catch(e){if([404,410].includes(e.statusCode))await Device.deleteOne({_id:d._id});else console.warn('Push non consegnata',e.statusCode)}
 }
}
