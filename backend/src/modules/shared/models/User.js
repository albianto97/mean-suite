import mongoose from "mongoose";
import bcrypt from "bcrypt";

const schema = new mongoose.Schema(
  {
    email: { type: String, unique: true, index: true, required: true },
    passwordHash: { type: String, required: true },
    allowedProjects: { type: [String], default: [] },
    projectRoles: { type: Map, of: { type: String, enum: ["viewer", "editor", "admin"] }, default: {} },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

schema.methods.verifyPassword = async function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

export const User = mongoose.models.User || mongoose.model("User", schema, "users");
