import { connectDb } from './config/db.js';
import { installCategories } from './modules/projects/spese/defaults.js';
import mongoose from 'mongoose';
await connectDb();
try { await installCategories(); } finally { await mongoose.disconnect(); }
