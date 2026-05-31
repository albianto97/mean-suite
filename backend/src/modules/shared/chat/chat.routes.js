import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { requireAuth } from '../../../middleware/auth.js';
import { ChatMessage } from './chat-message.model.js';
import { User } from '../models/User.js';
import { notifyUser } from '../notifications/notifications.service.js';

const router = Router();
const limiter = rateLimit({ windowMs: 60_000, limit: 40 });

router.use(requireAuth);

const ONE_HOUR = 60 * 60 * 1000;

function objectIdOrNull(value) {
  if (!value || !mongoose.Types.ObjectId.isValid(value)) return null;
  return new mongoose.Types.ObjectId(value);
}

function visibleFilter(userId) {
  return {
    expiresAt: { $gt: new Date() },
    $or: [
      { targetType: 'global' },
      { targetType: 'broadcast' },
      { targetType: { $exists: false } },
      { userId },
      { recipientId: userId },
    ],
  };
}

function conversationFilter(currentUserId, otherUserId) {
  return {
    expiresAt: { $gt: new Date() },
    targetType: 'user',
    $or: [
      { userId: currentUserId, recipientId: otherUserId },
      { userId: otherUserId, recipientId: currentUserId },
    ],
  };
}

function globalFilter() {
  return {
    expiresAt: { $gt: new Date() },
    targetType: { $in: ['global', 'broadcast'] },
  };
}

function serializeMessage(message, currentUserId) {
  const obj = message.toObject ? message.toObject() : message;
  const readBy = (obj.readBy || []).map(String);
  return {
    ...obj,
    _id: String(obj._id),
    userId: String(obj.userId),
    recipientId: obj.recipientId ? String(obj.recipientId) : null,
    read: readBy.includes(String(currentUserId)) || String(obj.userId) === String(currentUserId),
  };
}

router.get('/messages', async (req, res, next) => {
  try {
    const mode = String(req.query.mode || 'all');
    let filter = visibleFilter(req.user.sub);

    if (mode === 'global') {
      filter = globalFilter();
    }

    if (mode === 'private') {
      const otherUserId = objectIdOrNull(req.query.userId);
      if (!otherUserId) return res.status(400).json({ message: 'Utente conversazione obbligatorio' });
      filter = conversationFilter(req.user.sub, otherUserId);
    }

    const messages = await ChatMessage.find(filter).sort({ createdAt: -1 }).limit(160);
    res.json({ messages: messages.reverse().map(m => serializeMessage(m, req.user.sub)) });
  } catch (err) { next(err); }
});

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find({}).select('_id email role').sort({ email: 1 }).lean();
    res.json({ users: users.map(u => ({ _id: String(u._id), email: u.email, role: u.role })) });
  } catch (err) { next(err); }
});

router.post('/messages', limiter, async (req, res, next) => {
  try {
    const io = req.app.get('io');
    const text = String(req.body.text || '').trim();
    const requestedTarget = String(req.body.targetType || 'global');
    const targetType = requestedTarget === 'user' ? 'user' : requestedTarget === 'broadcast' ? 'broadcast' : 'global';
    const recipientId = req.body.recipientId ? String(req.body.recipientId) : '';

    if (!text) return res.status(400).json({ message: 'Testo obbligatorio' });
    if (targetType === 'broadcast' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Solo gli admin possono inviare messaggi a tutti.' });
    }

    let recipient = null;
    if (targetType === 'user') {
      if (!mongoose.Types.ObjectId.isValid(recipientId)) return res.status(400).json({ message: 'Destinatario obbligatorio' });
      recipient = await User.findById(recipientId).select('_id email role');
      if (!recipient) return res.status(404).json({ message: 'Utente destinatario non trovato' });
    }

    const expiresAt = new Date(Date.now() + ONE_HOUR);
    const message = await ChatMessage.create({
      userId: req.user.sub,
      username: req.user.username || req.user.email,
      email: req.user.email,
      text,
      targetType,
      recipientId: recipient?._id,
      recipientEmail: recipient?.email,
      readBy: [req.user.sub],
      expiresAt,
    });

    const payloadForSender = serializeMessage(message, req.user.sub);

    if (targetType === 'user' && recipient) {
      io?.to(`user:${String(recipient._id)}`).emit('chat:message', serializeMessage(message, recipient._id));
      io?.to(`user:${req.user.sub}`).emit('chat:message', payloadForSender);
      await notifyUser(recipient._id, {
        title: 'Nuovo messaggio privato',
        message: `Messaggio da ${req.user.email}`,
        meta: { type: 'chat', mode: 'private', messageId: String(message._id), fromUserId: String(req.user.sub) },
      });
    } else {
      io?.emit('chat:message', { ...payloadForSender, read: false });
      if (targetType === 'broadcast') {
        const users = await User.find({ _id: { $ne: req.user.sub } }).select('_id').lean();
        await Promise.all(users.map(u => notifyUser(u._id, {
          title: 'Messaggio a tutti',
          message: `Comunicazione da ${req.user.email}`,
          meta: { type: 'chat', mode: 'global', messageId: String(message._id) },
        })));
      }
    }

    res.status(201).json({ message: payloadForSender });
  } catch (err) { next(err); }
});

router.patch('/read', async (req, res, next) => {
  try {
    const mode = String(req.body.mode || req.query.mode || 'all');
    let filter = visibleFilter(req.user.sub);
    if (mode === 'global') filter = globalFilter();
    if (mode === 'private') {
      const otherUserId = objectIdOrNull(req.body.userId || req.query.userId);
      if (!otherUserId) return res.status(400).json({ message: 'Utente conversazione obbligatorio' });
      filter = conversationFilter(req.user.sub, otherUserId);
    }
    const result = await ChatMessage.updateMany(filter, { $addToSet: { readBy: req.user.sub } });
    res.json({ ok: true, modified: result.modifiedCount || 0 });
  } catch (err) { next(err); }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const message = await ChatMessage.findOne({ _id: req.params.id, $or: [{ userId: req.user.sub }, { recipientId: req.user.sub }] });
    if (!message && req.user.role !== 'admin') return res.status(404).json({ message: 'Messaggio non trovato' });
    await ChatMessage.deleteOne({ _id: req.params.id });
    req.app.get('io')?.emit('chat:deleted', { messageId: req.params.id });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
