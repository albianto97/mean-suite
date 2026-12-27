import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  username: { type: String, trim: true },
  email: { type: String, trim: true },
  text: { type: String, required: true, maxlength: 1000, trim: true },
  targetType: { type: String, enum: ['global', 'user', 'broadcast'], default: 'global', index: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  recipientEmail: { type: String, trim: true },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
}, { timestamps: true, collection: 'shared_global_chat_messages' });

export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
