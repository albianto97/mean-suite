import mongoose from "mongoose";

const reservationItemSchema = new mongoose.Schema(
    {
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "RegaliProduct",
            required: true,
        },
        quantity: { type: Number, default: 1, min: 1 },
    },
    { _id: false }
);

const regaliReservationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            unique: true,
            required: true,
        },
        products: [reservationItemSchema],
        createdAt: { type: Date, default: Date.now },
    },
    {
        versionKey: false,
        collection: "regali_reservations",
    }
);

export const RegaliReservation =
    mongoose.models.RegaliReservation ||
    mongoose.model("RegaliReservation", regaliReservationSchema);