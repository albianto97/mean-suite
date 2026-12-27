import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { SpeseMovement } from '../../projects/spese/models/spese-movement.model.js';
import { SpeseBudget } from '../../projects/spese/models/spese-budget.model.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { RegaliEvent, RegaliGiftProduct, RegaliGiftReservation } from '../../projects/regali/models/regali-advanced.model.js';
import { ValigiaTrip } from '../../projects/valigia/models/valigiaTrip.model.js';
import { PingpongPlayer } from '../../projects/pingpong/models/pingpongPlayer.model.js';
import { PingpongMatch } from '../../projects/pingpong/models/pingpongMatch.model.js';
import { attachLegend, getLegendMap } from '../../projects/spese/services/spese.services.js';
import {
  frigoReadableScope,
  hasProjectAccess,
  regaliVisibleEventsScope,
  speseOwnedScope,
  valigiaReadableScope,
} from '../data-scope.js';

const router = Router();
router.use(requireAuth);

function allowed(req, key) { return hasProjectAccess(req.user, key); }
function startOfMonth() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); }
function inDays(days) { const d = new Date(); d.setDate(d.getDate() + days); return d; }
async function safe(fn, fallback) { try { return await fn(); } catch { return fallback; } }

router.post('/', async (req, res) => {
  const question = String(req.body?.question || '').toLowerCase();
  const cards = [];
  const suggestions = [
    'Quanto ho speso questo mese?',
    'Cosa sta per scadere nel frigo?',
    'Quali regali devo ancora comprare?',
    'Quali viaggi sono vicini?',
    'Chi sta andando meglio a ping pong?'
  ];

  if (allowed(req, 'spese')) {
    const movements = await safe(() => SpeseMovement.find({ ...speseOwnedScope(req.user.sub), date: { $gte: startOfMonth() } }).lean(), []);
    const budgets = await safe(() => SpeseBudget.find({ userId: req.user.sub }).lean(), []);
    const legendMap = await safe(() => getLegendMap(), new Map());
    const classified = movements.map(m => attachLegend(m, legendMap));
    const expenseTotal = classified.filter(m => m.priority !== 'Guadagno 🪙').reduce((sum, m) => sum + Number(m.amount || 0), 0);
    const incomeTotal = classified.filter(m => m.priority === 'Guadagno 🪙').reduce((sum, m) => sum + Number(m.amount || 0), 0);
    cards.push({ title: 'Spese mese', value: `${expenseTotal.toFixed(2)}€`, hint: `${movements.length} movimenti mensili`, route: '/spese/dashboard' });
    cards.push({ title: 'Budget attivi', value: budgets.length, hint: 'Soglie configurate', route: '/spese/budget-advanced' });
    if (question.includes('spes') || question.includes('budget') || question.includes('mese')) {
      return res.json({ answer: `Nel mese corrente risultano ${expenseTotal.toFixed(2)}€ di uscite e ${incomeTotal.toFixed(2)}€ di entrate. Sono presenti ${budgets.length} budget configurati.`, cards, suggestions });
    }
  }

  if (allowed(req, 'frigo')) {
    const Product = FrigoProductModel();
    const products = await safe(() => Product.find(frigoReadableScope(req.user.sub)).lean(), []);
    const expiring = products.filter(p => p.expiryDate && new Date(p.expiryDate) <= inDays(7));
    cards.push({ title: 'Prodotti frigo', value: products.length, hint: 'Inventario attuale', route: '/frigo/dashboard' });
    cards.push({ title: 'In scadenza', value: expiring.length, hint: 'Entro 7 giorni', route: '/frigo/smart' });
    if (question.includes('frigo') || question.includes('scad')) {
      return res.json({ answer: expiring.length ? `Ci sono ${expiring.length} prodotti in scadenza entro 7 giorni. Apri Frigo Smart per priorità e lista spesa.` : 'Non risultano prodotti in scadenza nei prossimi 7 giorni.', cards, suggestions });
    }
  }

  if (allowed(req, 'regali')) {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [events, products, reservations] = await Promise.all([
      safe(() => RegaliEvent.find(regaliVisibleEventsScope(req.user.sub, cutoff)).lean(), []),
      safe(() => RegaliGiftProduct.find({}).lean(), []),
      safe(() => RegaliGiftReservation.find({ userId: req.user.sub }).lean(), [])
    ]);
    const upcoming = events.filter(e => e.date && new Date(e.date) <= inDays(30));
    cards.push({ title: 'Eventi regali', value: events.length, hint: `${upcoming.length} entro 30 giorni`, route: '/regali/liste' });
    cards.push({ title: 'Prodotti desiderati', value: products.length, hint: 'Visibili nel progetto', route: '/regali/liste' });
    cards.push({ title: 'Mie prenotazioni', value: reservations.length, hint: 'Prenotazioni personali', route: '/regali/liste' });
    if (question.includes('regal') || question.includes('compleanno') || question.includes('wishlist')) {
      return res.json({ answer: `Hai ${events.length} eventi regalo accessibili, ${products.length} prodotti desiderati visibili e ${reservations.length} tue prenotazioni.`, cards, suggestions });
    }
  }

  if (allowed(req, 'valigia')) {
    const trips = await safe(() => ValigiaTrip.find(valigiaReadableScope(req.user.sub)).lean(), []);
    const upcoming = trips.filter(t => t.answers?.startDate && new Date(t.answers.startDate) >= new Date() && new Date(t.answers.startDate) <= inDays(30));
    cards.push({ title: 'Viaggi', value: trips.length, hint: `${upcoming.length} vicini`, route: '/valigia' });
    if (question.includes('viagg') || question.includes('valigia') || question.includes('partenza')) {
      return res.json({ answer: upcoming.length ? `Hai ${upcoming.length} viaggi in partenza entro 30 giorni. Controlla checklist e preset.` : 'Non risultano viaggi in partenza entro 30 giorni.', cards, suggestions });
    }
  }

  if (allowed(req, 'pingpong')) {
    const [players, matches] = await Promise.all([
      safe(() => PingpongPlayer.find({}).sort({ singleRating: -1 }).limit(3).lean(), []),
      safe(() => PingpongMatch.find({}).sort({ createdAt: -1 }).limit(10).lean(), [])
    ]);
    cards.push({ title: 'Giocatori', value: players.length, hint: players[0]?.username ? `Top: ${players[0].username}` : 'Ranking disponibile', route: '/pingpong/ranking' });
    cards.push({ title: 'Partite recenti', value: matches.length, hint: 'Ultimi match registrati', route: '/pingpong/matches' });
    if (question.includes('ping') || question.includes('classifica') || question.includes('partit')) {
      return res.json({ answer: players[0]?.username ? `Il giocatore in evidenza è ${players[0].username}. Sono state lette ${matches.length} partite recenti.` : 'Non ci sono ancora abbastanza dati ping pong per una sintesi.', cards, suggestions });
    }
  }

  res.json({
    answer: cards.length ? 'Ho preparato una panoramica dei moduli a cui hai accesso. Formula una domanda più specifica per ottenere un dettaglio mirato.' : 'Non ho trovato dati accessibili per il tuo utente o non hai permessi progetto sufficienti.',
    cards,
    suggestions
  });
});

export default router;
