import mongoose from "mongoose";
import { RegaliProduct } from "../models/regaliProduct.model.js";
import { RegaliReservation } from "../models/regaliReservation.model.js";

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