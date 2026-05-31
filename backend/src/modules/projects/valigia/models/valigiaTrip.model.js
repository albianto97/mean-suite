import mongoose from 'mongoose';

const PackingItemSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    qty: { type: Number, required: true, min: 0, default: 1 },
    category: { type: String, required: true, trim: true, default: 'extra' },
    checked: { type: Boolean, default: false },
    custom: { type: Boolean, default: false },
    suggestedBy: { type: [String], default: [] },
    notes: { type: String, default: '' },
  },
  { _id: true }
);

const TripAnswersSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    days: { type: Number, required: true, min: 1, max: 365 },
    destinationType: {
      type: String,
      enum: ['mare', 'montagna', 'citta', 'lavoro', 'campagna', 'estero'],
      required: true,
    },
    season: {
      type: String,
      enum: ['primavera', 'estate', 'autunno', 'inverno'],
      required: true,
    },
    tripType: { type: String, enum: ['vacanza', 'lavoro', 'misto'], default: 'vacanza' },
    transport: { type: String, enum: ['auto', 'treno', 'aereo', 'bus', 'altro'], default: 'auto' },
    luggageType: { type: String, enum: ['carry_on', 'stiva', 'zaino', 'grande'], default: 'grande' },
    accommodation: { type: String, enum: ['hotel', 'casa', 'campeggio', 'altro'], default: 'hotel' },
    laundry: { type: Boolean, default: false },
    style: { type: String, enum: ['essenziale', 'standard', 'abbondante'], default: 'standard' },
    activities: { type: [String], default: [] },
    weather: {
      cold: { type: Boolean, default: false },
      rain: { type: Boolean, default: false },
      hot: { type: Boolean, default: false },
    },
  },
  { _id: false }
);

const SharedUserSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    sharedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ValigiaTripSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sharedWith: { type: [SharedUserSchema], default: [] },
    answers: { type: TripAnswersSchema, required: true },
    items: { type: [PackingItemSchema], default: [] },
    notes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'valigia_trips' }
);

ValigiaTripSchema.index({ userId: 1, createdAt: -1 });
ValigiaTripSchema.index({ 'sharedWith.userId': 1, updatedAt: -1 });

export const ValigiaTrip = mongoose.models.ValigiaTrip || mongoose.model('ValigiaTrip', ValigiaTripSchema);
