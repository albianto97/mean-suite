import mongoose from 'mongoose';
import {hasProjectAccess} from '../data-scope.js';
import {Note} from '../../projects/appunti.js';
import {SpeseMovement} from '../../projects/spese/models/spese-movement.model.js';
import {SpeseLegend} from '../../projects/spese/models/spese-legend.model.js';
import {FrigoProductModel} from '../../projects/frigo/models/frigo-product.model.js';
import {RegaliEvent,RegaliGiftProduct} from '../../projects/regali/models/regali-advanced.model.js';
import { Router } from 'express';
import { requireAuth } from '../../../middleware/auth.js';
import { TrashItem } from './trash.model.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const filter = { userId: req.user.sub, restoredAt: null,expiresAt:{$gt:new Date()} };
    if (req.query.projectKey) filter.projectKey = String(req.query.projectKey);
    const items = await TrashItem.find(filter).select("projectKey entityType title expiresAt createdAt").sort({ createdAt: -1 }).limit(200).lean();
    const last=req.user.role==='admin'?await mongoose.connection.db.collection('vault.files').findOne({},{sort:{uploadDate:-1},projection:{uploadDate:1}}):null;
    res.json({items:items.filter(i=>hasProjectAccess(req.user,i.projectKey)),last:last?.uploadDate});
  } catch (e) { next(e); }
});

router.post('/:id/restore',async(req,res)=>{
 const uid=req.user.sub;
 const i=await TrashItem.findOne({_id:req.params.id,userId:uid,restoredAt:null,expiresAt:{$gt:new Date()}});
 if(!i)return res.sendStatus(404);
 const d=i.snapshot;
 const kind=i.projectKey+'/'+i.entityType;
 if(!hasProjectAccess(req.user,i.projectKey)||req.user.role!=='admin'&&req.user.projectRoles?.[i.projectKey]==='viewer')return res.sendStatus(403);
 if(kind==='spese/legend'){
   if(req.user.role!=='admin'&&req.user.projectRoles?.spese!=='admin')return res.sendStatus(403);
 }else if(String(d.owner||d.userId)!==uid)return res.sendStatus(403);
 const model={'spese/movement':SpeseMovement,'spese/legend':SpeseLegend,'frigo/product':FrigoProductModel(),'appunti/note':Note,'regali/event':RegaliEvent,'regali/product':RegaliGiftProduct}[kind];
 if(!model)return res.sendStatus(400);
 if(kind==='frigo/product')d.sharedWith=[];
 if(kind==='appunti/note'){delete d.alertId;d.sent=false}
 try{await model.create(d)}catch(e){if(e.code===11000)return res.sendStatus(409);throw e}
 i.restoredAt=new Date();await i.save();
 res.json({ok:true});
});

router.delete('/:id', async (req, res, next) => {
  try {
    await TrashItem.deleteOne({ _id: req.params.id, userId: req.user.sub });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
