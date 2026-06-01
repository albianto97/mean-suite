import mongoose from 'mongoose';

const regaliEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, index: true },
  name: String,
  date: Date,
  budget: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  participants: [mongoose.Schema.Types.ObjectId],
  visibility: { type: String, enum: ['private', 'shared'], default: 'private' }
}, { timestamps: true, collection: 'regali_events' });

const regaliWishlistSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, index: true },
  eventId: mongoose.Schema.Types.ObjectId,
  title: String,
  items: [Object],
  sharedWith: [mongoose.Schema.Types.ObjectId],
  visibility: { type: String, enum: ['private', 'shared'], default: 'private' }
}, { timestamps: true, collection: 'regali_wishlists' });

const regaliPurchaseSchema = new mongoose.Schema({
  productId: mongoose.Schema.Types.ObjectId,
  userId: mongoose.Schema.Types.ObjectId,
  status: { type: String, enum: ['planned', 'bought', 'shipped', 'delivered'], default: 'planned' },
  tracking: String,
  notes: String
}, { timestamps: true, collection: 'regali_purchases' });

export const RegaliEvent = mongoose.models.RegaliEvent || mongoose.model('RegaliEvent', regaliEventSchema);
export const RegaliWishlist = mongoose.models.RegaliWishlist || mongoose.model('RegaliWishlist', regaliWishlistSchema);
export const RegaliPurchase = mongoose.models.RegaliPurchase || mongoose.model('RegaliPurchase', regaliPurchaseSchema);
