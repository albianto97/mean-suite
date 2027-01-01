import {Note} from '../../projects/appunti.js';
import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { RegaliEvent, RegaliGiftProduct } from '../../projects/regali/models/regali-advanced.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { PingpongPlayer } from '../../projects/pingpong/models/pingpongPlayer.model.js';
import { SpeseMovement } from '../../projects/spese/models/spese-movement.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { SanremoArtist } from '../../projects/sanremo/models/sanremo.model.js';
import { SanremoActivity } from '../../projects/sanremo/models/sanremo-social.model.js';
import { attachLegend, getLegendMap } from '../../projects/spese/services/spese.services.js';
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

function regex(q) { return new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
function allowed(req, key) { return hasProjectAccess(req.user, key); }

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json({ results: [] });
    const r = regex(q);
    const matches=[{description:r},{notes:r}];
    if(/^\d{1,8}([.,]\d{1,2})?\s*€?$/.test(q))matches.push({amount:parseFloat(q.replace(',','.'))});
    const date=q.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,'$3-$2-$1');
    const start=new Date(date);
    if(/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(+start))matches.push({date:{$gte:start,$lt:new Date(+start+86400000)}});

    const results = [];
    if(allowed(req,'appunti')){
      const notes=await Note.find({userId:req.user.sub,$or:[{title:r},{body:r},{tag:r}]}).limit(10).lean();
      for(const n of notes)results.push({projectKey:'appunti',type:'appunto',sourceId:String(n._id),title:n.title,subtitle:n.tag,route:'/appunti'});
    }

    if (allowed(req, 'regali')) {
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [products, events] = await Promise.all([
        RegaliGiftProduct.find({ $or: [{ name: r }, { description: r }, { notes: r }] }).limit(8).lean(),
        RegaliEvent.find(combineScopes(regaliVisibleEventsScope(req.user.sub, cutoff), { $or: [{ name: r }, { notes: r }] })).limit(8).lean(),
      ]);
      products.forEach(x => results.push({ projectKey: 'regali', type: 'prodotto desiderato', title: x.name, subtitle: x.description, route: '/regali/liste' }));
      events.forEach(x => results.push({ projectKey: 'regali', type: 'evento', title: x.name, subtitle: x.notes, route: '/regali/liste' }));
    }
    if (allowed(req, 'frigo')) {
      const products = await FrigoProductModel().find(combineScopes(frigoReadableScope(req.user.sub), { $or: [{ name: r }, { category: r }, { notes: r }] })).limit(10).lean();
      products.forEach(x => results.push({ projectKey: 'frigo', type: 'prodotto', title: x.name, subtitle: x.category, route: '/frigo' }));
    }
    if (allowed(req, 'spese')) {
      const [movs, legendMap] = await Promise.all([
        SpeseMovement.find(combineScopes(speseOwnedScope(req.user.sub), { $or: matches })).limit(10).lean(),
        getLegendMap(),
      ]);
      movs.map(x => attachLegend(x, legendMap)).forEach(x => results.push({ projectKey: 'spese', type: 'movimento', title: x.description, subtitle: `${new Date(x.date).toLocaleDateString("it-IT",{timeZone:"UTC"})} · ${x.category} · ${x.amount || 0}€`, route: '/spese/movimenti' }));
    }
    if (allowed(req, 'pingpong')) {
      const players = await PingpongPlayer.find({ username: r }).limit(8).lean();
      players.forEach(x => results.push({ projectKey: 'pingpong', type: 'giocatore', title: x.username, subtitle: `Rating ${x.singleRating}`, route: '/pingpong/ranking' }));
    }
    if (allowed(req, 'valigia')) {
      const trips = await ValigiaTrip.find(combineScopes(valigiaReadableScope(req.user.sub), { $or: [{ 'answers.destinationCity': r }, { 'answers.title': r }, { notes: r }] })).limit(8).lean();
      trips.forEach(x => results.push({ projectKey: 'valigia', type: 'viaggio', title: x.answers?.title || x.answers?.destinationCity || 'Viaggio', subtitle: x.answers?.destinationCity || '', route: `/valigia/${x._id}` }));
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
