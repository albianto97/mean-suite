import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth, requireProjectAccess } from '../../../../middleware/auth.js';
import { User } from '../../../shared/models/User.js';
import { RegaliEvent, RegaliGiftProduct, RegaliGiftReservation } from '../models/regali-advanced.model.js';
import { logActivity } from '../../../shared/activity/activity-log.service.js';
import { SpeseMovementModel } from '../../spese/models/spese-movement.model.js';
import { notifyUser } from '../../../shared/notifications/notifications.service.js';
import { moveToTrash } from '../../../shared/trash/trash.service.js';

const router = Router();

router.use((req, _res, next) => { req.projectKey = 'regali'; next(); });
router.use(requireAuth, requireProjectAccess);

function toId(value) { return mongoose.Types.ObjectId.isValid(String(value || '')) ? new mongoose.Types.ObjectId(String(value)) : null; }
function currentId(req) { return new mongoose.Types.ObjectId(String(req.user.sub)); }
function isAdmin(req) { return req.user?.role === 'admin'; }
function isOwner(doc, req) { return [doc?.owner, doc?.createdBy, doc?.userId].some((v) => String(v || '') === String(req.user.sub)); }
function normalizeOwnable(req, body = {}) { const me = currentId(req); return { ...body, userId: me, owner: me, createdBy: me }; }
function emitRegali(req, eventName, payload) { req.app.get('io')?.to('project:regali').emit(eventName, payload); }
function eventVisibilityQuery(req, ownerId = null) {
  const base = ownerId ? { owner: ownerId } : {};
  if (isAdmin(req)) return base;
  const me = currentId(req);
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return { ...base, $or: [{ owner: me }, { createdBy: me }, { date: { $gte: cutoff } }] };
}
async function productReservationStats(productIds, req) {
  const ids = productIds.map((id) => new mongoose.Types.ObjectId(String(id)));
  const totalsRaw = await RegaliGiftReservation.aggregate([
    { $match: { productId: { $in: ids } } },
    { $group: { _id: '$productId', reservedQuantity: { $sum: '$quantity' } } },
  ]);
  const mineRaw = await RegaliGiftReservation.find({ productId: { $in: ids }, userId: currentId(req) }).lean();
  const totals = new Map(totalsRaw.map((r) => [String(r._id), Number(r.reservedQuantity || 0)]));
  const mine = new Map(mineRaw.map((r) => [String(r.productId), r]));
  return { totals, mine };
}
async function sanitizeProducts(products, req) {
  const plain = products.map((p) => (typeof p.toObject === 'function' ? p.toObject() : p));
  if (!plain.length) return [];
  const { totals, mine } = await productReservationStats(plain.map((p) => p._id), req);
  return plain.map((product) => {
    const quantity = Math.max(1, Number(product.quantity || 1));
    const reservedQuantity = totals.get(String(product._id)) || 0;
    const myReservation = mine.get(String(product._id)) || null;
    const ownerView = isOwner(product, req);
    const base = {
      ...product,
      quantity,
      availableQuantity: Math.max(0, quantity - reservedQuantity),
      myReservedQuantity: myReservation ? Number(myReservation.quantity || 0) : 0,
      myReservationStatus: myReservation?.status || null,
      isReservedByMe: Boolean(myReservation),
    };
    if (ownerView) {
      return { ...base, availableQuantity: quantity, reservedQuantity: 0, myReservedQuantity: 0, myReservationStatus: null, isReservedByMe: false };
    }
    if (isAdmin(req)) return { ...base, reservedQuantity };
    return { ...base, reservedQuantity: undefined };
  });
}
async function reservationAvailable(product, req, requestedQuantity) {
  const total = await RegaliGiftReservation.aggregate([
    { $match: { productId: product._id } },
    { $group: { _id: '$productId', reservedQuantity: { $sum: '$quantity' } } },
  ]);
  const existing = await RegaliGiftReservation.findOne({ productId: product._id, userId: currentId(req) });
  const reservedQuantity = Number(total?.[0]?.reservedQuantity || 0);
  const currentMine = Number(existing?.quantity || 0);
  const max = Math.max(1, Number(product.quantity || 1));
  const availableForMe = max - reservedQuantity + currentMine;
  return { existing, availableForMe, ok: requestedQuantity <= availableForMe };
}

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find({ allowedProjects: 'regali' }).select('_id email role').sort({ email: 1 }).lean();
    res.json({ users: users.map((u) => ({ _id: String(u._id), email: u.email, role: u.role, isMe: String(u._id) === String(req.user.sub) })) });
  } catch (e) { next(e); }
});

