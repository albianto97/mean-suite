import mongoose from "mongoose";
import { makeProjectModel } from "../../projectModelFactory.js";

const sharedWithSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        email: { type: String, required: true, trim: true, lowercase: true },
        role: { type: String, enum: ["viewer", "editor"], default: "viewer" },
        addedAt: { type: Date, default: Date.now },
    },
    { _id: false }
);

export function FrigoProductModel() {
    return makeProjectModel("frigo", "products", {
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true },
        consumed: [{qty:Number,at:Date}],
        quantity: { type: Number, default: 1, min: 0 },
        minQuantity: { type: Number, default: 0, min: 0 },
        unit: { type: String, default: "pz", trim: true },
        category: { type: String, default: "", trim: true },
        location: {
            type: String,
            enum: ["frigo", "freezer", "dispensa"],
            default: "frigo",
        },
        expiryDate: { type: Date, required: true },
        notes: { type: String, default: "", trim: true },
        inShoppingList: { type: Boolean, default: false },

        // Proprietà: l'alimento resta sempre collegato a chi l'ha inserito.
        // Se una condivisione viene rimossa, ogni utente mantiene solo i propri alimenti.
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        sharedWith: { type: [sharedWithSchema], default: [] },
        visibility: { type: String, enum: ["private", "shared"], default: "private", index: true },
    });
}
