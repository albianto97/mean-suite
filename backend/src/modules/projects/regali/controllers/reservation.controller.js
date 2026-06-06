import mongoose from "mongoose";
import { RegaliProduct } from "../models/regaliProduct.model.js";
import { RegaliReservation } from "../models/regaliReservation.model.js";
import { SpeseMovementModel } from "../../spese/models/spese-movement.model.js";
import { notifyUser } from "../../../shared/notifications/notifications.service.js";

export async function getMyReservations(req, res, next) {
    try {
        const userId = req.user.sub;

        const reservation = await RegaliReservation.findOne({ userId }).populate(
            "products.productId"
        );

        res.json(reservation || { userId, products: [] });
    } catch (e) {
        next(e);
    }
}

export async function addProduct(req, res, next) {
    try {
        if (req.user?.role === 'admin') return res.status(403).json({ error: "L'admin vede e gestisce i regali, ma non può prenotare" });
        const userId = req.user.sub;
        const productId =
            req.params.productId || req.params.id || req.body.productId;

        if (!productId) {
            return res.status(400).json({ error: "productId mancante" });
        }

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({ error: "productId non valido" });
        }

        const prod = await RegaliProduct.findById(productId);
        if (!prod) {
            return res.status(404).json({ error: "Prodotto non trovato" });
        }

        if (prod.reserved >= prod.stock) {
            return res.status(409).json({ error: "Prodotto esaurito" });
        }

        let reservation = await RegaliReservation.findOne({ userId });

        if (!reservation) {
            await RegaliReservation.create({
                userId,
                products: [{productId, quantity: 1}],
            });
        } else {
            const existing = reservation.products.find(
                (p) => String(p.productId) === String(productId)
            );

            if (existing) {
                existing.quantity += 1;
            } else {
                reservation.products.push({ productId, quantity: 1 });
            }

            await reservation.save();
        }

        await RegaliProduct.findByIdAndUpdate(productId, { $inc: { reserved: 1 } });

        const populated = await RegaliReservation.findOne({ userId }).populate(
            "products.productId"
        );

        const io = req.app.get("io");
        io?.to("project:regali").emit("regali:updated");

        res.status(200).json({
            ok: true,
            message: "Prodotto prenotato con successo",
            reservation: populated,
        });
    } catch (e) {
        next(e);
    }
}

export async function removeProduct(req, res, next) {
    try {
        if (req.user?.role === 'admin') return res.status(403).json({ error: "L'admin non può modificare prenotazioni come acquirente" });
        const userId = req.user.sub;
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({ error: "productId non valido" });
        }

        const reservation = await RegaliReservation.findOne({ userId });
        if (!reservation) {
            return res.status(404).json({ error: "Prenotazione non trovata" });
        }

        const item = reservation.products.find(
            (p) => String(p.productId) === String(productId)
        );

        if (!item) {
            return res
                .status(404)
                .json({ error: "Prodotto non presente in prenotazione" });
        }

        await RegaliProduct.findByIdAndUpdate(productId, { $inc: { reserved: -1 } });

        if (item.quantity > 1) {
            await RegaliReservation.updateOne(
                { userId, "products.productId": productId },
                { $inc: { "products.$.quantity": -1 } }
            );
        } else {
            await RegaliReservation.updateOne(
                { userId },
                {
                    $pull: {
                        products: { productId: new mongoose.Types.ObjectId(productId) },
                    },
                }
            );
        }

        const updated = await RegaliReservation.findOne({ userId }).populate(
            "products.productId"
        );
        const io = req.app.get("io");
        io?.to("project:regali").emit("regali:updated");

        res.json(updated || { userId, products: [] });
    } catch (e) {
        next(e);
    }
}

export async function clearReservations(req, res, next) {
    try {
        if (req.user?.role === 'admin') return res.status(403).json({ error: "L'admin non può modificare prenotazioni come acquirente" });
        const userId = req.user.sub;

        const reservation = await RegaliReservation.findOne({ userId });
        if (!reservation) {
            return res.json({ ok: true, message: "Nulla da svuotare" });
        }

        await Promise.all(
            reservation.products.map((p) =>
                RegaliProduct.findByIdAndUpdate(p.productId, {
                    $inc: { reserved: -p.quantity },
                })
            )
        );

        await RegaliReservation.deleteOne({ userId });

        const io = req.app.get("io");
        io?.to("project:regali").emit("regali:updated");
        
        res.json({ ok: true, message: "Prenotazioni svuotate" });
    } catch (e) {
        next(e);
    }
}
export async function markPurchased(req, res, next) {
    try {
        if (req.user?.role === 'admin') return res.status(403).json({ error: "L'admin non può acquistare regali come utente" });
        const userId = req.user.sub;
        const { productId } = req.params;
        const amount = Number(req.body.amount || 0);

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({ error: "productId non valido" });
        }
        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({ error: "Importo acquisto obbligatorio" });
        }

        const reservation = await RegaliReservation.findOne({ userId });
        if (!reservation) return res.status(404).json({ error: "Prenotazione non trovata" });

        const item = reservation.products.find((p) => String(p.productId) === String(productId));
        if (!item) return res.status(404).json({ error: "Prodotto non presente in prenotazione" });

        const product = await RegaliProduct.findById(productId).lean();
        if (!product) return res.status(404).json({ error: "Prodotto non trovato" });

        const hasSpese = (req.user?.allowedProjects || []).includes("spese");
        if (!hasSpese) return res.status(403).json({ error: "Non hai accesso al progetto spese" });

        let movementId = item.purchaseMovementId;
        if (!item.purchased || !movementId) {
            const Movement = SpeseMovementModel();
            const movement = await Movement.create({
                userId,
                description: req.body.description || `Regalo: ${product.name}`,
                amount,
                date: req.body.date ? new Date(req.body.date) : new Date(),
                notes: req.body.notes || `Acquisto regalo prenotato: ${product.name}`,
            });
            movementId = movement._id;
        }

        item.purchased = true;
        item.purchasedAt = new Date();
        item.purchaseAmount = amount;
        item.purchaseMovementId = movementId;
        await reservation.save();

        await notifyUser(userId, {
            projectKey: "regali",
            title: "Regalo acquistato",
            message: `${product.name}: € ${amount.toFixed(2)} registrati nelle spese`,
            meta: { type: "gift_purchased", productId: String(productId), movementId: String(movementId), amount },
        });

        const populated = await RegaliReservation.findOne({ userId }).populate("products.productId");
        const io = req.app.get("io");
        io?.to("project:regali").emit("regali:updated");
        io?.to(`user:${userId}`).emit("spese:movement-created", { source: "regali", movementId });

        res.json({ ok: true, reservation: populated, movementId });
    } catch (e) {
        next(e);
    }
}
