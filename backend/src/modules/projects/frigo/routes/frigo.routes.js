import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireAuth, requireProjectAccess } from "../../../../middleware/auth.js";
import { FrigoProductModel } from "../models/frigo-product.model.js";
import { enrichProduct } from "../services/frigo.services.js";
import { notifyUser } from "../../../shared/notifications/notifications.service.js";
import { User } from "../../../shared/models/User.js";
import { SpeseMovementModel } from "../../spese/models/spese-movement.model.js";
import { moveToTrash } from "../../../shared/trash/trash.service.js";

const router = express.Router();

router.use((req, res, next) => {
    req.projectKey = "frigo";
    next();
});

const createSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional().default(""),
    quantity: z.number().min(0).optional().default(1),
    minQuantity: z.number().min(0).optional().default(0),
    unit: z.string().optional().default("pz"),
    category: z.string().optional().default(""),
    location: z.enum(["frigo", "freezer", "dispensa"]).optional().default("frigo"),
    expiryDate: z.string().min(1),
    notes: z.string().optional().default(""),
    inShoppingList: z.boolean().optional().default(false),
});

const updateSchema = z.object({
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    quantity: z.number().min(0).optional(),
    minQuantity: z.number().min(0).optional(),
    unit: z.string().optional(),
    category: z.string().optional(),
    location: z.enum(["frigo", "freezer", "dispensa"]).optional(),
    expiryDate: z.string().optional(),
    notes: z.string().optional(),
    inShoppingList: z.boolean().optional(),
});

const shareSchema = z.object({
    email: z.string().email(),
    role: z.enum(["viewer", "editor"]).optional().default("viewer"),
});

function currentUserId(req) {
    return String(req.user.sub);
}

function currentObjectId(req) {
    return new mongoose.Types.ObjectId(currentUserId(req));
}

function isAdmin(req) {
    return req.user?.role === "admin";
}

function readableFilter(req) {
    if (isAdmin(req)) return {};
    const id = currentObjectId(req);
    return {
        $or: [
            { owner: id },
            { createdBy: id },
            { "sharedWith.userId": id },
        ],
    };
}

function writableFilter(req) {
    if (isAdmin(req)) return {};
    const id = currentObjectId(req);
    return {
        $or: [
            { owner: id },
            { createdBy: id },
            { sharedWith: { $elemMatch: { userId: id, role: "editor" } } },
        ],
    };
}

function manageableFilter(req) {
    if (isAdmin(req)) return {};
    const id = currentObjectId(req);
    return { $or: [{ owner: id }, { createdBy: id }] };
}

function emitProduct(req, eventName, productOrPayload) {
    const io = req.app.get("io");
    if (!io) return;
    const product = productOrPayload?.product || productOrPayload;
    const recipients = new Set([
        String(product.owner || product.createdBy),
        String(product.createdBy),
        ...(product.sharedWith || []).map((entry) => String(entry.userId)),
    ]);
    for (const id of recipients) io.to(`user:${id}`).emit(eventName, productOrPayload);
}

async function findUserByEmail(email) {
    return User.findOne({ email: String(email || "").trim().toLowerCase() }).select("_id email").lean();
}

router.get("/products", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const docs = await Product.find(readableFilter(req)).sort({ expiryDate: 1, createdAt: -1 }).lean();
        const products = docs.map((p) => enrichProduct(p));
        res.json({ products });
    } catch (e) {
        next(e);
    }
});

router.get("/dashboard", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const docs = await Product.find(readableFilter(req)).lean();

        const products = docs.map((p) => enrichProduct(p));

        const stats = {
            total: products.length,
            mine: products.filter((p) => String(p.owner || p.createdBy) === currentUserId(req)).length,
            shared: products.filter((p) => String(p.owner || p.createdBy) !== currentUserId(req)).length,
            expired: products.filter((p) => p.status === "expired").length,
            expiring: products.filter((p) => p.status === "expiring").length,
            shoppingList: products.filter((p) => p.inShoppingList).length,
            lowStock: products.filter((p) => p.lowStock).length,
        };

        res.json({ stats, products });
    } catch (e) {
        next(e);
    }
});

router.post("/products", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const body = createSchema.parse(req.body);
        const Product = FrigoProductModel();
        const userId = currentObjectId(req);

        const inheritedShareSource = await Product.findOne({
            $or: [{ owner: userId }, { createdBy: userId }],
            sharedWith: { $exists: true, $ne: [] },
        }).lean();
        const inheritedShares = inheritedShareSource?.sharedWith || [];

        const doc = await Product.create({
            ...body,
            expiryDate: new Date(body.expiryDate),
            createdBy: userId,
            owner: userId,
            sharedWith: inheritedShares,
            visibility: inheritedShares.length ? "shared" : "private",
        });

        const payload = enrichProduct(doc.toObject());
        emitProduct(req, "frigo:product-created", { product: payload });

        if (payload.status === "expiring" || payload.status === "expired" || payload.lowStock) {
            await notifyUser(currentUserId(req), {
                projectKey: "frigo",
                title: payload.status === "expired" ? "Prodotto scaduto" : payload.lowStock ? "Prodotto sotto scorta" : "Prodotto in scadenza",
                message: `${payload.name} richiede attenzione`,
                meta: { type: "frigo_alert", productId: String(payload._id), status: payload.status, lowStock: payload.lowStock },
            });
        }

        res.status(201).json({ product: payload });
    } catch (e) {
        next(e);
    }
});

