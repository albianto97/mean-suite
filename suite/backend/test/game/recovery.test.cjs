const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const client = require("socket.io-client");
const attach = require("../../src/game/server.cjs");

test(
  "MongoDB · recupero della stanza dopo il riavvio",
  { timeout: 90000 },
  async (t) => {
    const mongo = await MongoMemoryServer.create({
      binary: { version: "7.0.24" },
      instance: { args: ["--nounixsocket"] },
    });
    const conn = await mongoose.createConnection(mongo.getUri()).asPromise();
    process.env.NODE_ENV = "test";
    process.env.MONGO_URI = mongo.getUri();
    process.env.JWT_ACCESS_SECRET = "test-access-only";
    process.env.JWT_REFRESH_SECRET = "test-refresh-only";
    process.env.CORS_ORIGIN = "https://suite.example";
    const { initSocket } = await import("../../src/socket.js");
    let stop;
    t.after(async () => {
      await stop?.();
      await conn.close();
      await mongo.stop();
    });
    async function run() {
      const app = require("express")();
      const server = require("node:http").createServer(app);
      const io = initSocket(server, app);
      const close = await attach(app, io.of("/ncc"), conn.db, [
        "https://suite.example",
      ]);
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      const root = "http://127.0.0.1:" + server.address().port;
      const s = client(root + "/ncc");
      stop = async () => {
        s.close();
        await new Promise((resolve) => io.close(resolve));
        await close();
      };
      await once(s, "connect");
      return { s, root };
    }
    const { s, root } = await run();
    const privateSocket = client(root, { reconnection: false });
    try {
      const [error] = await once(privateSocket, "connect_error");
      assert.match(error.message, /Missing token/);
      assert.ok(s.connected);
    } finally {
      privateSocket.close();
    }
    const session = once(s, "session");
    s.emit("create", { name: "Ada", categories: ["Film"] });
    const [key] = await session;
    const qr = (origin) =>
      fetch(
        root +
          "/invite.png?" +
          new URLSearchParams({
            code: key.code,
            url: origin + "/nomi-cose-citta?room=" + key.code,
          }),
      );
    assert.equal(
      (await qr("https://suite.example")).headers.get("content-type"),
      "image/png",
    );
    assert.equal((await qr("https://other.example")).status, 400);
    await stop();
    const next = await run();
    const result = once(next.s, "state");
    next.s.emit("join", key);
    const [state] = await result;
    assert.equal(state.players[0].name, "Ada");
    assert.equal(state.code, key.code);
    assert.equal(state.me, state.host);
    assert.ok(!JSON.stringify(state).includes(key.secret));
  },
);
