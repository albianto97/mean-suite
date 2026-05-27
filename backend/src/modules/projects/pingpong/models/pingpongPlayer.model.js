import mongoose from "mongoose";

const playerSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    username: { type: String, required: true, trim: true, unique: true, index: true },
    singleRating: { type: Number, default: 1200 },
    lastSingleRatingDelta: { type: Number, default: 0 },
    stats: {
      matchesPlayed: { type: Number, default: 0 },
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      setsWon: { type: Number, default: 0 },
      setsLost: { type: Number, default: 0 },
      pointsFor: { type: Number, default: 0 },
      pointsAgainst: { type: Number, default: 0 },
    },
  },
  { timestamps: true, versionKey: false }
);

export const PingpongPlayer =
  mongoose.models.PingpongPlayer || mongoose.model("PingpongPlayer", playerSchema, "pingpong_players");
