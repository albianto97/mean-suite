import mongoose from 'mongoose';

const userPreferencesSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, index: true },
  onboardingCompleted: { type: Boolean, default: false },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  favorites: [{ type: String }],
  widgets: [{ key: String, enabled: Boolean, order: Number }],
  projectFilters: { type: Object, default: {} },
  quickActions: { type: Object, default: {} },
}, { timestamps: true, collection: 'shared_user_preferences' });

export const UserPreferences = mongoose.models.UserPreferences || mongoose.model('UserPreferences', userPreferencesSchema);
