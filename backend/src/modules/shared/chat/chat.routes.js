import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../../middleware/auth.js';
import { ChatMessage } from './chat-message.model.js';

const router = Router();
const limiter = rateLimit({ windowMs: 60_000, limit: 30 });

router.use(requireAuth);

router.get('/messages', async (req, res, next) => {
  try {
    const messages = await ChatMessage.find({ expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(100);
    res.json({ messages: messages.reverse() });
  } catch (err) { next(err); }
});

router.post('/messages', limiter, async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) return res.status(400).json({ message: 'Testo obbligatorio' });
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const message = await ChatMessage.create({
      userId: req.user.sub,
      username: req.user.username || req.user.email,
      email: req.user.email,
      text,
      expiresAt
    });
    req.app.get('io')?.emit('chat:message', message.toObject());
    res.status(201).json({ message });
  } catch (err) { next(err); }
});

router.delete('/messages/:id', async (req, res, next) => {
  try {
    const message = await ChatMessage.findOne({ _id: req.params.id, userId: req.user.sub });
    if (!message && req.user.role !== 'admin') return res.status(404).json({ message: 'Messaggio non trovato' });
    await ChatMessage.deleteOne({ _id: req.params.id });
    req.app.get('io')?.emit('chat:deleted', { messageId: req.params.id });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
