import mongoose from "mongoose";
import { makeProjectModel } from "../../projectModelFactory.js";

const schemaDef = {
  sourceKeys:{type:[String],default:undefined},
  receipt:{type:String,select:false},hasReceipt:Boolean,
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
  recurringId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "SpeseRecurringMovement",
    default: null,
    index: true,
  },
};

export const SpeseMovement = makeProjectModel("spese", "movements", schemaDef);

// One row can belong to a single purchase or a basket. MongoDB enforces both cases.
SpeseMovement.schema.index({userId:1,sourceKeys:1},{unique:true,partialFilterExpression:{'sourceKeys.0':{$exists:true}}});
SpeseMovement.schema.index({ userId: 1, date: -1 });
SpeseMovement.schema.index({ userId: 1, description: 1 });

// Compatibilità con le route vecchie che fanno:
// import { SpeseMovementModel } from "../models/spese-movement.model.js";
export const SpeseMovementModel = () => SpeseMovement;
