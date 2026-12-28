const test = require("node:test"),
  assert = require("node:assert/strict"),
  client = require("socket.io-client"),
  { server, io } = require("./fixture.cjs");
const wait = (s, predicate) =>
  new Promise((resolve, reject) => {
    const alarm = setTimeout(
      () => reject(Error("Stato atteso non ricevuto")),
      8500,
    );
    function listen(d) {
      if (predicate(d)) {
        s.off("state", listen);
        clearTimeout(alarm);
        resolve(d);
      }
    }
    s.on("state", listen);
  });
test("Torino = torino, bonus, squadre, espulsione, ingressi e scadenza", async (t) => {
  server.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const sockets = Array.from({ length: 4 }, () =>
    client("http://127.0.0.1:" + server.address().port + "/ncc"),
  );
  const [a, b, c, d] = sockets;
  t.after(() => {
    sockets.forEach((s) => s.close());
    io.close();
  });
  function action(s, event, data, condition) {
    const next = wait(a, condition);
    s.emit(event, data);
    return next;
  }
  const { code } = await action(
    a,
    "create",
    {
      name: "Anna",
      rounds: 2,
      letters: "t",
      teams: true,
      limit: 6,
      seconds: 5,
      points: { solo: 20, unique: 10, shared: 5, invalid: 0 },
      categories: ["Città", "Nomi", "Cose"],
    },
    (x) => x.phase === "lobby",
  );
  await action(
    b,
    "join",
    { name: "Bruno", code },
    (x) => x.players.length === 2,
  );
  let lobby = await action(
    d,
    "join",
    { name: "Dario", code },
    (x) => x.players.length === 3,
  );
  const target = lobby.players[2].id;
  b.emit("kick", target);
  await action(a, "team", target, (x) => x.players[2]?.team === 1);
  await action(a, "kick", target, (x) => x.players.length === 2);
  const play = await action(a, "start", {}, (x) => x.phase === "play");
  assert.equal(play.letter, "T");
  const join = await action(
    c,
    "join",
    { name: "Chiara", code },
    (x) => x.players.length === 3,
  );
  assert.ok(join.players[2].waiting);
  c.emit("finish");
  const first = await action(
    a,
    "finish",
    { round: 1, answers: ["Torino", "Tina", "Tavolo"] },
    (x) => x.first === "Anna",
  );
  assert.ok(first.deadline < play.deadline);
  await action(
    b,
    "finish",
    { round: 1, answers: [" torino ", "Tommaso", ""] },
    (x) => x.phase === "review",
  );
  const result = await action(a, "score", {}, (x) => x.phase === "scores");
  assert.deepEqual(
    result.results.map((r) => r.cells),
    [
      [5, 10, 20],
      [5, 10, 0],
    ],
  );
  assert.deepEqual(result.teamScores, [35, 15]);
  const next = await action(a, "start", {}, (x) => x.phase === "play");
  assert.equal(next.letter, "T");
  assert.ok(next.players.every((p) => !p.waiting));
  c.emit("answer", { i: 0, value: "Trento" });
  const end = await wait(a, (x) => x.phase === "review");
  assert.ok(end.now >= next.deadline - 2);
  const final = await action(a, "score", {}, (x) => x.phase === "final");
  assert.deepEqual(final.teamScores, [55, 15]);
  assert.deepEqual(
    final.players.map((p) => p.wins),
    [1, 0, 1],
  );
});
