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
    const io = req.app.get("io");

    const { allowedProjects } = z.object({
      allowedProjects: z.array(z.string()).default([]),
    }).parse(req.body);

    const filtered = env.projectKeys.length
        ? allowedProjects.filter((p) => env.projectKeys.includes(p))
        : allowedProjects;

    const prevUser = await User.findById(req.params.id)
        .select("_id email role allowedProjects createdAt");

    if (!prevUser) {
      return res.status(404).json({ error: "User not found" });
    }

    const prevProjects = prevUser.allowedProjects || [];

    const user = await User.findByIdAndUpdate(
        req.params.id,
        { allowedProjects: filtered },
        { new: true }
    ).select("_id email role allowedProjects createdAt");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const addedProjects = filtered.filter((p) => !prevProjects.includes(p));
    const removedProjects = prevProjects.filter((p) => !filtered.includes(p));

    // evento verso quell'utente
    if (io) {
      io.to(`user:${String(user._id)}`).emit("user:projects-updated", {
        user: {
          sub: String(user._id),
          email: user.email,
          role: user.role,
          allowedProjects: user.allowedProjects,
        },
        addedProjects,
        removedProjects,
      });
    }

    res.json({ user });
  } catch (e) {
    next(e);
  }
});

router.patch("/users/:id/role", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const io = req.app.get("io");

    const { role } = z.object({
      role: z.enum(["user", "admin"]),
    }).parse(req.body);

    const user = await User.findByIdAndUpdate(
        req.params.id,
        { role },
        { new: true }
    ).select("_id email role allowedProjects createdAt");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (io) {
      io.to(`user:${String(user._id)}`).emit("user:role-updated", {
        user: {
          sub: String(user._id),
          email: user.email,
          role: user.role,
          allowedProjects: user.allowedProjects,
        },
        role: user.role,
      });
    }

    res.json({ user });
  } catch (e) {
    next(e);
  }
});

export default router;