import {baseNames} from '../defaults.js';
import wallet from "./wallet.js";
import express from "express";
import { z } from "zod";
import { requireAuth, requireProjectAccess } from "../../../../middleware/auth.js";
import { requireProjectRole } from "../../../../middleware/auth.js";
import { SpeseMovementModel } from "../models/spese-movement.model.js";
import { SpeseLegendModel } from "../models/spese-legend.model.js";
import analysisRoutes from "./spese-analysis.routes.js";
import budgetRoutes from "./spese-budget.routes.js";
import recurringRoutes from "./spese-recurring.routes.js";
import { notifyUser } from "../../../shared/notifications/notifications.service.js";
import { moveToTrash } from "../../../shared/trash/trash.service.js";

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
const requireProjectAdmin = requireProjectRole('admin');

const router = express.Router();

router.use((req, res, next) => {
  req.projectKey = "spese";
  next();
});

router.use(requireAuth, requireProjectAccess);
router.use("/wallets",wallet);

router.use("/analysis", analysisRoutes);
router.use("/budgets", budgetRoutes);
router.use("/recurring", recurringRoutes);

const movementCreateSchema = z.object({
  sourceKeys:z.array(z.string().regex(/^(?:(?:lista|casa|garage):[a-f0-9]{24}:[a-f0-9-]{36}|abbonamenti:[a-f0-9]{24}:[a-f0-9-]{36}:\d{4}-\d{2}|regali:[a-f0-9]{24})$/i)).min(1).max(600).refine(a=>a.length===new Set(a).size).optional(),
  description: z.string().min(1),
  amount: z.number(),
  date: z.string().min(1),
  receipt:z.string().max(600000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/).nullable().optional(),
  notes: z.string().optional().default(""),
});

const movementUpdateSchema = z.object({
  description: z.string().min(1).optional(),
  amount: z.number().optional(),
  date: z.string().min(1).optional(),
  receipt:z.string().max(600000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/).nullable().optional(),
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

    const legendMap = await getLegendMap();
    let movements = await Movement.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    movements = movements.map((movement) => attachLegend(movement, legendMap));

    if (req.query.category) movements = movements.filter((m) => m.category === req.query.category);
    if (req.query.priority) movements = movements.filter((m) => m.priority === req.query.priority);

    res.json({ movements });
  } catch (e) {
    next(e);
  }
});

router.get('/linked/:book',async(req,res)=>{
  if(!/^[a-f0-9]{24}$/i.test(req.params.book))return res.sendStatus(400);
  const match=new RegExp('^(lista|garage|casa|abbonamenti):'+req.params.book+':');
  const records=await SpeseMovementModel().find({userId:req.user.sub,sourceKeys:match}).select('sourceKeys').lean();
  res.set('Cache-Control','private, no-store').json({keys:records.flatMap(m=>m.sourceKeys.filter(k=>match.test(k)))});
});
router.post("/movements", async (req, res, next) => {
  try {
    const body = movementCreateSchema.parse(req.body);
    const normalizedDescription = normalizeDescription(body.description);
    const legendMap = await getLegendMap();
    if (!legendMap.has(normalizedDescription.toLowerCase())) {
      return res.status(400).json({ error: "Descrizione non presente nella legenda" });
    }

    const Movement = SpeseMovementModel();
    const movement = await Movement.create({
      sourceKeys:body.sourceKeys,
      userId: req.user.sub,
      description: normalizedDescription,
      amount: body.amount,
      date: new Date(body.date),
      notes: body.notes, receipt:body.receipt,hasReceipt:!!body.receipt,
    });
    const payload = attachLegend(movement.toObject(), legendMap);
    delete payload.receipt;

    req.app.get("io")?.to(`user:${req.user.sub}`).emit("spese:movement-created", { movement: payload });
    if ((payload.priority || '').includes('Primarie') || (payload.priority || '').includes('Secondarie') || payload.priority==='Contestate 🔵') {
      await notifyUser(req.user.sub, {
        projectKey: 'spese',
        title: 'Nuova spesa registrata',
        message: `${payload.description}: € ${Number(payload.amount || 0).toFixed(2)}`,
        meta: { type: 'expense_created', movementId: String(payload._id), amount: payload.amount }
      });
    }
    res.status(201).json({ movement: payload });
  } catch (e) {
    if(e.code===11000&&e.keyPattern?.sourceKeys)return res.status(409).json({error:'Una o più voci sono già in Spese. Nessun movimento aggiunto. Riapri la raccolta per aggiornare il totale.'});
    next(e);
  }
});

