import mongoose from "mongoose";

const regaliProductSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        stock: { type: Number, required: true, min: 0 },
        reserved: { type: Number, default: 0, min: 0 },
        link: { type: String, default: "" },
        createdAt: { type: Date, default: Date.now },
    },
    {
        versionKey: false,
        collection: "regali_products",
    }
);

export const RegaliProduct =
    mongoose.models.RegaliProduct ||
    mongoose.model("RegaliProduct", regaliProductSchema);