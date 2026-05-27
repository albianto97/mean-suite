import { PingpongPlayer } from "../models/pingpongPlayer.model.js";
import { PingpongTournament } from "../models/pingpongTournament.model.js";

export async function listTournaments(req, res, next) {
  try {
    const tournaments = await PingpongTournament.find()
      .populate("players winner")
      .sort({ createdAt: -1 });
    res.json({ tournaments });
  } catch (err) {
    next(err);
  }
}

export async function getTournament(req, res, next) {
  try {
    const tournament = await PingpongTournament.findById(req.params.id)
      .populate("players winner standings.playerId matches.player1 matches.player2 matches.matchId");
    if (!tournament) return res.status(404).json({ message: "Torneo non trovato." });
    res.json({ tournament });
  } catch (err) {
    next(err);
  }
}

export async function createTournament(req, res, next) {
  try {
    const { name, playerIds = [], rules = {} } = req.body;
    if (!name || String(name).trim().length < 3) return res.status(400).json({ message: "Nome torneo minimo 3 caratteri." });
    if (!Array.isArray(playerIds) || playerIds.length < 2) return res.status(400).json({ message: "Seleziona almeno 2 giocatori." });

    const players = await PingpongPlayer.find({ _id: { $in: playerIds } });
    if (players.length !== playerIds.length) return res.status(404).json({ message: "Uno o più giocatori non esistono." });

    const tournament = await PingpongTournament.create({
      name: String(name).trim(),
      players: playerIds,
      rules: {
        bestOf: Number(rules.bestOf || 3),
        pointsToWin: Number(rules.pointsToWin || 11),
      },
      standings: playerIds.map(playerId => ({ playerId })),
      createdBy: req.user.sub,
    });

    res.status(201).json({ tournament });
  } catch (err) {
    next(err);
  }
}

export async function generateRoundRobin(req, res, next) {
  try {
    const tournament = await PingpongTournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: "Torneo non trovato." });
    if (tournament.players.length < 2) return res.status(400).json({ message: "Servono almeno 2 giocatori." });
    if (tournament.matches.some(m => m.completed)) return res.status(400).json({ message: "Non puoi rigenerare un torneo già iniziato." });

    const matches = [];
    let round = 1;
    for (let i = 0; i < tournament.players.length; i += 1) {
      for (let j = i + 1; j < tournament.players.length; j += 1) {
        matches.push({ player1: tournament.players[i], player2: tournament.players[j], round: round++ });
      }
    }

    tournament.matches = matches;
    tournament.status = "active";
    await tournament.save();
    res.json({ tournament });
  } catch (err) {
    next(err);
  }
}
