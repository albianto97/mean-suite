import { SanremoRankingSnapshot } from '../models/sanremo-ranking-snapshot.model.js';

export async function createRankingSnapshot({ editionYear, nightNumber = null, type, ranking, userId, io }) {
  const snapshot = await SanremoRankingSnapshot.create({
    editionYear,
    nightNumber,
    type,
    ranking,
    generatedBy: userId,
    generatedAt: new Date(),
  });

  io?.to?.('project:sanremo')?.emit?.('sanremo:ranking-snapshot-created', {
    editionYear,
    nightNumber,
    type,
    snapshotId: snapshot._id,
  });

  return snapshot;
}

export async function latestRankingSnapshot({ editionYear, nightNumber = null, type }) {
  return SanremoRankingSnapshot.findOne({ editionYear, nightNumber, type })
    .sort({ generatedAt: -1 })
    .lean();
}
