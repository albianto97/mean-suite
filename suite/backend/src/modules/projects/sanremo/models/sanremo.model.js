import mongoose from 'mongoose';

const { Schema } = mongoose;

const SanremoArtistSchema = new Schema({
  name: { type: String, required: true, trim: true },
  imageUrl: {type:String,default:'',maxlength:100000,match:/^(?:data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2})?$/},
  song: { type: String, default: '', trim: true },
  nights: [{ type: Number, min: 1, max: 5 }],
  active: { type: Boolean, default: true },
  order: { type: Number, default: 0 },
}, { timestamps: true, collection: 'sanremo_artists' });

const SanremoNightSchema = new Schema({
  number: { type: Number, required: true, min: 1, max: 5, unique: true },
  title: { type: String, required: true },
  categories: [{ type: String, enum: ['song', 'look', 'performance'] }],
  status: { type: String, enum: ['closed', 'open', 'readonly'], default: 'closed' },
  sequence:[String],onStage:String,
  mode:String, opensAt:String, closesAt:String,
  rankingsVisible: { type: Boolean, default: false },
  topLimit: { type: Number, default: 5 },
}, { timestamps: true, collection: 'sanremo_nights' });

const SanremoVoteSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  artistId: { type: Schema.Types.ObjectId, ref: 'SanremoArtist', required: true, index: true },
  night: { type: Number, required: true, min: 1, max: 5, index: true },
  category: { type: String, enum: ['song', 'look', 'performance'], required: true },
  value: { type: Number, required: true, min: 1, max: 10 },
}, { timestamps: true, collection: 'sanremo_votes' });
SanremoVoteSchema.index({ userId: 1, artistId: 1, night: 1, category: 1 }, { unique: true });

const PredictionItemSchema = new Schema({
  artistId: { type: Schema.Types.ObjectId, ref: 'SanremoArtist', required: true },
  position: { type: Number, min: 1 },
}, { _id: false });

const SanremoBasicPredictionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  winnerArtistId: { type: Schema.Types.ObjectId, ref: 'SanremoArtist' },
  top5: [PredictionItemSchema],
  notes: { type: String, default: '' },
}, { timestamps: true, collection: 'sanremo_predictions' });

export const SanremoArtist = mongoose.models.SanremoArtist || mongoose.model('SanremoArtist', SanremoArtistSchema);
export const SanremoNight = mongoose.models.SanremoNight || mongoose.model('SanremoNight', SanremoNightSchema);
export const SanremoVote = mongoose.models.SanremoVote || mongoose.model('SanremoVote', SanremoVoteSchema);
export const SanremoBasicPrediction =
  mongoose.models.SanremoBasicPrediction || mongoose.model('SanremoBasicPrediction', SanremoBasicPredictionSchema);
