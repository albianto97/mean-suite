import mongoose from 'mongoose';

const sanremoEditionSchema = new mongoose.Schema({
  year: { type: Number, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  status: { type: String, enum: ['draft', 'active', 'closed'], default: 'draft', index: true },
  notes: { type: String, default: '' },
}, { timestamps: true, collection: 'sanremo_editions' });

export const SanremoEdition = mongoose.models.SanremoEdition || mongoose.model('SanremoEdition', sanremoEditionSchema);
