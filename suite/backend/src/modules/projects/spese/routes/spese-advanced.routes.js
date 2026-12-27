import { Router } from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { z } from 'zod';
import { requireAuth } from '../../../../middleware/auth.js';
import { SpeseAccount, SpeseBudget, SpeseRecurring } from '../models/spese-advanced.model.js';
import { SpeseMovementModel } from '../models/spese-movement.model.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });
router.use(requireAuth);

const accountSchema = z.object({ name: z.string().min(1), type: z.enum(['cash', 'bank', 'card', 'paypal', 'revolut', 'other']).default('other'), openingBalance: z.number().default(0), color: z.string().optional(), active: z.boolean().default(true) });
const budgetSchema = z.object({ category: z.string().min(1).optional(), month: z.number().min(1).max(12).optional(), year: z.number().min(2000).max(2100).optional(), limit: z.number().optional(), limitAmount: z.number().optional() }).passthrough();
const recurringSchema = z.object({ description: z.string().min(1), amount: z.number(), dayOfMonth: z.number().min(1).max(31), category: z.string().optional(), priority: z.string().optional(), accountId: z.string().optional(), active: z.boolean().default(true) });

router.get('/accounts', async (req, res, next) => { try { res.json({ accounts: await SpeseAccount.find({ userId: req.user.sub, active: true }).sort({ name: 1 }) }); } catch (e) { next(e); } });
router.post('/accounts', async (req, res, next) => { try { const body = accountSchema.parse(req.body); res.status(201).json({ account: await SpeseAccount.create({ ...body, userId: req.user.sub }) }); } catch (e) { next(e); } });
router.get('/budgets', async (req, res, next) => { try { res.json({ budgets: await SpeseBudget.find({ userId: req.user.sub }).sort({ year: -1, month: -1 }) }); } catch (e) { next(e); } });
router.post('/budgets', async (req, res, next) => { try { const body = budgetSchema.parse(req.body); if (body.limit && !body.limitAmount) body.limitAmount = body.limit; res.status(201).json({ budget: await SpeseBudget.create({ ...body, userId: req.user.sub }) }); } catch (e) { next(e); } });
router.get('/recurring', async (req, res, next) => { try { res.json({ items: await SpeseRecurring.find({ userId: req.user.sub, active: true }).sort({ dayOfMonth: 1 }) }); } catch (e) { next(e); } });
router.post('/recurring', async (req, res, next) => { try { const body = recurringSchema.parse(req.body); res.status(201).json({ item: await SpeseRecurring.create({ ...body, userId: req.user.sub }) }); } catch (e) { next(e); } });
router.get('/forecast', async (req, res, next) => {
  try {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const Movement = SpeseMovementModel();
    const [movements, recurring] = await Promise.all([
      Movement.find({ userId: req.user.sub, date: { $gte: start, $lte: end } }).lean(),
      SpeseRecurring.find({ userId: req.user.sub, active: true }).lean(),
    ]);
    const spentSoFar = movements.reduce((sum, m) => sum + Number(m.amount || 0), 0);
    const remainingRecurring = recurring.filter(r => Number(r.dayOfMonth || 1) >= now.getDate()).reduce((sum, r) => sum + Number(r.amount || 0), 0);
    res.json({ forecast: { month: now.getMonth() + 1, year: now.getFullYear(), spentSoFar, remainingRecurring, estimatedMonthTotal: spentSoFar + remainingRecurring } });
  } catch (e) { next(e); }
});
router.post('/import/csv', upload.single('file'), async (req, res, next) => { try { if (!req.file) return res.status(400).json({ error: 'File CSV obbligatorio' }); const rows = parse(req.file.buffer.toString('utf8'), { columns: true, skip_empty_lines: true, trim: true }); res.json({ rows, count: rows.length, mappingRequired: true }); } catch (e) { next(e); } });
router.post('/ocr/light', upload.single('file'), async (req, res) => { res.status(501).json({ error: 'OCR non implementato senza provider esterno', filename: req.file?.originalname || null }); });
export default router;
