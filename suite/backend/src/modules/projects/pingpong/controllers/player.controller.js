import { PingpongPlayer } from "../models/pingpongPlayer.model.js";
import { PingpongMatch } from "../models/pingpongMatch.model.js";
import { ensurePlayerForUser } from "../services/pingpong.service.js";

export async function me(req, res, next) {
  try {
    const player = await ensurePlayerForUser(req.user);
    res.json({ player });
  } catch (err) {
    next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const username = String(req.body.username || "").trim();
    if (username.length < 3) return res.status(400).json({ message: "Username minimo 3 caratteri." });

    const player = await ensurePlayerForUser(req.user);
    player.username = username;
    await player.save();
    res.json({ player });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "Username già usato." });
    next(err);
  }
}

export async function listPlayers(req, res, next) {
  try {
    const players = await PingpongPlayer.find().sort({ singleRating: -1, "stats.wins": -1, username: 1 });
    res.json({ players });
  } catch (err) {
    next(err);
  }
}

export async function ranking(req, res, next) {
  try {
    const players = await PingpongPlayer.find().sort({ singleRating: -1, "stats.wins": -1, username: 1 });
    res.json({ ranking: players.map((p, i) => ({ position: i + 1, player: p })) });
  } catch (err) {
    next(err);
  }
}

export async function publicProfile(req, res, next) {
  try {
    const player = await PingpongPlayer.findById(req.params.id);
    if (!player) return res.status(404).json({ message: "Giocatore non trovato." });

    const current = await ensurePlayerForUser(req.user);
    const matches = await PingpongMatch.find({
      $or: [{ player1: player._id }, { player2: player._id }],
    })
      .populate("player1 player2 winner loser")
      .sort({ createdAt: -1 })
      .limit(30);

    const h2hMatches = matches.filter(
      m => [String(m.player1._id), String(m.player2._id)].includes(String(current._id)) && String(current._id) !== String(player._id)
    );

    const h2h = h2hMatches.reduce(
      (acc, m) => {
        acc.matches += 1;
        if (String(m.winner._id) === String(current._id)) acc.myWins += 1;
        if (String(m.winner._id) === String(player._id)) acc.opponentWins += 1;
        return acc;
      },
      { matches: 0, myWins: 0, opponentWins: 0 }
    );

    res.json({ player, matches, h2h });
  } catch (err) {
    next(err);
  }
}
