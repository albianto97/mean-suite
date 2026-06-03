#!/usr/bin/env node
/**
 * ALBI demo seed
 *
 * Esecuzione:
 *   cd apps/hub-backend   (oppure nella root dove hai node_modules)
 *   node seeddb.js
 *
 * Variabili opzionali:
 *   MONGO_URI=mongodb://127.0.0.1:27017/main_project node seeddb.js
 *   DB_NAME=main_project node seeddb.js
 *   SEED_CLEAN=false node seeddb.js   // non cancella i vecchi dati demo
 *
 * Nota: questo script NON modifica passwordHash degli utenti esistenti.
 */

let mongoose;
try {
  mongoose = require('mongoose');
} catch (err) {
  console.error('Dipendenza mancante: mongoose. Esegui npm install nel backend prima di lanciare seeddb.js');
  process.exit(1);
}

const { ObjectId } = mongoose.Types;

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/main_project';
const DB_NAME = process.env.DB_NAME || process.env.MONGO_DB || 'main_project';
const CLEAN = process.env.SEED_CLEAN !== 'false';

const USER_1 = new ObjectId('6a1d635806e0654a25b6174d'); // albi@test.it
const USER_2 = new ObjectId('6a2047f5871b3496ebcdeed5'); // albi1@test.it

const PROJECTS = ['spese', 'frigo', 'regali', 'pingpong', 'sanremo', 'valigia'];
const now = new Date('2026-06-03T16:00:00.000Z');

const oid = (hex) => new ObjectId(hex);
const daysFromNow = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
const monthsAgo = (n) => new Date(Date.UTC(2026, 5 - n, 15, 12, 0, 0));
const demo = (doc) => ({ ...doc, seeded: true, demoSeed: 'albi-v1', createdAt: doc.createdAt || now, updatedAt: doc.updatedAt || now });
const byUser = (userId, doc) => demo({ user: userId, userId, owner: userId, createdBy: userId, updatedBy: userId, ...doc });

