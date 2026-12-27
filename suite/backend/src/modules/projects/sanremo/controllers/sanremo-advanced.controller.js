import { SanremoEdition } from '../models/sanremo-edition.model.js';
import { SanremoAdvancedPrediction } from '../models/sanremo-prediction.model.js';
import { SanremoVote } from '../models/sanremo.model.js';
import { createRankingSnapshot, latestRankingSnapshot } from '../services/sanremo-ranking-snapshot.service.js';
import { badgesForUser } from '../services/sanremo-prediction-score.service.js';

export async function listEditions(req, res, next) {
  try {
    const editions = await SanremoEdition.find().sort({ year: -1 }).lean();
    res.json({ editions });
  } catch (err) { next(err); }
}

export async function createEdition(req, res, next) {
  try {
    const { year, name, status = 'draft', notes = '' } = req.body;
    const edition = await SanremoEdition.create({ year, name, status, notes });
    req.app.get('io')?.to?.('project:sanremo')?.emit?.('sanremo:edition-created', { edition });
    res.status(201).json({ edition });
  } catch (err) { next(err); }
}

export async function updateEdition(req, res, next) {
  try {
    const edition = await SanremoEdition.findByIdAndUpdate(req.params.id, req.body, { returnDocument:'after', runValidators: true });
    req.app.get('io')?.to?.('project:sanremo')?.emit?.('sanremo:edition-updated', { edition });
    res.json({ edition });
  } catch (err) { next(err); }
}

export async function upsertPrediction(req, res, next) {
  try {
    const userId = req.user.sub || req.user.id;
    const { editionYear, winnerArtistId, top5 = [], bestLookArtistId, bestPerformanceArtistId, surpriseArtistId } = req.body;
    const prediction = await SanremoAdvancedPrediction.findOneAndUpdate(
      { editionYear, userId },
      { winnerArtistId, top5, bestLookArtistId, bestPerformanceArtistId, surpriseArtistId },
      { upsert: true, returnDocument:'after', runValidators: true }
    );
    res.json({ prediction });
  } catch (err) { next(err); }
}

export async function myPrediction(req, res, next) {
  try {
    const userId = req.user.sub || req.user.id;
    const editionYear = Number(req.query.editionYear || new Date().getFullYear());
    const prediction = await SanremoAdvancedPrediction.findOne({ editionYear, userId }).lean();
    res.json({ prediction });
  } catch (err) { next(err); }
}

export async function snapshotRanking(req, res, next) {
  try {
    const { editionYear, nightNumber = null, type = 'night', ranking = [] } = req.body;
    const snapshot = await createRankingSnapshot({
      editionYear,
      nightNumber,
      type,
      ranking,
      userId: req.user.sub || req.user.id,
      io: req.app.get('io'),
    });
    res.status(201).json({ snapshot });
  } catch (err) { next(err); }
}

export async function getLatestSnapshot(req, res, next) {
  try {
    const editionYear = Number(req.query.editionYear || new Date().getFullYear());
    const nightNumber = req.query.nightNumber ? Number(req.query.nightNumber) : null;
    const type = req.query.type || 'final';
    const snapshot = await latestRankingSnapshot({ editionYear, nightNumber, type });
    res.json({ snapshot });
  } catch (err) { next(err); }
}

export async function advancedDashboard(req, res, next) {
  try {
    const userId = req.user.sub || req.user.id;
    const editionYear = Number(req.query.editionYear || new Date().getFullYear());
    const [prediction, votes] = await Promise.all([
      SanremoAdvancedPrediction.findOne({ editionYear, userId }).lean(),
      SanremoVote.find({ userId }).lean(),
    ]);
    const nightsVoted = new Set(votes.map((vote) => vote.night)).size;
    const badges = badgesForUser({
      votesCount: votes.length,
      predictionsScore: prediction?.score || 0,
      nightsVoted,
    });

    res.json({
      stats: {
        votesCount: votes.length,
        nightsVoted,
        predictionScore: prediction?.score || 0,
      },
      prediction,
      badges,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportRankingCsv(req, res, next) {
  try {
    const editionYear = Number(req.query.editionYear || new Date().getFullYear());
    const snapshot = await latestRankingSnapshot({ editionYear, type: req.query.type || 'final' });
    const rows = snapshot?.ranking || [];
    const csv = ['position,artistName,song,averageScore,totalVotes']
      .concat(rows.map(r => [r.position, r.artistName, r.song, r.averageScore, r.totalVotes].map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')))
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="sanremo-${editionYear}-ranking.csv"`);
    res.send(csv);
  } catch (err) { next(err); }
}
