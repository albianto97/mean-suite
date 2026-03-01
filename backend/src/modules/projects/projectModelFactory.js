import mongoose from "mongoose";

/**
 * Crea/ritorna un model Mongoose che punta a una collection prefissata:
 * collection = `${projectKey}_${entity}`
 *
 * Esempio:
 * makeProjectModel('projectA', 'items', {...}) -> collection: projectA_items
 */
export function makeProjectModel(projectKey, entity, schemaDef, options = {}) {
  const collection = `${projectKey}_${entity}`;

  const schema = new mongoose.Schema(schemaDef, {
    timestamps: true,
    versionKey: false,
    ...options,
  });

  return mongoose.models[collection] || mongoose.model(collection, schema, collection);
}
