import express from "express";
import { z } from "zod";
import { SpeseRecurringMovement } from "../models/spese-recurring.model.js";
import { SpeseMovementModel } from "../models/spese-movement.model.js";
import { getLegendMap, normalizeDescription, attachLegend } from "../services/spese.services.js";

const router = express.Router();

const recurringSchema = z.object({
  sourceKey:z.string().regex(/^abbonamenti:[a-f0-9]{24}:[a-f0-9-]{36}$/i).optional(),
  description: z.string().min(1),
  amount: z.number(),
  note: z.string().optional().default(""),
  frequency: z.enum(["monthly", "yearly"]).default("monthly"),
  dayOfMonth: z.number().int().min(1).max(28).default(1),
  active: z.boolean().optional().default(true),
});

function buildDueDate(year, month, dayOfMonth) {
  return new Date(Number(year), Number(month) - 1, Number(dayOfMonth), 12, 0, 0, 0);
}

function movementAlreadyGeneratedFilter(userId, recurringId, dueDate) {
  const start = new Date(dueDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { userId, recurringId, date: { $gte: start, $lt: end } };
}

router.get("/", async (req, res, next) => {
  try {
    const items = await SpeseRecurringMovement.find({ userId: req.user.sub }).sort({ active: -1, description: 1 }).lean();
    res.json({ recurring: items });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const body = recurringSchema.parse(req.body);
    const description = normalizeDescription(body.description);
    const legendMap = await getLegendMap();
    if (!legendMap.has(description.toLowerCase())) {
      return res.status(400).json({ error: "Descrizione non presente nella legenda" });
    }

    const item = await SpeseRecurringMovement.create({ ...body, description, userId: req.user.sub });
    res.status(201).json({ recurring: item });
  } catch (e) {
    if(e.code===11000&&e.keyPattern?.sourceKey)return res.status(409).json({error:'Abbonamento già collegato. Controlla le ricorrenze esistenti.'});
    next(e);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const body = recurringSchema.omit({sourceKey:true}).partial().parse(req.body);
    if (body.description) {
      body.description = normalizeDescription(body.description);
      const legendMap = await getLegendMap();
      if (!legendMap.has(body.description.toLowerCase())) {
        return res.status(400).json({ error: "Descrizione non presente nella legenda" });
      }
    }
    const item = await SpeseRecurringMovement.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.sub },
      body,
      { returnDocument:'after' }
    );
    if (!item) return res.status(404).json({ error: "Ricorrenza non trovata" });
    res.json({ recurring: item });
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await SpeseRecurringMovement.deleteOne({ _id: req.params.id, userId: req.user.sub });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.post("/generate", async (req, res, next) => {
  try {
    const year = Number(req.body?.year || new Date().getFullYear());
    const month = Number(req.body?.month || new Date().getMonth() + 1);
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
      return res.status(400).json({ error: "Anno o mese non valido" });
    }

    const Movement = SpeseMovementModel();
    const recurring = await SpeseRecurringMovement.find({ userId: req.user.sub, active: true }).lean();
    const legendMap = await getLegendMap();
    const created = [];
    const skipped = [];

    for (const item of recurring) {
      if (item.frequency === "yearly" && item.dayOfMonth && month !== 1) {
        skipped.push({ recurringId: item._id, reason: "Ricorrenza annuale non prevista per questo mese" });
        continue;
      }
      const dueDate = buildDueDate(year, month, item.dayOfMonth || 1);
      const exists = await Movement.exists(movementAlreadyGeneratedFilter(req.user.sub, item._id, dueDate));
      if (exists) {
        skipped.push({ recurringId: item._id, reason: "Già generata" });
        continue;
      }
      if (!legendMap.has(normalizeDescription(item.description).toLowerCase())) {
        skipped.push({ recurringId: item._id, reason: "Descrizione non presente nella legenda" });
        continue;
      }
      let movement;
      const source=item.sourceKey||('recurring:'+item._id);
      try{movement = await Movement.create({
        sourceKeys:[source+':'+year+'-'+String(month).padStart(2,'0')],
        userId: req.user.sub,
        recurringId: item._id,
        description: item.description,
        amount: item.amount,
        date: dueDate,
        notes: item.note || "Generato da movimento ricorrente",
      });
      }catch(e){
        if(e.code!==11000||!e.keyPattern?.sourceKeys)throw e;
        skipped.push({recurringId:item._id,reason:'Periodo già registrato'});continue;
      }
      await SpeseRecurringMovement.updateOne({ _id: item._id }, { lastGeneratedAt: new Date() });
      created.push(attachLegend(movement.toObject(), legendMap));
    }

    if (created.length) {
      req.app.get("io")?.to(`user:${req.user.sub}`).emit("spese:recurring-generated", { movements: created });
    }
    res.json({ created, skipped });
  } catch (e) {
    next(e);
  }
});

export default router;
