import { Router } from 'express';
import { requireAuth, requireProjectAccess } from '../../../../middleware/auth.js';
import { FrigoProductModel } from '../models/frigo-product.model.js';
import { enrichProduct } from '../services/frigo.services.js';
import { notifyUser } from '../../../shared/notifications/notifications.service.js';

const router = Router();
router.use((req, _res, next) => { req.projectKey = 'frigo'; next(); });
router.use(requireAuth, requireProjectAccess);

function currentObjectId(req) { return req.user.sub; }
function filter(req) {
  if (req.user?.role === 'admin') return {};
  return { $or: [{ owner: currentObjectId(req) }, { createdBy: currentObjectId(req) }, { 'sharedWith.userId': currentObjectId(req) }] };
}
function writableFilter(req) {
  if (req.user?.role === 'admin') return {};
  return { $or: [{ owner: currentObjectId(req) }, { createdBy: currentObjectId(req) }, { sharedWith: { $elemMatch: { userId: currentObjectId(req), role: 'editor' } } }] };
}

router.get('/expiry-alerts', async (req, res, next) => {
  try {
    const Product = FrigoProductModel();
    const days = Math.max(1, Math.min(60, Number(req.query.days || 7)));
    const to = new Date(); to.setDate(to.getDate() + days);
    const products = (await Product.find({ ...filter(req), expiryDate: { $lte: to } }).sort({ expiryDate: 1 }).lean()).map(enrichProduct);
    const alerts = products.filter(p => p.status === 'expired' || p.status === 'expiring' || p.lowStock)
      .map(p => ({ productId: String(p._id), name: p.name, expiryDate: p.expiryDate, status: p.status, lowStock: p.lowStock, severity: p.status === 'expired' ? 'danger' : 'warning' }));
    res.json({ alerts });
  } catch (e) { next(e); }
});

router.get('/recipes/suggestions', async (req, res, next) => {
  try {
    const Product = FrigoProductModel();
    const products = (await Product.find(filter(req)).lean()).map(enrichProduct).filter(p => p.quantity > 0 && p.status !== 'expired');
    const names = products.map(p => String(p.name).toLowerCase());
    const recipes = [
      { title: 'Pasta svuota frigo', ingredients: ['pasta', 'pomodoro', 'formaggio'] },
      { title: 'Frittata veloce', ingredients: ['uova', 'formaggio', 'verdure'] },
      { title: 'Insalata completa', ingredients: ['insalata', 'tonno', 'pomodoro'] },
      { title: 'Riso saltato', ingredients: ['riso', 'uova', 'verdure'] },
    ].map(r => ({ ...r, score: r.ingredients.filter(i => names.some(n => n.includes(i) || i.includes(n))).length / r.ingredients.length }))
      .filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score);
    res.json({ recipes, availableProducts: products.length });
  } catch (e) { next(e); }
});

router.post('/consumption/:productId', async (req, res, next) => {
  try {
    const Product = FrigoProductModel();
    const qty = Math.max(0, Number(req.body.quantity ?? 1));
    const product = await Product.findOne({ _id: req.params.productId, ...writableFilter(req) });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    product.quantity = Math.max(0, Number(product.quantity || 0) - qty);
    if (product.quantity <= Number(product.minQuantity || 0)) product.inShoppingList = true;
    await product.save();
    const payload = enrichProduct(product.toObject());
    if (payload.inShoppingList) {
      await notifyUser(req.user.sub, { projectKey: 'frigo', type: 'warning', title: 'Prodotto da ricomprare', message: `${payload.name} è sotto scorta`, meta: { type: 'frigo_low_stock', productId: String(payload._id) } });
    }
    res.json({ ok: true, product: payload });
  } catch (e) { next(e); }
});

router.get('/smart-shopping-list', async (req, res, next) => {
  try {
    const Product = FrigoProductModel();
    const products = (await Product.find(filter(req)).sort({ expiryDate: 1 }).lean()).map(enrichProduct);
    const items = products.filter(p => p.inShoppingList || p.lowStock || p.status === 'expired')
      .map(p => ({ productId: String(p._id), name: p.name, quantity: Math.max(Number(p.minQuantity || 1), 1), unit: p.unit, reason: p.status === 'expired' ? 'scaduto' : p.lowStock ? 'sotto scorta' : 'lista spesa' }));
    res.json({ items });
  } catch (e) { next(e); }
});

export default router;
