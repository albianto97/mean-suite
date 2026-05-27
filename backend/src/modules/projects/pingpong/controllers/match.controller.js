import { PingpongPlayer } from "../models/pingpongPlayer.model.js";
import { PingpongMatch } from "../models/pingpongMatch.model.js";
import { PingpongTournament } from "../models/pingpongTournament.model.js";
import { applyMatchStats, calculateElo, validateSets } from "../services/pingpong.service.js";

export async function listMatches(req, res, next) {
  try {
    const matches = await PingpongMatch.find()
      .populate("player1 player2 winner loser")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ matches });
  } catch (err) {
    next(err);
  }
}

export async function createSingleMatch(req, res, next) {
  try {
    const { player1Id, player2Id, sets, bestOf = 3, pointsToWin = 11, tournamentId = null, scheduledMatchId = null } = req.body;
    if (!player1Id || !player2Id || player1Id === player2Id) {
      return res.status(400).json({ message: "Seleziona due giocatori diversi." });
    }

    const [player1, player2] = await Promise.all([
      PingpongPlayer.findById(player1Id),
      PingpongPlayer.findById(player2Id),
    ]);
    if (!player1 || !player2) return res.status(404).json({ message: "Giocatore non trovato." });

    const result = validateSets(sets, Number(pointsToWin), Number(bestOf));
    const p1Wins = result.winnerSide === "player1";
    const elo = calculateElo(player1.singleRating, player2.singleRating, p1Wins ? 1 : 0);

    const match = await PingpongMatch.create({
      type: "single",
      player1: player1._id,
      player2: player2._id,
      sets,
      bestOf,
      pointsToWin,
      winner: p1Wins ? player1._id : player2._id,
      loser: p1Wins ? player2._id : player1._id,
      ratingBefore: { player1: player1.singleRating, player2: player2.singleRating },
      ratingAfter: { player1: elo.newA, player2: elo.newB },
      ratingDelta: { player1: elo.deltaA, player2: elo.deltaB },
      tournamentId,
      createdBy: req.user.sub,
    });

    applyMatchStats(player1, {
      won: p1Wins,
      setsWon: result.p1Sets,
      setsLost: result.p2Sets,
      pointsFor: result.p1Points,
      pointsAgainst: result.p2Points,
      rating: elo.newA,
      delta: elo.deltaA,
    });
    applyMatchStats(player2, {
      won: !p1Wins,
      setsWon: result.p2Sets,
      setsLost: result.p1Sets,
      pointsFor: result.p2Points,
      pointsAgainst: result.p1Points,
      rating: elo.newB,
      delta: elo.deltaB,
    });

    await Promise.all([player1.save(), player2.save()]);

    if (tournamentId && scheduledMatchId) {
      const tournament = await PingpongTournament.findById(tournamentId);
      if (tournament) {
        const scheduled = tournament.matches.id(scheduledMatchId);
        if (scheduled) {
          scheduled.matchId = match._id;
          scheduled.completed = true;
        }
        updateTournamentStandings(tournament, match, result);
        await tournament.save();
      }
    }

    req.app.get("io")?.to("project:pingpong").emit("pingpong:match-created", { matchId: match._id });
    res.status(201).json({ match });
  } catch (err) {
    next(err);
  }
}

function updateTournamentStandings(tournament, match, result) {
  for (const standing of tournament.standings) {
    const isP1 = String(standing.playerId) === String(match.player1);
    const isP2 = String(standing.playerId) === String(match.player2);
    if (!isP1 && !isP2) continue;

    standing.played += 1;
    standing.wins += String(standing.playerId) === String(match.winner) ? 1 : 0;
    standing.losses += String(standing.playerId) === String(match.loser) ? 1 : 0;
    standing.setsWon += isP1 ? result.p1Sets : result.p2Sets;
    standing.setsLost += isP1 ? result.p2Sets : result.p1Sets;
    standing.pointsFor += isP1 ? result.p1Points : result.p2Points;
    standing.pointsAgainst += isP1 ? result.p2Points : result.p1Points;
  }

  const allCompleted = tournament.matches.length > 0 && tournament.matches.every(m => m.completed);
  if (allCompleted) {
    tournament.status = "completed";
    const sorted = [...tournament.standings].sort((a, b) =>
      b.wins - a.wins ||
      (b.setsWon - b.setsLost) - (a.setsWon - a.setsLost) ||
      (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst)
    );
    tournament.winner = sorted[0]?.playerId ?? null;
  }
}
