import mongoose from 'mongoose';

const sharedUserSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    role: { type: String, enum: ['viewer', 'editor'], default: 'viewer' },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const regaliEventSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  date: { type: Date, required: true, index: true },
  budget: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  visibility: { type: String, enum: ['public', 'shared', 'private'], default: 'public', index: true },
  sharedWith: { type: [sharedUserSchema], default: [] },
}, { timestamps: true, collection: 'regali_events' });

const wishlistItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    url: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    price: { type: Number, default: 0 },
    quantity: { type: Number, min: 1, default: 1 },
    status: { type: String, enum: ['wanted', 'reserved', 'received', 'archived'], default: 'wanted' },
    reservedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reservations: {
      type: [{
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        quantity: { type: Number, min: 1, required: true },
        status: { type: String, enum: ['reserved', 'bought'], default: 'reserved' },
        createdAt: { type: Date, default: Date.now },
        boughtAt: { type: Date, default: null },
      }],
      default: [],
    },
    notes: { type: String, default: '' },
  },
  { _id: true }
);

const regaliWishlistSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'RegaliEvent', default: null, index: true },
  title: { type: String, required: true, trim: true },
  items: { type: [wishlistItemSchema], default: [] },
  // Le liste regalo sono cataloghi pubblici associati all'utente che desidera ricevere quei regali.
  visibility: { type: String, enum: ['public', 'shared', 'private'], default: 'public', index: true },
  sharedWith: { type: [sharedUserSchema], default: [] },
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

regaliEventSchema.index({ visibility: 1, date: 1 });
regaliWishlistSchema.index({ owner: 1, visibility: 1 });
regaliWishlistSchema.index({ eventId: 1, owner: 1 });

export const RegaliEvent = mongoose.models.RegaliEvent || mongoose.model('RegaliEvent', regaliEventSchema);
export const RegaliWishlist = mongoose.models.RegaliWishlist || mongoose.model('RegaliWishlist', regaliWishlistSchema);
export const RegaliPurchase = mongoose.models.RegaliPurchase || mongoose.model('RegaliPurchase', regaliPurchaseSchema);
