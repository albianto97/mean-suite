import express from "express";
import { z } from "zod";
import { requireAuth, requireProjectAccess } from "../../../../middleware/auth.js";
import { SpeseMovementModel } from "../models/spese-movement.model.js";
import { SpeseLegendModel } from "../models/spese-legend.model.js";

import {
  PRIORITIES,
  attachLegend,
  buildAnalysis,
  buildDateFilter,
  buildSection,
  canEditMovement,
  getLegendMap,
  normalizeDescription,
} from "../services/spese.services.js";

const router = express.Router();

router.use((req, res, next) => {
  req.projectKey = "spese";
  next();
});

router.use(requireAuth, requireProjectAccess);

const movementCreateSchema = z.object({
  description: z.string().min(1),
  amount: z.number(),
  date: z.string().min(1),
  notes: z.string().optional().default(""),
});

const movementUpdateSchema = z.object({
  description: z.string().min(1).optional(),
  amount: z.number().optional(),
  date: z.string().min(1).optional(),
  notes: z.string().optional(),
});

const legendSchema = z.object({
  description: z.string().min(1),
  category: z.string().min(1),
  priority: z.enum(PRIORITIES),
  color: z.string().min(3).optional().default("#64748b"),
});

router.get("/movements", async (req, res, next) => {
  try {
    const Movement = SpeseMovementModel();
    const dateFilter = buildDateFilter(req.query);
    const filter = { userId: req.user.sub, ...dateFilter };
    if (req.query.description) filter.description = new RegExp(String(req.query.description), "i");

    const legendMap = await getLegendMap(req.user.sub);
    let movements = await Movement.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    movements = movements.map((movement) => attachLegend(movement, legendMap));

    if (req.query.category) movements = movements.filter((m) => m.category === req.query.category);
    if (req.query.priority) movements = movements.filter((m) => m.priority === req.query.priority);

    res.json({ movements });
  } catch (e) {
    next(e);
  }
});

router.post("/movements", async (req, res, next) => {
  try {
    const body = movementCreateSchema.parse(req.body);
    const Movement = SpeseMovementModel();
    const movement = await Movement.create({
      userId: req.user.sub,
      description: normalizeDescription(body.description),
      amount: body.amount,
      date: new Date(body.date),
      notes: body.notes,
    });
    const legendMap = await getLegendMap(req.user.sub);
    const payload = attachLegend(movement.toObject(), legendMap);

    req.app.get("io")?.to("project:spese").emit("spese:movement-created", { movement: payload });
    res.status(201).json({ movement: payload });
  } catch (e) {
    next(e);
  }
});

router.patch("/movements/:id", async (req, res, next) => {
  try {
    const body = movementUpdateSchema.parse(req.body);
    const Movement = SpeseMovementModel();
    const existing = await Movement.findOne({ _id: req.params.id, userId: req.user.sub });
    if (!existing) return res.status(404).json({ error: "Movement not found" });
    if (!canEditMovement(existing.date)) return res.status(403).json({ error: "Movement can be edited only within 10 days" });

    if (body.description !== undefined) existing.description = normalizeDescription(body.description);
    if (body.amount !== undefined) existing.amount = body.amount;
    if (body.date !== undefined) existing.date = new Date(body.date);
    if (body.notes !== undefined) existing.notes = body.notes;
    await existing.save();

    const legendMap = await getLegendMap(req.user.sub);
    const payload = attachLegend(existing.toObject(), legendMap);
    req.app.get("io")?.to("project:spese").emit("spese:movement-updated", { movement: payload });
    res.json({ movement: payload });
  } catch (e) {
    next(e);
  }
});

