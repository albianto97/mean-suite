import { groupByMonth, detectAnomalies } from '../services/spese-analysis.service.js';
import { SpeseMovement } from '../models/spese-movement.model.js';
import { attachLegend, getLegendMap } from '../services/spese.services.js';

export async function yearlyAnalysis(req, res, next) {
  try {
    const year = Number(req.query.year || new Date().getFullYear());
    const start = new Date(year, 0, 1);
    const end = new Date(year + 1, 0, 1);
    const legendMap = await getLegendMap();
    let movements = await SpeseMovement.find({ userId: req.user.sub, date: { $gte: start, $lt: end } }).lean();
    movements = movements.map((movement) => attachLegend(movement, legendMap));

    if (req.query.category) movements = movements.filter((m) => m.category === req.query.category);
    if (req.query.priority) movements = movements.filter((m) => m.priority === req.query.priority);

    res.json({ monthly: groupByMonth(movements), anomalies: detectAnomalies(movements) });
  } catch (err) { next(err); }
}
