import { PingpongPlayer } from "../models/pingpongPlayer.model.js";
import {PingpongPair} from "../models/pingpongPair.model.js";

export async function doublePairsRanking(req, res, next) {
  try {
    const pairs = await PingpongPair.find({"stats.matchesPlayed":{$gt:0}}).populate("players").sort({ doubleRating: -1, "stats.wins": -1 });
    res.json({ ranking: pairs.map((pair, i) => ({ position: i + 1, pair })) });
  } catch (err) { next(err); }
}

export async function bestDoublePlayersRanking(req, res, next) {
  try {
    const pairs = await PingpongPair.find({"stats.matchesPlayed":{$gt:0}}).populate("players");
    const map = new Map();
    for (const pair of pairs) {
      for (const player of pair.players) {
        const key = String(player._id);
        const current = map.get(key) || { player, total: 0, count: 0 };
        current.total += pair.doubleRating / 2;
        current.count += 1;
        map.set(key, current);
      }
    }
    const ranking = [...map.values()]
      .map(x => ({ player: x.player, doubleScore: Math.round(x.total / Math.max(1, x.count)), pairsCount: x.count }))
      .sort((a, b) => b.doubleScore - a.doubleScore)
      .map((x, i) => ({ position: i + 1, ...x }));
    res.json({ ranking });
  } catch (err) { next(err); }
}

export async function totalRanking(req, res, next) {
  try {
    const players = await PingpongPlayer.find().sort({ singleRating: -1 });
    const pairs = await PingpongPair.find({"stats.matchesPlayed":{$gt:0}}).populate("players");
    const doubleMap = new Map();
    for (const pair of pairs) {
      for (const player of pair.players) {
        const key = String(player._id);
        const cur = doubleMap.get(key) || { total: 0, count: 0 };
        cur.total += pair.doubleRating / 2;
        cur.count += 1;
        doubleMap.set(key, cur);
      }
    }
    const ranking = players.map(player => {
      const d = doubleMap.get(String(player._id));
      const doubleScore = d ? Math.round(d.total / d.count) : 0;
      return { player, singleRating: player.singleRating, doubleScore, totalScore: player.singleRating + doubleScore };
    }).sort((a, b) => b.totalScore - a.totalScore).map((x, i) => ({ position: i + 1, ...x }));
    res.json({ ranking });
  } catch (err) { next(err); }
}
