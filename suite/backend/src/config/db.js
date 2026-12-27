import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDb() {
  if (!env.mongoUri) throw new Error("MONGO_URI mancante");
  if (env.mongoUri.includes("...")) throw new Error("MONGO_URI contiene '...' (placeholder)");

  await mongoose.connect(env.mongoUri, { autoIndex: true });
  console.log(`[db] connected ${mongoose.connection.name}`);
}