router.get('/events', async (req, res, next) => {
  try {
    const ownerId = toId(req.query.userId);
    const events = await RegaliEvent.find(eventVisibilityQuery(req, ownerId)).sort({ date: 1 }).lean();
    res.json({ events, ownerId: ownerId ? String(ownerId) : null });
  } catch (e) { next(e); }
});

router.post('/events', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin è supervisore: vede gli eventi ma non ne crea come utente Regali" });
    const payload = { name: String(req.body.name || '').trim(), date: req.body.date, notes: req.body.notes || '' };
    if (!payload.name || !payload.date) return res.status(400).json({ error: 'Nome e data evento obbligatori' });
    const event = await RegaliEvent.create(normalizeOwnable(req, payload));
    await logActivity(req, { projectKey: 'regali', action: 'event:create', entityType: 'event', entityId: event._id, message: `Creato evento regalo: ${event.name}` });
    emitRegali(req, 'regali:event-created', { event });
    res.status(201).json({ event });
  } catch (e) { next(e); }
});

router.patch('/events/:id', async (req, res, next) => {
  try {
    const event = await RegaliEvent.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Evento non trovato' });
    if (!isOwner(event, req)) return res.status(403).json({ error: 'Solo chi ha creato evento può modificarlo' });
    for (const key of ['name', 'date', 'notes']) if (Object.prototype.hasOwnProperty.call(req.body, key)) event[key] = req.body[key];
    await event.save();
    emitRegali(req, 'regali:event-updated', { event });
    res.json({ event });
  } catch (e) { next(e); }
});

