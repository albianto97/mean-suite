import express from 'express';
import multer from 'multer';
import { uploadFileFilter, importUploadLimits } from '../../../middleware/upload-guard.js';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { requireAuth, requireProjectAccess, requireProjectRole } from '../../../middleware/auth.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { SpeseMovementModel } from '../../projects/spese/models/spese-movement.model.js';
import { normalizeDescription, getLegendMap, attachLegend } from '../../projects/spese/services/spese.services.js';
import { RegaliEvent, RegaliGiftProduct } from '../../projects/regali/models/regali-advanced.model.js';
import { logActivity } from '../activity/activity-log.service.js';
import { notifyUser } from '../notifications/notifications.service.js';

const router = express.Router();
const MAX_IMPORT_ROWS = 1000;
const upload = multer({ storage: multer.memoryStorage(), limits: importUploadLimits, fileFilter: uploadFileFilter });

router.param('projectKey', (req, _res, next, projectKey) => {
  req.projectKey = projectKey;
  next();
});
router.use('/:projectKey', requireAuth, requireProjectAccess, requireProjectRole('editor'));

function n(value, fallback = 0) {
  const parsed = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
}
function str(value, fallback = '') { return String(value ?? fallback).trim(); }
function asDate(value, fallback = new Date()) {
  const d = value ? new Date(value) : fallback;
  return Number.isNaN(d.getTime()) ? fallback : d;
}

async function importSpese(rows, userId) {
  const Movement = SpeseMovementModel();
  const legendMap = await getLegendMap();
  const valid = [];
  const errors = [];
  rows.forEach((row, index) => {
    const description = normalizeDescription(row.description || row.descrizione || row.nome || row.name || '');
    if (!description) return errors.push({ row: index + 1, error: 'descrizione mancante' });
    if (!legendMap.has(description.toLowerCase())) return errors.push({ row: index + 1, error: `descrizione non presente in legenda: ${description}` });
    valid.push({
      userId,
      description,
      amount: n(row.amount ?? row.importo ?? row.valore),
      date: asDate(row.date ?? row.data),
      notes: str(row.notes ?? row.note),
    });
  });
  const created = valid.length ? await Movement.insertMany(valid, { ordered: false }) : [];
  return { created: created.map(doc => attachLegend(doc.toObject(), legendMap)), errors };
}

async function importFrigo(rows, userId) {
  const Product = FrigoProductModel();
  const docs = rows.map(row => ({
    name: str(row.name ?? row.nome ?? row.prodotto, 'Prodotto'),
    description: str(row.description ?? row.descrizione),
    quantity: n(row.quantity ?? row.quantita, 1),
    minQuantity: n(row.minQuantity ?? row.scortaMinima, 0),
    unit: str(row.unit ?? row.unita, 'pz'),
    category: str(row.category ?? row.categoria),
    location: ['frigo', 'freezer', 'dispensa'].includes(str(row.location ?? row.posizione)) ? str(row.location ?? row.posizione) : 'frigo',
    expiryDate: asDate(row.expiryDate ?? row.scadenza ?? row.dataScadenza),
    notes: str(row.notes ?? row.note),
    inShoppingList: ['true', '1', 'si', 'sì'].includes(str(row.inShoppingList ?? row.listaSpesa).toLowerCase()),
    createdBy: userId,
    owner: userId,
    sharedWith: [],
    visibility: 'private',
  })).filter(d => d.name);
  const created = docs.length ? await Product.insertMany(docs, { ordered: false }) : [];
  return { created, errors: [] };
}

async function importRegali(rows, userId) {
  const eventDocs = [];
  const productDocs = [];
  rows.forEach(row => {
    const type = str(row.type ?? row.tipo, 'wishlist').toLowerCase();
    if (type.includes('event')) {
      eventDocs.push({
        userId,
        owner: userId,
        createdBy: userId,
        name: str(row.name ?? row.nome ?? row.evento, 'Evento'),
        date: asDate(row.date ?? row.data),
        owner: userId,
        createdBy: userId,
      });
    } else {
      productDocs.push({
        userId,
        owner: userId,
        createdBy: userId,
        name: str(row.title ?? row.name ?? row.nome ?? row.regalo, 'Idea regalo'),
        description: str(row.description ?? row.descrizione),
        price: n(row.price ?? row.prezzo, 0),
        quantity: n(row.quantity ?? row.quantita, 1),
      });
    }
  });
  const [events, products] = await Promise.all([
    eventDocs.length ? RegaliEvent.insertMany(eventDocs, { ordered: false }) : [],
    productDocs.length ? RegaliGiftProduct.insertMany(productDocs, { ordered: false }) : [],
  ]);
  return { created: { events, products }, errors: [] };
}

async function runImport(projectKey, rows, userId) {
  if (projectKey === 'spese') return importSpese(rows, userId);
  if (projectKey === 'frigo') return importFrigo(rows, userId);
  if (projectKey === 'regali') return importRegali(rows, userId);
  throw Object.assign(new Error('Import non disponibile per questo progetto'), { status: 400 });
}

router.post('/:projectKey/csv', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'File CSV mancante' });
    const rows = parse(req.file.buffer.toString('utf8'), { columns: true, skip_empty_lines: true, trim: true });
    if (rows.length > MAX_IMPORT_ROWS) return res.status(400).json({ error: 'Troppe righe', message: `Limite massimo ${MAX_IMPORT_ROWS} righe per import.` });
    const result = await runImport(req.params.projectKey, rows, req.user.sub);
    await logActivity(req, { projectKey: req.params.projectKey, action: 'import:csv', entityType: 'import', message: `Import CSV: ${rows.length} righe` });
    await notifyUser(req.user.sub, { projectKey: req.params.projectKey, title: 'Import completato', message: `Importate ${rows.length} righe`, meta: { type: 'import_csv', rows: rows.length } });
    res.json({ rows: rows.length, ...result });
  } catch (e) { next(e); }
});

router.post('/:projectKey/json', async (req, res, next) => {
  try {
    const { rows } = z.object({ rows: z.array(z.record(z.string(),z.any())).min(1).max(MAX_IMPORT_ROWS) }).parse(req.body);
    const result = await runImport(req.params.projectKey, rows, req.user.sub);
    await logActivity(req, { projectKey: req.params.projectKey, action: 'import:excel-json', entityType: 'import', message: `Import Excel/JSON: ${rows.length} righe` });
    await notifyUser(req.user.sub, { projectKey: req.params.projectKey, title: 'Import completato', message: `Importate ${rows.length} righe`, meta: { type: 'import_json', rows: rows.length } });
    res.json({ rows: rows.length, ...result });
  } catch (e) { next(e); }
});

export default router;
