import mongoose from "mongoose";

const standingSchema = new mongoose.Schema(
  {
    playerId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true },
    played: { type: Number, default: 0 },
    wins: { type: Number, default: 0 },
    losses: { type: Number, default: 0 },
    setsWon: { type: Number, default: 0 },
    setsLost: { type: Number, default: 0 },
    pointsFor: { type: Number, default: 0 },
    pointsAgainst: { type: Number, default: 0 },
  },
  { _id: false }
);

const scheduledMatchSchema = new mongoose.Schema(
  {
    player1: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true },
    player2: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", required: true },
    round: { type: Number, default: 1 },
    matchId: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongMatch", default: null },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const tournamentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    format: { type: String, enum: ["round_robin"], default: "round_robin" },
    type: { type: String, enum: ["single"], default: "single" },
    status: { type: String, enum: ["draft", "active", "completed"], default: "draft", index: true },
    players: [{ type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer" }],
    rules: {
      bestOf: { type: Number, enum: [1, 3], default: 3 },
      pointsToWin: { type: Number, enum: [11, 21], default: 11 },
    },
    matches: { type: [scheduledMatchSchema], default: [] },
    standings: { type: [standingSchema], default: [] },
    winner: { type: mongoose.Schema.Types.ObjectId, ref: "PingpongPlayer", default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, versionKey: false }
);

export const PingpongTournament =
  mongoose.models.PingpongTournament || mongoose.model("PingpongTournament", tournamentSchema, "pingpong_tournaments");
