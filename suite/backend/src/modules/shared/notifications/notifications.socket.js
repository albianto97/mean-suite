import { setNotificationIo } from './notifications.service.js';

export function registerNotificationSocket(io) {
  setNotificationIo(io);
}
