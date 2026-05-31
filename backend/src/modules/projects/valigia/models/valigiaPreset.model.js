import mongoose from 'mongoose';

const PresetItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 0, default: 1 },
    category: { type: String, required: true, trim: true, default: 'extra' },
    notes: { type: String, default: '' },
    weightGrams: { type: Number, min: 0, default: 0 },
    volumeLiters: { type: Number, min: 0, default: 0 },
  },
  { _id: true }
);

const ValigiaPresetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, default: null },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    global: { type: Boolean, default: false, index: true },
    items: { type: [PresetItemSchema], default: [] },
  },
  { timestamps: true, collection: 'valigia_presets' }
);

ValigiaPresetSchema.index({ userId: 1, name: 1 });

export const ValigiaPreset =
  mongoose.models.ValigiaPreset || mongoose.model('ValigiaPreset', ValigiaPresetSchema);
