import { Notification } from './notification.model.js';

let ioRef = null;
export function setNotificationIo(io) { ioRef = io; }

export async function notifyUser(userId, payload) {
  const notification = await Notification.create({ userId, ...payload });
  if (ioRef) ioRef.to(`user:${userId}`).emit('notification:new', notification.toObject());
  return notification;
}
