import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { RegaliEvent, RegaliWishlist, RegaliPurchase } from '../../projects/regali/models/regali-advanced.model.js';
import { RegaliReservation } from '../../projects/regali/models/regaliReservation.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { SpeseMovement } from '../../projects/spese/models/spese-movement.model.js';
import { PingpongPlayer } from '../../projects/pingpong/models/pingpongPlayer.model.js';
import { PingpongMatch } from '../../projects/pingpong/models/pingpongMatch.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { logActivity } from '../activity/activity-log.service.js';

const router = Router();
router.use(requireAuth);

function can(req, key) { return req.user.role === 'admin' || (req.user.allowedProjects || []).includes(key); }

router.get('/:projectKey', async (req, res, next) => {
  try {
    const projectKey = String(req.params.projectKey);
    if (!can(req, projectKey)) return res.status(403).json({ error: 'Not allowed for this project' });
    const userId = req.user.sub;
    let data = {};
    if (projectKey === 'regali') data = { events: await RegaliEvent.find({ userId }).lean(), wishlists: await RegaliWishlist.find({ userId }).lean(), purchases: await RegaliPurchase.find({ userId }).lean(), reservations: await RegaliReservation.find({ userId }).lean() };
    if (projectKey === 'frigo') data = { products: await FrigoProductModel().find({ userId }).lean() };
    if (projectKey === 'spese') data = { movements: await SpeseMovement.find({ userId }).lean() };
    if (projectKey === 'pingpong') data = { players: await PingpongPlayer.find({}).lean(), matches: await PingpongMatch.find({}).lean() };
    if (projectKey === 'valigia') data = { trips: await ValigiaTrip.find({ userId }).lean() };
    await logActivity(req, { projectKey, action: 'backup:export', entityType: 'backup', message: `Export dati ${projectKey}` });
    res.setHeader('Content-Disposition', `attachment; filename=albi-${projectKey}-backup.json`);
    res.json({ projectKey, exportedAt: new Date().toISOString(), data });
  } catch (e) { next(e); }
});

export default router;