router.patch("/products/:id", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const body = updateSchema.parse(req.body);
        const Product = FrigoProductModel();

        const update = { ...body };
        if (body.expiryDate) update.expiryDate = new Date(body.expiryDate);

        const doc = await Product.findOneAndUpdate({ _id: req.params.id, ...writableFilter(req) }, update, { new: true }).lean();
        if (!doc) return res.status(404).json({ error: "Product not found" });

        const payload = enrichProduct(doc);
        emitProduct(req, "frigo:product-updated", { product: payload });
        res.json({ product: payload });
    } catch (e) {
        next(e);
    }
});

router.delete("/products/:id", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const doc = await Product.findOneAndDelete({ _id: req.params.id, ...manageableFilter(req) }).lean();
        if (!doc) return res.status(404).json({ error: "Product not found" });
        await moveToTrash(req, { projectKey: "frigo", entityType: "product", entityId: doc._id, title: doc.name, snapshot: doc });

        emitProduct(req, "frigo:product-deleted", { productId: String(doc._id), product: doc });
        res.json({ ok: true });
    } catch (e) {
        next(e);
    }
});

router.patch("/products/:id/toggle-shopping", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const current = await Product.findOne({ _id: req.params.id, ...writableFilter(req) });
        if (!current) return res.status(404).json({ error: "Product not found" });

        current.inShoppingList = !current.inShoppingList;
        await current.save();

        const payload = enrichProduct(current.toObject());
        emitProduct(req, "frigo:product-updated", { product: payload });
        res.json({ product: payload });
    } catch (e) {
        next(e);
    }
});


router.post("/products/:id/add-expense", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const hasSpese = req.user?.role === "admin" || (req.user?.allowedProjects || []).includes("spese");
        if (!hasSpese) return res.status(403).json({ error: "Non hai accesso al progetto spese" });

        const Product = FrigoProductModel();
        const product = await Product.findOne({ _id: req.params.id, ...readableFilter(req) }).lean();
        if (!product) return res.status(404).json({ error: "Product not found" });

        const amount = Number(req.body.amount || 0);
        if (amount <= 0) return res.status(400).json({ error: "Importo obbligatorio" });

        const Movement = SpeseMovementModel();
        const movement = await Movement.create({
            userId: currentObjectId(req),
            description: req.body.description || "Spesa",
            amount,
            date: req.body.date ? new Date(req.body.date) : new Date(),
            notes: req.body.notes || `Acquisto alimento: ${product.name}`,
        });

        await notifyUser(currentUserId(req), {
            projectKey: "spese",
            title: "Spesa alimentare registrata",
            message: `${product.name}: € ${amount.toFixed(2)}`,
            meta: { type: "frigo_expense", productId: String(product._id), movementId: String(movement._id) },
        });

        res.status(201).json({ movement });
    } catch (e) { next(e); }
});

router.post("/products/:id/share", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const body = shareSchema.parse(req.body);
        const Product = FrigoProductModel();
        const product = await Product.findOne({ _id: req.params.id, ...manageableFilter(req) });
        if (!product) return res.status(404).json({ error: "Product not found" });

        const target = await findUserByEmail(body.email);
        if (!target) return res.status(404).json({ error: "User not found" });
        const ownerId = product.owner || product.createdBy;
        if (String(target._id) === String(ownerId)) return res.status(400).json({ error: "Il frigo è già del proprietario" });

        const ownerFilter = { $or: [{ owner: ownerId }, { createdBy: ownerId }] };
        const products = await Product.find(ownerFilter);
        for (const p of products) {
            const existing = p.sharedWith.find((entry) => String(entry.userId) === String(target._id));
            if (existing) {
                existing.role = body.role;
                existing.email = target.email;
            } else {
                p.sharedWith.push({ userId: target._id, email: target.email, role: body.role });
            }
            p.visibility = p.sharedWith.length ? "shared" : "private";
            await p.save();
        }

        const docs = await Product.find(ownerFilter).lean();
        const payloadProducts = docs.map((p) => enrichProduct(p));
        for (const payload of payloadProducts) emitProduct(req, "frigo:product-shared", { product: payload });
        res.json({ ok: true, products: payloadProducts, message: "Frigo e lista spesa condivisi con l'utente" });
    } catch (e) {
        next(e);
    }
});

router.delete("/products/:id/share/:userId", requireAuth, requireProjectAccess, async (req, res, next) => {
    try {
        const Product = FrigoProductModel();
        const product = await Product.findOne({ _id: req.params.id, ...manageableFilter(req) });
        if (!product) return res.status(404).json({ error: "Product not found" });

        const ownerId = product.owner || product.createdBy;
        const ownerFilter = { $or: [{ owner: ownerId }, { createdBy: ownerId }] };
        const products = await Product.find(ownerFilter);
        for (const p of products) {
            p.sharedWith = p.sharedWith.filter((entry) => String(entry.userId) !== String(req.params.userId));
            p.visibility = p.sharedWith.length ? "shared" : "private";
            await p.save();
        }

        const docs = await Product.find(ownerFilter).lean();
        const payloadProducts = docs.map((p) => enrichProduct(p));
        for (const payload of payloadProducts) emitProduct(req, "frigo:product-shared", { product: payload });
        res.json({ ok: true, products: payloadProducts, message: "Condivisione frigo rimossa" });
    } catch (e) {
        next(e);
    }
});


export default router;
