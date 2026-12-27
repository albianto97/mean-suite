import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { UserPreferences } from './user-preferences.model.js';
import { logActivity } from '../activity/activity-log.service.js';

const router = Router();
router.use(requireAuth);

async function getOrCreate(userId) {
  return UserPreferences.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { upsert: true, returnDocument:'after' }
  );
}

router.get('/', async (req, res, next) => {
  try {
    res.json({ preferences: await getOrCreate(req.user.sub) });
  } catch (e) { next(e); }
});

router.patch('/', async (req, res, next) => {
  try {
    const allowed = ['onboardingCompleted', 'theme', 'favorites', 'widgets', 'projectFilters', 'quickActions'];
    const patch = {};
    for (const key of allowed) if (Object.prototype.hasOwnProperty.call(req.body, key)) patch[key] = req.body[key];
    const preferences = await UserPreferences.findOneAndUpdate({ userId: req.user.sub }, { $set: patch }, { upsert: true, returnDocument:'after' });
    await logActivity(req, { projectKey: 'hub', action: 'preferences:update', entityType: 'preferences', message: 'Preferenze utente aggiornate' });
    res.json({ preferences });
  } catch (e) { next(e); }
});

export default router;