router.get('/movements/:id/receipt',async(req,res)=>{
  const m=await SpeseMovementModel().findOne({_id:req.params.id,userId:req.user.sub}).select('+receipt').lean();
  if(!m?.receipt)return res.sendStatus(404);
  res.set('Cache-Control','private, no-store').json({receipt:m.receipt});
});
router.patch("/movements/:id" , async (req, res, next) => {
  try {
    const body = movementUpdateSchema.parse(req.body);
    const Movement = SpeseMovementModel();
    const existing = await Movement.findOne({ _id: req.params.id, userId: req.user.sub }).select("+receipt");
    if (!existing) return res.status(404).json({ error: "Movement not found" });
    if (!canEditMovement(existing.date)) return res.status(403).json({ error: "Movement can be edited only within 10 days" });

    if (body.description !== undefined) {
      const normalizedDescription = normalizeDescription(body.description);
      const legendMap = await getLegendMap();
      if (!legendMap.has(normalizedDescription.toLowerCase())) {
        return res.status(400).json({ error: "Descrizione non presente nella legenda" });
      }
      existing.description = normalizedDescription;
    }
    if (body.amount !== undefined) existing.amount = body.amount;
    if (body.date !== undefined) existing.date = new Date(body.date);
    if (body.notes !== undefined) existing.notes = body.notes;
    if(body.receipt!==undefined){existing.receipt=body.receipt;existing.hasReceipt=!!body.receipt}
    await existing.save();

    const legendMap = await getLegendMap();
    const payload = attachLegend(existing.toObject(), legendMap);
    delete payload.receipt;
    req.app.get("io")?.to(`user:${req.user.sub}`).emit("spese:movement-updated", { movement: payload });
    res.json({ movement: payload });
  } catch (e) {
    next(e);
  }
});

router.delete("/movements/:id", async (req, res, next) => {
  try {
    const Movement = SpeseMovementModel();
    const existing = await Movement.findOne({ _id: req.params.id, userId: req.user.sub }).select("+receipt");
    if (!existing) return res.status(404).json({ error: "Movement not found" });
    if (!canEditMovement(existing.date)) return res.status(403).json({ error: "Movement can be deleted only within 10 days" });
    const snapshot = existing.toObject();
    await existing.deleteOne();
    await moveToTrash(req, { projectKey: "spese", entityType: "movement", entityId: snapshot._id, title: snapshot.description, snapshot });
    req.app.get("io")?.to(`user:${req.user.sub}`).emit("spese:movement-deleted", { movementId: req.params.id });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.get("/legends", async (req, res, next) => {
  try {
    const Legend = SpeseLegendModel();
    const legends = await Legend.find({}).sort({ priority: 1, category: 1, description: 1 }).lean();
    res.json({ legends:legends.map(l=>({...l,base:baseNames.has(l.description)})) });
  } catch (e) {
    next(e);
  }
});

router.post("/legends", requireProjectAdmin, async (req, res, next) => {
  try {
    const body = legendSchema.parse(req.body);
    const Legend = SpeseLegendModel();
    const legend = await Legend.create({ ...body, description: normalizeDescription(body.description) });
    req.app.get("io")?.to("project:spese").emit("spese:legend-created", { legend });
    res.status(201).json({ legend });
  } catch (e) {
    if (e?.code === 11000) return res.status(409).json({ error: "Legend description already exists" });
    next(e);
  }
});

router.patch("/legends/:id", requireProjectAdmin, async (req, res, next) => {
  try {
    const body = legendSchema.partial().parse(req.body);
    if (body.description) body.description = normalizeDescription(body.description);
    const Legend = SpeseLegendModel();
    const legend = await Legend.findByIdAndUpdate(req.params.id, body, { returnDocument:'after' }).lean();
    if (!legend) return res.status(404).json({ error: "Legend not found" });
    req.app.get("io")?.to("project:spese").emit("spese:legend-updated", { legend });
    res.json({ legend });
  } catch (e) {
    next(e);
  }
});

router.delete("/legends/:id", requireProjectAdmin, async (req, res, next) => {
  try {
    const Legend = SpeseLegendModel();
    const legend = await Legend.findByIdAndDelete(req.params.id).lean();
    if (!legend) return res.status(404).json({ error: "Legend not found" });
    await moveToTrash(req, { projectKey: "spese", entityType: "legend", entityId: legend._id, title: legend.description, snapshot: legend });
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
    const legendMap = await getLegendMap();
    const docs = await Movement.find({ userId: req.user.sub, ...buildDateFilter({ year }) }).sort({ date: -1 }).lean();
    const movements = docs.map((movement) => attachLegend(movement, legendMap));
    const income = movements.filter((m) => m.priority === "Guadagno 🪙").reduce((s, m) => s + m.amount, 0);
    const expenses = movements.filter((m) => m.priority === "Primarie 🟢" || m.priority === "Secondarie 🟤" || m.priority === "Contestate 🔵").reduce((s, m) => s + m.amount, 0);
    const investments = movements.filter((m) => m.priority === "Futuro🔴").reduce((s, m) => s + m.amount, 0);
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
    const legendMap = await getLegendMap();
    const docs = await Movement.find({ userId: req.user.sub, ...buildDateFilter({ year }) }).sort({ date: 1 }).lean();
    const movements = docs.map((movement) => attachLegend(movement, legendMap));
    const sections = [
      buildSection("💸 Guadagno", "Guadagno 🪙", movements, year),
      buildSection("💚 Primarie", "Primarie 🟢", movements, year),
      buildSection("🟤 Secondarie", "Secondarie 🟤", movements, year),
      buildSection("🔵 Contestate", "Contestate 🔵", movements, year),
      buildSection("🔴 Investimenti", "Futuro🔴", movements, year),
    ];
    const analysis = buildAnalysis(movements, year);
    res.json({ year, sections, analysis, movements });
  } catch (e) {
    next(e);
  }
});

export default router;
