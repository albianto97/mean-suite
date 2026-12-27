import { PingpongPlayer } from "../models/pingpongPlayer.model.js";
import { PingpongPair } from "../models/pingpongPair.model.js";
import { ensurePair, participantId } from "./pingpong.service.js";

export function nextPowerOfTwo(n) {
  return 2 ** Math.ceil(Math.log2(Math.max(2, n)));
}

export function stageName(round, totalRounds) {
  const remaining = totalRounds - round + 1;
  if (remaining === 1) return "final";
  if (remaining === 2) return "semifinal";
  if (remaining === 3) return "quarterfinal";
  if (remaining === 4) return "round_of_16";
  return `round_${round}`;
}

export function orderBySeed(participants) {
  return [...participants].sort((a, b) => a.seed - b.seed);
}

export async function buildParticipants({ type, playerIds = [], pairs = [] }) {
  if (type === "single") {
    const players = await PingpongPlayer.find({ _id: { $in: playerIds } });
    if (players.length !== playerIds.length) throw Object.assign(new Error("Uno o più giocatori non esistono."), { status: 404 });
    return players
      .sort((a, b) => b.singleRating - a.singleRating)
      .map((p, index) => ({ participantType: "player", playerId: p._id, pairId: null, seed: index + 1, ratingAtSeed: p.singleRating }));
  }

  const pairDocs = [];
  for (const pairPlayers of pairs) pairDocs.push(await ensurePair(pairPlayers));
  const fullPairs = await PingpongPair.find({ _id: { $in: pairDocs.map(p => p._id) } });
  return fullPairs
    .sort((a, b) => b.doubleRating - a.doubleRating)
    .map((p, index) => ({ participantType: "pair", playerId: null, pairId: p._id, seed: index + 1, ratingAtSeed: p.doubleRating }));
}

export function createStandings(participants) {
  return participants.map(p => ({
    participantType: p.participantType,
    playerId: p.playerId ?? null,
    pairId: p.pairId ?? null,
    seed: p.seed,
    played: 0,
    wins: 0,
    losses: 0,
    setsWon: 0,
    setsLost: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    eloDelta: 0,
    atpPoints: 0,
  }));
}

export function generateRoundRobinMatches(participants, startDate = null) {
  const ordered = orderBySeed(participants);
  const matches = [];
  let order = 1;
  for (let i = 0; i < ordered.length; i += 1) {
    for (let j = i + 1; j < ordered.length; j += 1) {
      matches.push({
        bracketId: `RR-${order}`,
        format: "round_robin",
        round: order,
        stage: `Giornata ${order}`,
        order,
        scheduledAt: startDate ? new Date(new Date(startDate).getTime() + (order - 1) * 30 * 60000) : null,
        side1: ordered[i],
        side2: ordered[j],
        completed: false,
      });
      order += 1;
    }
  }
  return matches;
}

export function generateSingleEliminationBracket(participants, startDate = null) {
  const seeded = orderBySeed(participants);
  const size = nextPowerOfTwo(seeded.length);
  const totalRounds = Math.log2(size);
  const slots = Array(size).fill(null);
  const seedPositions = bracketSeedPositions(size);
  seeded.forEach(p => { slots[seedPositions[p.seed - 1]] = p; });

  const matches = [];
  let firstRoundOrder = 1;
  for (let i = 0; i < size; i += 2) {
    const side1 = slots[i];
    const side2 = slots[i + 1];
    const bracketId = `R1-M${firstRoundOrder}`;
    matches.push({
      bracketId,
      format: "single_elimination",
      round: 1,
      stage: stageName(1, totalRounds),
      order: firstRoundOrder,
      scheduledAt: startDate ? new Date(new Date(startDate).getTime() + (firstRoundOrder - 1) * 30 * 60000) : null,
      side1,
      side2,
      completed: !side2,
      winner: side2 ? null : side1,
    });
    firstRoundOrder += 1;
  }

  let previousRoundMatches = matches.filter(m => m.round === 1);
  for (let round = 2; round <= totalRounds; round += 1) {
    const count = previousRoundMatches.length / 2;
    const current = [];
    for (let i = 0; i < count; i += 1) {
      const source1 = previousRoundMatches[i * 2].bracketId;
      const source2 = previousRoundMatches[i * 2 + 1].bracketId;
      const bracketId = `R${round}-M${i + 1}`;
      const side1 = previousRoundMatches[i * 2].winner ?? null;
      const side2 = previousRoundMatches[i * 2 + 1].winner ?? null;
      const autoCompleted = side1 && !side2;
      const m = {
        bracketId,
        format: "single_elimination",
        round,
        stage: stageName(round, totalRounds),
        order: i + 1,
        scheduledAt: startDate ? new Date(new Date(startDate).getTime() + (matches.length + i) * 30 * 60000) : null,
        side1,
        side2,
        source1,
        source2,
        completed: autoCompleted,
        winner: autoCompleted ? side1 : null,
      };
      current.push(m);
      matches.push(m);
    }
    previousRoundMatches = current;
  }

  propagateByes(matches);
  return matches;
}

function bracketSeedPositions(size) {
  if (size === 2) return [0, 1];
  const prev = bracketSeedPositions(size / 2);
  return prev.flatMap(pos => [pos, size - 1 - pos]);
}

export function propagateByes(matches) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const match of matches) {
      if (!match.source1 && !match.source2) continue;
      const source1 = matches.find(m => m.bracketId === match.source1);
      const source2 = matches.find(m => m.bracketId === match.source2);
      if (!match.side1 && source1?.winner) { match.side1 = source1.winner; changed = true; }
      if (!match.side2 && source2?.winner) { match.side2 = source2.winner; changed = true; }
      if (match.side1 && !match.side2 && !match.completed) { match.completed = true; match.winner = match.side1; changed = true; }
      if (!match.side1 && match.side2 && !match.completed) { match.completed = true; match.winner = match.side2; changed = true; }
    }
  }
}

export function advanceEliminationWinner(tournament, completedMatch, winnerParticipant) {
  completedMatch.completed = true;
  completedMatch.winner = winnerParticipant;
  const next = tournament.matches.find(m => m.source1 === completedMatch.bracketId || m.source2 === completedMatch.bracketId);
  if (!next) return;
  if (next.source1 === completedMatch.bracketId) next.side1 = winnerParticipant;
  if (next.source2 === completedMatch.bracketId) next.side2 = winnerParticipant;
  if (next.side1 && !next.side2 && !next.source2) { next.completed = true; next.winner = next.side1; advanceEliminationWinner(tournament, next, next.side1); }
  if (!next.side1 && next.side2 && !next.source1) { next.completed = true; next.winner = next.side2; advanceEliminationWinner(tournament, next, next.side2); }
}

export function updateStanding(tournament, participant, { won, setsWon, setsLost, pointsFor, pointsAgainst, eloDelta = 0 }) {
  const id = participantId(participant);
  const standing = tournament.standings.find(s => participantId(s) === id);
  if (!standing) return;
  standing.played += 1;
  standing.wins += won ? 1 : 0;
  standing.losses += won ? 0 : 1;
  standing.setsWon += setsWon;
  standing.setsLost += setsLost;
  standing.pointsFor += pointsFor;
  standing.pointsAgainst += pointsAgainst;
  standing.eloDelta += eloDelta;
  standing.atpPoints += won ? 3 : 0;
}

export function sortStandings(standings) {
  return [...standings].sort((a, b) =>
    b.wins - a.wins ||
    (b.setsWon - b.setsLost) - (a.setsWon - a.setsLost) ||
    (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst) ||
    (a.seed ?? 999) - (b.seed ?? 999)
  );
}
