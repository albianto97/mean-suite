import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../../../middleware/auth.js';
import { requireProjectRole } from '../../../../middleware/auth.js';
import { SanremoActivity, SanremoEdition, SanremoRankingSnapshot, SanremoReaction } from '../models/sanremo-social.model.js';
const requireProjectAdmin = requireProjectRole('admin');

const router = Router();
const voteLimiter = rateLimit({ windowMs: 60_000, limit: 120 });
router.use(requireAuth);

router.get('/editions', async (req,res,next)=>{ try{ res.json({ editions: await SanremoEdition.find().sort({year:-1}) }); }catch(e){next(e)} });
router.post('/admin/editions', requireProjectAdmin, async (req,res,next)=>{ try{ res.status(201).json({ edition: await SanremoEdition.create(req.body) }); }catch(e){next(e)} });

router.get('/activity', async (req,res,next)=>{ try{ const activity = await SanremoActivity.find(req.query.editionId ? {editionId:req.query.editionId}:{}).sort({createdAt:-1}).limit(100); res.json({ activity }); }catch(e){next(e)} });
router.post('/reactions', voteLimiter, async (req,res,next)=>{ try{ const reaction = await SanremoReaction.findOneAndUpdate({ userId:req.user.sub, targetType:req.body.targetType, targetId:req.body.targetId }, { ...req.body, userId:req.user.sub }, { upsert:true, returnDocument:'after' }); req.app.get('io')?.to('project:sanremo').emit('sanremo:activity', { type:'reaction', message:'Nuova reazione', createdAt:new Date().toISOString() }); res.json({ reaction }); }catch(e){next(e)} });

router.post('/admin/rankings/snapshot', requireProjectAdmin, async (req,res,next)=>{ try{ const snapshot = await SanremoRankingSnapshot.create({ ...req.body, generatedBy:req.user.sub }); req.app.get('io')?.to('project:sanremo').emit('sanremo:ranking-updated', { editionId:req.body.editionId, nightNumber:req.body.nightNumber }); res.status(201).json({ snapshot }); }catch(e){next(e)} });
router.get('/rankings/snapshots', async (req,res,next)=>{ try{ res.json({ snapshots: await SanremoRankingSnapshot.find(req.query).sort({createdAt:-1}) }); }catch(e){next(e)} });

router.get('/admin/moderation/anomalies', requireProjectAdmin, async (req,res)=>{
  res.json({ anomalies: [], note: 'Collega qui query reali su voti duplicati, rate insoliti e pattern sospetti.' });
});

export default router;
