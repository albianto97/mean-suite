import { groupByMonth, detectAnomalies } from '../../../../../../../../Downloads/spese_movimenti_improvements/spese_improvements/backend/modules/projects/spese/services/spese-analysis.service.js';
import { SpeseMovement } from '../models/spese-movement.model.js';

export async function yearlyAnalysis(req, res, next) {
  try {
    const year = Number(req.query.year || new Date().getFullYear());
    const start = new Date(year, 0, 1);
    const end = new Date(year + 1, 0, 1);
    const movements = await SpeseMovement.find({ userId: req.user.sub, date: { $gte: start, $lt: end } });
    res.json({ monthly: groupByMonth(movements), anomalies: detectAnomalies(movements) });
  } catch (err) { next(err); }
}
