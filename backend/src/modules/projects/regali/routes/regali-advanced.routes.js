import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth, requireProjectAccess } from '../../../../middleware/auth.js';
import { User } from '../../../shared/models/User.js';
import { RegaliEvent, RegaliPurchase, RegaliWishlist } from '../models/regali-advanced.model.js';
import { logActivity } from '../../../shared/activity/activity-log.service.js';
import { SpeseMovementModel } from '../../spese/models/spese-movement.model.js';
import { notifyUser } from '../../../shared/notifications/notifications.service.js';
import { moveToTrash } from '../../../shared/trash/trash.service.js';

const router = Router();

router.use((req, _res, next) => {
  req.projectKey = 'regali';
  next();
});
router.use(requireAuth, requireProjectAccess);

function toId(value) {
  return mongoose.Types.ObjectId.isValid(String(value || '')) ? new mongoose.Types.ObjectId(String(value)) : null;
}
function currentId(req) { return new mongoose.Types.ObjectId(String(req.user.sub)); }
function isAdmin(req) { return req.user?.role === 'admin'; }
function publicOrAccessible(req, ownerId) {
  if (isAdmin(req)) return ownerId ? { owner: ownerId } : {};
  const me = currentId(req);
  const base = ownerId ? { owner: ownerId } : {};
  return {
    ...base,
    $or: [
      { visibility: 'public' },
      { owner: me },
      { createdBy: me },
      { participants: me },
      { 'sharedWith.userId': me },
    ],
  };
}
function ownerOnly(req) {
  if (isAdmin(req)) return {};
  const me = currentId(req);
  return { $or: [{ owner: me }, { createdBy: me }, { userId: me }] };
}
function normalizeOwnable(req, body, defaults = {}) {
  const me = currentId(req);
  return { ...defaults, ...body, userId: me, owner: me, createdBy: me };
}
function emitRegali(req, eventName, payload) {
  req.app.get('io')?.to('project:regali').emit(eventName, payload);
}
function isWishlistOwner(wishlist, req) {
  const me = String(req.user.sub);
  return [wishlist?.owner, wishlist?.createdBy, wishlist?.userId].some((value) => String(value || '') === me);
}
function normalizeReservationUserId(reservation) {
  return String(reservation?.userId?._id || reservation?.userId || '');
}
function itemReservedQuantity(item) {
  const modern = (item?.reservations || []).reduce((sum, r) => sum + Number(r.quantity || 0), 0);
  return modern || (item?.reservedBy ? 1 : 0);
}
function sanitizeWishlistForUser(wishlist, req) {
  const plain = typeof wishlist?.toObject === 'function' ? wishlist.toObject() : { ...(wishlist || {}) };
  const me = String(req.user.sub);
  const ownerView = isWishlistOwner(plain, req);
  const adminView = isAdmin(req);
  plain.items = (plain.items || []).map((item) => {
    const quantity = Math.max(1, Number(item.quantity || 1));
    const reservedQuantity = itemReservedQuantity(item);
    const availableQuantity = Math.max(0, quantity - reservedQuantity);
    const myReservation = (item.reservations || []).find((r) => normalizeReservationUserId(r) === me) || (String(item.reservedBy || '') === me ? { quantity: 1, status: 'reserved' } : null);
    const base = {
      ...item,
      quantity,
      reservedQuantity,
      availableQuantity,
      myReservedQuantity: myReservation ? Number(myReservation.quantity || 0) : 0,
      isReservedByMe: Boolean(myReservation),
      status: availableQuantity <= 0 ? 'reserved' : (item.status === 'received' || item.status === 'archived' ? item.status : 'wanted'),
    };

    if (ownerView) {
      // Il proprietario vede sempre la disponibilità massima, senza sapere se/quanto è stato prenotato.
      return { ...base, status: item.status === 'received' || item.status === 'archived' ? item.status : 'wanted', reservedBy: null, reservations: [], reservedQuantity: 0, availableQuantity: quantity, myReservedQuantity: 0, isReservedByMe: false };
    }

    if (!adminView) {
      // Gli altri utenti vedono solo disponibilità residua e la propria prenotazione, non chi ha prenotato altro.
      return { ...base, reservedBy: null, reservations: myReservation ? [{ quantity: Number(myReservation.quantity || 0), status: myReservation.status }] : [] };
    }

    return base;
  });
  return plain;
}
function sanitizeWishlistsForUser(wishlists, req) {
  return (wishlists || []).map((wishlist) => sanitizeWishlistForUser(wishlist, req));
}

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find({ allowedProjects: 'regali' }).select('_id email role').sort({ email: 1 }).lean();
    res.json({ users: users.map(u => ({ _id: String(u._id), email: u.email, role: u.role, isMe: String(u._id) === String(req.user.sub) })) });
  } catch (e) { next(e); }
});