router.delete('/events/:id', async (req, res, next) => {
  try {
    const event = await RegaliEvent.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Evento non trovato' });
    if (!isOwner(event, req)) return res.status(403).json({ error: 'Solo chi ha creato evento può cancellarlo' });
    const snapshot = event.toObject();
    await event.deleteOne();
    await moveToTrash(req, { projectKey: 'regali', entityType: 'event', entityId: snapshot._id, title: snapshot.name, snapshot });
    emitRegali(req, 'regali:event-deleted', { eventId: String(snapshot._id) });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.get('/products', async (req, res, next) => {
  try {
    const ownerId = toId(req.query.userId);
    const query = ownerId ? { owner: ownerId } : {};
    const products = await RegaliGiftProduct.find(query).sort({ updatedAt: -1 }).lean();
    res.json({ products: await sanitizeProducts(products, req), ownerId: ownerId ? String(ownerId) : null });
  } catch (e) { next(e); }
});

router.post('/products', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin vede tutti i prodotti ma non crea desideri personali" });
    const payload = {
      name: String(req.body.name || '').trim(),
      description: req.body.description || '',
      url: req.body.url || req.body.link || '',
      imageUrl: req.body.imageUrl || '',
      price: Number(req.body.price || 0),
      quantity: Math.max(1, Number.parseInt(req.body.quantity, 10) || 1),
      notes: req.body.notes || '',
    };
    if (!payload.name) return res.status(400).json({ error: 'Nome prodotto obbligatorio' });
    const product = await RegaliGiftProduct.create(normalizeOwnable(req, payload));
    await logActivity(req, { projectKey: 'regali', action: 'product:create', entityType: 'product', entityId: product._id, message: `Aggiunto prodotto desiderato: ${product.name}` });
    emitRegali(req, 'regali:product-created', { product });
    res.status(201).json({ product: (await sanitizeProducts([product], req))[0] });
  } catch (e) { next(e); }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const product = await RegaliGiftProduct.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Prodotto non trovato' });
    if (!isOwner(product, req)) return res.status(403).json({ error: 'Solo chi ha inserito prodotto può modificarlo' });
    for (const key of ['name', 'description', 'url', 'imageUrl', 'price', 'quantity', 'notes']) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) product[key] = key === 'quantity' ? Math.max(1, Number.parseInt(req.body[key], 10) || 1) : req.body[key];
    }
    await product.save();
    emitRegali(req, 'regali:product-updated', { product });
    res.json({ product: (await sanitizeProducts([product], req))[0] });
  } catch (e) { next(e); }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const product = await RegaliGiftProduct.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Prodotto non trovato' });
    if (!isOwner(product, req)) return res.status(403).json({ error: 'Solo chi ha inserito prodotto può eliminarlo' });
    const snapshot = product.toObject();
    await RegaliGiftReservation.deleteMany({ productId: product._id });
    await product.deleteOne();
    await moveToTrash(req, { projectKey: 'regali', entityType: 'product', entityId: snapshot._id, title: snapshot.name, snapshot });
    emitRegali(req, 'regali:product-deleted', { productId: String(snapshot._id) });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.get('/reservations', async (req, res, next) => {
  try {
    const query = isAdmin(req) ? {} : { userId: currentId(req) };
    const reservations = await RegaliGiftReservation.find(query).populate('productId').sort({ updatedAt: -1 }).lean();
    const safe = reservations.filter((r) => r.productId).map((r) => ({
      _id: String(r._id),
      productId: String(r.productId._id),
      productOwner: String(r.productOwner),
      userId: String(r.userId),
      quantity: r.quantity,
      status: r.status,
      boughtAt: r.boughtAt,
      notes: r.notes,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      product: r.productId,
    }));
    res.json({ reservations: safe });
  } catch (e) { next(e); }
});

router.post('/products/:id/reserve', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin è solo supervisore e non può prenotare" });
    const product = await RegaliGiftProduct.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Prodotto non trovato' });
    if (isOwner(product, req)) return res.status(403).json({ error: 'Non puoi prenotare un prodotto che hai inserito tu' });
    const quantity = Math.max(1, Number.parseInt(req.body.quantity, 10) || 1);
    const { existing, availableForMe, ok } = await reservationAvailable(product, req, quantity);
    if (!ok) return res.status(409).json({ error: `Quantità non disponibile. Disponibili: ${Math.max(0, availableForMe)}` });
    const reservation = existing || new RegaliGiftReservation({ productId: product._id, productOwner: product.owner, userId: currentId(req) });
    reservation.quantity = quantity;
    reservation.status = req.body.status === 'bought' ? 'bought' : 'reserved';
    reservation.boughtAt = reservation.status === 'bought' ? new Date() : null;
    reservation.notes = req.body.notes || reservation.notes || '';
    await reservation.save();
    await logActivity(req, { projectKey: 'regali', action: 'product:reserve', entityType: 'product', entityId: product._id, message: `Prenotato prodotto regalo x${quantity}` });
    emitRegali(req, 'regali:product-reserved', { productId: String(product._id) });
    res.json({ product: (await sanitizeProducts([product], req))[0], reservation });
  } catch (e) { next(e); }
});

