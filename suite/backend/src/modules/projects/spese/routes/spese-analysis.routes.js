import { Router } from 'express';
import { yearlyAnalysis } from '../controllers/spese-analysis.controller.js';
const router = Router();
router.get('/yearly', yearlyAnalysis);
export default router;
