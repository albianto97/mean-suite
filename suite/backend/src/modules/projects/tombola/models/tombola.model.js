import mongoose from 'mongoose';

const tombolaCardSchema = new mongoose.Schema({
  code: { type: Number, required: true, unique: true, min: 1, index: true },
  rows: { type: [[Number]], required: true },
  generatedAt: { type: Date, default: Date.now },
}, { timestamps: true, collection: 'tombola_cards' });

const tombolaGameSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  status: { type: String, enum: ['active', 'closed'], default: 'active', index: true },
  drawnNumbers: { type: [Number], default: [] },
  currentNumber: { type: Number, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  concludedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'tombola_games' });

export const TombolaCard = mongoose.models.TombolaCard || mongoose.model('TombolaCard', tombolaCardSchema);
export const TombolaGame = mongoose.models.TombolaGame || mongoose.model('TombolaGame', tombolaGameSchema);
