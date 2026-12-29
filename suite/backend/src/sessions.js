import mongoose from 'mongoose';
import {randomUUID} from 'node:crypto';
import {signAccessToken,signRefreshToken,verifyRefreshToken} from './modules/shared/services/auth.service.js';
import {User} from './modules/shared/models/User.js';
import jwt from 'jsonwebtoken';

export const Session=mongoose.model('AccessSession',new mongoose.Schema({
 _id:String,uid:String,sv:Number,device:String,method:String,created:Date,expires:{type:Date,expires:0}
}),'access_sessions');
export function active({sub,sid,sv}){
 return typeof sid==='string' && Session.exists({_id:sid,uid:sub,sv,expires:{$gt:new Date()}});
}
const cookie={httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/api/auth/refresh'};
export function answer(res,user,sid){
 const payload={sid,sub:user.id,sv:user.sessionVersion||0,email:user.email,role:user.role,allowedProjects:user.allowedProjects,
 projectRoles:Object.fromEntries(user.projectRoles||[]),mustChangePassword:!!user.mustChangePassword};
 return res.json({user:payload,accessToken:signAccessToken(payload)});
}
export async function begin(req,res,user,method){
 const sid=randomUUID(),sv=user.sessionVersion||0;
 const token=signRefreshToken({sid,sv,sub:user.id});
 const ua=req.get('user-agent')||'';
 const device=(ua.match(/Android|iPhone|iPad|Windows|Macintosh|Linux/i)?.[0]||'Dispositivo')+' · '+(ua.match(/Edg|Firefox|CriOS|Chrome|Safari/i)?.[0]||'Browser');
 await Session.create({_id:sid,sv,uid:user.id,device,method,created:new Date(),expires:new Date(jwt.decode(token).exp*1000)});
 res.cookie('refresh_token',token,{...cookie,expires:new Date(jwt.decode(token).exp*1000)});
 return answer(res,user,sid);
}
export async function end(req,filter){
 const rows=await Session.find(filter).lean();
 await Session.deleteMany({_id:{$in:rows.map(r=>r._id)}});
 for(const row of rows){const channel=req.app.get('io')?.in('sid:'+row._id);channel?.emit('session-ended',row._id);channel?.disconnectSockets(true);}
}
export async function refresh(req,res){
 let d;
 try { d=verifyRefreshToken(req.cookies.refresh_token); }
 catch { return res.status(401).json({error:'Sessione terminata'}); }
 try {
  const u=await User.findById(d.sub);
  if(u&&d.sv===(u.sessionVersion||0)&&await active(d)&&(!req.body?.sid||req.body.sid===d.sid))return answer(res,u,d.sid);
 } catch { return res.status(503).json({error:'Sessione temporaneamente non verificabile'}); }
 res.status(401).json({error:'Sessione terminata'});
}
