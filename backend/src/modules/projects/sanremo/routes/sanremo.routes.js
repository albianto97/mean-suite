import { Router } from 'express';
import { requireAuth, requireAdmin, requireProjectAccess } from '../../../../middleware/auth.js';
import * as c from '../controllers/sanremo.controller.js';

const router = Router();

router.use((req, _res, next) => {
  req.projectKey = 'sanremo';
  next();
});
router.use(requireAuth, requireProjectAccess);

router.get('/nights', c.listNights);
router.get('/nights/:number', c.getNight);
router.get('/artists', c.listArtists);
router.get('/votes/my', c.myVotes);
router.post('/nights/:number/votes', c.saveVote);
router.get('/rankings', c.ranking);
router.get('/dashboard', c.dashboard);
router.post('/predictions', c.savePrediction);
router.get('/predictions', c.getPredictions);

router.post('/admin/init-nights', requireAdmin, c.initNights);
router.patch('/admin/nights/:number', requireAdmin, c.updateNight);
router.post('/admin/artists', requireAdmin, c.createArtist);
router.patch('/admin/artists/:id', requireAdmin, c.updateArtist);
router.delete('/admin/artists/:id', requireAdmin, c.deleteArtist);

export default router;
