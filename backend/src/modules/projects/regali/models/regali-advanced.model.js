import mongoose from 'mongoose';

const regaliEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  date: { type: Date, required: true, index: true },
  notes: { type: String, default: '' },
}, { timestamps: true, collection: 'regali_events' });

const regaliGiftProductSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  url: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  price: { type: Number, default: 0 },
  quantity: { type: Number, min: 1, default: 1 },
  notes: { type: String, default: '' },
}, { timestamps: true, collection: 'regali_gift_products' });

const regaliGiftReservationSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'RegaliGiftProduct', required: true, index: true },
  productOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quantity: { type: Number, min: 1, required: true },
  status: { type: String, enum: ['reserved', 'bought'], default: 'reserved', index: true },
  boughtAt: { type: Date, default: null },
  notes: { type: String, default: '' },
}, { timestamps: true, collection: 'regali_gift_reservations' });

// Vecchi modelli mantenuti per compatibilità con eventuali dati/endpoint legacy.
const wishlistItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  url: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  price: { type: Number, default: 0 },
  quantity: { type: Number, min: 1, default: 1 },
  status: { type: String, enum: ['wanted', 'reserved', 'received', 'archived'], default: 'wanted' },
  reservedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  reservations: { type: [{ userId: mongoose.Schema.Types.ObjectId, quantity: Number, status: String, createdAt: Date, boughtAt: Date }], default: [] },
  notes: { type: String, default: '' },
}, { _id: true });

const regaliWishlistSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'RegaliEvent', default: null, index: true },
  title: { type: String, required: true, trim: true },
  items: { type: [wishlistItemSchema], default: [] },
  visibility: { type: String, enum: ['public', 'shared', 'private'], default: 'public', index: true },
  sharedWith: { type: Array, default: [] },
}, { timestamps: true, collection: 'regali_wishlists' });

const regaliPurchaseSchema = new mongoose.Schema({
  wishlistId: mongoose.Schema.Types.ObjectId,
  itemId: mongoose.Schema.Types.ObjectId,
  productId: mongoose.Schema.Types.ObjectId,
  userId: mongoose.Schema.Types.ObjectId,
  owner: mongoose.Schema.Types.ObjectId,
  status: { type: String, enum: ['planned', 'bought', 'shipped', 'delivered'], default: 'planned' },
  quantity: { type: Number, min: 1, default: 1 },
  amount: { type: Number, default: 0 },
  tracking: String,
  notes: String
}, { timestamps: true, collection: 'regali_purchases' });

regaliEventSchema.index({ owner: 1, date: 1 });
regaliGiftProductSchema.index({ owner: 1, updatedAt: -1 });
regaliGiftReservationSchema.index({ userId: 1, productId: 1 }, { unique: true });
regaliGiftReservationSchema.index({ productId: 1, userId: 1 });

export const RegaliEvent = mongoose.models.RegaliEvent || mongoose.model('RegaliEvent', regaliEventSchema);
export const RegaliGiftProduct = mongoose.models.RegaliGiftProduct || mongoose.model('RegaliGiftProduct', regaliGiftProductSchema);
export const RegaliGiftReservation = mongoose.models.RegaliGiftReservation || mongoose.model('RegaliGiftReservation', regaliGiftReservationSchema);
export const RegaliWishlist = mongoose.models.RegaliWishlist || mongoose.model('RegaliWishlist', regaliWishlistSchema);
export const RegaliPurchase = mongoose.models.RegaliPurchase || mongoose.model('RegaliPurchase', regaliPurchaseSchema);
