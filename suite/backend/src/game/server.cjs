const crypto = require("node:crypto");
module.exports = async function attachGame(app, io, db, origins = []) {
  const storage = require("./storage.cjs")(db);
  const rooms = new Map();
  const qr = require("qrcode");
  app.get("/invite.png", async (req, res) => {
    const { code, url } = req.query;
    if (typeof url !== "string" || url.length > 600 || !rooms.has(code))
      return res.sendStatus(400);
    try {
      const u = new URL(url);
      if (
        !["http:", "https:"].includes(u.protocol) ||
        u.href !== u.origin + "/nomi-cose-citta?room=" + code ||
        !origins.includes(u.origin)
      )
        return res.sendStatus(400);
      res.type("png").send(await qr.toBuffer(url, { width: 360, margin: 4 }));
    } catch {
      res.sendStatus(400);
    }
  });
  const cleanup = setInterval(() => {
    for (const r of rooms.values()) {
      if (r.players.some((p) => p.sid)) {
        if (r.expires - Date.now() < 3600000) storage.save(r);
        continue;
      }
      if (r.expires < Date.now()) rooms.delete(r.code);
    }
  }, 60000).unref();
  function elect(r) {
    if (r.players.some((p) => p.id === r.host && p.sid)) {
      clearTimeout(r.transfer);
      r.transfer = null;
      return;
    }
    if (r.transfer || !r.players.some((p) => p.sid)) return;
    r.transfer = setTimeout(
      () => {
        r.transfer = null;
        const next = r.players.find((p) => p.sid);
        if (!next) return;
        if (r.settings.mode === "presence")
          for (const k in r.votes)
            if (r.votes[k].length) r.votes[k] = [next.id];
        r.host = next.id;
        send(r);
      },
      Number(process.env.HOST_DELAY_MS) || 15000,
    ).unref();
  }
  const norm = (s) =>
    String(s || "")
      .trim()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toUpperCase()
      .replace(/\s+/g, " ");
  const token = () => crypto.randomBytes(18).toString("hex");
  const alphabet = "ABCDEFGHILMNOPQRSTUVZ";
  const defaults = { solo: 10, unique: 10, shared: 5, invalid: 0 };
  const active = (r) => r.players.filter((p) => !p.waiting);
  function teamFor(r) {
    if (!r.settings.teams) return null;
    return r.players.filter((x) => x.team === 0).length <=
      r.players.filter((x) => x.team === 1).length
      ? 0
      : 1;
  }
  function until(r, deadline) {
    clearTimeout(r.timer);
    r.deadline = deadline;
    r.timer = setTimeout(() => review(r), Math.max(0, deadline - Date.now()));
  }
  function send(r) {
    if (r.closed) return;
    storage.save(r);
    elect(r);
    for (const p of r.players) {
      if (!p.sid) continue;
      io.to(p.sid).emit("state", {
        code: r.code,
        host: r.host,
        me: p.id,
        teamScores: r.teamScores || [0, 0],
        players: r.players.map((x) => ({
          id: x.id,
          name: x.name,
          team: x.team,
          waiting: !!x.waiting,
          score: x.score,
          wins: x.wins || 0,
          total: x.total || 0,
          unique: x.unique || 0,
          games: x.games || 0,
          online: !!x.sid,
          done: x.done,
        })),
        phase: r.phase,
        startsAt: r.startsAt,
        first: r.first,
        shortened: r.shortened,
        skipped: r.skipped,
        skips: r.skips || [],
        games: r.games || 0,
        highlights: r.highlights || [],
        settings: r.settings,
        round: r.round,
        letter: r.letter,
        deadline: r.deadline,
        now: Date.now(),
        answers:
          r.phase === "play"
            ? { [p.id]: p.answers }
            : Object.fromEntries(r.players.map((x) => [x.id, x.answers])),
        votes:
          r.phase === "review"
            ? Object.fromEntries(
                Object.entries(r.votes).map(([k, v]) => [
                  k,
                  { count: v.length, mine: v.includes(p.id) },
                ]),
              )
            : {},
        results: r.results,
      });
    }
  }
  function review(r) {
    if (r.phase !== "play") return;
    clearTimeout(r.timer);
    r.phase = "review";
    r.deadline = 0;
    send(r);
  }
  function start(r, skip = false) {
    if (!skip) {
      r.round++;
      for (const p of r.players) p.waiting = false;
    }
    r.deadline = 0;
    Object.assign(r, {
      first: null,
      shortened: false,
      skips: [],
      skipped: skip,
      letter: null,
      phase: "draw",
      startsAt: Date.now() + 3000,
    });
    for (const player of r.players) {
      player.answers = [];
      player.done = false;
    }
    schedule(r);
    send(r);
  }
  function schedule(r) {
    clearTimeout(r.timer);
    r.timer = setTimeout(() => reveal(r), Math.max(0, r.startsAt - Date.now()));
  }
  function reveal(r) {
    r.phase = "play";
    r.votes = {};
    r.results = [];
    r.deadline = 0;
    if (r.settings.limit) until(r, Date.now() + 1000 * r.settings.limit);
    const pool = [...(r.settings.letters || alphabet)];
    const last = r.used.at(-1);
    let letters = pool.filter((x) => !r.used.includes(x));
    if (!letters.length) {
      r.used = [];
      letters = pool.filter((x) => pool.length === 1 || x !== last);
    }
    r.letter = letters[crypto.randomInt(letters.length)];
    r.used.push(r.letter);
    for (const p of r.players) {
      p.answers = r.settings.categories.map(() => "");
      p.done = false;
    }
    send(r);
  }
  function score(r) {
    const results = [],
      players = active(r),
      rules = r.settings.points || defaults;
    const valid = players.map((p) =>
      p.answers.map((a, i) => {
        const word = norm(a),
          votes = r.votes[p.id + ":" + i] || [];
        return word.startsWith(r.letter) &&
          !(r.settings.mode === "presence"
            ? votes.includes(r.host)
            : votes.length > (players.length - 1) / 2)
          ? word
          : null;
      }),
    );
    const counts = r.settings.categories.map((_, i) =>
      valid.map((row) => row[i]).filter(Boolean),
    );
    for (const p of players) {
      let points = 0;
      const reasons = [];
      const cells = p.answers.map((a, i) => {
        const n = norm(a),
          invalid = !valid[players.indexOf(p)][i];
        const duplicate =
          !invalid && counts[i].filter((w) => w === n).length > 1;
        const solo = !invalid && counts[i].length === 1;
        const value = invalid
          ? rules.invalid
          : duplicate
            ? rules.shared
            : solo
              ? rules.solo
              : rules.unique;
        reasons.push(
          !n
            ? "Nessuna risposta ricevuta"
            : !n.startsWith(r.letter)
              ? "Iniziale diversa da " + r.letter
              : invalid
                ? "Esclusa in votazione"
                : duplicate
                  ? "Condivisa"
                  : solo && rules.solo !== rules.unique
                    ? "Unica valida nella categoria"
                    : "Unica",
        );
        if (!invalid && !duplicate) {
          p.unique = (p.unique || 0) + 1;
          r.highlights = [
            { word: a, category: r.settings.categories[i], name: p.name },
            ...(r.highlights || []),
          ].slice(0, 8);
        }
        points += value;
        return value;
      });
      p.score += points;
      if (r.settings.teams) r.teamScores[p.team] += points;
      results.push({
        id: p.id,
        name: p.name,
        points,
        cells,
        reasons,
        total: p.score,
      });
    }
    r.results = results;
    r.phase = r.round >= r.settings.rounds ? "final" : "scores";
    if (r.phase === "final") {
      r.games = (r.games || 0) + 1;
      const top = Math.max(...players.map((p) => p.score));
      for (const p of players) {
        p.total = (p.total || 0) + p.score;
        p.games = (p.games || 0) + 1;
        if (
          r.settings.teams
            ? r.teamScores[p.team] === Math.max(...r.teamScores)
            : p.score === top
        )
          p.wins = (p.wins || 0) + 1;
      }
    }
    send(r);
  }
  io.on("connection", (s) => {
    let r, p;
    let windowStart = Date.now(),
      packets = 0;
    s.use((packet, next) => {
      if (Date.now() - windowStart >= 1000) {
        packets = 0;
        windowStart = Date.now();
      }
      if (++packets > 100) return s.disconnect();
      next();
    });
    function join(room, player) {
      r = room;
      p = player;
      p.sid = s.id;
      s.emit("session", { code: r.code, secret: p.secret });
      send(r);
    }
    function error(m) {
      s.emit("notice", m);
    }
    s.on("create", (d) => {
      if (!d || typeof d !== "object") return;
      if (r) return;
      if (
        [d.name, d.letters, d.seconds, d.limit, d.rounds].some(
          (value) => value != null && typeof value === "object",
        )
      )
        return;
      if (rooms.size >= 1000)
        return error("Troppe stanze attive, riprova più tardi.");
      let categories = Array.isArray(d.categories)
        ? [
            ...new Set(
              d.categories
                .slice(0, 100)
                .filter((x) => typeof x === "string")
                .map((x) => String(x).trim().slice(0, 60))
                .filter(Boolean),
            ),
          ].slice(0, 30)
        : [];
      if (!categories.length || !String(d.name || "").trim())
        return error("Inserisci nome e categorie");
      const letters =
        d.letters === undefined
          ? alphabet
          : [...new Set(norm(d.letters).replace(/[^A-Z]/g, ""))].join("");
      if (!letters) return error("Seleziona almeno una lettera");
      const points = { ...defaults };
      for (const k of Object.keys(points)) {
        const value = d.points?.[k] ?? defaults[k];
        if (!Number.isInteger(value) || value < 0 || value > 100)
          return error("Punteggi da 0 a 100, solo numeri interi");
        points[k] = value;
      }
      const limit = Number(d.limit || 0);
      if (
        !Number.isInteger(limit) ||
        limit < 0 ||
        limit > 3600 ||
        (limit > 0 && limit < 5)
      )
        return error("Durata da 5 a 3600 secondi, oppure 0");
      const seconds = Number(d.seconds ?? 20);
      if (!Number.isInteger(seconds) || seconds < 5 || seconds > 120)
        return error("Scegli da 5 a 120 secondi dopo la prima conclusione");
      if (limit && limit <= seconds)
        return error(
          "Il tempo totale deve superare i secondi dopo la prima conclusione",
        );
      let code;
      do {
        code = crypto.randomBytes(3).toString("hex").toUpperCase();
      } while (rooms.has(code));
      let id = token();
      let room = {
        code,
        host: id,
        teamScores: [0, 0],
        players: [],
        phase: "lobby",
        round: 0,
        used: [],
        votes: {},
        results: [],
        deadline: 0,
        settings: {
          categories,
          letters,
          points,
          limit,
          teams: d.teams === true,
          late: d.late !== false,
          seconds,
          rounds: Math.max(1, Math.min(20, Math.round(Number(d.rounds) || 5))),
          mode: d.mode === "online" ? "online" : "presence",
        },
      };
      let player = {
        secret: token(),
        id,
        name: String(d.name).trim().slice(0, 30),
        score: 0,
        team: teamFor(room),
        waiting: room.phase !== "lobby",
        answers: [],
        done: false,
      };
      room.players.push(player);
      rooms.set(code, room);
      join(room, player);
    });
    s.on("join", (d) => {
      if (!d || typeof d !== "object") return;
      if (r) return;
      if (
        typeof d.code !== "string" ||
        (!d.secret && typeof d.name !== "string")
      )
        return;
      let room = rooms.get(
        String(d.code || "")
          .trim()
          .toUpperCase(),
      );
      if (!room) return error("Stanza non trovata");
      let old = room.players.find((x) => x.secret === d.secret);
      if (old) {
        if (old.sid && old.sid !== s.id) io.sockets.get(old.sid)?.disconnect();
        return join(room, old);
      }
      if (d.secret) return error("Accesso scaduto");
      if (
        room.phase !== "lobby" &&
        (!room.settings.late || room.round >= room.settings.rounds)
      )
        return error("Ingresso chiuso per questa partita");
      if (room.players.length >= 20) return error("Stanza non disponibile");
      let name = String(d.name || "")
        .trim()
        .slice(0, 30);
      if (room.banned?.includes(norm(name)))
        return error("Nome escluso dalla stanza");
      if (room.players.some((p) => norm(p.name) === norm(name)))
        return error("Nome già in uso");
      if (!name) return error("Inserisci il nome");
      let player = {
        secret: token(),
        id: token(),
        name,
        score: 0,
        team: teamFor(room),
        waiting: room.phase !== "lobby",
        answers: [],
        done: false,
      };
      room.players.push(player);
      join(room, player);
    });
    s.on("cancelRoom", () => {
      if (!r || p.id !== r.host || r.closed) return;
      r.closed = true;
      rooms.delete(r.code);
      clearTimeout(r.timer);
      clearTimeout(r.transfer);
      storage.remove(r);
      for (const member of r.players) {
        const peer = io.sockets.get(member.sid);
        if (peer) {
          peer.emit("roomClosed");
          peer.disconnect();
        }
      }
    });
    s.on("kick", (id) => {
      if (!r || p.id !== r.host || id === r.host || r.phase === "final") return;
      const target = r.players.find((x) => x.id === id);
      if (!target) return;
      const victim = io.sockets.get(target.sid);
      (r.banned ||= []).push(norm(target.name));
      r.players = r.players.filter((x) => x !== target);
      r.skips = (r.skips || []).filter((x) => x !== id);
      for (const key in r.votes)
        r.votes[key] = r.votes[key].filter((x) => x !== id);
      if (victim) {
        victim.emit("removed");
        victim.disconnect();
      }
      if (r.phase === "play" && active(r).every((x) => x.done))
        return review(r);
      send(r);
    });
    s.on("team", (id) => {
      if (r?.phase !== "lobby" || p.id !== r.host || !r.settings.teams) return;
      const member = r.players.find((x) => x.id === id);
      if (member) {
        member.team = 1 - member.team;
        send(r);
      }
    });
    s.on("rematch", () => {
      if (r?.phase !== "final" || p.id !== r.host) return;
      Object.assign(r, {
        phase: "lobby",
        round: 0,
        letter: null,
        teamScores: [0, 0],
        used: [],
        votes: {},
        results: [],
      });
      for (const x of r.players)
        Object.assign(x, { score: 0, answers: [], done: false });
      send(r);
    });
    s.on("start", () => {
      if (
        r?.settings.teams &&
        p.id === r.host &&
        [0, 1].some((t) => !r.players.some((x) => x.team === t && x.sid))
      )
        return error("Serve almeno un giocatore connesso per squadra");
      if (
        r &&
        p.id === r.host &&
        ["lobby", "scores"].includes(r.phase) &&
        r.players.filter((x) => x.sid).length >= 2
      )
        start(r);
      else error("Servono almeno due giocatori connessi");
    });
    s.on("skip", (letter) => {
      if (
        r?.phase !== "play" ||
        p.waiting ||
        r.letter !== letter ||
        r.first ||
        (r.deadline && Date.now() >= r.deadline) ||
        r.skipped ||
        r.settings.letters?.length === 1
      )
        return;
      const votes = (r.skips ||= []);
      if (votes.includes(p.id)) votes.splice(votes.indexOf(p.id), 1);
      else votes.push(p.id);
      if (votes.length > active(r).length / 2) start(r, true);
      else send(r);
    });
    s.on("answer", (d) => {
      if (!d || typeof d !== "object") return;
      if (
        r?.phase === "play" &&
        !p.waiting &&
        !p.done &&
        (!r.deadline || Date.now() < r.deadline) &&
        typeof d.value === "string" &&
        Number.isInteger(d.i) &&
        d.i >= 0 &&
        d.i < p.answers.length
      ) {
        p.answers[d.i] = String(d.value || "").slice(0, 120);
        storage.save(r, 300);
      }
    });
    s.on("finish", (submission) => {
      if (r?.phase !== "play" || p.waiting || p.done) return;
      if (r.deadline && Date.now() >= r.deadline) return review(r);
      // Keep supporting clients that send only the incremental answer events.
      if (submission !== undefined) {
        if (
          submission?.round !== r.round ||
          !Array.isArray(submission.answers) ||
          submission.answers.length !== p.answers.length ||
          !submission.answers.every((a) => typeof a === "string")
        )
          return;
        p.answers = submission.answers.map((a) => a.slice(0, 120));
      }
      p.done = true;
      if (active(r).every((x) => x.done)) return review(r);
      if (!r.first) {
        r.first = p.name;
        const cutoff = Date.now() + r.settings.seconds * 1000;
        // Preserve the original deadline and timer when less time is left.
        if (!r.deadline || cutoff < r.deadline) {
          r.shortened = true;
          until(r, cutoff);
        }
      }
      send(r);
    });
    s.on("vote", (d) => {
      if (!d || typeof d !== "object") return;
      if (
        r?.phase !== "review" ||
        (p.waiting && (r.settings.mode !== "presence" || p.id !== r.host)) ||
        !active(r).some((x) => x.id === d.id) ||
        !Number.isInteger(d.i) ||
        d.i < 0 ||
        d.i >= r.settings.categories.length
      )
        return;
      if (r.settings.mode === "presence" ? p.id !== r.host : p.id === d.id)
        return;
      let k = d.id + ":" + d.i,
        v = r.votes[k] || [];
      r.votes[k] = v.includes(p.id)
        ? v.filter((x) => x !== p.id)
        : [...v, p.id];
      send(r);
    });
    s.on("score", () => {
      if (r?.phase === "review" && p.id === r.host) score(r);
    });
    s.on("disconnect", () => {
      if (p && p.sid === s.id) {
        p.sid = null;
        send(r);
      }
    });
  });
  for (const r of await storage.load()) {
    r.settings.letters ??= alphabet;
    r.settings.points ??= defaults;
    rooms.set(r.code, r);
    if (r.phase === "draw") schedule(r);
    if (r.phase === "play" && r.deadline)
      r.timer = setTimeout(
        () => review(r),
        Math.max(0, r.deadline - Date.now()),
      );
  }
  return async () => {
    clearInterval(cleanup);
    for (const room of rooms.values()) {
      clearTimeout(room.timer);
      clearTimeout(room.transfer);
    }
    await storage.close();
  };
};
