import {deliverDue} from '../../projects/appunti.js';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../../middleware/auth.js';
import { requireAdmin } from '../../../middleware/admin.js';
import { User } from '../models/User.js';
import { Notification } from './notification.model.js';
import { notifyUser } from './notifications.service.js';
import { scanAutomaticNotifications } from './automatic-notifications.service.js';

const router = Router();
const limiter = rateLimit({ windowMs: 60_000, limit: 20 });

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    await deliverDue(new Date(),req.user.sub);
    const notifications = await Notification.find({ userId: req.user.sub }).sort({ createdAt: -1 }).limit(80);
    res.json({ notifications });
  } catch (err) { next(err); }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user.sub, read: false }, { $set: { read: true, readAt: new Date(), resolvedAt: new Date() } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user.sub }, { read: true, readAt: new Date(), resolvedAt: new Date() }, { returnDocument:'after' });
    res.json({ notification });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await Notification.deleteOne({ _id: req.params.id, userId: req.user.sub });
    res.json({ ok: true });
  } catch (err) { next(err); }
});


router.post('/scan', async (req, res, next) => {
  try {
    const created = await scanAutomaticNotifications(req.user);
    res.json({ ok: true, created: created.length });
  } catch (err) { next(err); }
});

router.post('/broadcast', requireAdmin, limiter, async (req, res, next) => {
  try {
    const title = String(req.body.title || 'Comunicazione').trim().slice(0, 120);
    const message = String(req.body.message || '').trim().slice(0, 1000);
    if (!message) return res.status(400).json({ message: 'Messaggio obbligatorio' });

    const users = await User.find({}).select('_id').lean();
    const notifications = await Promise.all(users.map(u => notifyUser(u._id, {
      title,
      message,
      meta: { type: 'admin-broadcast', fromUserId: req.user.sub },
    })));

    res.status(201).json({ ok: true, count: notifications.length });
  } catch (err) { next(err); }
});

export default router;
