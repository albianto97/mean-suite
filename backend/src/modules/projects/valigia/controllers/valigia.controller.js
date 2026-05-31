import mongoose from 'mongoose';
import { ValigiaTrip } from '../models/valigiaTrip.model.js';
import { generatePackingList } from '../services/packingRules.service.js';
import { User } from '../../../shared/models/User.js';

function userId(req) {
  return req.user?.sub || req.user?._id || req.user?.id;
}

function normalizeId(id) {
  return String(id || '');
}

function isOwner(trip, req) {
  return Boolean(trip) && normalizeId(trip.userId) === normalizeId(userId(req));
}

function isSharedWith(trip, req) {
  const uid = normalizeId(userId(req));
  return Boolean(trip?.sharedWith?.some((entry) => normalizeId(entry.userId) === uid));
}

function canRead(trip, req) {
  if (!trip) return false;
  if (req.user?.role === 'admin') return true;
  return isOwner(trip, req) || isSharedWith(trip, req);
}

function canWrite(trip, req) {
  if (!trip) return false;
  if (req.user?.role === 'admin') return true;
  return isOwner(trip, req) || isSharedWith(trip, req);
}

function canManageSharing(trip, req) {
  if (!trip) return false;
  if (req.user?.role === 'admin') return true;
  return isOwner(trip, req);
}

function tripUserIds(trip) {
  const ids = new Set();
  if (trip?.userId) ids.add(normalizeId(trip.userId));
  for (const entry of trip?.sharedWith || []) {
    if (entry?.userId) ids.add(normalizeId(entry.userId));
  }
  return [...ids].filter(Boolean);
}

function emitToTripUsers(req, trip, eventName, payload) {
  const io = req.app?.get('io');
  if (!io || !trip) return;

  for (const uid of tripUserIds(trip)) {
    io.to(`user:${uid}`).emit(eventName, payload);
  }
}

async function findUserByUsernameOrEmail(identifier) {
  const value = String(identifier || '').trim().toLowerCase();
  if (!value) return null;

  if (value.includes('@')) {
    return User.findOne({ email: value }).select('_id email').lean();
  }

  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return User.findOne({ email: new RegExp(`^${escaped}@`, 'i') }).select('_id email').lean();
}

function sharedUsers(trip) {
  return (trip?.sharedWith || []).map((entry) => ({
    userId: String(entry.userId),
    email: entry.email,
    sharedAt: entry.sharedAt,
  }));
}

export async function generateTrip(req, res, next) {
  try {
    const items = generatePackingList(req.body);
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

export async function createTrip(req, res, next) {
  try {
    const answers = req.body;
    const items = generatePackingList(answers);
    const trip = await ValigiaTrip.create({
      userId: userId(req),
      sharedWith: [],
      answers,
      items,
      notes: req.body.notes || '',
    });

    emitToTripUsers(req, trip, 'valigia:trip-created', { trip });
    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function listTrips(req, res, next) {
  try {
    const uid = userId(req);
    const filter =
      req.user?.role === 'admin'
        ? {}
        : {
            $or: [
              { userId: uid },
              { 'sharedWith.userId': new mongoose.Types.ObjectId(uid) },
            ],
          };

    const trips = await ValigiaTrip.find(filter).sort({ updatedAt: -1, createdAt: -1 }).lean();
    res.json({ trips });
  } catch (err) {
    next(err);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!canRead(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!canWrite(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    if (req.body.answers) trip.answers = req.body.answers;
    if (typeof req.body.notes === 'string') trip.notes = req.body.notes;
    if (req.body.regenerate) trip.items = generatePackingList(trip.answers);

    await trip.save();

    emitToTripUsers(req, trip, 'valigia:trip-updated', { trip });
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function updateItems(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!canWrite(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    trip.items = Array.isArray(req.body.items) ? req.body.items : trip.items;
    await trip.save();

    emitToTripUsers(req, trip, 'valigia:trip-updated', { trip });
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function checkItem(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!canWrite(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    const item = trip.items.id(req.body.itemId);
    if (!item) return res.status(404).json({ message: 'Oggetto non trovato' });

    item.checked = Boolean(req.body.checked);
    await trip.save();

    emitToTripUsers(req, trip, 'valigia:trip-updated', { trip });
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function duplicateTrip(req, res, next) {
  try {
    const source = await ValigiaTrip.findById(req.params.id).lean();
    if (!canRead(source, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    const trip = await ValigiaTrip.create({
      userId: userId(req),
      sharedWith: [],
      answers: { ...source.answers, title: `${source.answers.title} - copia` },
      items: source.items.map(({ _id, ...item }) => ({ ...item, checked: false })),
      notes: source.notes || '',
    });

    emitToTripUsers(req, trip, 'valigia:trip-duplicated', { trip });
    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!canManageSharing(trip, req)) {
      return res.status(403).json({ message: 'Solo il proprietario può eliminare questo viaggio.' });
    }

    const tripId = String(trip._id);
    const recipients = tripUserIds(trip);
    const io = req.app?.get('io');

    await trip.deleteOne();

    if (io) {
      for (const uid of recipients) io.to(`user:${uid}`).emit('valigia:trip-deleted', { tripId });
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function shareTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!canManageSharing(trip, req)) {
      return res.status(403).json({ message: 'Solo il proprietario può condividere questo viaggio.' });
    }

    const target = await findUserByUsernameOrEmail(req.body.username || req.body.email || req.body.identifier);
    if (!target) return res.status(404).json({ message: 'Utente non trovato.' });
    if (normalizeId(target._id) === normalizeId(trip.userId)) {
      return res.status(400).json({ message: 'Il proprietario ha già accesso al viaggio.' });
    }

    const alreadyShared = trip.sharedWith.some((entry) => normalizeId(entry.userId) === normalizeId(target._id));
    if (!alreadyShared) {
      trip.sharedWith.push({ userId: target._id, email: target.email });
      await trip.save();
    }

    emitToTripUsers(req, trip, 'valigia:trip-shared', { trip, sharedWith: sharedUsers(trip) });
    res.json({ trip, sharedWith: sharedUsers(trip) });
  } catch (err) {
    next(err);
  }
}

export async function unshareTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!canManageSharing(trip, req)) {
      return res.status(403).json({ message: 'Solo il proprietario può rimuovere una condivisione.' });
    }

    const targetId = normalizeId(req.params.userId);
    trip.sharedWith = trip.sharedWith.filter((entry) => normalizeId(entry.userId) !== targetId);
    await trip.save();

    const io = req.app?.get('io');
    if (io && targetId) io.to(`user:${targetId}`).emit('valigia:trip-deleted', { tripId: String(trip._id) });
    emitToTripUsers(req, trip, 'valigia:trip-shared', { trip, sharedWith: sharedUsers(trip) });

    res.json({ trip, sharedWith: sharedUsers(trip) });
  } catch (err) {
    next(err);
  }
}
