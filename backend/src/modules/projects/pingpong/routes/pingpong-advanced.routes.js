import { Router } from 'express';
import { requireAuth } from '../../../../middleware/auth.js';
import { requireProjectRole } from '../../../../middleware/auth.js';
import { PingpongAdvancedStats, PingpongClub, PingpongSchedule } from '../models/pingpong-advanced.model.js';
const requireProjectAdmin = requireProjectRole('admin');

const router=Router(); router.use(requireAuth);
router.get('/stats/:playerId', async(req,res,next)=>{try{res.json({stats: await PingpongAdvancedStats.findOne({playerId:req.params.playerId})})}catch(e){next(e)}});
router.post('/admin/stats/rebuild', requireProjectAdmin, async(req,res)=>{res.json({ok:true, note:'Collega qui il ricalcolo da pingpong_matches.'})});
router.get('/clubs', async(req,res,next)=>{try{res.json({clubs: await PingpongClub.find().sort({name:1})})}catch(e){next(e)}});
router.post('/clubs', async(req,res,next)=>{try{res.status(201).json({club: await PingpongClub.create(req.body)})}catch(e){next(e)}});
router.get('/schedule/:tournamentId', async(req,res,next)=>{try{res.json({schedule: await PingpongSchedule.find({tournamentId:req.params.tournamentId}).sort({round:1,plannedAt:1})})}catch(e){next(e)}});
router.post('/admin/schedule', requireProjectAdmin, async(req,res,next)=>{try{res.status(201).json({item: await PingpongSchedule.create(req.body)})}catch(e){next(e)}});
router.post('/admin/tournaments/:id/seed', requireProjectAdmin, async(req,res)=>{res.json({ok:true, tournamentId:req.params.id, note:'Genera seed ordinando i giocatori per rating e distribuendoli nel bracket.'})});
export default router;
