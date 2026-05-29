import mongoose from 'mongoose';

const speseRecurringSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true },
  note: { type: String, default: '' },
  frequency: { type: String, enum: ['monthly', 'yearly'], default: 'monthly' },
  dayOfMonth: { type: Number, min: 1, max: 28, default: 1 },
  active: { type: Boolean, default: true },
  lastGeneratedAt: { type: Date, default: null },
}, { timestamps: true, collection: 'spese_recurring_movements' });

export const SpeseRecurringMovement = mongoose.model('SpeseRecurringMovement', speseRecurringSchema);
