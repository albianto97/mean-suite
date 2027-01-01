import mongoose from 'mongoose';
import {balances} from '../../projects/balances.js';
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


  const tool= /lista|devo comprare|da comprare/.test(question)&&!question.includes('regal')?'lista':
   /rimbors|devo dare|devo ancora dare|deve dare|deve pagare/.test(question)?'dividi':
   /assicurazione|bollo|revisione/.test(question)?'garage':/abbonament|rinnov/.test(question)?'abbonamenti':'';
  if(tool&&allowed(req,tool)){
    const books=await mongoose.model('AlbiBook').find({members:req.user.sub,archived:false,app:tool}).lean();
    for(const b of books){
      const route='/'+tool+'?lista='+b._id;
      if(tool==='dividi'){
        const person=question.match(/(?:dare|pagare) a ([^?.,!]+)/)?.[1]?.trim();
        for(const t of balances(b.content).pay){
          if(!person||[t.to,t.from].some(n=>n.toLowerCase().includes(person)))cards.push({title:b.content.name,value:t.amount.toFixed(2)+' €',hint:t.from+' → '+t.to,route});
        }
      }else for(const r of b.content.rows){
        if(r.done||tool==='garage'&&!question.includes(r.type.toLowerCase()))continue;
        cards.push({title:b.content.name,value:r.name,hint:tool==='lista'?r.qty+' '+r.type:r.date||'Senza data',route})
      }
    }
    return res.json({answer:cards.length?(tool==='dividi'?'Saldi dei gruppi. Controlla chi paga e chi riceve.':'Voci attive · '+cards.length):'Nessuna voce corrispondente.',cards:cards.slice(0,40),suggestions})
  }
  if (allowed(req, 'spese')) {
    const months='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
    const now=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'});
    const named=months.findIndex(m=>question.includes(m));
    const current=Number(now.slice(5,7))-1;
    const month=named>=0?named:question.includes('mese scorso')?current-1:current;
    const year=Number(question.match(/\b(?:19|20)\d{2}\b/)?.[0])||Number(now.slice(0,4))-Number(month>current);
    const from=new Date(Date.UTC(year,month,1)),to=new Date(Date.UTC(year,month+1,1));
    const period=months[from.getUTCMonth()]+' '+from.getUTCFullYear();
    const movements = await SpeseMovement.find({ ...speseOwnedScope(req.user.sub), date: { $gte:from,$lt:to } }).lean();
    const budgets = await safe(() => SpeseBudget.find({ userId: req.user.sub }).lean(), []);
    const legendMap = await safe(() => getLegendMap(), new Map());
    const classified = movements.map(m => attachLegend(m, legendMap));
    const expenseTotal = classified.filter(m => !m.priority?.startsWith('Guadagno')).reduce((sum, m) => sum + Number(m.amount || 0), 0);
    const incomeTotal = classified.filter(m => m.priority?.startsWith('Guadagno')).reduce((sum, m) => sum + Number(m.amount || 0), 0);
    cards.push({ title: 'Spese · '+period, value: `${expenseTotal.toFixed(2)}€`, hint: `${movements.length} movimenti mensili`, route: '/spese/dashboard' });
    cards.push({ title: 'Budget attivi', value: budgets.length, hint: 'Soglie configurate', route: '/spese/budget-advanced' });
    if (question.includes('spes') || question.includes('entrate') || question.includes('budget') || question.includes('mese')) {
      return res.json({ answer: `Per ${period} risultano ${expenseTotal.toFixed(2)}€ di uscite e ${incomeTotal.toFixed(2)}€ di entrate. Sono presenti ${budgets.length} budget configurati.`, cards, suggestions });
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
