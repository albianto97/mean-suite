import mongoose from "mongoose";
import { RegaliProduct } from "../models/regaliProduct.model.js";

export async function getProduct(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid product id" });
        }

        const prod = await RegaliProduct.findById(id);
        if (!prod) {
            return res.status(404).json({ error: "Prodotto non trovato" });
        }

        res.json(prod);
    } catch (e) {
        next(e);
    }
}

export async function listProduct(req, res, next) {
    try {
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.max(parseInt(req.query.limit) || 6, 1);
        const skip = (page - 1) * limit;

        const total = await RegaliProduct.countDocuments();
        const products = await RegaliProduct.find()
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const isUser = req.user?.role === "user";
        const visible = products.map((p) => {
            const obj = p.toObject();

            if (isUser) {
                return {
                    ...obj,
                    quantity: Math.max(0, obj.stock - obj.reserved),
                };
            }

            return {
                ...obj,
                quantity: obj.stock,
                reserved: obj.reserved,
            };
        });

        res.json({
            products: visible,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
        });
    } catch (e) {
        next(e);
    }
}

export async function createProduct(req, res, next) {
    try {
        const { name, description, stock, link } = req.body;

        const product = await RegaliProduct.create({
            name,
            description,
            stock,
            reserved: 0,
            link,
        });
        const io = req.app.get("io");
        io?.to("project:regali").emit("regali:updated");
        res.status(201).json(product);
    } catch (e) {
        next(e);
    }
}

export async function updateProduct(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid product id" });
        }

        const updated = await RegaliProduct.findByIdAndUpdate(id, req.body, {
            returnDocument:'after',
            runValidators: true,
        });

        if (!updated) {
            return res.status(404).json({ error: "Prodotto non trovato" });
        }
        const io = req.app.get("io");
        io?.to("project:regali").emit("regali:updated");

        res.json(updated);
    } catch (e) {
        next(e);
    }
}

export async function deleteProduct(req, res, next) {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid product id" });
        }

        const deleted = await RegaliProduct.findByIdAndDelete(id);

        if (!deleted) {
            return res.status(404).json({ error: "Prodotto non trovato" });
        }

        const io = req.app.get("io");
        io?.to("project:regali").emit("regali:updated");

        res.json({ ok: true, message: "Prodotto eliminato" });
    } catch (e) {
        next(e);
    }
}

export async function updateQuantity(req, res, next) {
    try {
        const { id } = req.params;
        const { stock } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid product id" });
        }

        if (typeof stock !== "number" || stock < 0) {
            return res.status(400).json({ error: "Quantità non valida" });
        }

        const prod = await RegaliProduct.findByIdAndUpdate(
            id,
            { $set: { stock } },
            { returnDocument:'after', runValidators: true }
        );

        if (!prod) {
            return res.status(404).json({ error: "Prodotto non trovato" });
        }

        res.json(prod);
    } catch (e) {
        next(e);
    }
}