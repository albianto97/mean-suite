import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { TrashItem } from './trash.model.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const filter = { userId: req.user.sub, restoredAt: null };
    if (req.query.projectKey) filter.projectKey = String(req.query.projectKey);
    const items = await TrashItem.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ items });
  } catch (e) { next(e); }
});

router.patch('/:id/restore-marker', async (req, res, next) => {
  try {
    const item = await TrashItem.findOneAndUpdate({ _id: req.params.id, userId: req.user.sub }, { restoredAt: new Date() }, { returnDocument:'after' }).lean();
    if (!item) return res.status(404).json({ error: 'Trash item not found' });
    res.json({ item, note: 'Elemento marcato come ripristinato. Il ripristino nel modello originale va gestito dal modulo specifico.' });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await TrashItem.deleteOne({ _id: req.params.id, userId: req.user.sub });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
