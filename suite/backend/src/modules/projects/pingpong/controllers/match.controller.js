import { PingpongPlayer } from "../models/pingpongPlayer.model.js";
import {PingpongTournament} from "../models/pingpongTournament.model.js";
import {applyPairStats, applySingleStats, calculateElo, ensurePair, validateSets} from "../services/pingpong.service.js";
import {PingpongMatch} from "../models/pingpongMatch.model.js";
import {advanceEliminationWinner, sortStandings, updateStanding} from "../services/tournament.service.js";

const matchPopulate = "player1 player2 winner loser pair1 pair2 winningPair losingPair team1Players team2Players";

export async function listMatches(req, res, next) {
  try {
    const matches = await PingpongMatch.find().populate(matchPopulate).sort({ createdAt: -1 }).limit(150);
    res.json({ matches });
  } catch (err) { next(err); }
}

export async function createSingleMatch(req, res, next) {
  try {
    const { player1Id, player2Id, sets, bestOf = 3, pointsToWin = 11, tournamentId = null, scheduledMatchId = null } = req.body;
    if (!player1Id || !player2Id || player1Id === player2Id) return res.status(400).json({ message: "Seleziona due giocatori diversi." });
    const [player1, player2] = await Promise.all([PingpongPlayer.findById(player1Id), PingpongPlayer.findById(player2Id)]);
    if (!player1 || !player2) return res.status(404).json({ message: "Giocatore non trovato." });

    const tournament = tournamentId ? await PingpongTournament.findById(tournamentId) : null;
    if(tournamentId && (!tournament || !scheduledMatchId || !tournament.matches.id(scheduledMatchId) || tournament.matches.id(scheduledMatchId).completed))return res.status(409).json({message:"Incontro non disponibile"});
    const k = tournament?.rules?.tournamentKFactor || 32;
    const result = validateSets(sets, Number(pointsToWin), Number(bestOf));
    const p1Wins = result.winnerSide === "side1";
    const elo = calculateElo(player1.singleRating, player2.singleRating, p1Wins ? 1 : 0, k);

    const match = await PingpongMatch.create({
      type: "single", player1: player1._id, player2: player2._id, sets, bestOf, pointsToWin,
      winner: p1Wins ? player1._id : player2._id, loser: p1Wins ? player2._id : player1._id,
      winnerSide: result.winnerSide,
      ratingBefore: { side1: player1.singleRating, side2: player2.singleRating },
      ratingAfter: { side1: elo.newA, side2: elo.newB },
      ratingDelta: { side1: elo.deltaA, side2: elo.deltaB },
      kFactor: k, tournamentId, scheduledMatchId, createdBy: req.user.sub,
    });

    applySingleStats(player1, { won: p1Wins, setsWon: result.p1Sets, setsLost: result.p2Sets, pointsFor: result.p1Points, pointsAgainst: result.p2Points, rating: elo.newA, delta: elo.deltaA });
    applySingleStats(player2, { won: !p1Wins, setsWon: result.p2Sets, setsLost: result.p1Sets, pointsFor: result.p2Points, pointsAgainst: result.p1Points, rating: elo.newB, delta: elo.deltaB });
    await Promise.all([player1.save(), player2.save()]);

    if (tournament && scheduledMatchId) await applyTournamentResult(tournament, scheduledMatchId, match, result);
    req.app.get("io")?.to("project:pingpong").emit("pingpong:tournament-live", { tournamentId, event: "match-created" });
    res.status(201).json({ match });
  } catch (err) { next(err); }
}

