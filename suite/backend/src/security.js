import {brevoReady} from './brevo.js';
import {Router} from 'express';
import {randomBytes,createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import mongoose from 'mongoose';
import {OAuth2Client} from 'google-auth-library';
import {TOTP,Secret} from 'otpauth';
import QRCode from 'qrcode';
import {generateAuthenticationOptions,generateRegistrationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server';
import {User} from './modules/shared/models/User.js';
import {requireAuth} from './middleware/auth.js';
import {begin,end,Session,active} from './sessions.js';
const env=process.env;
const Factor=mongoose.model('Factor',new mongoose.Schema({_id:String,google:{type:String,unique:true,sparse:true},otp:String,last:Number,codes:[String]}));
const Key=mongoose.model('SecurityKey',new mongoose.Schema({_id:String,uid:String,publicKey:Buffer,counter:Number,created:Date}));
const rand=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('hex');
const pending=new Map();
setInterval(()=>{for(const [id,p] of pending)if(p.exp<Date.now())pending.delete(id)},60000).unref();
function ticket(kind,data){
 const id=rand();
 pending.set(id,{...data,kind,exp:Date.now()+300000});
 return id;
}
function take(kind,id){
 const p=pending.get(id);pending.delete(id);
 if(p?.kind===kind&&p.exp>Date.now())return p;
 throw Error('Scaduto');
}
const validKey=()=>/^[a-f0-9]{64}$/i.test(env.MFA_KEY||'');
export const seal=(value,uid)=>{
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',Buffer.from(env.MFA_KEY,'hex'),iv);
 cipher.setAAD(Buffer.from(uid));
 const data=Buffer.concat([cipher.update(value),cipher.final()]);
 return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64');
};
export function open(secret,uid){
 const b=Buffer.from(secret,'base64'),d=createDecipheriv('aes-256-gcm',Buffer.from(env.MFA_KEY,'hex'),b.subarray(0,12));
 d.setAAD(Buffer.from(uid));d.setAuthTag(b.subarray(12,28));
 return Buffer.concat([d.update(b.subarray(28)),d.final()]).toString();
}
function step(secret,token){
 const now=Date.now();
 if(!/^\d{6}$/.test(token))return -1;
 const delta=new TOTP({secret}).validate({token,timestamp:now,window:1});
 return delta===null?-1:Math.floor(now/30000)+delta;
}
async function factorOK(f,code){
 if(!f?.otp)return true;
 if(typeof code!=='string')return false;
 if(/^[a-f0-9]{16}$/i.test(code)){
  const digest=hash(code.toLowerCase());
  return (await Factor.updateOne({_id:f.id,codes:digest},{$pull:{codes:digest}})).modifiedCount===1;
 }
 const n=step(open(f.otp,f.id),code);
 return n>=0&&(await Factor.updateOne({_id:f.id,otp:f.otp,last:{$lt:n}},{$set:{last:n}})).modifiedCount===1;
}
export async function authorize(req,res,u,method){
 if(await Factor.exists({_id:u.id,otp:{$exists:true}})){
  return res.json({challenge:ticket('otp',{uid:u.id,sv:u.sessionVersion||0,method})});
 }
 return begin(req,res,u,method);
}
const origin=()=>new URL(env.PUBLIC_URL).origin;
const rp=()=>new URL(origin()).hostname;
export const googleReady=()=>env.ALBI_GOOGLE_ENABLED==="true" && !!(env.PUBLIC_URL&&env.GOOGLE_CLIENT_ID&&env.GOOGLE_CLIENT_SECRET);
const client=()=>new OAuth2Client(env.GOOGLE_CLIENT_ID,env.GOOGLE_CLIENT_SECRET,origin()+'/login');
const fail=res=>res.status(400).json({error:'Verifica non riuscita. Controlla i dati o ricomincia.'});
const wrap=fn=>async(req,res)=>{try{await fn(req,res,req.body||{})}catch{fail(res)}};
export const security=Router();
security.use((req,res,next)=>{res.set('Cache-Control','no-store');next()});
security.get('/options',(req,res)=>res.json({google:googleReady(),passkey:!!env.PUBLIC_URL}));
security.post('/otp',wrap(async(req,res,b)=>{
 const t=take('otp',b.challenge),u=await User.findById(t.uid),f=await Factor.findById(t.uid);
 if(!u||t.sv!==(u.sessionVersion||0)||!f?.otp||!await factorOK(f,b.code))return fail(res);
 return begin(req,res,u,t.method+' + 2FA');
}));
security.post('/key-start',wrap(async(req,res)=>{
 const options=await generateAuthenticationOptions({rpID:rp(),userVerification:'required'});
 res.json({options,id:ticket('key',{challenge:options.challenge})});
}));
security.post('/key-end',wrap(async(req,res,b)=>{
 const p=take('key',b.id);
 if(typeof b.response?.id!=='string')return fail(res);
 const k=await Key.findById(b.response.id);
 if(!k)return fail(res);
 const result=await verifyAuthenticationResponse({response:b.response,expectedChallenge:p.challenge,expectedOrigin:origin(),expectedRPID:rp(),requireUserVerification:true,credential:{id:k.id,publicKey:new Uint8Array(k.publicKey),counter:k.counter}});
 if(!result.verified||!(await Key.updateOne({_id:k.id,counter:k.counter},{$set:{counter:result.authenticationInfo.newCounter}})).matchedCount)return fail(res);
 return authorize(req,res,await User.findById(k.uid),'Passkey');
}));
async function googleStart(req,res){
 if(!googleReady())return fail(res);
 const oauth=client(),{codeVerifier,codeChallenge}=await oauth.generateCodeVerifierAsync();
 const verifier=rand();
 const state=ticket('google',{codeVerifier,proof:hash(verifier),user:req.user});
 res.json({state,verifier,url:oauth.generateAuthUrl({scope:['openid','email'],state,code_challenge:codeChallenge,code_challenge_method:'S256',prompt:'select_account'})});
}
security.post('/google-start',wrap(googleStart));
security.post('/google-end',wrap(async(req,res,b)=>{
 if(!googleReady())return fail(res);
 const p=take('google',b.state);
 if(p.proof!==hash(b.verifier)||typeof b.code!=='string')return fail(res);
 const oauth=client(),{tokens}=await oauth.getToken({code:b.code,codeVerifier:p.codeVerifier});
 const info=(await oauth.verifyIdToken({idToken:tokens.id_token,audience:env.GOOGLE_CLIENT_ID})).getPayload();
 if(!info?.email_verified||!info.sub)return fail(res);
 if(p.user){
  const u=await User.findById(p.user.sub);
  if(!u||u.email.toLowerCase()!==info.email.toLowerCase()||!await active(p.user)||(u.sessionVersion||0)!==p.user.sv)return fail(res);
  await Factor.updateOne({_id:u.id},{$set:{google:info.sub}},{upsert:true});
  return res.json({linked:true});
 }
 const f=await Factor.findOne({google:info.sub});
 if(!f)return res.status(400).json({error:'Collega prima Google da Sicurezza nel tuo account ALBI.'});
 return authorize(req,res,await User.findById(f.id),'Google');
}));
security.use(requireAuth);
security.post('/unlock-start',wrap(async(req,res)=>{
 const allowCredentials=(await Key.find({uid:req.user.sub}).select('_id')).map(k=>({id:k.id}));
 if(!allowCredentials.length)return fail(res);
 const options=await generateAuthenticationOptions({rpID:rp(),userVerification:'required',allowCredentials});
 res.json({options,id:ticket('unlock',{challenge:options.challenge,sid:req.user.sid,uid:req.user.sub})})
}));
security.post('/unlock-end',wrap(async(req,res,b)=>{
 const t=take('unlock',b.id);
 if(t.uid!==req.user.sub||t.sid!==req.user.sid||typeof b.response?.id!=='string')return fail(res);
 const k=await Key.findOne({_id:b.response.id,uid:t.uid});
 if(!k)return fail(res);
 const r=await verifyAuthenticationResponse({response:b.response,expectedChallenge:t.challenge,expectedOrigin:origin(),expectedRPID:rp(),requireUserVerification:true,credential:{id:k.id,publicKey:new Uint8Array(k.publicKey),counter:k.counter}});
 if(!r.verified||!(await Key.updateOne({_id:k.id,uid:t.uid,counter:k.counter},{$set:{counter:r.authenticationInfo.newCounter}})).matchedCount)return fail(res);
 res.json({ok:true})
}));
security.get('/',wrap(async(req,res)=>{
 const uid=req.user.sub,f=await Factor.findById(uid);
 const sessions=await Session.find({uid,sv:req.user.sv,expires:{$gt:new Date()}}).sort({created:-1}).select('device created method');
 const admin = req.user.role === 'admin' ? {
  brevoReady:brevoReady(), redirect:env.PUBLIC_URL ? origin()+'/login' : null
 } : undefined;
 res.json({admin,googleReady:googleReady(),google:!!f?.google,enabled:!!f?.otp,remaining:f?.codes.length||0,mfaReady:validKey(),keys:await Key.find({uid}).select('created'),current:req.user.sid,sessions});
}));
security.post('/revoke',wrap(async(req,res,b)=>{
 if(typeof b.id!=='string'||b.id===req.user.sid)return fail(res);
 await end(req,{uid:req.user.sub,_id:b.id==='others'?{$ne:req.user.sid}:b.id});
 res.json({ok:true});
}));
security.post('/add-end',wrap(async(req,res,b)=>{
 const p=take('add',b.id);
 if(p.sid!==req.user.sid)return fail(res);
 const result=await verifyRegistrationResponse({response:b.response,expectedChallenge:p.challenge,expectedOrigin:origin(),expectedRPID:rp(),requireUserVerification:true});
 if(!result.verified)return fail(res);
 const k=result.registrationInfo.credential;
 await Key.create({_id:k.id,publicKey:Buffer.from(k.publicKey),uid:req.user.sub,counter:k.counter,created:new Date()});
 res.json({ok:true});
}));
security.post('/confirm',wrap(async(req,res,b)=>{
 const p=take('confirm',b.id),uid=req.user.sub;
 if(p.sid!==req.user.sid)return fail(res);
 const last=step(p.secret,b.code);
 if(last<0)return fail(res);
 const codes=Array.from({length:8},()=>randomBytes(8).toString('hex'));
 await Factor.updateOne({_id:uid,otp:{$exists:false}},{$set:{last,otp:seal(p.secret,uid),codes:codes.map(hash)}},{upsert:true});
 await end(req,{uid,_id:{$ne:req.user.sid}});
 res.json({codes});
}));
security.post('/manage',wrap(async(req,res,b)=>{
 const uid=req.user.sub,u=await User.findById(uid),f=await Factor.findById(uid);
 if(u.mustChangePassword||typeof b.password!=='string'||!await u.verifyPassword(b.password)||!await factorOK(f,b.code))return fail(res);
 switch(b.action){
 case 'unlock':return res.json({ok:true});
 case 'erase':{
   if(u.role!=='user'||b.key!=='ELIMINA '+u.email)return fail(res);
   const {closePersonal}=await import('./close-account.js');
   const sessions=await Session.find({uid}).select('_id').lean();
   const removed=await closePersonal(u,req.user.sv||0);
   if(!removed)return res.status(409).json({error:'Sono presenti dati condivisi. Richiedi la cancellazione dal profilo.'});
   for(const row of sessions)req.app.get('io')?.in('sid:'+row._id).disconnectSockets(true);
   res.clearCookie('refresh_token',{path:'/api/auth/refresh'});
   return res.json({removed:true});
 }
 case 'link':return googleStart(req,res);
 case 'unlink':await Factor.updateOne({_id:uid},{$unset:{google:1}});break;
 case 'remove':if(typeof b.key!=='string')return fail(res);await Key.deleteOne({uid,_id:b.key});break;
 case 'add':{
  const options=await generateRegistrationOptions({rpName:'ALBI Suite',rpID:rp(),userID:new TextEncoder().encode(uid),userName:u.email,excludeCredentials:(await Key.find({uid})).map(k=>({id:k.id})),authenticatorSelection:{residentKey:'required',userVerification:'required'}});
  return res.json({options,id:ticket('add',{challenge:options.challenge,sid:req.user.sid})});
 }
 case 'setup':{
  if(f?.otp||!validKey())return fail(res);
  const otp=new TOTP({issuer:'ALBI Suite',label:u.email,secret:new Secret({size:20})});
  const secret=otp.secret.base32;
  return res.json({secret,qr:await QRCode.toDataURL(otp.toString()),id:ticket('confirm',{secret,sid:req.user.sid})});
 }
 case 'disable':await Factor.updateOne({_id:uid},{$unset:{otp:1,last:1,codes:1}});break;
 default:return fail(res);
 }
 res.json({ok:true});
}));