// Eventi: per impostazione sono pubblici tra gli utenti che hanno accesso al progetto Regali.
router.get('/events', async (req, res, next) => {
  try {
    const ownerId = toId(req.query.userId);
    const events = await RegaliEvent.find(publicOrAccessible(req, ownerId)).sort({ date: 1 }).lean();
    res.json({ events, ownerId: ownerId ? String(ownerId) : null });
  } catch (e) { next(e); }
});

router.post('/events', async (req, res, next) => {
  try {
    const event = await RegaliEvent.create(normalizeOwnable(req, req.body, { visibility: req.body.visibility || 'public' }));
    await logActivity(req, { projectKey: 'regali', action: 'event:create', entityType: 'event', entityId: event._id, message: `Creato evento regalo: ${event.name || 'senza nome'}` });
    emitRegali(req, 'regali:event-created', { event });
    res.status(201).json({ event });
  } catch (e) { next(e); }
});

router.patch('/events/:id', async (req, res, next) => {
  try {
    const event = await RegaliEvent.findOneAndUpdate({ _id: req.params.id, ...ownerOnly(req) }, req.body, { new: true, runValidators: true });
    if (!event) return res.status(404).json({ error: 'Evento non trovato' });
    await logActivity(req, { projectKey: 'regali', action: 'event:update', entityType: 'event', entityId: event._id, message: `Aggiornato evento regalo: ${event.name || ''}` });
    emitRegali(req, 'regali:event-updated', { event });
    res.json({ event });
  } catch (e) { next(e); }
});

router.delete('/events/:id', async (req, res, next) => {
  try {
    const event = await RegaliEvent.findOneAndDelete({ _id: req.params.id, ...ownerOnly(req) }).lean();
    if (!event) return res.status(404).json({ error: 'Evento non trovato' });
    await moveToTrash(req, { projectKey: 'regali', entityType: 'event', entityId: event._id, title: event.name, snapshot: event });
    emitRegali(req, 'regali:event-deleted', { eventId: String(event._id) });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Liste regalo: catalogo desideri associato al singolo utente, visibile agli altri per default.
router.get('/wishlists', async (req, res, next) => {
  try {
    const ownerId = toId(req.query.userId);
    const wishlists = await RegaliWishlist.find(publicOrAccessible(req, ownerId)).sort({ updatedAt: -1 }).lean();
    res.json({ wishlists: sanitizeWishlistsForUser(wishlists, req), ownerId: ownerId ? String(ownerId) : null });
  } catch (e) { next(e); }
});

router.post('/wishlists', async (req, res, next) => {
  try {
    const wishlist = await RegaliWishlist.create(normalizeOwnable(req, req.body, { visibility: req.body.visibility || 'public' }));
    await logActivity(req, { projectKey: 'regali', action: 'wishlist:create', entityType: 'wishlist', entityId: wishlist._id, message: `Creata lista regalo: ${wishlist.title || 'senza titolo'}` });
    emitRegali(req, 'regali:wishlist-created', { wishlist });
    res.status(201).json({ wishlist: sanitizeWishlistForUser(wishlist, req) });
  } catch (e) { next(e); }
});

router.patch('/wishlists/:id', async (req, res, next) => {
  try {
    const wishlist = await RegaliWishlist.findOneAndUpdate({ _id: req.params.id, ...ownerOnly(req) }, req.body, { new: true, runValidators: true });
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });
    await logActivity(req, { projectKey: 'regali', action: 'wishlist:update', entityType: 'wishlist', entityId: wishlist._id, message: `Aggiornata lista regalo: ${wishlist.title || ''}` });
    emitRegali(req, 'regali:wishlist-updated', { wishlist });
    res.json({ wishlist: sanitizeWishlistForUser(wishlist, req) });
  } catch (e) { next(e); }
});

router.delete('/wishlists/:id', async (req, res, next) => {
  try {
    const wishlist = await RegaliWishlist.findOneAndDelete({ _id: req.params.id, ...ownerOnly(req) }).lean();
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });
    await moveToTrash(req, { projectKey: 'regali', entityType: 'wishlist', entityId: wishlist._id, title: wishlist.title, snapshot: wishlist });
    emitRegali(req, 'regali:wishlist-deleted', { wishlistId: String(wishlist._id) });
    res.json({ ok: true });
  } catch (e) { next(e); }
});