export async function createDoubleMatch(req, res, next) {
  try {
    const { team1PlayerIds, team2PlayerIds, sets, bestOf = 3, pointsToWin = 11, tournamentId = null, scheduledMatchId = null } = req.body;
    if (!Array.isArray(team1PlayerIds) || !Array.isArray(team2PlayerIds) || team1PlayerIds.length !== 2 || team2PlayerIds.length !== 2) {
      return res.status(400).json({ message: "Il doppio richiede due coppie da due giocatori." });
    }
    const all = [...team1PlayerIds, ...team2PlayerIds].map(String);
    if (new Set(all).size !== 4) return res.status(400).json({ message: "Nel doppio servono quattro giocatori diversi." });

    if(all.some(id=>!/^[a-f0-9]{24}$/.test(id)) || await PingpongPlayer.countDocuments({_id:{$in:all}})!==4)
      return res.status(400).json({message:'Seleziona quattro giocatori validi.'});
    const result = validateSets(sets, Number(pointsToWin), Number(bestOf));
    const [pair1, pair2] = await Promise.all([ensurePair(team1PlayerIds), ensurePair(team2PlayerIds)]);
    const tournament = tournamentId ? await PingpongTournament.findById(tournamentId) : null;
    if(tournamentId && (!tournament || !scheduledMatchId || !tournament.matches.id(scheduledMatchId) || tournament.matches.id(scheduledMatchId).completed))return res.status(409).json({message:"Incontro non disponibile"});
    const k = tournament?.rules?.tournamentKFactor || 32;
    const p1Wins = result.winnerSide === "side1";
    const elo = calculateElo(pair1.doubleRating, pair2.doubleRating, p1Wins ? 1 : 0, k);

    const match = await PingpongMatch.create({
      type: "double", team1Players: pair1.players, team2Players: pair2.players, pair1: pair1._id, pair2: pair2._id,
      sets, bestOf, pointsToWin, winningPair: p1Wins ? pair1._id : pair2._id, losingPair: p1Wins ? pair2._id : pair1._id,
      winnerSide: result.winnerSide,
      ratingBefore: { side1: pair1.doubleRating, side2: pair2.doubleRating },
      ratingAfter: { side1: elo.newA, side2: elo.newB },
      ratingDelta: { side1: elo.deltaA, side2: elo.deltaB },
      kFactor: k, tournamentId, scheduledMatchId, createdBy: req.user.sub,
    });

    applyPairStats(pair1, { won: p1Wins, setsWon: result.p1Sets, setsLost: result.p2Sets, pointsFor: result.p1Points, pointsAgainst: result.p2Points, rating: elo.newA, delta: elo.deltaA });
    applyPairStats(pair2, { won: !p1Wins, setsWon: result.p2Sets, setsLost: result.p1Sets, pointsFor: result.p2Points, pointsAgainst: result.p1Points, rating: elo.newB, delta: elo.deltaB });
    await Promise.all([pair1.save(), pair2.save()]);

    if (tournament && scheduledMatchId) await applyTournamentResult(tournament, scheduledMatchId, match, result);
    req.app.get("io")?.to("project:pingpong").emit("pingpong:tournament-live", { tournamentId, event: "double-match-created" });
    res.status(201).json({ match });
  } catch (err) { next(err); }
}

async function applyTournamentResult(tournament, scheduledMatchId, match, result) {
  const scheduled = tournament.matches.id(scheduledMatchId);
  if (!scheduled) return;
  if (scheduled.completed && scheduled.matchId) throw Object.assign(new Error("Match torneo già completato."), { status: 400 });

  scheduled.matchId = match._id;
  scheduled.completed = true;
  const winner = result.winnerSide === "side1" ? scheduled.side1 : scheduled.side2;
  scheduled.winner = winner;

  updateStanding(tournament, scheduled.side1, { won: result.winnerSide === "side1", setsWon: result.p1Sets, setsLost: result.p2Sets, pointsFor: result.p1Points, pointsAgainst: result.p2Points, eloDelta: match.ratingDelta.side1 });
  updateStanding(tournament, scheduled.side2, { won: result.winnerSide === "side2", setsWon: result.p2Sets, setsLost: result.p1Sets, pointsFor: result.p2Points, pointsAgainst: result.p1Points, eloDelta: match.ratingDelta.side2 });

  if (tournament.format === "single_elimination") advanceEliminationWinner(tournament, scheduled, winner);
  const playable = tournament.matches.filter(m => m.side1 && m.side2);
  const allDone = playable.length > 0 && playable.every(m => m.completed);
  if (allDone) {
    tournament.status = "completed";
    tournament.completedAt = new Date();
    const last = tournament.matches.filter(m => m.stage === "final").sort((a, b) => b.round - a.round)[0];
    const overallWinner = tournament.format === "single_elimination" ? last?.winner : sortStandings(tournament.standings)[0];
    if (overallWinner?.participantType === "pair") tournament.winnerPair = overallWinner.pairId;
    if (overallWinner?.participantType === "player") tournament.winnerPlayer = overallWinner.playerId;
  } else if (tournament.status === "scheduled") {
    tournament.status = "active";
    tournament.startedAt = tournament.startedAt || new Date();
  }
  await tournament.save();
}
