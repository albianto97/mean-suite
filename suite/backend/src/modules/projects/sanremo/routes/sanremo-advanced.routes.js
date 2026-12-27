import { Router } from 'express';
import { requireAuth, requireProjectAccess, requireProjectRole } from '../../../../middleware/auth.js';
import {
  advancedDashboard,
  createEdition,
  exportRankingCsv,
  getLatestSnapshot,
  listEditions,
  myPrediction,
  snapshotRanking,
  updateEdition,
  upsertPrediction,
} from '../controllers/sanremo-advanced.controller.js';
const requireProjectAdmin = requireProjectRole('admin');

const router = Router();

router.use((req, _res, next) => {
  req.projectKey = 'sanremo';
  next();
});
router.use(requireAuth, requireProjectAccess);

router.get('/editions', listEditions);
router.get('/dashboard/me', advancedDashboard);
router.get('/predictions/me', myPrediction);
router.post('/predictions', upsertPrediction);
router.get('/rankings/latest', getLatestSnapshot);
router.get('/rankings/export.csv', exportRankingCsv);

router.post('/admin/editions', requireProjectAdmin, createEdition);
router.patch('/admin/editions/:id', requireProjectAdmin, updateEdition);
router.post('/admin/rankings/snapshot', requireProjectAdmin, snapshotRanking);

export default router;
