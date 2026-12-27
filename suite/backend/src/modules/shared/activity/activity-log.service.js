import { ActivityLog } from './activity-log.model.js';

export async function logActivity(req, { projectKey, action, entityType = '', entityId = '', message = '', meta = {} }) {
  try {
    return await ActivityLog.create({
      userId: req.user?.sub,
      email: req.user?.email,
      projectKey,
      action,
      entityType,
      entityId: String(entityId || ''),
      message,
      meta,
    });
  } catch (error) {
    console.warn('Activity log failed', error.message);
    return null;
  }
}
