import { TrashItem } from './trash.model.js';

export async function moveToTrash(req, { projectKey, entityType, entityId, title = '', snapshot }) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);
  return TrashItem.create({
    userId: req.user?.sub,
    projectKey,
    entityType,
    entityId: String(entityId || snapshot?._id || ''),
    title,
    snapshot,
    deletedByEmail: req.user?.email || '',
    expiresAt,
  });
}
