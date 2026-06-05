import mongoose from 'mongoose';
import { ValigiaTrip } from '../models/valigiaTrip.model.js';
import { ValigiaSettings } from '../models/valigiaSettings.model.js';
import { ValigiaPreset } from '../models/valigiaPreset.model.js';
import { generatePackingList } from '../services/packingRules.service.js';
import { enrichAnswersWithWeather } from '../services/weather.service.js';
import { User } from '../../../shared/models/User.js';

function userId(req) {
  return req.user?.sub || req.user?._id || req.user?.id;
}

function asObjectId(id) {
  return new mongoose.Types.ObjectId(String(id));
}

function isAdmin(req) {
  return req.user?.role === 'admin';
}

function isOwner(trip, req) {
  return trip && String(trip.userId) === String(userId(req));
}

function sharedEntry(trip, req) {
  return trip?.sharedWith?.find((entry) => String(entry.userId) === String(userId(req)));
}

function canRead(trip, req) {
  return Boolean(trip && (isAdmin(req) || isOwner(trip, req) || sharedEntry(trip, req)));
}

function canEdit(trip, req) {
  if (!trip) return false;
  if (isAdmin(req) || isOwner(trip, req)) return true;
  return sharedEntry(trip, req)?.role === 'editor';
}

function canManage(trip, req) {
  return Boolean(trip && (isAdmin(req) || isOwner(trip, req)));
}

function normalizeItem(item) {
  return {
    key: item.key,
    label: item.label,
    qty: Number(item.qty ?? 1),
    category: item.category || 'extra',
    checked: Boolean(item.checked),
    custom: Boolean(item.custom),
    suggestedBy: Array.isArray(item.suggestedBy) ? item.suggestedBy : [],
    notes: item.notes || '',
    weightGrams: Number(item.weightGrams || 0),
    volumeLiters: Number(item.volumeLiters || 0),
  };
}


function buildWeatherHint(answers = {}) {
  const season = answers.season || '';
  const destinationType = answers.destinationType || '';
  const flags = answers.weather || {};
  const hints = [];
  if (flags.rain || season === 'autunno') hints.push('possibile pioggia: ombrello o giacca impermeabile');
  if (flags.hot || season === 'estate' || destinationType === 'mare') hints.push('caldo/sole: crema solare, cappello e borraccia');
  if (flags.cold || season === 'inverno' || destinationType === 'montagna') hints.push('freddo: felpa, giacca pesante e scarpe adatte');
  return hints.length ? hints.join('; ') : 'Meteo non collegato a provider esterno: checklist generata con stagione e destinazione.';
}

function estimateTrip(trip) {
  const totals = (trip.items || []).reduce(
    (acc, item) => {
      const qty = Number(item.qty || 0);
      acc.weightGrams += Number(item.weightGrams || 0) * qty;
      acc.volumeLiters += Number(item.volumeLiters || 0) * qty;
      return acc;
    },
    { weightGrams: 0, volumeLiters: 0 }
  );

  return {
    ...totals,
    weightKg: Math.round((totals.weightGrams / 1000) * 10) / 10,
    volumeLiters: Math.round(totals.volumeLiters * 10) / 10,
  };
}

function emitTrip(req, trip, eventName, extra = {}) {
  const io = req.app.get('io');
  if (!io || !trip) return;

  const payload = { trip, ...extra };
  const recipients = new Set([String(trip.userId), ...(trip.sharedWith || []).map((entry) => String(entry.userId))]);

  for (const id of recipients) {
    io.to(`user:${id}`).emit(eventName, payload);
  }
}

async function findShareUser(identifier) {
  const value = String(identifier || '').trim().toLowerCase();
  if (!value) return null;

  if (value.includes('@')) {
    return User.findOne({ email: value }).select('_id email').lean();
  }

  const users = await User.find({ email: new RegExp(`^${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}@`, 'i') })
    .select('_id email')
    .limit(2)
    .lean();

  return users.length === 1 ? users[0] : null;
}

