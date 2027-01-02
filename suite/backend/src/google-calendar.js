import {Router} from 'express';
import {OAuth2Client} from 'google-auth-library';
import mongoose from 'mongoose';
import {randomBytes} from 'node:crypto';
import {z} from 'zod';
import {requireAuth} from './middleware/auth.js';
import {seal,open,googleReady} from './security.js';

const Link=mongoose.model('CalendarLink',new mongoose.Schema({_id:String,subject:String,calendar:String,secret:String}));
const State=mongoose.model('CalendarConsent',new mongoose.Schema({_id:String,uid:String,proof:String,expires:{type:Date,expires:0}}));
const ctx=process.env;
const client=()=>new OAuth2Client(ctx.GOOGLE_CLIENT_ID,ctx.GOOGLE_CLIENT_SECRET,new URL('/calendario',ctx.PUBLIC_URL).href);
const base='https://www.googleapis.com/calendar/v3/calendars';
const ready=()=>googleReady()&&/^[a-f0-9]{64}$/i.test(ctx.MFA_KEY||'');
const scope='https://www.googleapis.com/auth/calendar.app.created';
const id=z.string().regex(/^[A-Za-z0-9_-]{1,1024}$/);
const google=Router();
export default google;
google.use(requireAuth,(req,res,next)=>{res.set('Cache-Control','no-store');next()});
google.get('/',async(req,res)=>{
 const link=await Link.findById(req.user.sub);
 res.json({ready:ready(),linked:!!link?.secret});
});
google.post('/disconnect',async(req,res)=>{
 await Link.updateOne({_id:req.user.sub},{$unset:{secret:1}});
 await State.deleteMany({uid:req.user.sub});
 res.json({ok:true});
});
google.post('/:action',async(req,res)=>{
 if(!ready())return res.status(503).json({error:'Configurazione Google mancante.'});
 const uid=req.user.sub,action=req.params.action,b=req.body||{},oauth=client();
 try{
 if(action==='connect'){
  const {codeVerifier,codeChallenge}=await oauth.generateCodeVerifierAsync(),state=randomBytes(32).toString('hex');
  await State.create({_id:state,uid,proof:seal(codeVerifier,uid),expires:new Date(Date.now()+600000)});
  return res.json({url:oauth.generateAuthUrl({scope:['openid','email',scope],access_type:'offline',prompt:'consent',state,code_challenge:codeChallenge,code_challenge_method:'S256'})});
 }
 const link=await Link.findById(uid);
 if(action==='callback'){
  const state=await State.findOneAndDelete({_id:z.string().length(64).parse(b.state),uid,expires:{$gt:new Date()}});
  if(!state)return res.sendStatus(400);
  const {tokens}=await oauth.getToken({code:z.string().parse(b.code),codeVerifier:open(state.proof,uid)});
  const payload=(await oauth.verifyIdToken({idToken:tokens.id_token,audience:ctx.GOOGLE_CLIENT_ID})).getPayload();
  if(!payload?.email_verified||payload.email.toLowerCase()!==req.user.email.toLowerCase()||!tokens.refresh_token||!tokens.scope?.split(' ').includes(scope))return res.status(403).json({error:'Usa la stessa email di ALBA e concedi il permesso Calendario.'});
  oauth.setCredentials(tokens);
  const calendar=link?.subject===payload.sub?link.calendar:(await oauth.request({method:'POST',url:base,data:{summary:'ALBA',timeZone:'Europe/Rome'}})).data.id;
  await Link.updateOne({_id:uid},{$set:{subject:payload.sub,calendar,secret:seal(tokens.refresh_token,'cal:'+uid)}},{upsert:true});
  return res.json({ok:true});
 }
 if(!link?.secret)return res.sendStatus(409);
 oauth.setCredentials({refresh_token:open(link.secret,'cal:'+uid)});
 const url=base+'/'+encodeURIComponent(link.calendar)+'/events';
 if(action==='list'){
  const events=[];
  const from=z.string().datetime().parse(b.from),to=z.string().datetime().parse(b.to);
  if(Date.parse(to)-Date.parse(from)>366*86400000)return res.sendStatus(400);
  let pageToken;
  do{
   const {data}=await oauth.request({url,params:{timeMin:from,timeMax:to,singleEvents:true,orderBy:'startTime',maxResults:500,pageToken}});
   for(const e of data.items||[])if(e.status!=='cancelled')events.push({sourceId:e.id,etag:e.etag,projectKey:'google',title:e.summary||'Evento',date:e.start.dateTime||e.start.date,end:e.end.dateTime||e.end.date});
   pageToken=data.nextPageToken;
  }while(pageToken);
  return res.json({events});
 }
 if(!['remove','save'].includes(action))return res.sendStatus(404);
 const update=action==='remove'||!!b.id;
 const options=update?{url:url+'/'+id.parse(b.id),headers:{'If-Match':z.string().regex(/^"[^"\r\n]+"$/).parse(b.etag)}}:{url};
 if(action==='remove')await oauth.request({...options,method:'DELETE'});
 else{
  const start=z.string().datetime().parse(b.start),end=z.string().datetime().parse(b.end);
  if(Date.parse(end)<=Date.parse(start))return res.status(400).json({error:'La fine deve essere dopo l’inizio.'});
  await oauth.request({...options,method:update?'PATCH':'POST',data:{summary:z.string().trim().min(1).max(200).parse(b.title),start:{dateTime:start},end:{dateTime:end}}});
 }
 res.json({ok:true});
 }catch(e){res.status(e.code===412?409:400).json({error:e.code===412?'Evento modificato su Google. Aggiorna prima di riprovare.':'Operazione non riuscita. Controlla i dati o ricollega Google.'})}
});
