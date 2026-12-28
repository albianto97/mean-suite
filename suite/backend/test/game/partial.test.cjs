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
test("A e B • due risposte diverse consegnate senza eventi intermedi valgono 10 ciascuna", async (t) => {
  server.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const url = "http://127.0.0.1:" + server.address().port + "/ncc";
  const a = client(url),
    b = client(url);
  t.after(() => {
    a.close();
    b.close();
    io.close();
  });
  a.emit("create", {
    name: "A",
    rounds: 2,
    mode: "online",
    categories: ["Nomi"],
  });
  const { code } = await wait(a, (d) => d.phase === "lobby");
  b.emit("join", { name: "B", code });
  await wait(a, (d) => d.players.length === 2);
  a.emit("start");
  const { round, letter } = await wait(a, (d) => d.phase === "play");
  const words = [letter + "ara", letter + "ino"];
  const review = wait(a, (d) => d.phase === "review");
  a.emit("finish", { round, answers: [words[0]] });
  b.emit("finish", { round, answers: [words[1]] });
  const received = await review;
  assert.deepEqual(
    received.players.map((p) => received.answers[p.id][0]),
    words,
  );
  const scores = [a, b].map((s) => wait(s, (d) => d.phase === "scores"));
  a.emit("score");
  for (const state of await Promise.all(scores)) {
    assert.deepEqual(
      state.results.map((x) => [x.name, x.points, x.total, x.reasons[0]]),
      [
        ["A", 10, 10, "Unica"],
        ["B", 10, 10, "Unica"],
      ],
    );
  }
});
