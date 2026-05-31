import mongoose from 'mongoose';
import { SpeseBudget } from './models/spese-budget.model.js';

export { SpeseBudget };

const speseAccountSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, index: true, required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['cash', 'bank', 'card', 'paypal', 'revolut', 'other'], default: 'other' },
  openingBalance: { type: Number, default: 0 },
  color: String,
  active: { type: Boolean, default: true }
}, { timestamps: true, collection: 'spese_accounts' });

const speseRecurringSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, index: true, required: true },
  description: String,
  amount: Number,
  dayOfMonth: Number,
  category: String,
  priority: String,
  accountId: mongoose.Schema.Types.ObjectId,
  active: { type: Boolean, default: true },
  lastGeneratedAt: Date
}, { timestamps: true, collection: 'spese_recurring' });

export const SpeseAccount = mongoose.models.SpeseAccount || mongoose.model('SpeseAccount', speseAccountSchema);
export const SpeseRecurring = mongoose.models.SpeseRecurring || mongoose.model('SpeseRecurring', speseRecurringSchema);
