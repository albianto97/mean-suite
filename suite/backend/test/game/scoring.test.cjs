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
test("Punteggi per categoria, maggioranza, totali e rivincita", async (t) => {
  server.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const players = Array.from({ length: 3 }, () =>
    client("http://127.0.0.1:" + server.address().port + "/ncc"),
  );
  const [a, b, c] = players;
  t.after(() => {
    players.forEach((s) => s.close());
    io.close();
  });
  async function action(s, event, data, check) {
    const next = wait(a, check);
    s.emit(event, data);
    return next;
  }
  const { code, host } = await action(
    a,
    "create",
    {
      name: "Anna",
      rounds: 2,
      mode: "online",
      categories: ["1", "2", "3", "4", "5"],
    },
    (d) => d.phase === "lobby",
  );
  await action(b, "join", { name: "Bea", code }, (d) => d.players.length === 2);
  await action(
    c,
    "join",
    { name: "Carlo", code },
    (d) => d.players.length === 3,
  );
  async function round() {
    const { letter: L } = await action(
      a,
      "start",
      {},
      (d) => d.phase === "play",
    );
    const answers = [
      [L + "è", " " + L + "a ", "", "1", L + "x"],
      [L.toLowerCase() + "e", L + "b", L + "a", "", L + "x"],
      [L + "e", L + "c", "", "", ""],
    ];
    players.forEach((s, j) =>
      answers[j].forEach((value, i) => s.emit("answer", { i, value })),
    );
    const review = wait(a, (d) => d.phase === "review");
    players.forEach((s) => s.emit("finish"));
    await review;
  }
  await round();
  const vote = (s, count) =>
    action(
      s,
      "vote",
      { id: host, i: 4 },
      (d) => d.votes[host + ":4"]?.count === count,
    );
  await vote(b, 1);
  await vote(c, 2);
  await vote(c, 1);
  const score = () =>
    action(a, "score", {}, (d) => ["scores", "final"].includes(d.phase));
  let d = await score();
  assert.deepEqual(
    d.results.map((x) => x.cells),
    [
      [5, 10, 0, 0, 5],
      [5, 10, 10, 0, 5],
      [5, 10, 0, 0, 0],
    ],
  );
  await round();
  await vote(b, 1);
  await vote(c, 2);
  d = await score();
  assert.deepEqual(
    d.results.map((x) => x.points),
    [15, 35, 15],
  );
  assert.deepEqual(
    d.players.map((p) => [p.score, p.total, p.wins]),
    [
      [35, 35, 0],
      [65, 65, 1],
      [30, 30, 0],
    ],
  );
  d = await action(a, "rematch", {}, (d) => d.phase === "lobby");
  assert.deepEqual(
    d.players.map((p) => [p.score, p.total]),
    [
      [0, 35],
      [0, 65],
      [0, 30],
    ],
  );
});
