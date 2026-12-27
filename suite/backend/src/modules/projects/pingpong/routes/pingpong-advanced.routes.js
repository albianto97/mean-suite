import { Router } from 'express';
import { requireAuth, requireProjectRole } from '../../../../middleware/auth.js';
import { PingpongAdvancedStats, PingpongClub, PingpongSchedule } from '../models/pingpong-advanced.model.js';
import { PingpongTournament } from '../models/pingpongTournament.model.js';
import { generateRoundRobinMatches, generateSingleEliminationBracket } from '../services/tournament.service.js';

const requireProjectAdmin = requireProjectRole('admin');
const router = Router();
router.use(requireAuth);

router.get('/stats/:playerId', async (req, res, next) => { try { res.json({ stats: await PingpongAdvancedStats.findOne({ playerId: req.params.playerId }) }); } catch (e) { next(e); } });
router.post('/admin/stats/rebuild', requireProjectAdmin, async (req, res, next) => {
  try {
    const tournaments = await PingpongTournament.find({ status: 'completed' }).lean();
    const byPlayer = new Map();
    for (const t of tournaments) {
      for (const standing of t.standings || []) {
        const playerId = standing.playerId ? String(standing.playerId) : null;
        if (!playerId) continue;
        const current = byPlayer.get(playerId) || { playerId, tournaments: 0, wins: 0, losses: 0, setsWon: 0, setsLost: 0, pointsFor: 0, pointsAgainst: 0 };
        current.tournaments += 1;
        current.wins += Number(standing.wins || 0);
        current.losses += Number(standing.losses || 0);
        current.setsWon += Number(standing.setsWon || 0);
        current.setsLost += Number(standing.setsLost || 0);
        current.pointsFor += Number(standing.pointsFor || 0);
        current.pointsAgainst += Number(standing.pointsAgainst || 0);
        byPlayer.set(playerId, current);
      }
    }
    const updates = await Promise.all([...byPlayer.values()].map(stats => PingpongAdvancedStats.findOneAndUpdate({ playerId: stats.playerId }, stats, { upsert: true, returnDocument:'after' })));
    res.json({ ok: true, rebuilt: updates.length });
  } catch (e) { next(e); }
});
router.get('/clubs', async (req, res, next) => { try { res.json({ clubs: await PingpongClub.find().sort({ name: 1 }) }); } catch (e) { next(e); } });
router.post('/clubs', async (req, res, next) => { try { res.status(201).json({ club: await PingpongClub.create(req.body) }); } catch (e) { next(e); } });
router.get('/schedule/:tournamentId', async (req, res, next) => { try { res.json({ schedule: await PingpongSchedule.find({ tournamentId: req.params.tournamentId }).sort({ round: 1, plannedAt: 1 }) }); } catch (e) { next(e); } });
router.post('/admin/schedule', requireProjectAdmin, async (req, res, next) => { try { res.status(201).json({ item: await PingpongSchedule.create(req.body) }); } catch (e) { next(e); } });
router.post('/admin/tournaments/:id/seed', requireProjectAdmin, async (req, res, next) => {
  try {
    const tournament = await PingpongTournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ error: 'Torneo non trovato' });
    if (tournament.matches.some(m => m.matchId)) return res.status(400).json({ error: 'Torneo già iniziato' });
    const participants = [...(tournament.participants || [])].sort((a, b) => Number(b.ratingAtSeed || 0) - Number(a.ratingAtSeed || 0)).map((p, index) => ({ ...p.toObject?.() || p, seed: index + 1 }));
    tournament.participants = participants;
    tournament.matches = tournament.format === 'round_robin' ? generateRoundRobinMatches(participants, tournament.startDate) : generateSingleEliminationBracket(participants, tournament.startDate);
    await tournament.save();
    res.json({ ok: true, tournament });
  } catch (e) { next(e); }
});
export default router;