router.post('/wishlists/:id/items', async (req, res, next) => {
  try {
    const payload = {
      name: String(req.body.name || '').trim(),
      description: req.body.description || '',
      url: req.body.url || '',
      imageUrl: req.body.imageUrl || '',
      price: Number(req.body.price || 0),
      quantity: Math.max(1, Number.parseInt(req.body.quantity, 10) || 1),
      notes: req.body.notes || '',
      status: 'wanted',
      reservedBy: null,
      reservations: [],
    };
    if (!payload.name) return res.status(400).json({ error: 'Nome regalo obbligatorio' });

    const wishlist = await RegaliWishlist.findOneAndUpdate(
      { _id: req.params.id, ...ownerOnly(req) },
      { $push: { items: payload } },
      { new: true, runValidators: true }
    );
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });
    await logActivity(req, { projectKey: 'regali', action: 'wishlist:item:create', entityType: 'wishlist', entityId: wishlist._id, message: `Aggiunto regalo alla lista: ${payload.name}` });
    emitRegali(req, 'regali:wishlist-updated', { wishlist });
    const sanitized = sanitizeWishlistForUser(wishlist, req);
    res.status(201).json({ wishlist: sanitized, item: sanitized.items[sanitized.items.length - 1] });
  } catch (e) { next(e); }
});

router.patch('/wishlists/:id/items/:itemId', async (req, res, next) => {
  try {
    const set = {};
    for (const key of ['name', 'description', 'url', 'imageUrl', 'price', 'quantity', 'notes', 'status']) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) set[`items.$.${key}`] = req.body[key];
    }
    if (set['items.$.name'] !== undefined) set['items.$.name'] = String(set['items.$.name']).trim();
    if (set['items.$.quantity'] !== undefined) set['items.$.quantity'] = Math.max(1, Number.parseInt(set['items.$.quantity'], 10) || 1);
    const wishlist = await RegaliWishlist.findOneAndUpdate(
      { _id: req.params.id, 'items._id': req.params.itemId, ...ownerOnly(req) },
      { $set: set },
      { new: true, runValidators: true }
    );
    if (!wishlist) return res.status(404).json({ error: 'Regalo non trovato' });
    emitRegali(req, 'regali:wishlist-updated', { wishlist });
    res.json({ wishlist: sanitizeWishlistForUser(wishlist, req) });
  } catch (e) { next(e); }
});


