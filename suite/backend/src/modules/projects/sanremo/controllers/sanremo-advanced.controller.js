import { SanremoEdition } from '../models/sanremo-edition.model.js';
import { SanremoAdvancedPrediction } from '../models/sanremo-prediction.model.js';
import { SanremoArtist, SanremoVote } from '../models/sanremo.model.js';
import { createRankingSnapshot, latestRankingSnapshot } from '../services/sanremo-ranking-snapshot.service.js';
import { scorePrediction, badgesForUser } from '../services/sanremo-prediction-score.service.js';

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
    if(await latestRankingSnapshot({editionYear,type:'final'}))return res.status(409).json({message:'Pronostici chiusi per questa edizione.'});
    if(Number(editionYear)===2027&&(!Array.isArray(top5)||top5.length!==5||new Set(top5).size!==5||winnerArtistId!==top5[0]||
       top5.some(id=>typeof id!=='string'||!/^[a-f0-9]{24}$/.test(id))||await SanremoArtist.countDocuments({_id:{$in:top5},active:true})!==5))
      return res.status(400).json({message:'Seleziona cinque artisti diversi.'});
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
    if(type==='final'){
      if(!Array.isArray(ranking)||ranking.length<5||ranking.length>100||nightNumber!==null)return res.sendStatus(400);
      const ids=ranking.map(r=>r.artistId);
      const artists=await SanremoArtist.find({_id:{$in:ids},active:true}).lean();
      if(artists.length!==ids.length)return res.sendStatus(400);
      ranking.forEach((r,i)=>{
        const a=artists.find(a=>String(a._id)===r.artistId);
        r.position=i+1;r.artistName=a.name;r.song=a.song;
      });
    }
    const snapshot = await createRankingSnapshot({
      editionYear,
      nightNumber,
      type,
      ranking,
      userId: req.user.sub || req.user.id,
      io: req.app.get('io'),
    });
    if(type==='final'){
      const predictions=await SanremoAdvancedPrediction.find({editionYear}).lean();
      if(predictions.length)await SanremoAdvancedPrediction.bulkWrite(predictions.map(p=>({updateOne:{
        filter:{_id:p._id},update:{$set:{score:scorePrediction(p,snapshot.ranking),locked:true}}
      }})));
    }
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
