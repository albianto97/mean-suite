import express from "express";
import { z } from "zod";
import { requireAuth, requireProjectAccess } from "../../../../middleware/auth.js";
import { FrigoProductModel } from "../models/frigo-product.model.js";
import {getProductStatus} from "../services/frigo.services.js";

const router = express.Router();

const createSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional().default(""),
    quantity: z.number().min(0).optional().default(1),
    unit: z.string().optional().default("pz"),
    category: z.string().optional().default(""),
    expiryDate: z.string().min(1),
    notes: z.string().optional().default(""),
    inShoppingList: z.boolean().optional().default(false),
});

const updateSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    quantity: z.number().min(0).optional(),
    unit: z.string().optional(),
    category: z.string().optional(),
    expiryDate: z.string().optional(),
    notes: z.string().optional(),
    inShoppingList: z.boolean().optional(),
});

router.get("/api/frigo/products", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const docs = await Product.find({}).sort({ expiryDate: 1, createdAt: -1 }).lean();

        const products = docs.map((p) => ({
            ...p,
            ...getProductStatus(p.expiryDate),
        }));

        res.json({ products });
    } catch (e) {
        next(e);
    }
});

router.get("/api/frigo/dashboard", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const docs = await Product.find({}).lean();

        const enriched = docs.map((p) => ({
            ...p,
            ...getProductStatus(p.expiryDate),
        }));

        const stats = {
            total: enriched.length,
            expired: enriched.filter((p) => p.status === "expired").length,
            expiring: enriched.filter((p) => p.status === "expiring").length,
            shoppingList: enriched.filter((p) => p.inShoppingList).length,
        };

        res.json({ stats, products: enriched });
    } catch (e) {
        next(e);
    }
});

router.post("/api/frigo/products", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const body = createSchema.parse(req.body);
        const Product = FrigoProductModel();

        const doc = await Product.create({
            ...body,
            expiryDate: new Date(body.expiryDate),
            createdBy: req.user.sub,
        });

        const io = req.app.get("io");
        if (io) {
            io.to("project:frigo").emit("frigo:product-created", {
                product: {
                    ...doc.toObject(),
                    ...getProductStatus(doc.expiryDate),
                },
            });
        }

        res.json({
            product: {
                ...doc.toObject(),
                ...getProductStatus(doc.expiryDate),
            },
        });
    } catch (e) {
        next(e);
    }
});

router.patch("/api/frigo/products/:id", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const body = updateSchema.parse(req.body);
        const Product = FrigoProductModel();

        const update = { ...body };
        if (body.expiryDate) {
            update.expiryDate = new Date(body.expiryDate);
        }

        const doc = await Product.findByIdAndUpdate(req.params.id, update, { new: true }).lean();

        if (!doc) {
            return res.status(404).json({ error: "Product not found" });
        }

        const io = req.app.get("io");
        if (io) {
            io.to("project:frigo").emit("frigo:product-updated", {
                product: {
                    ...doc,
                    ...getProductStatus(doc.expiryDate),
                },
            });
        }

        res.json({
            product: {
                ...doc,
                ...getProductStatus(doc.expiryDate),
            },
        });
    } catch (e) {
        next(e);
    }
});

router.delete("/api/frigo/products/:id", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const doc = await Product.findByIdAndDelete(req.params.id).lean();

        if (!doc) {
            return res.status(404).json({ error: "Product not found" });
        }

        const io = req.app.get("io");
        if (io) {
            io.to("project:frigo").emit("frigo:product-deleted", {
                productId: String(doc._id),
            });
        }

        res.json({ ok: true });
    } catch (e) {
        next(e);
    }
});

router.patch("/api/frigo/products/:id/toggle-shopping", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const current = await Product.findById(req.params.id);

        if (!current) {
            return res.status(404).json({ error: "Product not found" });
        }

        current.inShoppingList = !current.inShoppingList;
        await current.save();

        const payload = {
            ...current.toObject(),
            ...getProductStatus(current.expiryDate),
        };

        const io = req.app.get("io");
        if (io) {
            io.to("project:frigo").emit("frigo:product-updated", {
                product: payload,
            });
        }

        res.json({ product: payload });
    } catch (e) {
        next(e);
    }
});

export default router;
