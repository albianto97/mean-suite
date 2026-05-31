import mongoose from 'mongoose';

const ValigiaSettingsSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    defaultStyle: { type: String, enum: ['essenziale', 'standard', 'abbondante'], default: 'standard' },
    defaultLuggageType: { type: String, enum: ['carry_on', 'stiva', 'zaino', 'grande'], default: 'grande' },
    includeWeightEstimate: { type: Boolean, default: true },
    reminderDaysBefore: { type: Number, min: 0, max: 30, default: 2 },
  },
  { timestamps: true, collection: 'valigia_settings' }
);

export const ValigiaSettings =
  mongoose.models.ValigiaSettings || mongoose.model('ValigiaSettings', ValigiaSettingsSchema);
