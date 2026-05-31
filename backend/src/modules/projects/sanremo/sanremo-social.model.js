import mongoose from 'mongoose';
import { SanremoEdition } from './models/sanremo-edition.model.js';

export { SanremoEdition };

const sanremoActivitySchema = new mongoose.Schema({
  editionId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoEdition', index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  type: { type: String, required: true },
  message: { type: String, required: true },
  meta: { type: Object, default: {} }
}, { timestamps: true, collection: 'sanremo_activity_feed' });

const sanremoReactionSchema = new mongoose.Schema({
  editionId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoEdition', index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  targetType: { type: String, enum: ['artist', 'ranking', 'prediction'], required: true },
  targetId: { type: String, required: true },
  reaction: { type: String, enum: ['like', 'wow', 'fire', 'meh'], required: true }
}, { timestamps: true, collection: 'sanremo_reactions' });

const sanremoSocialRankingSnapshotSchema = new mongoose.Schema({
  editionId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoEdition', index: true },
  nightNumber: { type: Number, index: true },
  kind: { type: String, enum: ['night', 'final', 'category'], default: 'night' },
  ranking: { type: Array, default: [] },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true, collection: 'sanremo_social_ranking_snapshots' });

export const SanremoActivity = mongoose.models.SanremoActivity || mongoose.model('SanremoActivity', sanremoActivitySchema);
export const SanremoReaction = mongoose.models.SanremoReaction || mongoose.model('SanremoReaction', sanremoReactionSchema);
export const SanremoRankingSnapshot = mongoose.models.SanremoSocialRankingSnapshot || mongoose.model('SanremoSocialRankingSnapshot', sanremoSocialRankingSnapshotSchema);
