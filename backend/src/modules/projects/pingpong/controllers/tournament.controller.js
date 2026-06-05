import { buildParticipants, createStandings, generateRoundRobinMatches, generateSingleEliminationBracket, sortStandings } from "../services/tournament.service.js";
import {PingpongTournament} from "../models/pingpongTournament.model.js";

const tournamentPopulate = [
  "players",
  "pairs",
  "pairs.players",
  "participants.playerId",
  "participants.pairId",
  "participants.pairId.players",
  "standings.playerId",
  "standings.pairId",
  "standings.pairId.players",
  "winnerPlayer",
  "winnerPair",
  "winnerPair.players",
  "matches.side1.playerId",
  "matches.side1.pairId",
  "matches.side1.pairId.players",
  "matches.side2.playerId",
  "matches.side2.pairId",
  "matches.side2.pairId.players",
  "matches.winner.playerId",
  "matches.winner.pairId",
  "matches.winner.pairId.players",
  "matches.matchId",
].join(" ");

export async function listTournaments(req, res, next) {
  try {
    const tournaments = await PingpongTournament.find().populate("players pairs pairs.players winnerPlayer winnerPair winnerPair.players").sort({ createdAt: -1 });
    res.json({ tournaments });
  } catch (err) { next(err); }
}

export async function getTournament(req, res, next) {
  try {
    const tournament = await PingpongTournament.findById(req.params.id).populate(tournamentPopulate);
    if (!tournament) return res.status(404).json({ message: "Torneo non trovato." });
    res.json({ tournament, sortedStandings: sortStandings(tournament.standings) });
  } catch (err) { next(err); }
}

export async function createTournament(req, res, next) {
  try {
    const { name, type = "single", format = "single_elimination", playerIds = [], pairs = [], rules = {}, startDate = null } = req.body;
    if (!name || String(name).trim().length < 3) return res.status(400).json({ message: "Nome torneo minimo 3 caratteri." });
    if (!["single", "double"].includes(type)) return res.status(400).json({ message: "Tipo torneo non valido." });
    if (!["round_robin", "single_elimination"].includes(format)) return res.status(400).json({ message: "Formato torneo non valido." });

    const participants = await buildParticipants({ type, playerIds, pairs });
    const min = format === "single_elimination" ? 2 : 3;
    if (participants.length < min) return res.status(400).json({ message: `Servono almeno ${min} partecipanti.` });

    const matches = format === "round_robin"
      ? generateRoundRobinMatches(participants, startDate)
      : generateSingleEliminationBracket(participants, startDate);

    const tournament = await PingpongTournament.create({
      name: String(name).trim(),
      type,
      format,
      status: "scheduled",
      players: type === "single" ? playerIds : [],
      pairs: type === "double" ? participants.map(p => p.pairId) : [],
      participants,
      rules: {
        bestOf: Number(rules.bestOf || 3),
        pointsToWin: Number(rules.pointsToWin || 11),
        tournamentKFactor: Number(rules.tournamentKFactor || 40),
        thirdPlaceFinal: Boolean(rules.thirdPlaceFinal || false),
      },
      startDate: startDate ? new Date(startDate) : null,
      matches,
      standings: createStandings(participants),
      createdBy: req.user.sub,
    });

    req.app.get("io")?.to("project:pingpong").emit("pingpong:tournament-created", { tournamentId: tournament._id });
    res.status(201).json({ tournament });
  } catch (err) { next(err); }
}

export async function startTournament(req, res, next) {
  try {
    const tournament = await PingpongTournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: "Torneo non trovato." });
    if (!["scheduled", "draft"].includes(tournament.status)) return res.status(400).json({ message: "Torneo già avviato o concluso." });
    tournament.status = "active";
    tournament.startedAt = new Date();
    await tournament.save();
    req.app.get("io")?.to("project:pingpong").emit("pingpong:tournament-live", { tournamentId: tournament._id, event: "started" });
    res.json({ tournament });
  } catch (err) { next(err); }
}

export async function regenerateSchedule(req, res, next) {
  try {
    const { startDate = null } = req.body;
    const tournament = await PingpongTournament.findById(req.params.id);
    if (!tournament) return res.status(404).json({ message: "Torneo non trovato." });
    if (tournament.matches.some(m => m.matchId)) return res.status(400).json({ message: "Non puoi rigenerare un torneo già iniziato." });
    tournament.matches = tournament.format === "round_robin"
      ? generateRoundRobinMatches(tournament.participants, startDate)
      : generateSingleEliminationBracket(tournament.participants, startDate);
    tournament.startDate = startDate ? new Date(startDate) : tournament.startDate;
    tournament.status = "scheduled";
    await tournament.save();
    res.json({ tournament });
  } catch (err) { next(err); }
}

export async function tournamentAdminOverview(req, res, next) {
  try {
    const [draft, scheduled, active, completed] = await Promise.all([
      PingpongTournament.countDocuments({ status: "draft" }),
      PingpongTournament.countDocuments({ status: "scheduled" }),
      PingpongTournament.countDocuments({ status: "active" }),
      PingpongTournament.countDocuments({ status: "completed" }),
    ]);
    const latest = await PingpongTournament.find().sort({ createdAt: -1 }).limit(10).populate("winnerPlayer winnerPair winnerPair.players");
    res.json({ stats: { draft, scheduled, active, completed }, latest });
  } catch (err) { next(err); }
}
