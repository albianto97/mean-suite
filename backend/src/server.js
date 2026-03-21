import http from "http";
import { env } from "./config/env.js";
import { connectDb } from "./config/db.js";
import { buildApp } from "./app.js";
import { initSocket } from "./socket.js";

async function main() {
  await connectDb();

  const app = buildApp();
  const httpServer = http.createServer(app);

  initSocket(httpServer, app);

  httpServer.listen(env.port, () => {
    console.log(`[server] listening on :${env.port}`);
  });
}

main().catch((e) => {
  console.error("[server] fatal:", e);
  process.exit(1);
});