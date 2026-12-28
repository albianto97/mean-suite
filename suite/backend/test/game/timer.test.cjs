const test = require("node:test"),
  assert = require("node:assert/strict"),
  client = require("socket.io-client"),
  { once } = require("node:events"),
  { setTimeout: delay } = require("node:timers/promises"),
  { server, io } = require("./fixture.cjs");
test(
  "Tempo totale, conferma a 10 s dalla fine, chiusura riservata al gestore",
  { timeout: 75000 },
  async (t) => {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const url = "http://127.0.0.1:" + server.address().port + "/ncc";
    const a = client(url),
      b = client(url),
      c = client(url);
    t.after(() => {
      a.close();
      b.close();
      c.close();
      io.close();
    });
    const create = { name: "Anna", categories: ["Città"], seconds: 20 };
    for (const limit of [10, 20]) {
      a.emit("create", { ...create, limit });
      assert.match((await once(a, "notice"))[0], /superare/);
    }
    const real = process.env.REAL_TIMER === "1";
    a.emit("create", {
      ...create,
      limit: real ? 60 : 12,
      seconds: real ? 20 : 11,
    });
    const [lobby] = await once(a, "state");
    assert.equal(lobby.settings.mode, "presence");
    b.emit("join", { code: lobby.code, name: "Gino" });
    await once(a, "state");
    b.emit("cancelRoom");
    a.emit("start");
    const [draw] = await once(a, "state");
    assert.equal(draw.phase, "draw");
    const [play] = await once(a, "state");
    assert.equal(play.phase, "play");
    await delay(play.deadline - Date.now() - 10000);
    a.emit("finish");
    const [first] = await once(a, "state");
    assert.equal(first.deadline, play.deadline);
    assert.equal(first.shortened, false);
    assert.equal(Math.ceil((first.deadline - first.now) / 1000), 10);
    if (real) {
      const [end] = await once(a, "state");
      assert.equal(end.phase, "review");
      assert.ok(Math.abs(end.now - play.deadline) < 1000);
    }

    const closed = Promise.all([once(a, "roomClosed"), once(b, "roomClosed")]);
    a.emit("cancelRoom");
    await closed;
    c.emit("join", { code: lobby.code, name: "Lea" });
    assert.equal((await once(c, "notice"))[0], "Stanza non trovata");
  },
);
