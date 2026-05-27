import mongoose from "mongoose";

const setScoreSchema = new mongoose.Schema(
  {
    p1: { type: Number, required: true, min: 0 },
    p2: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["single", "double"], default: "single", index: true },
    player1: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true, index: true },
    player2: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true, index: true },
    sets: { type: [setScoreSchema], required: true, validate: v => Array.isArray(v) && v.length > 0 },
    bestOf: { type: Number, enum: [1, 3], default: 3 },
    pointsToWin: { type: Number, enum: [11, 21], default: 11 },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true, index: true },
    loser: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true },
    ratingBefore: {
      player1: Number,
      player2: Number,
    },
    ratingAfter: {
      player1: Number,
      player2: Number,
    },
    ratingDelta: {
      player1: Number,
      player2: Number,
    },
    tournamentId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongTournament", default: null, index: true },
    round: { type: Number, default: null },
    status: { type: String, enum: ["completed"], default: "completed" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

export const PingpongMatch =
  mongoose.models.PingpongMatch || mongoose.model("PingpongMatch", matchSchema, "pingpong_matches");