router.post('/wishlists/:id/items/:itemId/reserve', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin vede e gestisce le liste, ma non può prenotare regali" });
    const wishlist = await RegaliWishlist.findOne({ _id: req.params.id, ...publicOrAccessible(req) });
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });
    if (isWishlistOwner(wishlist, req)) return res.status(403).json({ error: 'Non puoi prenotare un regalo della tua lista' });

    const item = wishlist.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ error: 'Regalo non trovato' });

    const requestedQuantity = Math.max(1, Number.parseInt(req.body?.quantity, 10) || 1);
    const maxQuantity = Math.max(1, Number(item.quantity || 1));
    const reservedQuantity = itemReservedQuantity(item);
    const existing = (item.reservations || []).find((r) => normalizeReservationUserId(r) === String(req.user.sub));
    const currentMine = existing ? Number(existing.quantity || 0) : 0;
    const available = maxQuantity - reservedQuantity + currentMine;
    if (requestedQuantity > available) {
      return res.status(409).json({ error: `Quantità non disponibile. Disponibili: ${Math.max(0, available)}` });
    }

    if (existing) {
      existing.quantity = requestedQuantity;
      existing.status = existing.status || 'reserved';
    } else {
      item.reservations.push({ userId: currentId(req), quantity: requestedQuantity, status: 'reserved' });
    }
    item.reservedBy = null;
    item.status = itemReservedQuantity(item) >= maxQuantity ? 'reserved' : 'wanted';
    await wishlist.save();

    await logActivity(req, { projectKey: 'regali', action: 'wishlist:item:reserve', entityType: 'wishlist', entityId: wishlist._id, message: `Prenotate ${requestedQuantity} unità di un regalo da una lista` });
    emitRegali(req, 'regali:wishlist-updated', { wishlist: sanitizeWishlistForUser(wishlist, req) });
    res.json({ wishlist: sanitizeWishlistForUser(wishlist, req) });
  } catch (e) { next(e); }
});


router.post('/wishlists/:id/items/:itemId/buy', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin vede e gestisce le liste, ma non può acquistare/prenotare regali" });
    const wishlist = await RegaliWishlist.findOne({ _id: req.params.id, ...publicOrAccessible(req) });
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });
    if (isWishlistOwner(wishlist, req)) return res.status(403).json({ error: 'Non puoi acquistare un regalo della tua lista' });

    const item = wishlist.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ error: 'Regalo non trovato' });
    const requestedQuantity = Math.max(1, Number.parseInt(req.body?.quantity, 10) || 1);
    const maxQuantity = Math.max(1, Number(item.quantity || 1));
    const reservedQuantity = itemReservedQuantity(item);
    const existing = (item.reservations || []).find((r) => normalizeReservationUserId(r) === String(req.user.sub));
    const currentMine = existing ? Number(existing.quantity || 0) : 0;
    const available = maxQuantity - reservedQuantity + currentMine;
    if (requestedQuantity > available) return res.status(409).json({ error: `Quantità non disponibile. Disponibili: ${Math.max(0, available)}` });

    if (existing) {
      existing.quantity = requestedQuantity;
      existing.status = 'bought';
      existing.boughtAt = new Date();
    } else {
      item.reservations.push({ userId: currentId(req), quantity: requestedQuantity, status: 'bought', boughtAt: new Date() });
    }
    item.reservedBy = null;
    item.status = itemReservedQuantity(item) >= maxQuantity ? 'reserved' : 'wanted';
    await wishlist.save();

    const unitAmount = Number(req.body.amount ?? item.price ?? 0);
    const totalAmount = unitAmount * requestedQuantity;
    const purchase = await RegaliPurchase.create({
      wishlistId: wishlist._id,
      itemId: item._id,
      userId: currentId(req),
      owner: wishlist.owner,
      status: 'bought',
      notes: req.body.notes || '',
      amount: totalAmount,
      quantity: requestedQuantity,
    });

    let movement = null;
    const hasSpese = (req.user?.allowedProjects || []).includes('spese');
    if (hasSpese && totalAmount > 0) {
      const Movement = SpeseMovementModel();
      movement = await Movement.create({
        userId: currentId(req),
        description: req.body.description || `Regalo: ${item.name}`,
        amount: totalAmount,
        date: req.body.date ? new Date(req.body.date) : new Date(),
        notes: `Acquisto regalo: ${item.name} x${requestedQuantity}`,
      });
      await notifyUser(currentId(req), {
        projectKey: 'spese',
        title: 'Spesa regalo registrata',
        message: `${item.name} x${requestedQuantity}: € ${totalAmount.toFixed(2)}`,
        meta: { type: 'gift_purchase_expense', wishlistId: String(wishlist._id), itemId: String(item._id), movementId: String(movement._id) },
      });
    }

    await logActivity(req, { projectKey: 'regali', action: 'wishlist:item:buy', entityType: 'wishlist', entityId: wishlist._id, message: 'Acquistato regalo da una lista', meta: { purchaseId: String(purchase._id), movementId: movement ? String(movement._id) : null } });
    emitRegali(req, 'regali:wishlist-updated', { wishlist: sanitizeWishlistForUser(wishlist, req) });
    res.json({ wishlist: sanitizeWishlistForUser(wishlist, req), purchase, movement, expenseCreated: Boolean(movement) });
  } catch (e) { next(e); }
});