const collections = {
  users: [],

  spese_accounts: [
    byUser(USER_1, { _id: oid('770000000000000000000001'), name: 'Conto Corrente', type: 'bank', balance: 2450.75, currency: 'EUR', color: '#2563eb' }),
    byUser(USER_1, { _id: oid('770000000000000000000002'), name: 'Carta Prepagata', type: 'card', balance: 320.20, currency: 'EUR', color: '#f97316' }),
    byUser(USER_2, { _id: oid('770000000000000000000003'), name: 'Conto Personale', type: 'bank', balance: 980.00, currency: 'EUR', color: '#ec4899' })
  ],
  spese_movements: [
    byUser(USER_1, { _id: oid('770000000000000000000011'), accountId: oid('770000000000000000000001'), type: 'expense', amount: 12.50, category: 'Casa', priority: 'media', description: 'Detersivi e prodotti casa', date: daysFromNow(-7), paymentMethod: 'card' }),
    byUser(USER_1, { _id: oid('770000000000000000000012'), accountId: oid('770000000000000000000001'), type: 'expense', amount: 9.99, category: 'Abbonamenti', priority: 'bassa', description: 'Netflix', date: daysFromNow(-3), paymentMethod: 'card', recurringKey: 'netflix' }),
    byUser(USER_1, { _id: oid('770000000000000000000013'), accountId: oid('770000000000000000000001'), type: 'income', amount: 1450.00, category: 'Stipendio', priority: 'alta', description: 'Stipendio mensile', date: monthsAgo(0), paymentMethod: 'bank' }),
    byUser(USER_1, { _id: oid('770000000000000000000014'), accountId: oid('770000000000000000000002'), type: 'expense', amount: 43.20, category: 'Ristorante', priority: 'media', description: 'Cena fuori', date: daysFromNow(-12), paymentMethod: 'card' }),
    byUser(USER_2, { _id: oid('770000000000000000000015'), accountId: oid('770000000000000000000003'), type: 'expense', amount: 27.90, category: 'Spesa', priority: 'alta', description: 'Supermercato', date: daysFromNow(-2), paymentMethod: 'cash' })
  ],
  spese_budgets: [
    byUser(USER_1, { _id: oid('770000000000000000000021'), month: 6, year: 2026, category: 'Casa', limit: 250, spent: 120.45, warningThreshold: 80, currency: 'EUR' }),
    byUser(USER_1, { _id: oid('770000000000000000000022'), month: 6, year: 2026, category: 'Ristorante', limit: 120, spent: 98.70, warningThreshold: 80, currency: 'EUR' }),
    byUser(USER_2, { _id: oid('770000000000000000000023'), month: 6, year: 2026, category: 'Spesa', limit: 180, spent: 27.90, warningThreshold: 80, currency: 'EUR' })
  ],
  spese_recurring: [
    byUser(USER_1, { _id: oid('770000000000000000000031'), name: 'Netflix', amount: 9.99, category: 'Abbonamenti', frequency: 'monthly', dayOfMonth: 3, active: true, nextRunAt: daysFromNow(30), lastGeneratedAt: daysFromNow(-3) }),
    byUser(USER_1, { _id: oid('770000000000000000000032'), name: 'Spotify', amount: 10.99, category: 'Abbonamenti', frequency: 'monthly', dayOfMonth: 10, active: true, nextRunAt: daysFromNow(7) }),
    byUser(USER_2, { _id: oid('770000000000000000000033'), name: 'Palestra', amount: 35.00, category: 'Salute', frequency: 'monthly', dayOfMonth: 5, active: true, nextRunAt: daysFromNow(2) })
  ],
  spese_legends: [
    byUser(USER_1, { _id: oid('770000000000000000000041'), key: 'priority-high', label: 'Priorità alta', color: '#ef4444' }),
    byUser(USER_1, { _id: oid('770000000000000000000042'), key: 'priority-medium', label: 'Priorità media', color: '#f59e0b' })
  ],

  frigo_products: [
    byUser(USER_1, { _id: oid('771000000000000000000001'), name: 'Latte parzialmente scremato', quantity: 1, unit: 'L', category: 'Latticini', location: 'frigo', expiryDate: daysFromNow(2), status: 'in_scadenza', notes: 'Consumare entro il weekend' }),
    byUser(USER_1, { _id: oid('771000000000000000000002'), name: 'Uova', quantity: 6, unit: 'pz', category: 'Proteine', location: 'frigo', expiryDate: daysFromNow(8), status: 'ok' }),
    byUser(USER_1, { _id: oid('771000000000000000000003'), name: 'Pasta', quantity: 2, unit: 'kg', category: 'Dispensa', location: 'dispensa', expiryDate: daysFromNow(180), status: 'ok' }),
    byUser(USER_2, { _id: oid('771000000000000000000004'), name: 'Insalata', quantity: 1, unit: 'busta', category: 'Verdura', location: 'frigo', expiryDate: daysFromNow(1), status: 'urgente' })
  ],

  regali_events: [
    byUser(USER_1, { _id: oid('772000000000000000000001'), title: 'Compleanno Marta', name: 'Compleanno Marta', date: daysFromNow(18), budget: 80, notes: 'Preferisce libri e oggetti per la casa', visibility: 'friends' }),
    byUser(USER_1, { _id: oid('772000000000000000000002'), title: 'Natale famiglia', name: 'Natale famiglia', date: new Date('2026-12-24T18:00:00.000Z'), budget: 250, notes: 'Lista condivisa', visibility: 'private' }),
    byUser(USER_2, { _id: oid('772000000000000000000003'), title: 'Anniversario', name: 'Anniversario', date: daysFromNow(35), budget: 120, notes: 'Cena e piccolo regalo', visibility: 'public' })
  ],
  regali_products: [
    byUser(USER_1, { _id: oid('772000000000000000000011'), eventId: oid('772000000000000000000001'), title: 'Libro illustrato', name: 'Libro illustrato', price: 28.90, url: 'https://example.com/libro', imageUrl: '', status: 'available', category: 'Libri', visibility: 'friends' }),
    byUser(USER_1, { _id: oid('772000000000000000000012'), eventId: oid('772000000000000000000001'), title: 'Pianta da interno', name: 'Pianta da interno', price: 22.00, url: 'https://example.com/pianta', imageUrl: '', status: 'reserved', category: 'Casa', visibility: 'friends' }),
    byUser(USER_2, { _id: oid('772000000000000000000013'), eventId: oid('772000000000000000000003'), title: 'Cena degustazione', name: 'Cena degustazione', price: 75.00, url: '', imageUrl: '', status: 'available', category: 'Esperienze', visibility: 'public' })
  ],
  regali_reservations: [
    demo({ _id: oid('772000000000000000000021'), user: USER_2, userId: USER_2, productId: oid('772000000000000000000012'), eventId: oid('772000000000000000000001'), owner: USER_1, status: 'reserved', note: 'Lo prendo io', createdBy: USER_2 }),
    demo({ _id: oid('772000000000000000000022'), user: USER_1, userId: USER_1, productId: oid('772000000000000000000013'), eventId: oid('772000000000000000000003'), owner: USER_2, status: 'interested', note: 'Valuto con gli altri', createdBy: USER_1 })
  ],
  regali_purchases: [
    demo({ _id: oid('772000000000000000000031'), user: USER_2, userId: USER_2, productId: oid('772000000000000000000012'), eventId: oid('772000000000000000000001'), amount: 22.00, status: 'purchased', purchasedAt: daysFromNow(-1), createdBy: USER_2, owner: USER_1 })
  ],
  regali_wishlists: [
    byUser(USER_1, { _id: oid('772000000000000000000041'), title: 'La tua lista', privacy: 'friends', items: ['Libro illustrato', 'Pianta da interno', 'Set tazze'] }),
    byUser(USER_2, { _id: oid('772000000000000000000042'), title: 'Lista di albi1', privacy: 'public', items: ['Cena degustazione', 'Zaino weekend'] })
  ],

  pingpong_players: [
    byUser(USER_1, { _id: oid('773000000000000000000001'), name: 'Albi', userRef: USER_1, rating: 1420, wins: 8, losses: 3, hand: 'right' }),
    byUser(USER_2, { _id: oid('773000000000000000000002'), name: 'Albi 1', userRef: USER_2, rating: 1360, wins: 5, losses: 5, hand: 'left' }),
    demo({ _id: oid('773000000000000000000003'), name: 'Marta', rating: 1485, wins: 10, losses: 2, seeded: true })
  ],
  pingpong_matches: [
    demo({ _id: oid('773000000000000000000011'), playerA: oid('773000000000000000000001'), playerB: oid('773000000000000000000002'), scoreA: 3, scoreB: 1, winner: oid('773000000000000000000001'), playedAt: daysFromNow(-4), projectKey: 'pingpong', createdBy: USER_1, seeded: true }),
    demo({ _id: oid('773000000000000000000012'), playerA: oid('773000000000000000000001'), playerB: oid('773000000000000000000003'), scoreA: 2, scoreB: 3, winner: oid('773000000000000000000003'), playedAt: daysFromNow(-2), projectKey: 'pingpong', createdBy: USER_2, seeded: true })
  ],
  pingpong_tournaments: [
    demo({ _id: oid('773000000000000000000021'), name: 'Torneo Primavera', status: 'active', startDate: daysFromNow(-10), endDate: daysFromNow(20), players: [oid('773000000000000000000001'), oid('773000000000000000000002'), oid('773000000000000000000003')], createdBy: USER_1, seeded: true })
  ],
  pingpong_clubs: [
    demo({ _id: oid('773000000000000000000031'), name: 'ALBI Ping Pong Club', city: 'Pesaro', members: [USER_1, USER_2], createdBy: USER_1, seeded: true })
  ],
  pingpong_pairs: [
    demo({ _id: oid('773000000000000000000041'), name: 'Doppio ALBI', players: [oid('773000000000000000000001'), oid('773000000000000000000002')], wins: 3, losses: 1, createdBy: USER_1, seeded: true })
  ],
  pingpong_schedules: [
    demo({ _id: oid('773000000000000000000051'), title: 'Allenamento settimanale', date: daysFromNow(3), location: 'Palestra Comunale', participants: [USER_1, USER_2], createdBy: USER_1, seeded: true })
  ],
  pingpong_advanced_stats: [
    demo({ _id: oid('773000000000000000000061'), playerId: oid('773000000000000000000001'), month: 6, year: 2026, eloDelta: 34, winRate: 72.7, longestStreak: 4, createdBy: USER_1, seeded: true })
  ],

  sanremo_editions: [
    demo({ _id: oid('774000000000000000000001'), year: 2026, title: 'Sanremo 2026 Demo', status: 'active', createdBy: USER_1, seeded: true })
  ],
  sanremo_artists: [
    demo({ _id: oid('774000000000000000000011'), editionId: oid('774000000000000000000001'), name: 'Luna Blu', song: 'Notte elettrica', color: '#8b5cf6', votes: 18, average: 8.2, createdBy: USER_1, seeded: true }),
    demo({ _id: oid('774000000000000000000012'), editionId: oid('774000000000000000000001'), name: 'Marco Sole', song: 'Resta ancora', color: '#f59e0b', votes: 12, average: 7.4, createdBy: USER_1, seeded: true }),
    demo({ _id: oid('774000000000000000000013'), editionId: oid('774000000000000000000001'), name: 'Le Meteore', song: 'Gravità', color: '#ec4899', votes: 15, average: 7.9, createdBy: USER_2, seeded: true })
  ],
  sanremo_nights: [
    demo({ _id: oid('774000000000000000000021'), editionId: oid('774000000000000000000001'), name: 'Prima serata', date: daysFromNow(250), type: 'opening', createdBy: USER_1, seeded: true }),
    demo({ _id: oid('774000000000000000000022'), editionId: oid('774000000000000000000001'), name: 'Finale', date: daysFromNow(254), type: 'final', createdBy: USER_1, seeded: true })
  ],
  sanremo_votes: [
    demo({ _id: oid('774000000000000000000031'), user: USER_1, userId: USER_1, artistId: oid('774000000000000000000011'), score: 9, comment: 'Ritornello fortissimo', nightId: oid('774000000000000000000021'), createdBy: USER_1, seeded: true }),
    demo({ _id: oid('774000000000000000000032'), user: USER_2, userId: USER_2, artistId: oid('774000000000000000000013'), score: 8, comment: 'Molto radiofonica', nightId: oid('774000000000000000000021'), createdBy: USER_2, seeded: true })
  ],
  sanremo_predictions: [
    demo({ _id: oid('774000000000000000000041'), user: USER_1, userId: USER_1, winnerArtistId: oid('774000000000000000000011'), podium: [oid('774000000000000000000011'), oid('774000000000000000000013'), oid('774000000000000000000012')], createdBy: USER_1, seeded: true })
  ],
  sanremo_advanced_predictions: [
    demo({ _id: oid('774000000000000000000042'), user: USER_2, userId: USER_2, bestTextArtistId: oid('774000000000000000000013'), radioHitArtistId: oid('774000000000000000000012'), createdBy: USER_2, seeded: true })
  ],
  sanremo_reactions: [
    demo({ _id: oid('774000000000000000000051'), user: USER_1, userId: USER_1, artistId: oid('774000000000000000000011'), type: 'like', createdBy: USER_1, seeded: true }),
    demo({ _id: oid('774000000000000000000052'), user: USER_2, userId: USER_2, artistId: oid('774000000000000000000011'), type: 'fire', createdBy: USER_2, seeded: true })
  ],
  sanremo_activity_feed: [
    demo({ _id: oid('774000000000000000000061'), actor: USER_1, user: USER_1, type: 'vote', message: 'Albi ha votato Luna Blu', projectKey: 'sanremo', createdBy: USER_1, seeded: true }),
    demo({ _id: oid('774000000000000000000062'), actor: USER_2, user: USER_2, type: 'reaction', message: 'albi1 ha reagito a Luna Blu', projectKey: 'sanremo', createdBy: USER_2, seeded: true })
  ],
  sanremo_ranking_snapshots: [
    demo({ _id: oid('774000000000000000000071'), editionId: oid('774000000000000000000001'), label: 'Dopo prima serata', rankings: [{ artistId: oid('774000000000000000000011'), position: 1, average: 8.2 }, { artistId: oid('774000000000000000000013'), position: 2, average: 7.9 }], createdBy: USER_1, seeded: true })
  ],
  sanremo_social_ranking_snapshots: [
    demo({ _id: oid('774000000000000000000081'), editionId: oid('774000000000000000000001'), label: 'Social buzz', rankings: [{ artistId: oid('774000000000000000000011'), reactions: 22 }, { artistId: oid('774000000000000000000013'), reactions: 17 }], createdBy: USER_1, seeded: true })
  ],

  valigia_presets: [
    byUser(USER_1, { _id: oid('775000000000000000000001'), name: 'Weekend mare', destinationType: 'mare', days: 3, items: ['Costume', 'Telo mare', 'Crema solare', 'Caricatore'] }),
    byUser(USER_2, { _id: oid('775000000000000000000002'), name: 'Viaggio lavoro', destinationType: 'business', days: 2, items: ['Camicia', 'Notebook', 'Caricatore', 'Documenti'] })
  ],
  valigia_trips: [
    byUser(USER_1, { _id: oid('775000000000000000000011'), title: 'Weekend a Rimini', destination: 'Rimini', startDate: daysFromNow(12), endDate: daysFromNow(15), travelers: 2, items: [{ name: 'Costume', packed: false }, { name: 'Caricatore', packed: true }, { name: 'Documento', packed: true }], weatherHint: 'Sole e vento leggero' }),
    byUser(USER_2, { _id: oid('775000000000000000000012'), title: 'Roma lavoro', destination: 'Roma', startDate: daysFromNow(22), endDate: daysFromNow(24), travelers: 1, items: [{ name: 'Notebook', packed: true }, { name: 'Camicia', packed: false }], weatherHint: 'Caldo' })
  ],
  valigia_settings: [
    byUser(USER_1, { _id: oid('775000000000000000000021'), defaultCurrency: 'EUR', defaultChecklistMode: 'smart', preferredTransport: 'auto' }),
    byUser(USER_2, { _id: oid('775000000000000000000022'), defaultCurrency: 'EUR', defaultChecklistMode: 'minimal', preferredTransport: 'treno' })
  ],

  shared_notifications: [
    byUser(USER_1, { _id: oid('776000000000000000000001'), title: 'Budget quasi superato', message: 'Hai raggiunto l\'80% del budget Ristorante.', type: 'warning', projectKey: 'spese', read: false }),
    byUser(USER_1, { _id: oid('776000000000000000000002'), title: 'Prodotto in scadenza', message: 'Latte scade tra 2 giorni.', type: 'info', projectKey: 'frigo', read: false }),
    byUser(USER_2, { _id: oid('776000000000000000000003'), title: 'Regalo prenotato', message: 'Hai prenotato un regalo per Compleanno Marta.', type: 'success', projectKey: 'regali', read: true })
  ],
  shared_user_preferences: [
    byUser(USER_1, { _id: oid('776000000000000000000011'), theme: 'dark', onboardingCompleted: true, favorites: ['spese', 'frigo', 'regali'], widgets: ['spese-month', 'frigo-expiring', 'notifications'], projectFilters: { spese: { category: 'Casa' }, frigo: { sort: 'expiryDate' } } }),
    byUser(USER_2, { _id: oid('776000000000000000000012'), theme: 'light', onboardingCompleted: false, favorites: ['regali', 'sanremo'], widgets: ['gift-lists', 'sanremo-ranking'], projectFilters: { regali: { visibility: 'public' } } })
  ],
  shared_activity_logs: [
    demo({ _id: oid('776000000000000000000021'), actor: USER_1, user: USER_1, projectKey: 'spese', action: 'create', entity: 'movement', entityId: oid('770000000000000000000012'), message: 'Creata spesa Netflix', createdBy: USER_1, seeded: true, createdAt: daysFromNow(-3), updatedAt: daysFromNow(-3) }),
    demo({ _id: oid('776000000000000000000022'), actor: USER_2, user: USER_2, projectKey: 'regali', action: 'reserve', entity: 'product', entityId: oid('772000000000000000000012'), message: 'Prenotata Pianta da interno', createdBy: USER_2, seeded: true, createdAt: daysFromNow(-1), updatedAt: daysFromNow(-1) })
  ],
  shared_global_chat_messages: [
    demo({ _id: oid('776000000000000000000031'), user: USER_1, userId: USER_1, text: 'Ho caricato qualche dato demo per provare ALBI.', room: 'global', createdBy: USER_1, seeded: true }),
    demo({ _id: oid('776000000000000000000032'), user: USER_2, userId: USER_2, text: 'Perfetto, provo regali e Sanremo.', room: 'global', createdBy: USER_2, seeded: true })
  ],
  access_requests: [
    demo({ _id: oid('776000000000000000000041'), user: USER_2, userId: USER_2, email: 'albi1@test.it', projectKey: 'spese', status: 'pending', message: 'Vorrei accedere al progetto Spese.', createdBy: USER_2, seeded: true })
  ],
  project_roles: [
    demo({ _id: oid('776000000000000000000051'), user: USER_1, userId: USER_1, projectKey: 'spese', role: 'admin', createdBy: USER_1, seeded: true }),
    demo({ _id: oid('776000000000000000000052'), user: USER_2, userId: USER_2, projectKey: 'regali', role: 'editor', createdBy: USER_1, seeded: true })
  ],
  saved_filters: [
    byUser(USER_1, { _id: oid('776000000000000000000061'), projectKey: 'spese', name: 'Casa questo mese', filters: { category: 'Casa', month: 6, year: 2026 } }),
    byUser(USER_2, { _id: oid('776000000000000000000062'), projectKey: 'regali', name: 'Liste pubbliche', filters: { visibility: 'public' } })
  ]
};

