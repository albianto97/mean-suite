import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../../../../middleware/auth.js';
import { User } from '../../../shared/models/User.js';
import { RegaliEvent, RegaliPurchase, RegaliWishlist } from '../models/regali-advanced.model.js';
import { logActivity } from '../../../shared/activity/activity-log.service.js';

const router = Router();
router.use(requireAuth);

function toId(value) { return mongoose.Types.ObjectId.isValid(String(value || '')) ? new mongoose.Types.ObjectId(String(value)) : null; }
function visibilityFilter(currentUserId, ownerId) {
  const target = ownerId || currentUserId;
  if (String(target) === String(currentUserId)) return { userId: currentUserId };
  return { userId: target, $or: [{ visibility: 'shared' }, { sharedWith: currentUserId }, { participants: currentUserId }] };
}

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find({ allowedProjects: 'regali' }).select('_id email role').sort({ email: 1 }).lean();
    res.json({ users: users.map(u => ({ _id: String(u._id), email: u.email, role: u.role, isMe: String(u._id) === String(req.user.sub) })) });
  } catch (e) { next(e); }
});

router.get('/events', async (req, res, next) => {
  try {
    const ownerId = toId(req.query.userId) || req.user.sub;
    const events = await RegaliEvent.find(visibilityFilter(req.user.sub, ownerId)).sort({ date: 1 }).lean();
    res.json({ events, ownerId: String(ownerId) });
  } catch (e) { next(e); }
});
router.post('/events', async (req, res, next) => {
  try {
    const event = await RegaliEvent.create({ ...req.body, userId: req.user.sub });
    await logActivity(req, { projectKey: 'regali', action: 'event:create', entityType: 'event', entityId: event._id, message: `Creato evento regalo: ${event.name || 'senza nome'}` });
    res.status(201).json({ event });
  } catch (e) { next(e); }
});
router.patch('/events/:id', async (req, res, next) => {
  try {
    const event = await RegaliEvent.findOneAndUpdate({ _id: req.params.id, userId: req.user.sub }, req.body, { new: true });
    if (!event) return res.status(404).json({ error: 'Evento non trovato' });
    await logActivity(req, { projectKey: 'regali', action: 'event:update', entityType: 'event', entityId: event._id, message: `Aggiornato evento regalo: ${event.name || ''}` });
    res.json({ event });
  } catch (e) { next(e); }
});

router.get('/wishlists', async (req, res, next) => {
  try {
    const ownerId = toId(req.query.userId) || req.user.sub;
    const filter = String(ownerId) === String(req.user.sub)
      ? { userId: req.user.sub }
      : { userId: ownerId, $or: [{ visibility: 'shared' }, { sharedWith: req.user.sub }] };
    const wishlists = await RegaliWishlist.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ wishlists, ownerId: String(ownerId) });
  } catch (e) { next(e); }
});
router.post('/wishlists', async (req, res, next) => {
  try {
    const wishlist = await RegaliWishlist.create({ ...req.body, userId: req.user.sub });
    await logActivity(req, { projectKey: 'regali', action: 'wishlist:create', entityType: 'wishlist', entityId: wishlist._id, message: `Creata lista regalo: ${wishlist.title || 'senza titolo'}` });
    res.status(201).json({ wishlist });
  } catch (e) { next(e); }
});
router.patch('/wishlists/:id', async (req, res, next) => {
  try {
    const wishlist = await RegaliWishlist.findOneAndUpdate({ _id: req.params.id, userId: req.user.sub }, req.body, { new: true });
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });
    await logActivity(req, { projectKey: 'regali', action: 'wishlist:update', entityType: 'wishlist', entityId: wishlist._id, message: `Aggiornata lista regalo: ${wishlist.title || ''}` });
    res.json({ wishlist });
  } catch (e) { next(e); }
});

router.post('/purchases', async (req, res, next) => {
  try {
    const purchase = await RegaliPurchase.create({ ...req.body, userId: req.user.sub });
    await logActivity(req, { projectKey: 'regali', action: 'purchase:create', entityType: 'purchase', entityId: purchase._id, message: 'Aggiornato stato acquisto regalo' });
    res.status(201).json({ purchase });
  } catch (e) { next(e); }
});
router.post('/parse-link', async (req, res) => {
  const url = String(req.body.url || '');
  res.json({ parsed: { url, domain: url ? new URL(url).hostname : null, title: null, image: null, price: null }, note: 'Parsing base. Per Amazon/negozi reali serve scraping consentito o API ufficiale.' });
});

export default router;
