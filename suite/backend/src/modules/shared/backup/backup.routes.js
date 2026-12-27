import {Wallet} from '../../projects/spese/routes/wallet.js';
import {Note} from '../../projects/appunti.js';
import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { RegaliEvent, RegaliGiftProduct, RegaliGiftReservation } from '../../projects/regali/models/regali-advanced.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { SpeseMovement } from '../../projects/spese/models/spese-movement.model.js';
import { PingpongPlayer } from '../../projects/pingpong/models/pingpongPlayer.model.js';
import { PingpongMatch } from '../../projects/pingpong/models/pingpongMatch.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { SanremoBasicPrediction, SanremoVote } from '../../projects/sanremo/models/sanremo.model.js';
import { SanremoAdvancedPrediction } from '../../projects/sanremo/models/sanremo-prediction.model.js';
import { logActivity } from '../activity/activity-log.service.js';
import { frigoOwnedScope, hasProjectAccess, valigiaOwnedScope } from '../data-scope.js';

const router = Router();
router.use(requireAuth);

const SUPPORTED_PROJECTS = new Set(['regali', 'frigo', 'spese', 'pingpong', 'valigia', 'sanremo', 'appunti']);

function can(req, key) { return hasProjectAccess(req.user, key); }

router.get('/:projectKey', async (req, res, next) => {
  try {
    const projectKey = String(req.params.projectKey);
    if (!SUPPORTED_PROJECTS.has(projectKey)) return res.status(400).json({ error: 'Progetto non supportato per il backup' });
    if (!can(req, projectKey)) return res.status(403).json({ error: 'Not allowed for this project' });
    const userId = req.user.sub;
    let data = {};
    if(projectKey==='appunti')data={notes:await Note.find({userId}).lean()};
    if (projectKey === 'regali') data = { events: await RegaliEvent.find({ userId }).lean(), products: await RegaliGiftProduct.find({ userId }).lean(), reservations: await RegaliGiftReservation.find({ userId }).lean() };
    if (projectKey === 'frigo') data = { products: await FrigoProductModel().find(frigoOwnedScope(userId)).lean() };
    if (projectKey === 'spese') data = { movements: await SpeseMovement.find({ userId }).lean(), wallets: await Wallet.find({members:userId}).lean() };
    if (projectKey === 'pingpong') data = { players: await PingpongPlayer.find({}).lean(), matches: await PingpongMatch.find({}).lean() };
    if (projectKey === 'valigia') data = { trips: await ValigiaTrip.find(valigiaOwnedScope(userId)).lean() };
    if (projectKey === 'sanremo') data = {
      votes: await SanremoVote.find({ userId }).lean(),
      basicPrediction: await SanremoBasicPrediction.findOne({ userId }).lean(),
      advancedPredictions: await SanremoAdvancedPrediction.find({ userId }).lean(),
    };
    await logActivity(req, { projectKey, action: 'backup:export', entityType: 'backup', message: `Export dati ${projectKey}` });
    res.setHeader('Content-Disposition', `attachment; filename=albi-${projectKey}-backup.json`);
    res.json({ projectKey, exportedAt: new Date().toISOString(), data });
  } catch (e) { next(e); }
});

export default router;
