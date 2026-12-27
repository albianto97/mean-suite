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

    player1: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null, index: true },
    player2: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null, index: true },

    team1Players: [{ type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer" }],
    team2Players: [{ type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer" }],
    pair1: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair", default: null, index: true },
    pair2: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair", default: null, index: true },

    sets: { type: [setScoreSchema], required: true, validate: v => Array.isArray(v) && v.length > 0 },
    bestOf: { type: Number, enum: [1, 3, 5], default: 3 },
    pointsToWin: { type: Number, enum: [11, 21], default: 11 },

    winner: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null, index: true },
    loser: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null },
    winningPair: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair", default: null, index: true },
    losingPair: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPair", default: null },
    winnerSide: { type: String, enum: ["side1", "side2"], required: true },

    ratingBefore: { side1: Number, side2: Number },
    ratingAfter: { side1: Number, side2: Number },
    ratingDelta: { side1: Number, side2: Number },
    kFactor: { type: Number, default: 32 },

    tournamentId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongTournament", default: null, index: true },
    scheduledMatchId: { type: mongoose.Schema.Types.ObjectId, default: null },
    round: { type: Number, default: null },
    stage: { type: String, default: null },
    status: { type: String, enum: ["completed"], default: "completed" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

export const PingpongMatch =
  mongoose.models.PingpongMatch || mongoose.model("PingpongMatch", matchSchema, "pingpong_matches");
