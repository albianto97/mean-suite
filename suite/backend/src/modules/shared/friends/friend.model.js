import mongoose from 'mongoose';

const friendSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending', index: true },
  requestedAt: { type: Date, default: Date.now },
  respondedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'shared_friends' });

friendSchema.index({ requester: 1, recipient: 1 }, { unique: true });

export const Friend = mongoose.models.Friend || mongoose.model('Friend', friendSchema);