async function ensureUsers(db) {
  const projectRolesAdmin = Object.fromEntries(PROJECTS.map((p) => [p, 'admin']));
  const projectRolesEditor = Object.fromEntries(PROJECTS.map((p) => [p, p === 'spese' ? 'viewer' : 'editor']));

  await db.collection('users').updateOne(
    { _id: USER_1 },
    {
      $setOnInsert: {
        _id: USER_1,
        email: 'albi@test.it',
        passwordHash: '$2b$10$jXsz.uKXo5bexlGZQ/aTDutz/25pU/xSbsCI303AWcQNNxXnKA1Qy',
        role: 'user',
        createdAt: new Date('2026-06-01T10:47:52.193Z')
      },
      $set: {
        allowedProjects: PROJECTS,
        projectRoles: projectRolesAdmin,
        updatedAt: now
      }
    },
    { upsert: true }
  );

  await db.collection('users').updateOne(
    { _id: USER_2 },
    {
      $setOnInsert: {
        _id: USER_2,
        email: 'albi1@test.it',
        passwordHash: '$2b$10$uG97PTY.jdozyo6XuexmFOih4Zbi/mHGbQfb5o9tG6icRstmoPrCS',
        role: 'user',
        createdAt: new Date('2026-06-03T15:27:49.031Z')
      },
      $set: {
        allowedProjects: PROJECTS,
        projectRoles: projectRolesEditor,
        updatedAt: now
      }
    },
    { upsert: true }
  );
}

