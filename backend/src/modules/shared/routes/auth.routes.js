import express from "express";
import { z } from "zod";
import { User } from "../models/User.js";
import {
  hashPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../services/auth.service.js";
import { requireAuth } from "../../../middleware/auth.js";
import { validateBody } from "../../../middleware/validate.js";

const router = express.Router();

const registerSchema = z.object({ email: z.string().email(), password: z.string().min(8, "Password minima 8 caratteri") });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

router.post("/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const exists = await User.findOne({ email }).lean();
    if (exists) return res.status(409).json({ error: "Email already exists" });

    const user = await User.create({
      email,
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

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: "Bad credentials" });

    const ok = await user.verifyPassword(password);
    if (!ok) return res.status(401).json({ error: "Bad credentials" });

    const payload = {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      allowedProjects: user.allowedProjects,
      projectRoles: user.projectRoles || {},
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken({ sub: payload.sub });

    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/api/auth/refresh",
    });

    res.json({ accessToken, user: payload });
  } catch (e) {
    next(e);
  }
});

router.get("/me", requireAuth, async (req, res) => {
  // payload già nel token
  res.json({ user: req.user });
});

router.post("/refresh", async (req, res, next) => {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) return res.status(401).json({ error: "Missing refresh token" });

    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.sub);
    if (!user) return res.status(401).json({ error: "Invalid refresh token" });

    const payload = {
      sub: String(user._id),
      email: user.email,
      role: user.role,
      allowedProjects: user.allowedProjects,
      projectRoles: user.projectRoles || {},
    };

    res.json({ accessToken: signAccessToken(payload), user: payload });
  } catch (e) {
    next(e);
  }
});

router.post("/logout", async (req, res) => {
  res.clearCookie("refresh_token", { path: "/api/auth/refresh" });
  res.json({ ok: true });
});

export default router;
