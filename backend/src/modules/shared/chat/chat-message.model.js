import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  username: { type: String, trim: true },
  email: { type: String, trim: true },
  text: { type: String, required: true, maxlength: 1000, trim: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } }
}, { timestamps: true, collection: 'shared_global_chat_messages' });

export const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
