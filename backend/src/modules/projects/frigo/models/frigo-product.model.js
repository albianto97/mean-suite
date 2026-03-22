import { makeProjectModel } from "../../projectModelFactory.js";

export function FrigoProductModel() {
    return makeProjectModel("frigo", "products", {
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "", trim: true },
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
        createdBy: { type: String, required: true },
    });
}
