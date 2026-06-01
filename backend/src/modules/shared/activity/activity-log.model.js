import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  email: { type: String, trim: true },
  projectKey: { type: String, index: true },
  action: { type: String, required: true, trim: true },
  entityType: { type: String, trim: true, default: '' },
  entityId: { type: String, trim: true, default: '' },
  message: { type: String, trim: true, default: '' },
  meta: { type: Object, default: {} },
}, { timestamps: true, collection: 'shared_activity_logs' });

export const ActivityLog = mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
