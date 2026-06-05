import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  projectKey: { type: String, index: true },
  type: { type: String, enum: ['warning', 'info', 'success', 'system'], default: 'info', index: true },
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  read: { type: Boolean, default: false, index: true },
  readAt: { type: Date, default: null, index: true },
  resolvedAt: { type: Date, default: null, index: true },
  meta: { type: Object, default: {} }
}, { timestamps: true, collection: 'shared_notifications' });

export const Notification = mongoose.model('Notification', notificationSchema);
