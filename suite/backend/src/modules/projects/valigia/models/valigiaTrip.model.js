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
    weightGrams: { type: Number, min: 0, default: 0 },
    volumeLiters: { type: Number, min: 0, default: 0 },
  },
  { _id: true }
);

const TripAnswersSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    destinationCity: { type: String, trim: true, default: '' },
    startDate: { type: Date, default: null },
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

const SharedWithSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    role: { type: String, enum: ['viewer', 'editor'], default: 'editor' },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ValigiaTripSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan:mongoose.Schema.Types.Mixed,
    answers: { type: TripAnswersSchema, required: true },
    items: { type: [PackingItemSchema], default: [] },
    notes: { type: String, default: '' },
    weatherHint: { type: String, default: '' },
    weatherInfo: { type: mongoose.Schema.Types.Mixed, default: null },
    sharedWith: { type: [SharedWithSchema], default: [] },
  },
  { timestamps: true, collection: 'valigia_trips' }
);

ValigiaTripSchema.index({ userId: 1, createdAt: -1 });
ValigiaTripSchema.index({ 'sharedWith.userId': 1, updatedAt: -1 });

export const ValigiaTrip = mongoose.models.ValigiaTrip || mongoose.model('ValigiaTrip', ValigiaTripSchema);
