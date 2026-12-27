import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { RegaliEvent } from '../../projects/regali/models/regali-advanced.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { SpeseMovementModel } from '../../projects/spese/models/spese-movement.model.js';
import { SpeseLegendModel } from '../../projects/spese/models/spese-legend.model.js';
import { PingpongTournament } from '../../projects/pingpong/models/pingpongTournament.model.js';
import { enrichProduct } from '../../projects/frigo/services/frigo.services.js';
import {
  combineScopes,
  frigoReadableScope,
  hasProjectAccess,
  regaliVisibleEventsScope,
  speseOwnedScope,
  valigiaReadableScope,
} from '../data-scope.js';

const router = Router();
router.use(requireAuth);

function hasProject(req, key) { return hasProjectAccess(req.user, key); }
function now() { return new Date(); }
function addDays(n) { const d = now(); d.setDate(d.getDate() + n); return d; }

router.get('/summary', async (req, res, next) => {
  try {
    const items = [];
    const stats = {};

    if (hasProject(req, 'frigo')) {
      const Product = FrigoProductModel();
      const products = (await Product.find(frigoReadableScope(req.user.sub)).lean()).map(enrichProduct);
      const urgent = products.filter(p => p.status === 'expired' || p.status === 'expiring' || p.lowStock).slice(0, 6);
      stats.frigo = { total: products.length, urgent: urgent.length };
      for (const p of urgent) items.push({ projectKey: 'frigo', type: 'frigo_alert', title: p.name, message: p.status === 'expired' ? 'Prodotto scaduto' : p.lowStock ? 'Sotto scorta' : 'In scadenza', date: p.expiryDate, route: '/frigo/dashboard', severity: p.status === 'expired' ? 'danger' : 'warning' });
    }

    if (hasProject(req, 'regali')) {
      const events = await RegaliEvent.find(combineScopes(regaliVisibleEventsScope(req.user.sub, now()), { date: { $gte: now(), $lte: addDays(30) } })).sort({ date: 1 }).limit(8).lean();
      stats.regali = { upcomingEvents: events.length };
      for (const e of events) items.push({ projectKey: 'regali', type: 'gift_event', title: e.name, message: 'Evento regalo in arrivo', date: e.date, route: '/regali/liste', severity: 'info' });
    }

    if (hasProject(req, 'valigia')) {
      const trips = await ValigiaTrip.find(valigiaReadableScope(req.user.sub)).sort({ updatedAt: -1 }).limit(8).lean();
      const upcomingTrips = trips.filter(t => t.answers?.startDate && new Date(t.answers.startDate) >= now()).slice(0, 6);
      stats.valigia = { activeTrips: trips.length, upcomingTrips: upcomingTrips.length };
      for (const t of upcomingTrips) items.push({ projectKey: 'valigia', type: 'trip', title: t.answers?.title || t.answers?.destinationCity || 'Viaggio', message: `${(t.items || []).filter(i => !i.checked).length} elementi ancora da preparare`, date: t.answers?.startDate || t.updatedAt, route: `/valigia/${t._id}`, severity: 'info' });
    }

    if (hasProject(req, 'pingpong')) {
      const tournaments = await PingpongTournament.find({ startDate: { $gte: now(), $lte: addDays(30) } }).sort({ startDate: 1 }).limit(6).lean();
      stats.pingpong = { upcomingTournaments: tournaments.length };
      for (const t of tournaments) items.push({ projectKey: 'pingpong', type: 'pingpong_event', title: t.name, message: 'Torneo o allenamento ping pong in arrivo', date: t.startDate, route: '/pingpong/tournaments', severity: 'info' });
    }

    if (hasProject(req, 'spese')) {
      const Movement = SpeseMovementModel();
      const Legend = SpeseLegendModel();
      const from = new Date(now().getFullYear(), now().getMonth(), 1);
      const movements = await Movement.find({ ...speseOwnedScope(req.user.sub), date: { $gte: from } }).lean();
      const legends = await Legend.find({}).lean();
      const byDesc = new Map(legends.map(l => [String(l.description).toLowerCase(), l]));
      const totalOut = movements.filter(m => !(byDesc.get(String(m.description).toLowerCase())?.priority || '').includes('Guadagno')).reduce((s, m) => s + Number(m.amount || 0), 0);
      stats.spese = { monthMovements: movements.length, monthOut: totalOut };
      if (totalOut > 0) items.push({ projectKey: 'spese', type: 'monthly_expenses', title: 'Spese del mese', message: `Uscite registrate: € ${totalOut.toFixed(2)}`, date: now(), route: '/spese/dashboard', severity: totalOut > 1000 ? 'warning' : 'info' });
    }

    items.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
    res.json({ stats, items: items.slice(0, 20) });
  } catch (e) { next(e); }
});

export default router;
