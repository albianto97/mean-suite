import { PingpongPlayer } from "../models/pingpongPlayer.model.js";
import { PingpongPair } from "../models/pingpongPair.model.js";

export function expectedScore(ratingA, ratingB) {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

export function calculateElo(ratingA, ratingB, scoreA, k = 32) {
  const expectedA = expectedScore(ratingA, ratingB);
  const newA = Math.round(ratingA + k * (scoreA - expectedA));
  const newB = Math.round(ratingB + k * ((1 - scoreA) - (1 - expectedA)));
  return { newA, newB, deltaA: newA - ratingA, deltaB: newB - ratingB };
}

export function validateSets(sets, pointsToWin = 11, bestOf = 3) {
  if (!Array.isArray(sets) || sets.length === 0) throw Object.assign(new Error("Inserisci almeno un set."), { status: 400 });
  if (![11,21].includes(pointsToWin)||![1,3,5].includes(bestOf)) throw Object.assign(new Error("Formato non valido."),{status:400});
  const requiredSetWins = Math.ceil(Number(bestOf) / 2);
  let p1Sets = 0, p2Sets = 0, p1Points = 0, p2Points = 0;
  for (const set of sets) {
    if(Math.max(p1Sets,p2Sets)>=requiredSetWins || !Number.isSafeInteger(set?.p1)||!Number.isSafeInteger(set?.p2))
      throw Object.assign(new Error("Set superfluo o punteggio mancante."),{status:400});
    const p1 = Number(set.p1);
    const p2 = Number(set.p2);
    if (!Number.isInteger(p1) || !Number.isInteger(p2) || p1 < 0 || p2 < 0) throw Object.assign(new Error("I punti dei set devono essere interi positivi."), { status: 400 });
    const max = Math.max(p1, p2), diff = Math.abs(p1 - p2);
    if (p1 === p2 || max < Number(pointsToWin) || diff < 2 || (max>pointsToWin && diff!==2)) throw Object.assign(new Error(`Set non valido: serve almeno ${pointsToWin} e 2 punti di scarto.`), { status: 400 });
    if (p1 > p2) p1Sets += 1; else p2Sets += 1;
    p1Points += p1; p2Points += p2;
  }
  if (p1Sets === p2Sets) throw Object.assign(new Error("La partita deve avere un vincitore."), { status: 400 });
  if (Math.max(p1Sets, p2Sets) !== requiredSetWins) throw Object.assign(new Error(`Con best of ${bestOf}, servono ${requiredSetWins} set vinti.`), { status: 400 });
  if (sets.length > Number(bestOf)) throw Object.assign(new Error("Numero di set superiore al best of."), { status: 400 });
  return { p1Sets, p2Sets, p1Points, p2Points, winnerSide: p1Sets > p2Sets ? "side1" : "side2" };
}

export async function ensurePlayerForUser(user) {
  if (user?.role === 'admin') {
    throw Object.assign(new Error('Gli admin gestiscono Ping Pong ma non sono giocatori.'), { status: 403 });
  }
  const username = user.email.split("@")[0];
  return PingpongPlayer.findOneAndUpdate({ userId: user.sub }, { $setOnInsert: { userId: user.sub, username } }, { returnDocument:'after', upsert: true });
}

export function pairKey(playerIds) {
  return playerIds.map(String).sort().join("_");
}

export async function ensurePair(playerIds) {
  if (!Array.isArray(playerIds) || playerIds.length !== 2 || String(playerIds[0]) === String(playerIds[1])) {
    throw Object.assign(new Error("Una coppia deve contenere due giocatori diversi."), { status: 400 });
  }
  const players = await PingpongPlayer.find({ _id: { $in: playerIds } });
  if (players.length !== 2) throw Object.assign(new Error("Uno o più giocatori della coppia non esistono."), { status: 404 });
  const sorted = playerIds.map(String).sort();
  return PingpongPair.findOneAndUpdate(
    { key: pairKey(sorted) },
    { $setOnInsert: { key: pairKey(sorted), players: sorted } },
    { returnDocument:'after', upsert: true }
  );
}

export function applySingleStats(player, { won, setsWon, setsLost, pointsFor, pointsAgainst, rating, delta }) {
  player.singleRating = rating;
  player.lastSingleRatingDelta = delta;
  player.stats.matchesPlayed += 1;
  player.stats.wins += won ? 1 : 0;
  player.stats.losses += won ? 0 : 1;
  player.stats.setsWon += setsWon;
  player.stats.setsLost += setsLost;
  player.stats.pointsFor += pointsFor;
  player.stats.pointsAgainst += pointsAgainst;
}

export function applyPairStats(pair, { won, setsWon, setsLost, pointsFor, pointsAgainst, rating, delta }) {
  pair.doubleRating = rating;
  pair.lastDoubleRatingDelta = delta;
  pair.stats.matchesPlayed += 1;
  pair.stats.wins += won ? 1 : 0;
  pair.stats.losses += won ? 0 : 1;
  pair.stats.setsWon += setsWon;
  pair.stats.setsLost += setsLost;
  pair.stats.pointsFor += pointsFor;
  pair.stats.pointsAgainst += pointsAgainst;
}

export function participantId(participant) {
  return String(participant?.participantType === "pair" ? participant.pairId : participant?.playerId);
}

export function sideLabel(match) {
  if (match.stage === "final") return "Finale";
  if (match.stage === "semifinal") return "Semifinale";
  if (match.stage === "quarterfinal") return "Quarti";
  if (match.stage === "round_of_16") return "Ottavi";
  return `Round ${match.round}`;
}
