import { Router } from 'express';
import { requireAuth, requireProjectAccess, requireProjectRole } from '../../../../middleware/auth.js';
import * as c from '../controllers/sanremo.controller.js';
const requireProjectAdmin = requireProjectRole('admin');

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

router.post('/admin/init-nights', requireProjectAdmin, c.initNights);
router.patch('/admin/nights/:number', requireProjectAdmin, c.updateNight);
router.post('/admin/artists', requireProjectAdmin, c.createArtist);
router.patch('/admin/artists/:id', requireProjectAdmin, c.updateArtist);
router.delete('/admin/artists/:id', requireProjectAdmin, c.deleteArtist);

export default router;
