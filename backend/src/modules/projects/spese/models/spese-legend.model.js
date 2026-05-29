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
  },
  category: {
    type: String,
    required: true,
    trim: true,
  },
  priority: {
    type: String,
    enum: ["Guadagno 🪙", "Primarie 🟢", "Secondarie 🟤", "Futuro 🔴"],
    required: true,
  },
  color: {
    type: String,
    default: "#64748b",
  },
};

export const SpeseLegend = makeProjectModel("spese", "legends", schemaDef);

SpeseLegend.schema.index({ userId: 1, description: 1 }, { unique: true });

// Compatibilità con le route vecchie che fanno:
// import { SpeseLegendModel } from "../models/spese-legend.model.js";
export const SpeseLegendModel = () => SpeseLegend;
