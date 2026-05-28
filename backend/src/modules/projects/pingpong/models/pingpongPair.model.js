import mongoose from "mongoose";

const pairStatsSchema = new mongoose.Schema(
  {
    matchesPlayed: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    setsWon: { type: Number, default: 0 },
    setsLost: { type: Number, default: 0 },
    pointsFor: { type: Number, default: 0 },
    pointsAgainst: { type: Number, default: 0 },
    tournamentsPlayed: { type: Number, default: 0 },
    tournamentsWon: { type: Number, default: 0 },
  },
  { _id: false }
);

const pairSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    players: [{ type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true }],
    doubleRating: { type: Number, default: 1000, index: true },
    lastDoubleRatingDelta: { type: Number, default: 0 },
    stats: { type: pairStatsSchema, default: () => ({}) },
  },
  { timestamps: true, versionKey: false }
);

export const PingpongPair =
  mongoose.models.PingpongPair || mongoose.model("PingpongPair", pairSchema, "pingpong_pairs");
