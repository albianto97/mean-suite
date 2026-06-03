import http from "http";
import { env } from "./config/env.js";
import { connectDb } from "./config/db.js";
import { ensureAppIndexes } from "./config/indexes.js";
import { buildApp } from "./app.js";
import { initSocket } from "./socket.js";
import { registerChatSocket } from "./modules/shared/chat/chat.socket.js";
import { registerNotificationSocket } from "./modules/shared/notifications/notifications.socket.js";

async function main() {
  await connectDb();
  await ensureAppIndexes();

  const app = buildApp();
  const httpServer = http.createServer(app);

  const io = initSocket(httpServer, app);
  registerChatSocket(io);
  registerNotificationSocket(io);

  httpServer.listen(env.port, () => {
    console.log(`[server] listening on :${env.port}`);
  });
}

main().catch((e) => {
  console.error("[server] fatal:", e);
  process.exit(1);
});