router.delete("/movements/:id", async (req, res, next) => {
  try {
    const Movement = SpeseMovementModel();
    const existing = await Movement.findOne({ _id: req.params.id, userId: req.user.sub });
    if (!existing) return res.status(404).json({ error: "Movement not found" });
    if (!canEditMovement(existing.date)) return res.status(403).json({ error: "Movement can be deleted only within 10 days" });
    await existing.deleteOne();
    req.app.get("io")?.to("project:spese").emit("spese:movement-deleted", { movementId: req.params.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.get("/legends", async (req, res, next) => {
  try {
    const Legend = SpeseLegendModel();
    const legends = await Legend.find({ userId: req.user.sub }).sort({ priority: 1, category: 1, description: 1 }).lean();
    res.json({ legends });
  } catch (e) {
    next(e);
  }
});

router.post("/legends", async (req, res, next) => {
  try {
    const body = legendSchema.parse(req.body);
    const Legend = SpeseLegendModel();
    const legend = await Legend.create({ ...body, description: normalizeDescription(body.description), userId: req.user.sub });
    req.app.get("io")?.to("project:spese").emit("spese:legend-created", { legend });
    res.status(201).json({ legend });
  } catch (e) {
    if (e?.code === 11000) return res.status(409).json({ error: "Legend description already exists" });
    next(e);
  }
});

router.patch("/legends/:id", async (req, res, next) => {
  try {
    const body = legendSchema.partial().parse(req.body);
    if (body.description) body.description = normalizeDescription(body.description);
    const Legend = SpeseLegendModel();
    const legend = await Legend.findOneAndUpdate({ _id: req.params.id, userId: req.user.sub }, body, { new: true }).lean();
    if (!legend) return res.status(404).json({ error: "Legend not found" });
    req.app.get("io")?.to("project:spese").emit("spese:legend-updated", { legend });
    res.json({ legend });
  } catch (e) {
    next(e);
  }
});

router.delete("/legends/:id", async (req, res, next) => {
  try {
    const Legend = SpeseLegendModel();
    const legend = await Legend.findOneAndDelete({ _id: req.params.id, userId: req.user.sub }).lean();
    if (!legend) return res.status(404).json({ error: "Legend not found" });
    req.app.get("io")?.to("project:spese").emit("spese:legend-deleted", { legendId: req.params.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.get("/dashboard", async (req, res, next) => {
  try {
    const year = Number(req.query.year || new Date().getFullYear());
    const Movement = SpeseMovementModel();
    const legendMap = await getLegendMap(req.user.sub);
    const docs = await Movement.find({ userId: req.user.sub, ...buildDateFilter({ year }) }).sort({ date: -1 }).lean();
    const movements = docs.map((movement) => attachLegend(movement, legendMap));
    const income = movements.filter((m) => m.priority === "Guadagno 🪙").reduce((s, m) => s + m.amount, 0);
    const expenses = movements.filter((m) => m.priority === "Primarie 🟢" || m.priority === "Secondarie 🟤").reduce((s, m) => s + m.amount, 0);
    const investments = movements.filter((m) => m.priority === "Futuro 🔴").reduce((s, m) => s + m.amount, 0);
    res.json({
      stats: {
        income,
        expenses,
        investments,
        balance: income - expenses - investments,
        movementCount: movements.length,
      },
      recent: movements.slice(0, 8),
    });
  } catch (e) {
    next(e);
  }
});

router.get("/summary", async (req, res, next) => {
  try {
    const year = Number(req.query.year || new Date().getFullYear());
    const Movement = SpeseMovementModel();
    const legendMap = await getLegendMap(req.user.sub);
    const docs = await Movement.find({ userId: req.user.sub, ...buildDateFilter({ year }) }).sort({ date: 1 }).lean();
    const movements = docs.map((movement) => attachLegend(movement, legendMap));
    const sections = [
      buildSection("💸 Guadagno", "Guadagno 🪙", movements, year),
      buildSection("💚 Primarie", "Primarie 🟢", movements, year),
      buildSection("🟤 Secondarie", "Secondarie 🟤", movements, year),
      buildSection("🔴 Investimenti", "Futuro 🔴", movements, year),
    ];
    const analysis = buildAnalysis(movements, year);
    res.json({ year, sections, analysis, movements });
  } catch (e) {
    next(e);
  }
});

export default router;
