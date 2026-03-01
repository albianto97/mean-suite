import express from "express";
import { z } from "zod";
import { requireAuth } from "../../../middleware/auth.js";
import { requireAdmin } from "../../../middleware/admin.js";
import { User } from "../models/User.js";
import { env } from "../../../config/env.js";

const router = express.Router();

router.get("/users", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const users = await User.find({})
      .select("_id email role allowedProjects createdAt")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ users });
  } catch (e) {
    next(e);
  }
});

router.patch("/users/:id/projects", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { allowedProjects } = z.object({
      allowedProjects: z.array(z.string()).default([]),
    }).parse(req.body);

    // facoltativo: filtra solo progetti registrati
    const filtered = env.projectKeys.length
      ? allowedProjects.filter(p => env.projectKeys.includes(p))
      : allowedProjects;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { allowedProjects: filtered },
      { new: true }
    ).select("_id email role allowedProjects createdAt");

    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({ user });
  } catch (e) {
    next(e);
  }
});

router.patch("/users/:id/role", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { role } = z.object({ role: z.enum(["user", "admin"]) }).parse(req.body);

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select("_id email role allowedProjects createdAt");

    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user });
  } catch (e) {
    next(e);
  }
});

export default router;
