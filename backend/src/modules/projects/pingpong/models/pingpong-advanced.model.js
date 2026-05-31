import mongoose from 'mongoose';

const pingpongClubSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true, collection: 'pingpong_clubs' });

const pingpongAdvancedStatsSchema = new mongoose.Schema({
  playerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  streak: { type: Number, default: 0 },
  recentForm: { type: Array, default: [] },
  winRate: { type: Number, default: 0 },
  bestOpponent: Object,
  worstOpponent: Object,
  tournamentStats: { type: Object, default: {} }
}, { timestamps: true, collection: 'pingpong_advanced_stats' });

const pingpongScheduleSchema = new mongoose.Schema({
  tournamentId: { type: mongoose.Schema.Types.ObjectId, index: true },
  round: Number,
  plannedAt: Date,
  court: String,
  matchRef: Object,
  status: { type: String, enum: ['planned', 'played', 'cancelled'], default: 'planned' }
}, { timestamps: true, collection: 'pingpong_schedules' });

export const PingpongClub = mongoose.models.PingpongClub || mongoose.model('PingpongClub', pingpongClubSchema);
export const PingpongAdvancedStats = mongoose.models.PingpongAdvancedStats || mongoose.model('PingpongAdvancedStats', pingpongAdvancedStatsSchema);
export const PingpongSchedule = mongoose.models.PingpongSchedule || mongoose.model('PingpongSchedule', pingpongScheduleSchema);
