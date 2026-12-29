import express from "express";
import { z } from "zod";
import { requireAuth } from "../../../middleware/auth.js";
import { requireAdmin, confirmAdmin } from "../../../middleware/admin.js";
import { env } from "../../../config/env.js";
import { User } from "../models/User.js";
import { AccessRequest } from "../models/AccessRequest.js";
import { notifyUser } from "../notifications/notifications.service.js";

const router = express.Router();

// A calendar month, clamped to the last day of the following month.
export function retryDate(r) {
  if (r.status !== 'rejected') return null;
  const date = new Date(r.reviewedAt || r.updatedAt);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + 2, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date;
}

const serializeRequest = (r) => ({
  _id: String(r._id),
  user: String(r.user),
  email: r.email,
  projectKey: r.projectKey,
  status: r.status,
  message: r.message || "",
  reviewedBy: r.reviewedBy ? String(r.reviewedBy) : null,
  reviewedAt: r.reviewedAt,
  retryAt: retryDate(r),
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

function assertKnownProject(projectKey) {
  if (env.projectKeys?.length && !env.projectKeys.includes(projectKey)) {
    const err = new Error("Unknown project");
    err.status = 400;
    throw err;
  }
}

router.get("/mine", requireAuth, async (req, res, next) => {
  try {
    const requests = await AccessRequest.find({ user: req.user.sub })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ requests: requests.map(serializeRequest) });
  } catch (e) {
    next(e);
  }
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const io = req.app.get("io");
    const { projectKey, message } = z
      .object({
        projectKey: z.string().min(1),
        message: z.string().max(500).optional().default(""),
      })
      .parse(req.body);

    assertKnownProject(projectKey);

    const user = await User.findById(req.user.sub).select("_id email role allowedProjects");
    if (!user) return res.status(404).json({ error: "User not found" });

    if (user.role === "admin" || user.allowedProjects.includes(projectKey)) {
      return res.status(409).json({ error: "Project already available" });
    }

    const existing = await AccessRequest.findOne({
      user: user._id,
      projectKey,
      status: "pending",
    });

    if (existing) {
      return res.json({ request: serializeRequest(existing), alreadyPending: true });
    }

    const last = await AccessRequest.findOne({ user: user._id, projectKey })
      .sort({ createdAt: -1 }).lean();
    const retryAt = last && retryDate(last);
    if (retryAt && retryAt.getTime() > Date.now()) {
      return res.status(409).json({error: 'Richiesta rifiutata. Attendi la data indicata negli avvisi.', retryAt});
    }

    const request = await AccessRequest.create({
      user: user._id,
      email: user.email,
      projectKey,
      message,
    });

    const payload = { request: serializeRequest(request) };
    io?.to("admins").emit("access-request:created", payload);

    const admins = await User.find({ role: "admin" }).select("_id").lean();
    await Promise.all(admins.map(admin => notifyUser(admin._id, {
      projectKey,
      title: "Nuova richiesta accesso",
      message: `${user.email} richiede accesso a ${projectKey}`,
      meta: { type: "access-request", requestId: String(request._id), projectKey }
    })));

    res.status(201).json(payload);
  } catch (e) {
    next(e);
  }
});

router.get("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const requests = await AccessRequest.find({})
      .sort({ status: 1, createdAt: -1 })
      .limit(200)
      .lean();

    res.json({ requests: requests.map(serializeRequest) });
  } catch (e) {
    next(e);
  }
});

router.patch("/:id/review", requireAuth, requireAdmin, ...confirmAdmin, async (req, res, next) => {
  try {
    const io = req.app.get("io");
    const { status } = z.object({ status: z.enum(["approved", "rejected"]) }).parse(req.body);

    const request = await AccessRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ error: "Request not found" });
    if (request.status !== "pending") {
      return res.status(409).json({ error: "Request already reviewed" });
    }

    request.status = status;
    request.reviewedBy = req.user.sub;
    request.reviewedAt = new Date();
    await request.save();

    let updatedUser = null;
    if (status === "approved") {
      updatedUser = await User.findByIdAndUpdate(
        request.user,
        { $addToSet: { allowedProjects: request.projectKey }, $set: { [`projectRoles.${request.projectKey}`]: 'editor' } },
        { returnDocument:'after' }
      ).select("_id email role allowedProjects projectRoles createdAt");

      if (updatedUser) {
        io?.to(`user:${String(updatedUser._id)}`).emit("user:projects-updated", {
          user: {
            sub: String(updatedUser._id),
            email: updatedUser.email,
            role: updatedUser.role,
            allowedProjects: updatedUser.allowedProjects,
            projectRoles: updatedUser.projectRoles || {},
          },
          addedProjects: [request.projectKey],
          removedProjects: [],
        });
      }
    }

    const payload = { request: serializeRequest(request), user: updatedUser };
    io?.to("admins").emit("access-request:reviewed", payload);
    io?.to(`user:${String(request.user)}`).emit("access-request:reviewed", payload);
    await notifyUser(request.user, {
      projectKey: request.projectKey,
      title: status === "approved" ? "Accesso approvato" : "Accesso rifiutato",
      message: status === "approved"
        ? `Ora puoi accedere a ${request.projectKey}`
        : `La richiesta per ${request.projectKey} è stata rifiutata. Puoi riprovare dal ${retryDate(request).toLocaleString('it-IT', {timeZone:'Europe/Rome',dateStyle:'short',timeStyle:'short'})}.`,
      meta: { type: "access-request", requestId: String(request._id), status }
    });

    res.json(payload);
  } catch (e) {
    next(e);
  }
});

export default router;
