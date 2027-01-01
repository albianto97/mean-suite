import mongoose from "mongoose";

const INDEXES = [
  { collection: "spese_movements", spec: { userId: 1, date: -1, description: 1 } },
  { collection: "spese_budgets", spec: { userId: 1, year: 1, month: 1, category: 1 }, options: { unique: true } },
  { collection: "frigo_products", spec: { owner: 1, expiryDate: 1, name: 1 } },
  { collection: "frigo_products", spec: { "sharedWith.userId": 1, expiryDate: 1 } },
  { collection: "regali_wishlists", spec: { owner: 1, visibility: 1, updatedAt: -1 } },
  { collection: "regali_events", spec: { owner: 1, date: 1 } },
  { collection: "pingpong_matches", spec: { createdAt: -1, player1: 1, player2: 1 } },
  { collection: "shared_notifications", spec: { userId: 1, read: 1, createdAt: -1 } },
  { collection: "shared_activity_logs", spec: { userId: 1, projectKey: 1, createdAt: -1 } },
  { collection: "shared_global_chat_messages", spec: { targetType: 1, recipientId: 1, createdAt: -1 } },
];

export async function ensureAppIndexes() {
  // The old constraint prevented one account from joining multiple groups.
  const groups=mongoose.connection.collection('families');
  const indexes=await groups.listIndexes().toArray().catch(e=>{if(e.code===26)return [];throw e});
  for(const idx of indexes)if(idx.unique&&idx.key['members.uid']===1&&Object.keys(idx.key).length===1){
    await groups.createIndex({'members.uid':1,owner:1});
    await groups.dropIndex(idx.name);
  }
  for (const { collection, spec, options = {} } of INDEXES) {
    try {
      await mongoose.connection.collection(collection).createIndex(spec, { background: true, ...options });
    } catch (error) {
      console.warn(`[indexes] ${collection}: ${error.message}`);
    }
  }
}
