import mongoose from 'mongoose';

const sanremoAdvancedPredictionSchema = new mongoose.Schema({
  editionYear: { type: Number, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  winnerArtistId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoArtist', default: null },
  top5: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SanremoArtist' }],
  bestLookArtistId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoArtist', default: null },
  bestPerformanceArtistId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoArtist', default: null },
  surpriseArtistId: { type: mongoose.Schema.Types.ObjectId, ref: 'SanremoArtist', default: null },
  score: { type: Number, default: 0 },
  locked: { type: Boolean, default: false },
}, { timestamps: true, collection: 'sanremo_advanced_predictions' });

sanremoAdvancedPredictionSchema.index({ editionYear: 1, userId: 1 }, { unique: true });

export const SanremoAdvancedPrediction = mongoose.models.SanremoAdvancedPrediction || mongoose.model('SanremoAdvancedPrediction', sanremoAdvancedPredictionSchema);
