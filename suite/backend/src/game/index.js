import { Router } from "express";
import mongoose from "mongoose";
import { requireAuth } from "../middleware/auth.js";
import { User } from "../modules/shared/models/User.js";
import { env } from "../config/env.js";
import attachGame from "./server.cjs";

export function gameRouter() {
  const router = Router();
  // Only an explicitly saved nickname crosses the boundary to the public game.
  router.get("/profilo", requireAuth, async (req, res) => {
    const user = await User.findById(req.user.sub).select("gameAlias").lean();
    res.json({ name: user?.gameAlias || "" });
  });
  router.put("/profilo", requireAuth, async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 30 || name.includes("@"))
      return res.sendStatus(400);
    await User.updateOne({ _id: req.user.sub }, { $set: { gameAlias: name } });
    res.json({ name });
  });
  return router;
}

export function startGame(app, io) {
  return attachGame(
    app.get("gameRouter"),
    io.of("/ncc"),
    mongoose.connection.db,
    env.corsOrigin.split(",").map((value) => value.trim()),
  );
}
