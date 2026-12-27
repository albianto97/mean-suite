import { Notification } from './notification.model.js';

export async function cleanupResolvedNotifications(days = 10) {
  const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);
  const result = await Notification.deleteMany({
    read: true,
    $or: [
      { readAt: { $lte: cutoff } },
      { updatedAt: { $lte: cutoff, readAt: { $exists: false } } },
      { updatedAt: { $lte: cutoff, readAt: null } },
    ],
  });
  return result.deletedCount || 0;
}
