const test = require("node:test"),
  assert = require("node:assert/strict"),
  { once } = require("node:events"),
  { spawn } = require("node:child_process"),
  client = require("socket.io-client");
test(
  "MongoDB • recupero dopo il riavvio",
  { skip: !process.env.TEST_MONGODB_URI, timeout: 18000 },
  async (t) => {
    let proc, s;
    t.after(() => {
      s?.close();
      proc?.kill();
    });
    async function run() {
      proc = spawn(process.execPath, ["server.js"], {
        env: {
          ...process.env,
          MONGODB_URI: process.env.TEST_MONGODB_URI,
          PORT: 31995,
        },
        stdio: ["ignore", "pipe", "inherit"],
      });
      await once(proc.stdout, "data");
      s = client("http://127.0.0.1:31995", { transports: ["websocket"] });
      await once(s, "connect");
    }
    await run();
    const session = once(s, "session");
    s.emit("create", { name: "Ada", categories: ["Film"] });
    const [key] = await session;
    await new Promise((resolve) => setTimeout(resolve, 300));
    s.close();
    const stopped = once(proc, "exit");
    proc.kill();
    await stopped;
    await run();
    s.emit("join", key);
    const [state] = await once(s, "state");
    assert.equal(state.players[0].name, "Ada");
    assert.equal(state.code, key.code);
    assert.equal(state.me, state.host);
  },
);