async function createIndexes(db) {
  const indexOps = [
    ['users', { email: 1 }, { unique: true, sparse: true }],
    ['spese_movements', { userId: 1, date: -1 }],
    ['spese_budgets', { userId: 1, year: 1, month: 1, category: 1 }],
    ['spese_recurring', { userId: 1, active: 1, nextRunAt: 1 }],
    ['frigo_products', { userId: 1, expiryDate: 1 }],
    ['regali_products', { owner: 1, visibility: 1 }],
    ['regali_events', { owner: 1, date: 1 }],
    ['pingpong_matches', { playedAt: -1 }],
    ['sanremo_votes', { artistId: 1, userId: 1 }],
    ['valigia_trips', { userId: 1, startDate: 1 }],
    ['shared_notifications', { userId: 1, read: 1, createdAt: -1 }],
    ['shared_activity_logs', { projectKey: 1, createdAt: -1 }]
  ];

  for (const [collection, keys, options = {}] of indexOps) {
    try {
      await db.collection(collection).createIndex(keys, options);
    } catch (err) {
      console.warn(`Indice non creato su ${collection}: ${err.message}`);
    }
  }
}

async function seed() {
  await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
  const db = mongoose.connection.db;
  console.log(`Connesso a MongoDB: ${MONGO_URI} / db=${DB_NAME}`);

  await ensureUsers(db);
  console.log('Utenti demo verificati/aggiornati: albi@test.it, albi1@test.it');

  let total = 0;
  for (const [collectionName, docs] of Object.entries(collections)) {
    if (collectionName === 'users' || !docs.length) continue;

    if (CLEAN) {
      await db.collection(collectionName).deleteMany({ seeded: true, demoSeed: 'albi-v1' });
      await db.collection(collectionName).deleteMany({ seeded: true, demoSeed: { $exists: false } });
    }

    const result = await db.collection(collectionName).insertMany(docs, { ordered: false });
    total += result.insertedCount;
    console.log(`✓ ${collectionName}: ${result.insertedCount} documenti`);
  }

  await createIndexes(db);
  console.log(`\nSeed completato. Documenti demo inseriti: ${total}`);
  console.log('Login demo: albi@test.it e albi1@test.it con le password già presenti nel tuo database.');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('\nErrore seed:', err);
  try { await mongoose.disconnect(); } catch (_) {}
  process.exit(1);
});
