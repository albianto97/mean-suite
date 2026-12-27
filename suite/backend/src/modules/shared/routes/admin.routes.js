import {brevoReady,sendBrevo} from '../../../brevo.js';
import rateLimit from 'express-rate-limit';
import express from "express";
import { z } from "zod";
import { requireAuth } from "../../../middleware/auth.js";
import { requireAdmin } from "../../../middleware/admin.js";
import { User } from "../models/User.js";
import { env } from "../../../config/env.js";
import { hashPassword } from "../services/auth.service.js";

const router = express.Router();

router.post('/brevo-test', requireAuth, requireAdmin, (req, res, next) => {
 if (!brevoReady()) return res.status(503).json({error:'Completa la configurazione Brevo su Render.'});
 next();
}, rateLimit({
 windowMs: 60000, limit: 1, keyGenerator: req => req.user.sub,
 message: {error:'Attendi un minuto prima di riprovare.'}
}), async (req, res) => {
 try {
  await sendBrevo({
   from:process.env.MAIL_FROM, to:req.user.email, subject:'ALBI · Prova di invio',
   text:'Hai ricevuto il messaggio di prova richiesto da Sicurezza e dispositivi in ALBI Suite.'
  }, process.env.BREVO_API_KEY);
  res.json({ok:true});
 } catch {
  res.status(502).json({error:'Invio non riuscito. Controlla la chiave e il mittente verificato su Brevo.'});
 }
});


router.get("/users", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const users = await User.find({})
        .select("_id email role allowedProjects projectRoles mustChangePassword passwordResetStatus passwordResetRequestedAt passwordResetResolvedAt createdAt")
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
        .select("_id email role allowedProjects projectRoles mustChangePassword passwordResetStatus passwordResetRequestedAt passwordResetResolvedAt createdAt");

    if (!prevUser) {
      return res.status(404).json({ error: "User not found" });
    }

    const prevProjects = prevUser.allowedProjects || [];

    const user = await User.findByIdAndUpdate(
        req.params.id,
        { allowedProjects: filtered },
        { returnDocument:'after' }
    ).select("_id email role allowedProjects projectRoles mustChangePassword passwordResetStatus passwordResetRequestedAt passwordResetResolvedAt createdAt");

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
      projectRoles: user.projectRoles || {},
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
        { returnDocument:'after' }
    ).select("_id email role allowedProjects projectRoles mustChangePassword passwordResetStatus passwordResetRequestedAt passwordResetResolvedAt createdAt");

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
      projectRoles: user.projectRoles || {},
        },
        role: user.role,
      });
    }

    res.json({ user });
  } catch (e) {
    next(e);
  }
});


router.patch("/users/:id/project-roles", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { projectRoles } = z.object({ projectRoles: z.record(z.string(),z.enum(["viewer", "editor", "manager", "admin"])) }).parse(req.body);
    const filtered = Object.fromEntries(Object.entries(projectRoles).filter(([key]) => !env.projectKeys.length || env.projectKeys.includes(key)));
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { projectRoles: filtered, allowedProjects: Object.keys(filtered) },
      { returnDocument:'after' }
    ).select("_id email role allowedProjects projectRoles mustChangePassword passwordResetStatus passwordResetRequestedAt passwordResetResolvedAt createdAt");
    if (!user) return res.status(404).json({ error: "User not found" });
    req.app.get("io")?.to(`user:${String(user._id)}`).emit("user:projects-updated", { user });
    res.json({ user });
  } catch (e) { next(e); }
});

router.get("/password-reset-requests", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const users = await User.find({ passwordResetStatus: "pending" })
      .select("_id email role passwordResetStatus passwordResetRequestedAt createdAt")
      .sort({ passwordResetRequestedAt: -1 })
      .lean();

    res.json({ requests: users });
  } catch (e) {
    next(e);
  }
});

router.post("/users/:id/reset-password", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const { newPassword } = z.object({ newPassword: z.string().min(8, "Password minima 8 caratteri") }).parse(req.body);

    const user = await User.findOne({ _id: req.params.id, passwordResetStatus: "pending" });
    if (!user) {
      return res.status(404).json({ error: "Richiesta recupero password non trovata per questo utente" });
    }

    user.passwordHash = await hashPassword(newPassword);
    user.resetHash=undefined;user.resetUntil=undefined;user.sessionVersion=(user.sessionVersion||0)+1;
    user.mustChangePassword = true;
    user.passwordResetStatus = "resolved";
    user.passwordResetResolvedAt = new Date();
    await user.save();

    req.app.get("io")?.to(`user:${String(user._id)}`).emit("user:password-reset-resolved", {
      mustChangePassword: true,
    });

    req.app.get("io")?.in("user:"+user.id).disconnectSockets(true);
    res.json({
      ok: true,
      user: {
        _id: String(user._id),
        email: user.email,
        mustChangePassword: user.mustChangePassword,
        passwordResetStatus: user.passwordResetStatus,
      },
    });
  } catch (e) {
    next(e);
  }
});

export default router;