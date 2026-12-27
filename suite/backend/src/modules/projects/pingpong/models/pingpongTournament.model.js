import mongoose from "mongoose";

const standingSchema = new mongoose.Schema(
  {
    participantType: { type: String, enum: ["player", "pair"], required: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null },
    pairId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair", default: null },
    seed: { type: Number, default: null },
    played: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    setsWon: { type: Number, default: 0 },
    setsLost: { type: Number, default: 0 },
    pointsFor: { type: Number, default: 0 },
    pointsAgainst: { type: Number, default: 0 },
    eloDelta: { type: Number, default: 0 },
    atpPoints: { type: Number, default: 0 },
  },
  { _id: false }
);

const participantSchema = new mongoose.Schema(
  {
    participantType: { type: String, enum: ["player", "pair"], required: true },
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null },
    pairId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair", default: null },
    seed: { type: Number, required: true },
    ratingAtSeed: { type: Number, required: true },
  },
  { _id: false }
);

const scheduledMatchSchema = new mongoose.Schema(
  {
    bracketId: { type: String, required: true, index: true },
    format: { type: String, enum: ["round_robin", "single_elimination"], required: true },
    round: { type: Number, required: true },
    stage: { type: String, required: true },
    order: { type: Number, default: 0 },
    scheduledAt: { type: Date, default: null },

    side1: { type: participantSchema, default: null },
    side2: { type: participantSchema, default: null },
    source1: { type: String, default: null },
    source2: { type: String, default: null },

    matchId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongMatch", default: null },
    completed: { type: Boolean, default: false },
    winner: { type: participantSchema, default: null },
  },
  { _id: true }
);

const tournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    format: { type: String, enum: ["round_robin", "single_elimination"], default: "single_elimination", index: true },
    type: { type: String, enum: ["single", "double"], default: "single", index: true },
    status: { type: String, enum: ["draft", "scheduled", "active", "completed"], default: "draft", index: true },

    players: [{ type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer" }],
    pairs: [{ type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair" }],
    participants: { type: [participantSchema], default: [] },

    rules: {
      bestOf: { type: Number, enum: [1, 3, 5], default: 3 },
      pointsToWin: { type: Number, enum: [11, 21], default: 11 },
      tournamentKFactor: { type: Number, default: 40 },
      thirdPlaceFinal: { type: Boolean, default: false },
    },

    matches: { type: [scheduledMatchSchema], default: [] },
    standings: { type: [standingSchema], default: [] },
    startDate: { type: Date, default: null, index: true },
    winnerPlayer: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null },
    winnerPair: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair", default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

export const PingpongTournament =
  mongoose.models.PingpongTournament || mongoose.model("PingpongTournament", tournamentSchema, "pingpong_tournaments");
