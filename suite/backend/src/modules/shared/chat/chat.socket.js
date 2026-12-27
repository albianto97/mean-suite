import { ChatMessage } from './chat-message.model.js';

export function registerChatSocket(io) {
  io.on('connection', socket => {
    socket.on('chat:typing', payload => {
      socket.broadcast.emit('chat:typing', { user: socket.data.user?.email, ...payload });
    });
  });

  setInterval(async () => {
    const expired = await ChatMessage.find({ expiresAt: { $lte: new Date() } }).select('_id').lean();
    if (!expired.length) return;
    await ChatMessage.deleteMany({ _id: { $in: expired.map(m => m._id) } });
    expired.forEach(m => io.emit('chat:deleted', { messageId: String(m._id) }));
  }, 60_000);
}
