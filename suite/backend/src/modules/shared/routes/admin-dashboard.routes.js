import express from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { requireAdmin } from '../../../middleware/admin.js';
import { User } from '../models/User.js';
import { ActivityLog } from '../activity/activity-log.model.js';
import { Notification } from '../notifications/notification.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { SpeseMovementModel } from '../../projects/spese/models/spese-movement.model.js';
import { RegaliEvent, RegaliGiftProduct, RegaliGiftReservation } from '../../projects/regali/models/regali-advanced.model.js';
import { PingpongMatch } from '../../projects/pingpong/models/pingpongMatch.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';

const router = express.Router();
router.use(requireAuth, requireAdmin);

async function safeCount(label, fn) {
  try { return { label, value: await fn() }; }
  catch { return { label, value: null }; }
}

router.get('/overview', async (_req, res, next) => {
  try {
    const [usersTotal, adminsTotal, recentUsers, logs, unreadNotifications] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'admin' }),
      User.find({}).select('_id email role allowedProjects projectRoles createdAt').sort({ createdAt: -1 }).limit(8).lean(),
      ActivityLog.find({}).sort({ createdAt: -1 }).limit(20).lean(),
      Notification.countDocuments({ read: false }),
    ]);

    const modules = await Promise.all([
      safeCount('spese', () => SpeseMovementModel().countDocuments({})),
      safeCount('frigo', () => FrigoProductModel().countDocuments({})),
      safeCount('regali_eventi', () => RegaliEvent.countDocuments({})),
      safeCount('regali_prodotti', () => RegaliGiftProduct.countDocuments({})),
      safeCount('regali_prenotazioni', () => RegaliGiftReservation.countDocuments({})),
      safeCount('pingpong_match', () => PingpongMatch.countDocuments({})),
      safeCount('valigia_viaggi', () => ValigiaTrip.countDocuments({})),
    ]);

    const projectAccess = await User.aggregate([
      { $unwind: { path: '$allowedProjects', preserveNullAndEmptyArrays: false } },
      { $group: { _id: '$allowedProjects', users: { $sum: 1 } } },
      { $sort: { users: -1 } },
    ]);

    res.json({
      cards: { usersTotal, adminsTotal, normalUsers: usersTotal - adminsTotal, unreadNotifications },
      modules,
      projectAccess: projectAccess.map(p => ({ projectKey: p._id, users: p.users })),
      recentUsers,
      recentActivity: logs,
    });
  } catch (e) { next(e); }
});

export default router;
