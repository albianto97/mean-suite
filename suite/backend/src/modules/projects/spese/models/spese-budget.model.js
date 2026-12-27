import mongoose from 'mongoose';

const speseBudgetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  year: { type: Number, required: true, index: true },
  month: { type: Number, min: 1, max: 12, default: null },
  category: { type: String, required: true, trim: true },
  priority: { type: String, default: '' },
  limitAmount: { type: Number, required: true, min: 0 },
  color: { type: String, default: '#64748b' },
}, { timestamps: true, collection: 'spese_budgets' });

speseBudgetSchema.index({ userId: 1, year: 1, month: 1, category: 1 }, { unique: true });
export const SpeseBudget = mongoose.model('SpeseBudget', speseBudgetSchema);
