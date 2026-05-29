import mongoose from "mongoose";
import { makeProjectModel } from "../../projectModelFactory.js";

const schemaDef = {
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
        index: true,
    },
    amount: {
        type: Number,
        required: true,
    },
    date: {
        type: Date,
        required: true,
        index: true,
    },
    notes: {
        type: String,
        default: "",
    },
};

const SpeseMovement = makeProjectModel(
    "spese",
    "movements",
    schemaDef
);

SpeseMovement.schema.index({ userId: 1, date: -1 });
SpeseMovement.schema.index({ userId: 1, description: 1 });

export const SpeseMovementModel = () => SpeseMovement;