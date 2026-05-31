import { ValigiaTrip } from '../models/valigiaTrip.model.js';
import { generatePackingList } from '../services/packingRules.service.js';

function userId(req) {
  return req.user?.sub || req.user?._id || req.user?.id;
}

function assertOwner(trip, req) {
  if (!trip) return false;
  if (req.user?.role === 'admin') return true;
  return String(trip.userId) === String(userId(req));
}

function emitToUser(req, eventName, payload) {
  const io = req.app?.get('io');
  const uid = userId(req);

  if (!io || !uid) return;

  io.to(`user:${uid}`).emit(eventName, payload);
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
      answers,
      items,
      notes: req.body.notes || '',
    });

    emitToUser(req, 'valigia:trip-created', { trip });

    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function listTrips(req, res, next) {
  try {
    const trips = await ValigiaTrip.find({ userId: userId(req) }).sort({ createdAt: -1 }).lean();
    res.json({ trips });
  } catch (err) {
    next(err);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!assertOwner(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!assertOwner(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    if (req.body.answers) trip.answers = req.body.answers;
    if (typeof req.body.notes === 'string') trip.notes = req.body.notes;
    if (req.body.regenerate) trip.items = generatePackingList(trip.answers);

    await trip.save();

    emitToUser(req, 'valigia:trip-updated', { trip });

    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function updateItems(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!assertOwner(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    trip.items = Array.isArray(req.body.items) ? req.body.items : trip.items;

    await trip.save();

    emitToUser(req, 'valigia:trip-updated', { trip });

    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function checkItem(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!assertOwner(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    const item = trip.items.id(req.body.itemId);
    if (!item) return res.status(404).json({ message: 'Oggetto non trovato' });

    item.checked = Boolean(req.body.checked);

    await trip.save();

    emitToUser(req, 'valigia:trip-updated', { trip });

    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function duplicateTrip(req, res, next) {
  try {
    const source = await ValigiaTrip.findById(req.params.id).lean();
    if (!source || String(source.userId) !== String(userId(req))) {
      return res.status(404).json({ message: 'Viaggio non trovato' });
    }

    const trip = await ValigiaTrip.create({
      userId: userId(req),
      answers: { ...source.answers, title: `${source.answers.title} - copia` },
      items: source.items.map(({ _id, ...item }) => ({ ...item, checked: false })),
      notes: source.notes || '',
    });

    emitToUser(req, 'valigia:trip-duplicated', { trip });

    res.status(201).json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await ValigiaTrip.findById(req.params.id);
    if (!assertOwner(trip, req)) return res.status(404).json({ message: 'Viaggio non trovato' });

    const tripId = String(trip._id);

    await trip.deleteOne();

    emitToUser(req, 'valigia:trip-deleted', { tripId });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}
