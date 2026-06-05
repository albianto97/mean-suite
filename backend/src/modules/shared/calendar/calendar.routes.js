import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../../../middleware/auth.js';
import { RegaliEvent } from '../../projects/regali/models/regali-advanced.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { PingpongTournament } from '../../projects/pingpong/models/pingpongTournament.model.js';
import { SanremoNight } from '../../projects/sanremo/models/sanremo.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { enrichProduct } from '../../projects/frigo/services/frigo.services.js';

const router = Router();
router.use(requireAuth);

function hasProject(req, key) { return req.user?.role === 'admin' || (req.user?.allowedProjects || []).includes(key); }
function oid(req) { return new mongoose.Types.ObjectId(String(req.user.sub)); }
function range(req) {
  const from = req.query.from ? new Date(String(req.query.from)) : new Date(Date.now() - 7 * 86400000);
  const to = req.query.to ? new Date(String(req.query.to)) : new Date(Date.now() + 90 * 86400000);
  return { from, to };
}

router.get('/events', async (req, res, next) => {
  try {
    const { from, to } = range(req);
    const me = oid(req);
    const events = [];

    if (hasProject(req, 'frigo')) {
      const Product = FrigoProductModel();
      const rows = (await Product.find({ expiryDate: { $gte: from, $lte: to }, $or: [{ owner: me }, { createdBy: me }, { 'sharedWith.userId': me }] }).lean()).map(enrichProduct);
      events.push(...rows.map(p => ({ projectKey: 'frigo', title: `${p.name} in scadenza`, date: p.expiryDate, route: '/frigo/dashboard', sourceId: String(p._id), type: 'expiry' })));
    }
    if (hasProject(req, 'regali')) {
      const rows = await RegaliEvent.find({ date: { $gte: from, $lte: to }, $or: [{ visibility: 'public' }, { owner: me }, { createdBy: me }, { participants: me }, { 'sharedWith.userId': me }] }).lean();
      events.push(...rows.map(e => ({ projectKey: 'regali', title: e.name, date: e.date, route: '/regali/events', sourceId: String(e._id) })));
    }
    if (hasProject(req, 'valigia')) {
      const trips = await ValigiaTrip.find({ $or: [{ userId: me }, { 'sharedWith.userId': me }] }).lean();
      events.push(...trips.map(t => ({ projectKey: 'valigia', title: t.answers?.title || 'Viaggio', date: t.answers?.startDate || t.createdAt, route: '/valigia', sourceId: String(t._id) })));
    }
    if (hasProject(req, 'pingpong')) {
      const tournaments = await PingpongTournament.find({ startDate: { $gte: from, $lte: to } }).lean();
      events.push(...tournaments.map(t => ({ projectKey: 'pingpong', title: t.name, date: t.startDate, route: '/pingpong/tournaments', sourceId: String(t._id) })));
    }
    if (hasProject(req, 'sanremo')) {
      const nights = await SanremoNight.find({ date: { $gte: from, $lte: to } }).lean().catch(() => []);
      events.push(...nights.map(n => ({ projectKey: 'sanremo', title: n.name, date: n.date, route: '/sanremo', sourceId: String(n._id) })));
    }

    events.sort((a, b) => new Date(a.date) - new Date(b.date));
    res.json({ events });
  } catch (e) { next(e); }
});

export default router;
