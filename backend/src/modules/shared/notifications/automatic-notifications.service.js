import { Notification } from './notification.model.js';
import { notifyUser } from './notifications.service.js';
import { FrigoProductModel } from '../../projects/frigo/models/frigo-product.model.js';
import { SpeseBudget } from '../../projects/spese/models/spese-budget.model.js';
import { SpeseMovementModel } from '../../projects/spese/models/spese-movement.model.js';
import { getLegendMap, attachLegend, buildDateFilter } from '../../projects/spese/services/spese.services.js';
import { combineScopes, frigoReadableScope, hasProjectAccess } from '../data-scope.js';

async function notifyOnce(userId, dedupeKey, payload) {
  const exists = await Notification.exists({ userId, 'meta.dedupeKey': dedupeKey });
  if (exists) return null;
  return notifyUser(userId, { ...payload, meta: { ...(payload.meta || {}), dedupeKey } });
}

export async function scanAutomaticNotifications(user) {
  const userId = user.sub || user._id;
  const created = [];
  const allowed = user.allowedProjects || [];

  if (hasProjectAccess({ ...user, allowedProjects: allowed }, 'frigo')) {
    const Product = FrigoProductModel();
    const now = new Date();
    const soon = new Date(now); soon.setDate(soon.getDate() + 3);
    const products = await Product.find(combineScopes(frigoReadableScope(userId), { expiryDate: { $lte: soon }, quantity: { $gt: 0 } })).limit(50).lean();
    for (const p of products) {
      const expired = new Date(p.expiryDate) < now;
      const n = await notifyOnce(userId, `frigo:${p._id}:${expired ? 'expired' : 'expiring'}`, {
        projectKey: 'frigo',
        title: expired ? 'Prodotto scaduto' : 'Prodotto in scadenza',
        message: `${p.name} ${expired ? 'è scaduto' : 'scade a breve'}`,
        meta: { type: 'frigo_expiry', productId: String(p._id) }
      });
      if (n) created.push(n);
    }
  }

  if (hasProjectAccess({ ...user, allowedProjects: allowed }, 'spese')) {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const budgets = await SpeseBudget.find({ userId, year, $or: [{ month }, { month: null }] }).lean();
    if (budgets.length) {
      const Movement = SpeseMovementModel();
      const legendMap = await getLegendMap();
      const movements = (await Movement.find({ userId, ...buildDateFilter({ year, month }) }).lean()).map(m => attachLegend(m, legendMap));
      for (const b of budgets) {
        const spent = movements
          .filter(m => (!b.category || m.category === b.category) && (!b.priority || m.priority === b.priority))
          .reduce((s, m) => s + Math.abs(Number(m.amount || 0)), 0);
        if (b.limitAmount > 0 && spent >= b.limitAmount) {
          const n = await notifyOnce(userId, `spese-budget:${b._id}:${year}-${month}`, {
            projectKey: 'spese',
            title: 'Budget superato',
            message: `${b.category}: € ${spent.toFixed(2)} su € ${Number(b.limitAmount).toFixed(2)}`,
            meta: { type: 'budget_exceeded', budgetId: String(b._id), spent, limitAmount: b.limitAmount }
          });
          if (n) created.push(n);
        }
      }
    }
  }

  return created;
}
