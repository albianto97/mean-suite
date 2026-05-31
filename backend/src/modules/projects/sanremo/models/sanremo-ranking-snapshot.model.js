import mongoose from 'mongoose';

const rankingRowSchema = new mongoose.Schema({
  artistId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoArtist', required: true },
  artistName: { type: String, required: true },
  song: { type: String, default: '' },
  totalScore: { type: Number, default: 0 },
  averageScore: { type: Number, default: 0 },
  totalVotes: { type: Number, default: 0 },
  position: { type: Number, required: true },
}, { _id: false });

const sanremoRankingSnapshotSchema = new mongoose.Schema({
  editionYear: { type: Number, required: true, index: true },
  nightNumber: { type: Number, default: null, index: true },
  type: { type: String, enum: ['night', 'final'], required: true, index: true },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  generatedAt: { type: Date, default: Date.now },
  ranking: [rankingRowSchema],
}, { timestamps: true, collection: 'sanremo_ranking_snapshots' });

sanremoRankingSnapshotSchema.index({ editionYear: 1, nightNumber: 1, type: 1, generatedAt: -1 });

export const SanremoRankingSnapshot = mongoose.models.SanremoRankingSnapshot || mongoose.model('SanremoRankingSnapshot', sanremoRankingSnapshotSchema);
