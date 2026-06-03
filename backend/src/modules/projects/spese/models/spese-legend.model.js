import { makeProjectModel } from "../../projectModelFactory.js";

const schemaDef = {
  description: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    index: true,
  },
  category: {
    type: String,
    required: true,
    trim: true,
  },
  priority: {
    type: String,
    enum: ["Guadagno 🪙", "Primarie 🟢", "Secondarie 🟤", "Futuro 🔴", "Contestate 🔵"],
    required: true,
  },
  color: {
    type: String,
    default: "#64748b",
  },
};

// Collection reale MongoDB: spese_legends
// La legenda è globale: tutti gli utenti la leggono, solo admin la modifica.
export const SpeseLegend = makeProjectModel("spese", "legends", schemaDef);

SpeseLegend.schema.index({ description: 1 }, { unique: true });

export const SpeseLegendModel = () => SpeseLegend;
