import { Router } from 'express';
import { deleteBudget, listBudgets, upsertBudget } from '../controllers/spese-budget.controller.js';
const router = Router();
router.get('/', listBudgets);
router.post('/', upsertBudget);
router.delete('/:id', deleteBudget);
export default router;
