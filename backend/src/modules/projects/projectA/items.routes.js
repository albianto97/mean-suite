import express from "express";
import { z } from "zod";
import { makeProjectModel } from "../projectModelFactory.js";
import { requireAuth, requireProjectAccess } from "../../../middleware/auth.js";

const router = express.Router();

// Model: projectA_items
function ItemModel(projectKey) {
  return makeProjectModel(projectKey, "items", {
    name: { type: String, required: true },
    score: { type: Number, default: 0 },
  });
}

// GET /api/:projectKey/items
router.get("/api/:projectKey/items", requireAuth, requireProjectAccess, async (req, res, next) => {
  try {
    const Item = ItemModel(req.projectKey);
    const items = await Item.find({}).sort({ createdAt: -1 }).lean();
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

// POST /api/:projectKey/items
router.post("/api/:projectKey/items", requireAuth, requireProjectAccess, async (req, res, next) => {
  try {
    const { name, score } = z.object({
      name: z.string().min(1),
      score: z.number().optional()
    }).parse(req.body);

    const Item = ItemModel(req.projectKey);
    const doc = await Item.create({ name, score: score ?? 0 });
    res.json({ item: doc });
  } catch (e) {
    next(e);
  }
});

export default router;
