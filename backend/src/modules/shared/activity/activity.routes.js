import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { ActivityLog } from './activity-log.model.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const projectKey = String(req.query.projectKey || '');
    const filter = projectKey ? { projectKey } : {};
    const logs = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ logs });
  } catch (e) { next(e); }
});

export default router;
