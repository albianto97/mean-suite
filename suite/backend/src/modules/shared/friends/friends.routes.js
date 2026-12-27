import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../../../middleware/auth.js';
import { User } from '../models/User.js';
import { Friend } from './friend.model.js';
import { notifyUser } from '../notifications/notifications.service.js';

const router = Router();
router.use(requireAuth);

function oid(v) { return new mongoose.Types.ObjectId(String(v)); }
function me(req) { return oid(req.user.sub); }
function pairFilter(a, b) {
  return { $or: [{ requester: a, recipient: b }, { requester: b, recipient: a }] };
}

router.get('/', async (req, res, next) => {
  try {
    const id = me(req);
    const rows = await Friend.find({ $or: [{ requester: id }, { recipient: id }] }).sort({ updatedAt: -1 }).lean();
    const ids = [...new Set(rows.flatMap(r => [String(r.requester), String(r.recipient)]).filter(x => x !== String(id)))];
    const users = await User.find({ _id: { $in: ids } }).select('_id email').lean();
    const usersById = Object.fromEntries(users.map(u => [String(u._id), u]));
    const friends = rows.map(r => {
      const otherId = String(r.requester) === String(id) ? String(r.recipient) : String(r.requester);
      return { ...r, otherUser: usersById[otherId] || { _id: otherId, email: 'utente sconosciuto' }, incoming: String(r.recipient) === String(id) };
    });
    res.json({ friends });
  } catch (e) { next(e); }
});

router.get('/accepted', async (req, res, next) => {
  try {
    const id = me(req);
    const rows = await Friend.find({ status: 'accepted', $or: [{ requester: id }, { recipient: id }] }).lean();
    const ids = rows.map(r => String(r.requester) === String(id) ? r.recipient : r.requester);
    const users = await User.find({ _id: { $in: ids } }).select('_id email').sort({ email: 1 }).lean();
    res.json({ users });
  } catch (e) { next(e); }
});

router.post('/request', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email obbligatoria' });
    const target = await User.findOne({ email }).select('_id email').lean();
    if (!target) return res.status(404).json({ error: 'Utente non trovato' });
    if (String(target._id) === String(req.user.sub)) return res.status(400).json({ error: 'Non puoi aggiungere te stesso' });
    const a = me(req), b = oid(target._id);
    const existing = await Friend.findOne(pairFilter(a, b));
    if (existing) return res.json({ friend: existing });
    const friend = await Friend.create({ requester: a, recipient: b, status: 'pending' });
    await notifyUser(target._id, { title: 'Nuova richiesta amicizia', message: `${req.user.email} vuole aggiungerti agli amici`, meta: { type: 'friend_request', friendId: String(friend._id) } });
    res.status(201).json({ friend });
  } catch (e) { next(e); }
});

router.post('/:id/accept', async (req, res, next) => {
  try {
    const friend = await Friend.findOneAndUpdate({ _id: req.params.id, recipient: me(req), status: 'pending' }, { status: 'accepted', respondedAt: new Date() }, { returnDocument:'after' });
    if (!friend) return res.status(404).json({ error: 'Richiesta non trovata' });
    res.json({ friend });
  } catch (e) { next(e); }
});

router.post('/:id/reject', async (req, res, next) => {
  try {
    const friend = await Friend.findOneAndUpdate({ _id: req.params.id, recipient: me(req), status: 'pending' }, { status: 'rejected', respondedAt: new Date() }, { returnDocument:'after' });
    if (!friend) return res.status(404).json({ error: 'Richiesta non trovata' });
    res.json({ friend });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = me(req);
    await Friend.deleteOne({ _id: req.params.id, $or: [{ requester: id }, { recipient: id }] });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