async function loadAuthorizedTrip(req, permission = 'read') {
  const trip = await ValigiaTrip.findById(req.params.id);
  const allowed = permission === 'manage' ? canManage(trip, req) : permission === 'edit' ? canEdit(trip, req) : canRead(trip, req);
  return allowed ? trip : null;
}

export async function generateTrip(req, res, next) {
  try {
    const enriched = await enrichAnswersWithWeather(req.body);
    const items = generatePackingList(enriched.answers).map(normalizeItem);
    res.json({ items, estimate: estimateTrip({ items }), weatherHint: buildWeatherHint(enriched.answers), weatherInfo: enriched.weatherInfo });
  } catch (err) {
    next(err);
  }
}

export async function createTrip(req, res, next) {
  try {
    const settings = await ValigiaSettings.findOne({ userId: userId(req) }).lean();
    const answers = {
      ...req.body,
      style: req.body.style || settings?.defaultStyle || 'standard',
      luggageType: req.body.luggageType || settings?.defaultLuggageType || 'grande',
    };
    const enriched = await enrichAnswersWithWeather(answers);
    const items = generatePackingList(enriched.answers).map(normalizeItem);
    const trip = await ValigiaTrip.create({ userId: userId(req), answers: enriched.answers, items, notes: req.body.notes || '', weatherHint: enriched.weatherInfo?.summary || buildWeatherHint(enriched.answers), weatherInfo: enriched.weatherInfo });

    emitTrip(req, trip.toObject(), 'valigia:trip-created');
    res.status(201).json({ trip, estimate: estimateTrip(trip) });
  } catch (err) {
    next(err);
  }
}

export async function listTrips(req, res, next) {
  try {
    const id = asObjectId(userId(req));
    const filter = isAdmin(req) ? {} : { $or: [{ userId: id }, { 'sharedWith.userId': id }] };
    const trips = await ValigiaTrip.find(filter)
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ trips });
  } catch (err) {
    next(err);
  }
}

export async function getTrip(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'read');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    // Compatibilità con viaggi creati prima dell'integrazione meteo:
    // se esiste una città ma non c'è ancora weatherInfo, lo calcoliamo al primo accesso.
    if (!trip.weatherInfo && trip.answers?.destinationCity) {
      const enriched = await enrichAnswersWithWeather(trip.answers);
      trip.answers = enriched.answers;
      trip.weatherHint = enriched.weatherInfo?.summary || buildWeatherHint(enriched.answers);
      trip.weatherInfo = enriched.weatherInfo;
      await trip.save();
    }

    res.json({ trip, estimate: estimateTrip(trip) });
  } catch (err) {
    next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'edit');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    if (req.body.answers) trip.answers = req.body.answers;
    if (typeof req.body.notes === 'string') trip.notes = req.body.notes;
    if (req.body.answers || req.body.regenerate) {
      const enriched = await enrichAnswersWithWeather(trip.answers);
      trip.answers = enriched.answers;
      if (req.body.regenerate) trip.items = generatePackingList(enriched.answers).map(normalizeItem);
      trip.weatherHint = enriched.weatherInfo?.summary || buildWeatherHint(enriched.answers);
      trip.weatherInfo = enriched.weatherInfo;
    }

    await trip.save();
    emitTrip(req, trip.toObject(), 'valigia:trip-updated');
    res.json({ trip, estimate: estimateTrip(trip) });
  } catch (err) {
    next(err);
  }
}

export async function updateItems(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'edit');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    trip.items = Array.isArray(req.body.items) ? req.body.items.map(normalizeItem) : trip.items;
    await trip.save();

    emitTrip(req, trip.toObject(), 'valigia:trip-updated');
    res.json({ trip, estimate: estimateTrip(trip) });
  } catch (err) {
    next(err);
  }
}

export async function checkItem(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'edit');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    const item = trip.items.id(req.body.itemId);
    if (!item) return res.status(404).json({ message: 'Oggetto non trovato' });

    item.checked = Boolean(req.body.checked);
    await trip.save();

    emitTrip(req, trip.toObject(), 'valigia:trip-updated');
    res.json({ trip, estimate: estimateTrip(trip) });
  } catch (err) {
    next(err);
  }
}

