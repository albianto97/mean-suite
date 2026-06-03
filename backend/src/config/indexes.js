import mongoose from "mongoose";

const INDEXES = [
  { collection: "spese_movements", spec: { userId: 1, date: -1, description: 1 } },
  { collection: "spese_budgets", spec: { userId: 1, month: 1, category: 1 } },
  { collection: "frigo_products", spec: { createdBy: 1, expiryDate: 1, name: 1 } },
  { collection: "regali_wishlists", spec: { userId: 1, visibility: 1, status: 1 } },
  { collection: "regali_events", spec: { userId: 1, date: 1, visibility: 1 } },
  { collection: "pingpong_matches", spec: { playedAt: -1, playerIds: 1 } },
  { collection: "notifications", spec: { userId: 1, read: 1, createdAt: -1 } },
  { collection: "activity_logs", spec: { projectKey: 1, createdAt: -1, actorId: 1 } },
  { collection: "chat_messages", spec: { room: 1, createdAt: -1 } },
];

export async function ensureAppIndexes() {
  for (const { collection, spec } of INDEXES) {
    try {
      await mongoose.connection.collection(collection).createIndex(spec, { background: true });
    } catch (error) {
      console.warn(`[indexes] ${collection}: ${error.message}`);
    }
  }
}