router.delete('/wishlists/:id/items/:itemId/reserve', async (req, res, next) => {
  try {
    if (isAdmin(req)) return res.status(403).json({ error: "L'admin non può modificare prenotazioni come acquirente" });
    const wishlist = await RegaliWishlist.findOne({ _id: req.params.id, ...publicOrAccessible(req) });
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });

    const item = wishlist.items.id(req.params.itemId);
    if (!item) return res.status(404).json({ error: 'Regalo non trovato' });
    const before = item.reservations?.length || 0;
    item.reservations = (item.reservations || []).filter((r) => normalizeReservationUserId(r) !== String(req.user.sub));
    if ((item.reservations?.length || 0) === before) return res.status(403).json({ error: 'Non hai prenotazioni su questo regalo' });
    item.reservedBy = null;
    item.status = itemReservedQuantity(item) >= Math.max(1, Number(item.quantity || 1)) ? 'reserved' : 'wanted';
    await wishlist.save();

    await logActivity(req, { projectKey: 'regali', action: 'wishlist:item:unreserve', entityType: 'wishlist', entityId: wishlist._id, message: 'Annullata prenotazione regalo' });
    emitRegali(req, 'regali:wishlist-updated', { wishlist: sanitizeWishlistForUser(wishlist, req) });
    res.json({ wishlist: sanitizeWishlistForUser(wishlist, req) });
  } catch (e) { next(e); }
});

router.delete('/wishlists/:id/items/:itemId', async (req, res, next) => {
  try {
    const wishlist = await RegaliWishlist.findOneAndUpdate(
      { _id: req.params.id, ...ownerOnly(req) },
      { $pull: { items: { _id: req.params.itemId } } },
      { new: true }
    );
    if (!wishlist) return res.status(404).json({ error: 'Lista non trovata' });
    emitRegali(req, 'regali:wishlist-updated', { wishlist });
    res.json({ ok: true, wishlist: sanitizeWishlistForUser(wishlist, req) });
  } catch (e) { next(e); }
});

router.post('/purchases', async (req, res, next) => {
  try {
    const purchase = await RegaliPurchase.create({ ...req.body, userId: req.user.sub });
    await logActivity(req, { projectKey: 'regali', action: 'purchase:create', entityType: 'purchase', entityId: purchase._id, message: 'Aggiornato stato acquisto regalo' });
    res.status(201).json({ purchase });
  } catch (e) { next(e); }
});

router.post('/parse-link', async (req, res) => {
  const url = String(req.body.url || '');
  res.json({ parsed: { url, domain: url ? new URL(url).hostname : null, title: null, image: null, price: null }, note: 'Parsing base. Per Amazon/negozi reali serve scraping consentito o API ufficiale.' });
});

export default router;
