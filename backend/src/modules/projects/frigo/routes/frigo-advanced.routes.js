import { Router } from 'express';
import { requireAuth } from '../../../../middleware/auth.js';
const router=Router(); router.use(requireAuth);
router.get('/expiry-alerts', async(req,res)=>{res.json({alerts:[], note:'Collega frigo_products filtrando expiryDate entro X giorni e lowStock.'})});
router.get('/recipes/suggestions', async(req,res)=>{res.json({recipes:[{title:'Pasta svuota frigo', ingredients:['pasta','pomodoro'], score:0.7}], note:'Versione base: match ingredienti presenti con ricette statiche o future API.'})});
router.post('/consumption/:productId', async(req,res)=>{res.json({ok:true, productId:req.params.productId, note:'Registra consumo e aggiorna quantità prodotto.'})});
router.get('/smart-shopping-list', async(req,res)=>{res.json({items:[], note:'Genera lista da prodotti sotto minQuantity, scadenze e consumo medio.'})});
export default router;