export async function duplicateTrip(req, res, next) {
  try {
    const source = await loadAuthorizedTrip(req, 'read');
    if (!source) return res.status(404).json({ message: 'Viaggio non trovato' });

    const trip = await ValigiaTrip.create({
      userId: userId(req),
      answers: { ...(typeof source.answers.toObject === 'function' ? source.answers.toObject() : source.answers), title: `${source.answers.title} - copia` },
      items: source.items.map((item) => ({ ...normalizeItem(item), checked: false })),
      notes: source.notes || '',
    });

    emitTrip(req, trip.toObject(), 'valigia:trip-created');
    res.status(201).json({ trip, estimate: estimateTrip(trip) });
  } catch (err) {
    next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'manage');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    const deleted = trip.toObject();
    await trip.deleteOne();

    emitTrip(req, deleted, 'valigia:trip-deleted', { tripId: String(deleted._id) });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function shareTrip(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'manage');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    const target = await findShareUser(req.body.identifier || req.body.email || req.body.username);
    if (!target) return res.status(404).json({ message: 'Utente non trovato. Usa email completa o username univoco.' });
    if (String(target._id) === String(trip.userId)) return res.status(400).json({ message: 'La valigia è già tua.' });

    const role = req.body.role === 'viewer' ? 'viewer' : 'editor';
    const existing = trip.sharedWith.find((entry) => String(entry.userId) === String(target._id));
    if (existing) {
      existing.role = role;
      existing.email = target.email;
    } else {
      trip.sharedWith.push({ userId: target._id, email: target.email, role });
    }

    await trip.save();
    emitTrip(req, trip.toObject(), 'valigia:trip-shared', { sharedWith: target.email });
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function unshareTrip(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'manage');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    const targetId = String(req.params.userId || '');
    trip.sharedWith = trip.sharedWith.filter((entry) => String(entry.userId) !== targetId);

    await trip.save();
    emitTrip(req, trip.toObject(), 'valigia:trip-shared');
    res.json({ trip });
  } catch (err) {
    next(err);
  }
}

export async function getSettings(req, res, next) {
  try {
    const settings = await ValigiaSettings.findOneAndUpdate(
      { userId: userId(req) },
      { $setOnInsert: { userId: userId(req) } },
      { new: true, upsert: true }
    ).lean();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const payload = {
      defaultStyle: req.body.defaultStyle,
      defaultLuggageType: req.body.defaultLuggageType,
      includeWeightEstimate: Boolean(req.body.includeWeightEstimate),
      reminderDaysBefore: Number(req.body.reminderDaysBefore ?? 2),
    };
    const settings = await ValigiaSettings.findOneAndUpdate({ userId: userId(req) }, payload, {
      new: true,
      upsert: true,
      runValidators: true,
    }).lean();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function listPresets(req, res, next) {
  try {
    const presets = await ValigiaPreset.find({ $or: [{ global: true }, { userId: userId(req) }] })
      .sort({ global: -1, name: 1 })
      .lean();
    res.json({ presets });
  } catch (err) {
    next(err);
  }
}

export async function createPreset(req, res, next) {
  try {
    const preset = await ValigiaPreset.create({
      userId: userId(req),
      name: req.body.name,
      description: req.body.description || '',
      items: Array.isArray(req.body.items) ? req.body.items.map(normalizeItem) : [],
    });
    res.status(201).json({ preset });
  } catch (err) {
    next(err);
  }
}

export async function deletePreset(req, res, next) {
  try {
    const preset = await ValigiaPreset.findById(req.params.id);
    if (!preset || (!isAdmin(req) && String(preset.userId) !== String(userId(req)))) {
      return res.status(404).json({ message: 'Preset non trovato' });
    }

    await preset.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function exportTripJson(req, res, next) {
  try {
    const trip = await loadAuthorizedTrip(req, 'read');
    if (!trip) return res.status(404).json({ message: 'Viaggio non trovato' });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="valigia-${trip._id}.json"`);
    res.json({ trip, estimate: estimateTrip(trip) });
  } catch (err) {
    next(err);
  }
}
