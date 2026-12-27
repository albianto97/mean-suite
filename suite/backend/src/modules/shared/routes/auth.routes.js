import {security,authorize} from '../../../security.js';
import {end,refresh} from '../../../sessions.js';

import {sendReset,mailReady,complete} from "../../../delivery.js";
import express from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import {
  hashPassword,

} from "../services/auth.service.js";
import { requireAuth } from "../../../middleware/auth.js";
import { validateBody } from "../../../middleware/validate.js";

const router = express.Router();
router.post("/complete-reset",complete);

const registerSchema = z.object({ email: z.string().email(), password: z.string().min(8, "Password minima 8 caratteri") });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8, "Password minima 8 caratteri") });
const requestResetSchema = z.object({ email: z.string().email() });

router.post("/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const exists = await User.findOne({ email:email.toLowerCase() }).lean();
    if (exists) return res.status(409).json({ error: "Email already exists" });

    const user = await User.create({
      email:email.toLowerCase(),
      passwordHash: await hashPassword(password),
      allowedProjects: [],
      role: "user",
    });

    res.json({ id: user._id, email: user.email });
  } catch (e) {
    next(e);
  }
});

router.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email:email.toLowerCase() });
    if (!user) return res.status(401).json({ error: "Bad credentials" });

    const ok = await user.verifyPassword(password);
    if (!ok) return res.status(401).json({ error: "Bad credentials" });

    return await authorize(req,res,user,'Password');
  } catch (e) {
    next(e);
  }
});

router.get("/me", requireAuth, async (req, res) => {
  // payload già nel token
  res.json({ user: req.user });
});

router.post('/refresh',refresh);
router.use('/secure',security);

router.post("/change-password", requireAuth, validateBody(changePasswordSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ error: "User not found" });

    const ok = await user.verifyPassword(req.body.currentPassword);
    if (!ok) return res.status(401).json({ error: "Password attuale non corretta" });

    user.passwordHash = await hashPassword(req.body.newPassword);
    user.resetHash=undefined;user.resetUntil=undefined;user.sessionVersion=(user.sessionVersion||0)+1;
    user.mustChangePassword = false;
    user.passwordResetStatus = "none";
    user.passwordResetRequestedAt = null;
    await user.save();
    await end(req,{uid:user.id});
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.post("/request-password-reset", validateBody(requestResetSchema), async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });
    if(mailReady()){if(user)void sendReset(user).catch(()=>console.warn("Invio email non riuscito"));return res.json({ok:true,message:"Se l’account esiste, riceverai un link valido per 30 minuti."})}

    // Risposta neutra: non rivela se l'email esiste.
    if (user) {
      user.passwordResetStatus = "pending";
      user.passwordResetRequestedAt = new Date();
      await user.save();

      req.app.get("io")?.to("admins").emit("admin:password-reset-requested", {
        userId: String(user._id),
        email: user.email,
      });
    }

    res.json({ ok: true, message: "Recupero via email · a breve disponibile. Se l’account esiste, la richiesta è stata inoltrata all’amministratore." });
  } catch (e) {
    next(e);
  }
});

router.post("/logout", requireAuth, async (req, res) => {
  if(req.user)await end(req,{_id:req.user.sid,uid:req.user.sub});
  res.clearCookie("refresh_token", { path: "/api/auth/refresh", sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  res.json({ ok: true });
});

export default router;
