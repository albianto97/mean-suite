import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { ActivityLog } from './activity-log.model.js';

const router = Router();
router.use(requireAuth);

function canSeeProject(req, projectKey) {
  if (!projectKey || projectKey === 'hub') return true;
  return req.user?.role === 'admin' || (req.user?.allowedProjects || []).includes(projectKey);
}

router.get('/', async (req, res, next) => {
  try {
    const requestedProject = String(req.query.projectKey || '');
    if (requestedProject && !canSeeProject(req, requestedProject)) return res.status(403).json({ error: 'Not allowed for this project' });
    const visibleProjects = req.user?.role === 'admin' ? null : ['hub', ...(req.user?.allowedProjects || [])];
    const filter = requestedProject ? { projectKey: requestedProject } : visibleProjects ? { projectKey: { $in: visibleProjects } } : {};
    const logs = await ActivityLog.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ logs });
  } catch (e) { next(e); }
});

export default router;
