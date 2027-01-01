import {evening} from './wellbeing.js';
import {greet} from './profile.js';
import { startGame } from "./game/index.js";
import {weekly} from './pulse.js';
import {birthdays} from "./modules/projects/extras.js";
import {daily,snapshot} from "./backup.js";
import mongoose from "mongoose";
import {deliverDue} from "./modules/projects/appunti.js";
import {installCategories} from "./modules/projects/spese/defaults.js";
import http from "http";
import { env } from "./config/env.js";
import { connectDb } from "./config/db.js";
import { ensureAppIndexes } from "./config/indexes.js";
import { buildApp } from "./app.js";
import { initSocket } from "./socket.js";
import { registerChatSocket } from "./modules/shared/chat/chat.socket.js";
import { registerNotificationSocket } from "./modules/shared/notifications/notifications.socket.js";
import cron from "node-cron";
import { cleanupResolvedNotifications } from "./modules/shared/notifications/notification-cleanup.service.js";

async function main() {
  await connectDb();
  await ensureAppIndexes();
  await installCategories();
  if(process.env.BACKUP_KEY&&process.env.ALBI_DAILY==='true'){
    const saveDaily=()=>daily(mongoose.connection.db,process.env.BACKUP_KEY).catch(e=>console.warn('Backup giornaliero non riuscito',e.name));
    cron.schedule('0 3 * * *',saveDaily,{timezone:'Europe/Rome',noOverlap:true});
    void saveDaily();
  }
  if(process.env.BACKUP_DIR){
    const save=()=>snapshot(mongoose.connection.db,process.env.BACKUP_DIR,process.env.BACKUP_KEY).then(()=>console.log("Backup completato")).catch(e=>console.error("Backup fallito",e.message));
    cron.schedule("0 3 * * *",save,{timezone:"Europe/Rome",noOverlap:true});
    await save();
  }

  const app = buildApp();
  const httpServer = http.createServer(app);

  const io = initSocket(httpServer, app);
  const closeGame = await startGame(app, io);
  for (const signal of ["SIGTERM", "SIGINT"]) {
    process.once(signal, () => {
      io.close(async () => {
        await closeGame();
        await mongoose.disconnect();
        process.exit(0);
      });
    });
  }
  registerChatSocket(io);
  registerNotificationSocket(io);
  cron.schedule("0,15,30 8 * * 1",()=>weekly().catch(()=>console.warn("Riepiloghi non disponibili")),{timezone:"Europe/Rome",noOverlap:true});
  const digest=()=>evening().catch(()=>console.warn("Riepilogo da riprovare"));void digest();cron.schedule("*/15 20 * * *",digest,{timezone:"Europe/Rome",noOverlap:true});
  const greetings=()=>greet().catch(()=>console.warn("Auguri da riprovare"));
  void greetings();cron.schedule("0 * * * *",greetings,{timezone:"Europe/Rome",noOverlap:true});
  const checkGifts=()=>birthdays().catch(e=>console.warn("[regali]",e.message));
  await checkGifts();cron.schedule("*/5 * * * *",checkGifts,{noOverlap:true});
  const checkNotes=()=>deliverDue().catch(e=>console.warn("[appunti]",e.message));
  await checkNotes();
  cron.schedule("*/30 * * * * *",checkNotes,{noOverlap:true});

  cron.schedule("17 3 * * *", async () => {
    try {
      const deleted = await cleanupResolvedNotifications(10);
      if (deleted) console.log(`[notifications] cleanup removed ${deleted} resolved notifications`);
    } catch (err) {
      console.warn("[notifications] cleanup failed", err.message);
    }
  });

  httpServer.listen(env.port, process.env.ALBI_BIND || "0.0.0.0", () => {
    console.log(`[server] listening on :${env.port}`);
  });
}

main().catch((e) => {
  console.error("[server] fatal:", e);
  process.exit(1);
});