router.post('/products/:id/buy', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin è solo supervisore e non può acquistare/prenotare" });
    const product = await RegaliGiftProduct.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Prodotto non trovato' });
    if (isOwner(product, req)) return res.status(403).json({ error: 'Non puoi acquistare un prodotto che hai inserito tu' });
    const quantity = Math.max(1, Number.parseInt(req.body.quantity, 10) || 1);
    const { existing, availableForMe, ok } = await reservationAvailable(product, req, quantity);
    if (!ok) return res.status(409).json({ error: `Quantità non disponibile. Disponibili: ${Math.max(0, availableForMe)}` });
    const reservation = existing || new RegaliGiftReservation({ productId: product._id, productOwner: product.owner, userId: currentId(req) });
    reservation.quantity = quantity;
    reservation.status = 'bought';
    reservation.boughtAt = new Date();
    reservation.notes = req.body.notes || reservation.notes || '';
    await reservation.save();

    let movement = null;
    const unitAmount = Number(req.body.amount ?? product.price ?? 0);
    const totalAmount = unitAmount * quantity;
    const hasSpese = (req.user?.allowedProjects || []).includes('spese');
    if (hasSpese && totalAmount > 0) {
      const Movement = SpeseMovementModel();
      movement = await Movement.create({
        userId: currentId(req),
        description: req.body.description || `Regalo: ${product.name}`,
        amount: totalAmount,
        date: req.body.date ? new Date(req.body.date) : new Date(),
        notes: `Acquisto regalo: ${product.name} x${quantity}`,
      });
      await notifyUser(currentId(req), { projectKey: 'spese', title: 'Spesa regalo registrata', message: `${product.name} x${quantity}: € ${totalAmount.toFixed(2)}`, meta: { type: 'gift_purchase_expense', productId: String(product._id), movementId: String(movement._id) } });
    }
    await logActivity(req, { projectKey: 'regali', action: 'product:buy', entityType: 'product', entityId: product._id, message: `Segnato acquisto regalo x${quantity}` });
    emitRegali(req, 'regali:product-bought', { productId: String(product._id) });
    res.json({ product: (await sanitizeProducts([product], req))[0], reservation, movement, expenseCreated: Boolean(movement) });
  } catch (e) { next(e); }
});

router.delete('/products/:id/reserve', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin non ha prenotazioni personali" });
    const product = await RegaliGiftProduct.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Prodotto non trovato' });
    const reservation = await RegaliGiftReservation.findOneAndDelete({ productId: product._id, userId: currentId(req) });
    if (!reservation) return res.status(404).json({ error: 'Prenotazione non trovata' });
    await logActivity(req, { projectKey: 'regali', action: 'product:unreserve', entityType: 'product', entityId: product._id, message: 'Rimossa prenotazione regalo' });
    emitRegali(req, 'regali:product-unreserved', { productId: String(product._id) });
    res.json({ ok: true, product: (await sanitizeProducts([product], req))[0] });
  } catch (e) { next(e); }
});

// Endpoint legacy: restituiscono forma compatibile ma vuota per spingere la nuova UI prodotti/prenotazioni.
router.get('/wishlists', async (_req, res) => res.json({ wishlists: [], ownerId: null, deprecated: true }));
router.post('/wishlists', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products' }));
router.patch('/wishlists/:id', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products' }));
router.delete('/wishlists/:id', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products' }));
router.post('/wishlists/:id/items', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products' }));
router.patch('/wishlists/:id/items/:itemId', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products' }));
router.delete('/wishlists/:id/items/:itemId', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products' }));
router.post('/wishlists/:id/items/:itemId/reserve', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products/:id/reserve' }));
router.delete('/wishlists/:id/items/:itemId/reserve', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products/:id/reserve' }));
router.post('/wishlists/:id/items/:itemId/buy', async (_req, res) => res.status(410).json({ error: 'Wishlist dismessa: usare /products/:id/buy' }));

router.post('/parse-link', async (req, res) => {
  const url = String(req.body.url || '');
  res.json({ parsed: { url, domain: url ? new URL(url).hostname : null, title: null, image: null, price: null }, note: 'Parsing base. Per negozi reali serve API ufficiale o scraping consentito.' });
});

export default router;
