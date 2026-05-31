import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { Notification } from './notification.model.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const notifications = await Notification.find({ userId: req.user.sub }).sort({ createdAt: -1 }).limit(80);
    res.json({ notifications });
  } catch (err) { next(err); }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user.sub, read: false }, { $set: { read: true } });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
