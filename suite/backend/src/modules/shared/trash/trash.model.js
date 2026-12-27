import mongoose from 'mongoose';

const trashSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  projectKey: { type: String, required: true, index: true },
  entityType: { type: String, required: true, index: true },
  entityId: { type: String, required: true, index: true },
  title: { type: String, default: '', trim: true },
  snapshot: { type: Object, required: true },
  deletedByEmail: { type: String, default: '', trim: true },
  expiresAt: { type: Date, index: { expires: 0 } },
  restoredAt: { type: Date, default: null },
}, { timestamps: true, collection: 'shared_trash' });

export const TrashItem = mongoose.models.TrashItem || mongoose.model('TrashItem', trashSchema);
