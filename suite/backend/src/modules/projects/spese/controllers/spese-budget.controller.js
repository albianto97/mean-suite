import { SpeseBudget } from '../models/spese-budget.model.js';

export async function listBudgets(req, res, next) {
  try {
    const year = Number(req.query.year || new Date().getFullYear());
    const budgets = await SpeseBudget.find({ userId: req.user.sub, year }).sort({ month: 1, category: 1 });
    res.json({ budgets });
  } catch (err) { next(err); }
}

export async function upsertBudget(req, res, next) {
  try {
    const { year, month = null, category } = req.body;
    const budget = await SpeseBudget.findOneAndUpdate(
      { userId: req.user.sub, year, month, category },
      { ...req.body, userId: req.user.sub },
      { returnDocument:'after', upsert: true }
    );
    res.json({ budget });
  } catch (err) { next(err); }
}

export async function deleteBudget(req, res, next) {
  try {
    await SpeseBudget.deleteOne({ _id: req.params.id, userId: req.user.sub });
    res.json({ ok: true });
  } catch (err) { next(err); }
}
