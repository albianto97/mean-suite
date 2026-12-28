import mongoose from "mongoose";
import bcrypt from "bcrypt";

const schema = new mongoose.Schema(
  {
    email: { type: String, unique: true, index: true, required: true },
    gameAlias: { type: String, maxlength: 30, select: false },
    passwordHash: { type: String, required: true },
    sessionVersion:{type:Number,default:0},resetHash:{type:String,select:false},resetUntil:{type:Date,select:false},
    allowedProjects: { type: [String], default: [] },
    projectRoles: { type: Map, of: { type: String, enum: ["viewer", "editor", "manager", "admin"] }, default: {} },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    mustChangePassword: { type: Boolean, default: false },
    passwordResetRequestedAt: { type: Date, default: null },
    passwordResetResolvedAt: { type: Date, default: null },
    passwordResetStatus: { type: String, enum: ["none", "pending", "resolved"], default: "none", index: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

schema.methods.verifyPassword = async function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

export const User = mongoose.models.User || mongoose.model("User", schema, "users");
