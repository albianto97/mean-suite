import {dispatch} from "../../../delivery.js";
import { Notification } from './notification.model.js';

let ioRef = null;
export function setNotificationIo(io) { ioRef = io; }

export async function notifyUser(userId, payload) {
  if(payload.projectKey||payload.type==='warning'||payload.meta?.type==='admin-broadcast'){
    const {muted}=await import('../../../wellbeing.js');
    if(await muted(userId,payload.projectKey).catch(()=>true))payload={...payload,meta:{...payload.meta,quiet:true}};
  }
  const notification = await Notification.create({ userId, type: payload.type || payload.meta?.severity || payload.meta?.typeLevel || 'info', ...payload });
  if (ioRef) ioRef.to(`user:${userId}`).emit('notification:new', notification.toObject());
  if(notification.type==="warning"&&!notification.meta?.quiet)void dispatch(userId,notification._id).catch(()=>console.warn("Push non disponibile"));
  return notification;
}
