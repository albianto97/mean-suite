import {familyBirthdays} from '../../../wellbeing.js';
import {organizerEvents} from '../../projects/organizer.js';
import {eventsFor} from '../../../family.js';
import {Note} from '../../projects/appunti.js';
import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { RegaliEvent } from '../../projects/regali/models/regali-advanced.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { PingpongTournament } from '../../projects/pingpong/models/pingpongTournament.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { enrichProduct } from '../../projects/frigo/services/frigo.services.js';
import {
  combineScopes,
  frigoReadableScope,
  hasProjectAccess,
  regaliVisibleEventsScope,
  valigiaReadableScope,
} from '../data-scope.js';

const router = Router();
router.use(requireAuth);

function hasProject(req, key) { return hasProjectAccess(req.user, key); }
function range(req) {
  const from = req.query.from ? new Date(String(req.query.from)) : new Date(Date.now() - 7 * 86400000);
  const to = req.query.to ? new Date(String(req.query.to)) : new Date(Date.now() + 90 * 86400000);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return null;
  return { from, to };
}

router.get('/events', async (req, res, next) => {
  try {
    const selectedRange = range(req);
    if (!selectedRange) return res.status(400).json({ error: 'Intervallo date non valido' });
    const { from, to } = selectedRange;
    const events=await collectEvents(req.user,from,to);
    res.json({ events });
  } catch (e) { next(e); }
});

export default router;

export async function collectEvents(user,from,to){
    const req={user};
    const events = await eventsFor(req.user,from,to);
    events.push(...await organizerEvents(req.user,from,to));
    if(hasProject(req,'appunti')){
      const notes=await Note.find({userId:req.user.sub,done:false,due:{$gte:from,$lte:to}}).lean();
      for(const n of notes)events.push({projectKey:'appunti',title:n.title,date:n.due,route:'/appunti',sourceId:String(n._id),type:'deadline'});
    }

    if (hasProject(req, 'frigo')) {
      const Product = FrigoProductModel();
      const rows = (await Product.find(combineScopes(frigoReadableScope(req.user.sub), { expiryDate: { $gte: from, $lte: to } })).lean()).map(enrichProduct);
      events.push(...rows.map(p => ({ projectKey: 'frigo', title: `${p.name} in scadenza`, date: p.expiryDate, route: '/frigo/dashboard', sourceId: String(p._id), type: 'expiry' })));
    }
    if (hasProject(req, 'regali')) {
      const rows = await RegaliEvent.find(combineScopes(regaliVisibleEventsScope(req.user.sub, from), { date: { $gte: from, $lte: to } })).lean();
      events.push(...rows.map(e => ({ projectKey: 'regali', title: e.name, date: e.date, route: '/regali/eventi', sourceId: String(e._id) })));
    }
    if (hasProject(req, 'valigia')) {
      const trips = await ValigiaTrip.find(combineScopes(valigiaReadableScope(req.user.sub), { 'answers.startDate': { $gte: from, $lte: to } })).lean();
      events.push(...trips.map(t => ({ projectKey: 'valigia', title: t.answers?.title || t.answers?.destinationCity || 'Viaggio', date: t.answers?.startDate, route: `/valigia/${t._id}`, sourceId: String(t._id) })));
    }
    if (hasProject(req, 'pingpong')) {
      const tournaments = await PingpongTournament.find({ startDate: { $gte: from, $lte: to } }).lean();
      events.push(...tournaments.map(t => ({ projectKey: 'pingpong', title: t.name, date: t.startDate, route: '/pingpong/tournaments', sourceId: String(t._id) })));
    }
    events.push(...await familyBirthdays(user,from,to));
    events.sort((a, b) => new Date(a.date) - new Date(b.date));
    return events;
}
