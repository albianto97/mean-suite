import { PingpongPlayer } from "../models/pingpongPlayer.model.js";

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
  if (!Array.isArray(sets) || sets.length === 0) {
    throw Object.assign(new Error("Inserisci almeno un set."), { status: 400 });
  }

  const requiredSetWins = bestOf === 1 ? 1 : 2;
  let p1Sets = 0;
  let p2Sets = 0;
  let p1Points = 0;
  let p2Points = 0;

  for (const set of sets) {
    const p1 = Number(set.p1);
    const p2 = Number(set.p2);

    if (!Number.isInteger(p1) || !Number.isInteger(p2) || p1 < 0 || p2 < 0) {
      throw Object.assign(new Error("I punti dei set devono essere numeri interi positivi."), { status: 400 });
    }

    const max = Math.max(p1, p2);
    const diff = Math.abs(p1 - p2);

    if (p1 === p2 || max < pointsToWin || diff < 2) {
      throw Object.assign(new Error(`Set non valido: vince chi arriva almeno a ${pointsToWin} con 2 punti di scarto.`), { status: 400 });
    }

    if (p1 > p2) p1Sets += 1;
    else p2Sets += 1;

    p1Points += p1;
    p2Points += p2;
  }

  if (p1Sets === p2Sets) {
    throw Object.assign(new Error("La partita deve avere un vincitore."), { status: 400 });
  }

  if (Math.max(p1Sets, p2Sets) !== requiredSetWins) {
    throw Object.assign(new Error(`Con best of ${bestOf}, servono ${requiredSetWins} set vinti.`), { status: 400 });
  }

  if (sets.length > bestOf) {
    throw Object.assign(new Error("Numero di set superiore al best of scelto."), { status: 400 });
  }

  return {
    p1Sets,
    p2Sets,
    p1Points,
    p2Points,
    winnerSide: p1Sets > p2Sets ? "player1" : "player2",
  };
}

export async function ensurePlayerForUser(user) {
  const username = user.email.split("@")[0];
  return PingpongPlayer.findOneAndUpdate(
    { userId: user.sub },
    { $setOnInsert: { userId: user.sub, username } },
    { new: true, upsert: true }
  );
}

export function applyMatchStats(player, { won, setsWon, setsLost, pointsFor, pointsAgainst, rating, delta }) {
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
