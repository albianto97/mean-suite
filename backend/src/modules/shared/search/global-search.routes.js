import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { RegaliProduct } from '../../projects/regali/models/regaliProduct.model.js';
import { RegaliEvent, RegaliWishlist } from '../../projects/regali/models/regali-advanced.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { PingpongPlayer } from '../../projects/pingpong/models/pingpongPlayer.model.js';
import { PingpongMatch } from '../../projects/pingpong/models/pingpongMatch.model.js';
import { SpeseMovement } from '../../projects/spese/models/spese-movement.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { SanremoArtist } from '../../projects/sanremo/models/sanremo.model.js';
import { SanremoActivity } from '../../projects/sanremo/models/sanremo-social.model.js';

const router = Router();
router.use(requireAuth);

function regex(q) { return new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
function allowed(req, key) { return req.user.role === 'admin' || (req.user.allowedProjects || []).includes(key); }

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json({ results: [] });
    const r = regex(q);
    const results = [];

    if (allowed(req, 'regali')) {
      const [products, events, wishlists] = await Promise.all([
        RegaliProduct.find({ $or: [{ name: r }, { description: r }] }).limit(8).lean(),
        RegaliEvent.find({ $and: [{ $or: [{ name: r }, { notes: r }] }, { $or: [{ userId: req.user.sub }, { visibility: 'shared' }, { participants: req.user.sub }] }] }).limit(8).lean(),
        RegaliWishlist.find({ $or: [{ userId: req.user.sub }, { sharedWith: req.user.sub }], title: r }).limit(8).lean(),
      ]);
      products.forEach(x => results.push({ projectKey: 'regali', type: 'prodotto', title: x.name, subtitle: x.description, route: '/regali/prodotti' }));
      events.forEach(x => results.push({ projectKey: 'regali', type: 'evento', title: x.name, subtitle: x.notes, route: '/regali/events' }));
      wishlists.forEach(x => results.push({ projectKey: 'regali', type: 'wishlist', title: x.title, subtitle: 'Lista regali', route: '/regali/liste' }));
    }
    if (allowed(req, 'frigo')) {
      const products = await FrigoProductModel().find({ $or: [{ name: r }, { category: r }, { notes: r }] }).limit(10).lean();
      products.forEach(x => results.push({ projectKey: 'frigo', type: 'prodotto', title: x.name, subtitle: x.category, route: '/frigo' }));
    }
    if (allowed(req, 'spese')) {
      const movs = await SpeseMovement.find({ $or: [{ description: r }, { category: r }, { note: r }] }).limit(10).lean();
      movs.forEach(x => results.push({ projectKey: 'spese', type: 'movimento', title: x.description, subtitle: `${x.category || ''} · ${x.amount || 0}€`, route: '/spese/movimenti' }));
    }
    if (allowed(req, 'pingpong')) {
      const [players, matches] = await Promise.all([
        PingpongPlayer.find({ name: r }).limit(8).lean(),
        PingpongMatch.find({ note: r }).limit(8).lean(),
      ]);
      players.forEach(x => results.push({ projectKey: 'pingpong', type: 'giocatore', title: x.name, subtitle: 'Profilo giocatore', route: `/pingpong/players/${x._id}` }));
      matches.forEach(x => results.push({ projectKey: 'pingpong', type: 'partita', title: 'Partita', subtitle: x.note || 'Match pingpong', route: '/pingpong/matches' }));
    }
    if (allowed(req, 'valigia')) {
      const trips = await ValigiaTrip.find({ userId: req.user.sub, $or: [{ destination: r }, { title: r }] }).limit(8).lean();
      trips.forEach(x => results.push({ projectKey: 'valigia', type: 'viaggio', title: x.title || x.destination, subtitle: x.destination, route: `/valigia/${x._id}` }));
    }
    if (allowed(req, 'sanremo')) {
      const [artists, activities] = await Promise.all([
        SanremoArtist.find({ $or: [{ name: r }, { song: r }] }).limit(8).lean(),
        SanremoActivity.find({ message: r }).limit(8).lean(),
      ]);
      artists.forEach(x => results.push({ projectKey: 'sanremo', type: 'artista', title: x.name, subtitle: x.song, route: '/sanremo/social' }));
      activities.forEach(x => results.push({ projectKey: 'sanremo', type: 'social', title: x.message, subtitle: x.type, route: '/sanremo/social' }));
    }
    res.json({ results: results.slice(0, 40) });
  } catch (e) { next(e); }
});

export default router;
