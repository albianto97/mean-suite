export function scorePrediction(prediction, finalRankingRows = []) {
  const byArtist = new Map(finalRankingRows.map(r => [String(r.artistId), r.position]));
  let score = 0;

  if (prediction.winnerArtistId && byArtist.get(String(prediction.winnerArtistId)) === 1) score += 50;

  const actualTop5 = new Set(finalRankingRows.filter(r => r.position <= 5).map(r => String(r.artistId)));
  for (const artistId of prediction.top5 || []) {
    if (actualTop5.has(String(artistId))) score += 10;
  }

  return score;
}

export function badgesForUser({ votesCount = 0, predictionsScore = 0, nightsVoted = 0 }) {
  const badges = [];
  if (votesCount >= 20) badges.push({ key: 'critic', label: 'Critico musicale' });
  if (nightsVoted >= 5) badges.push({ key: 'always_on', label: 'Sempre presente' });
  if (predictionsScore >= 50) badges.push({ key: 'oracle', label: 'Previsore d’oro' });
  if (votesCount >= 50) badges.push({ key: 'top_voter', label: 'Top voter' });
  return badges;
}
