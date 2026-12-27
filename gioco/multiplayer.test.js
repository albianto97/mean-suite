const test = require("node:test"),
  assert = require("node:assert/strict"),
  client = require("socket.io-client"),
  { server, io } = require("./server");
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
test("Partita con tre giocatori", async (t) => {
  server.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const url = "http://127.0.0.1:" + server.address().port;
  const sockets = [];
  const connect = () => {
    const s = client(url, { transports: ["websocket"] });
    sockets.push(s);
    return s;
  };
  t.after(() => {
    sockets.forEach((s) => s.close());
    io.close();
  });
  assert.equal((await fetch(url)).status, 200);
  for (const mode of ["online", "presence"]) {
    const a = connect(),
      b = connect(),
      c = connect();
    let session;
    a.on("session", (data) => (session = data));
    a.emit("create", {
      name: "Anna",
      mode,
      categories: ["Nomi", "Cose", "Città"],
      seconds: 5,
      rounds: 1,
    });
    const { code, host } = await wait(a, () => true);
    assert.notEqual(session.secret, host);
    b.emit("join", { name: "Bruno", code });
    c.emit("join", { name: "Carla", code });
    await wait(a, (d) => d.players.length === 3);
    a.emit("start");
    let d = await wait(a, (d) => d.phase === "play");
    assert.deepEqual(Object.keys(d.answers), [host]);
    for (const s of [a, b, c]) {
      s.emit("answer", { i: 0, value: d.letter + "na" });
      s.emit("answer", { i: 1, value: "1" });
    }
    a.emit("answer", { i: 2, value: d.letter + "oma" });
    a.emit("finish");
    const timed = await wait(a, (d) => d.deadline > 0);
    assert.ok(timed.deadline - timed.now > 4500);
    a.close();
    const re = connect();
    re.emit("join", session);
    let back = await wait(re, (d) => d.me === host);
    assert.equal(back.deadline, timed.deadline);
    assert.equal(back.answers[host][2], d.letter + "oma");
    if (mode === "presence") {
      b.emit("finish");
      c.emit("finish");
    }
    await wait(re, (d) => d.phase === "review");
    if (mode === "online") {
      assert.ok(Date.now() >= timed.deadline);
      b.emit("vote", { id: host, i: 2 });
      await wait(re, (d) => d.votes[host + ":2"]?.count === 1);
    }
    (mode === "online" ? c : re).emit("vote", { id: host, i: 2 });
    await wait(
      re,
      (d) => d.votes[host + ":2"]?.count === (mode === "online" ? 2 : 1),
    );
    re.emit("score");
    const result = await wait(re, (d) => d.phase === "final");
    assert.deepEqual(result.results[0].cells, [5, 0, 0]);
    assert.equal(result.players[0].score, 5);
  }
});
